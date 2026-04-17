from django.db import transaction
from django.utils import timezone
from datetime import timedelta
from collections import defaultdict

from staff.models import Staff, StaffCertification
from absences.models import Absence
from .models import Shift, ShiftAssignment
from .scorer import compute_penalty
from django.db import models

def _is_eligible(staff, shift, existing_assignments):
    """
    Vérifie les contraintes DURES — un staff non éligible
    ne peut jamais être assigné, quoi qu'il arrive.
    """
    today = timezone.now().date()
    shift_date = shift.start_datetime.date()

    # 1. Staff actif
    if not staff.is_active:
        return False, "Staff inactif"

    # 2. Pas absent ce jour-là
    is_absent = Absence.objects.filter(
        staff=staff,
        start_date__lte=shift_date,
        expected_end_date__gte=shift_date,
        actual_end_date__isnull=True
    ).exists()
    if is_absent:
        return False, "Absent"

    # 3. Pas déjà sur un shift qui se chevauche
    overlapping = ShiftAssignment.objects.filter(
        staff=staff,
        shift__start_datetime__lt=shift.end_datetime,
        shift__end_datetime__gt=shift.start_datetime,
    ).exists()
    # Vérifie aussi les assignments générés mais pas encore sauvegardés
    for assigned_shift in existing_assignments.get(staff.id, []):
        if (assigned_shift.start_datetime < shift.end_datetime and
                assigned_shift.end_datetime > shift.start_datetime):
            return False, "Chevauchement de shift"
    if overlapping:
        return False, "Chevauchement de shift"

    # 4. Temps de repos après shift précédent
    if shift.shift_type.requires_rest_after:
        last_assignment = ShiftAssignment.objects.filter(
            staff=staff,
            shift__end_datetime__lte=shift.start_datetime
        ).order_by('-shift__end_datetime').first()
        if last_assignment:
            rest_needed = timedelta(hours=11)  # repos légal minimum
            if shift.start_datetime - last_assignment.shift.end_datetime < rest_needed:
                return False, "Repos insuffisant"

    # 5. Certifications requises
    required_certs = shift.required_certifications.all()
    if required_certs.exists():
        staff_certs = StaffCertification.objects.filter(
            staff=staff,
            certification__in=required_certs,
        ).filter(
            models.Q(expiration_date__isnull=True) |
            models.Q(expiration_date__gte=shift_date)
        ).values_list('certification_id', flat=True)

        required_ids = set(required_certs.values_list('id', flat=True))
        if not required_ids.issubset(set(staff_certs)):
            return False, "Certifications manquantes"

    # 6. Contrat autorise les nuits
    if 'nuit' in shift.shift_type.name.lower():
        contract = staff.contracts.filter(
            start_date__lte=shift_date
        ).filter(
            models.Q(end_date__isnull=True) |
            models.Q(end_date__gte=shift_date)
        ).first()
        if contract and not contract.contract_type.night_shift_allowed:
            return False, "Contrat n'autorise pas les nuits"

    return True, "OK"


def generate_planning(start_date, end_date, service_ids=None):
    """
    Algorithme glouton :
    1. Trie les shifts par priorité (criticité du service, date, manque de staff)
    2. Pour chaque shift, trouve les staff éligibles
    3. Assigne celui avec la pénalité la plus basse
    4. Met à jour le contexte
    5. Retourne le résultat avec le score global
    """
    from django.db import models

    # ── Récupère les shifts de la période ─────────────────
    shifts_qs = Shift.objects.filter(
        start_datetime__date__gte=start_date,
        end_datetime__date__lte=end_date,
    ).select_related(
        'shift_type', 'care_unit', 'care_unit__service'
    ).prefetch_related('required_certifications', 'assignments')

    if service_ids:
        shifts_qs = shifts_qs.filter(care_unit__service_id__in=service_ids)

    # ── Trie : criticité desc, date asc, sous-effectif d'abord ──
    shifts = sorted(shifts_qs, key=lambda s: (
        -s.care_unit.service.criticality_level,
        s.start_datetime,
        s.assignments.count() - s.min_staff  # plus c'est négatif, plus urgent
    ))

    # ── Staff disponibles ──────────────────────────────────
    all_staff = Staff.objects.filter(
        is_active=True
    ).prefetch_related('contracts', 'certifications', 'service_assignments')

    # ── Contexte pour le scorer ────────────────────────────
    context = {
        'consecutive_nights': defaultdict(int),
        'assignments_count': defaultdict(int),
        'weekends_count': defaultdict(int),
        'week_services': defaultdict(set),
        'yesterday_service': defaultdict(set),
        'avg_assignments': 0,
        'avg_weekends': 0,
    }

    # Pré-charge les assignments existants
    existing_assignments = defaultdict(list)

    # ── Résultats ──────────────────────────────────────────
    new_assignments = []
    skipped_shifts = []
    total_penalty = 0

    with transaction.atomic():
        for shift in shifts:
            current_assigned = shift.assignments.count()
            slots_needed = shift.min_staff - current_assigned

            if slots_needed <= 0:
                continue  # shift déjà couvert

            eligible_staff = []
            for staff in all_staff:
                ok, reason = _is_eligible(staff, shift, existing_assignments)
                if ok:
                    penalty = compute_penalty(staff, shift, context)
                    eligible_staff.append((staff, penalty))

            # Trie par pénalité croissante
            eligible_staff.sort(key=lambda x: x[1])

            assigned_count = 0
            for staff, penalty in eligible_staff:
                if assigned_count >= slots_needed:
                    break

                # Crée l'assignation
                assignment = ShiftAssignment(shift=shift, staff=staff)
                new_assignments.append(assignment)
                existing_assignments[staff.id].append(shift)
                total_penalty += penalty
                assigned_count += 1

                # Met à jour le contexte
                _update_context(context, staff, shift)

            if assigned_count < slots_needed:
                skipped_shifts.append({
                    'shift_id': shift.id,
                    'shift': str(shift),
                    'needed': slots_needed,
                    'assigned': assigned_count,
                    'reason': 'Staff éligible insuffisant'
                })

        # Sauvegarde en masse
        ShiftAssignment.objects.bulk_create(new_assignments, ignore_conflicts=True)

    # ── Calcul du score final ──────────────────────────────
    score = {
        'total_penalty': round(total_penalty, 2),
        'shifts_covered': len(new_assignments),
        'shifts_skipped': len(skipped_shifts),
        'coverage_rate': round(
            len(new_assignments) / max(len(shifts), 1) * 100, 1
        ),
        'skipped_detail': skipped_shifts,
    }

    return new_assignments, score


def _update_context(context, staff, shift):
    """Met à jour le contexte après chaque assignation."""
    staff_id = staff.id
    shift_date = shift.start_datetime.date()

    context['assignments_count'][staff_id] += 1

    if 'nuit' in shift.shift_type.name.lower():
        context['consecutive_nights'][staff_id] += 1
    else:
        context['consecutive_nights'][staff_id] = 0

    if shift_date.weekday() >= 5:
        context['weekends_count'][staff_id] += 1

    context['week_services'][staff_id].add(shift.care_unit.service_id)
    context['yesterday_service'][shift.care_unit.service_id].add(staff_id)

    # Recalcule les moyennes
    counts = list(context['assignments_count'].values())
    context['avg_assignments'] = sum(counts) / len(counts) if counts else 0

    weekend_counts = list(context['weekends_count'].values())
    context['avg_weekends'] = sum(weekend_counts) / len(weekend_counts) if weekend_counts else 0