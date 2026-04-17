from django.db import models
from django.db.models import Count
from django.utils import timezone


def compute_penalty(staff, shift, context):
    """
    Calcule la pénalité d'affecter `staff` à `shift`.
    Plus le score est bas, meilleure est l'affectation.
    `context` contient l'état courant du planning en cours de génération.
    """
    penalty = 0
    today = shift.start_datetime.date()
    staff_id = staff.id

    # ── 1. Nuits consécutives ──────────────────────────────
    # Pénalité si le staff a déjà fait N nuits d'affilée
    if shift.shift_type.name.lower() in ['nuit', 'night']:
        consecutive = context['consecutive_nights'].get(staff_id, 0)
        max_nights = _get_max_nights(staff)
        if consecutive >= max_nights:
            penalty += 1000  # contrainte quasi-dure
        else:
            penalty += consecutive * 10

    # ── 2. Préférences déclarées ───────────────────────────
    from preferences.models import Preference
    prefs = Preference.objects.filter(
        staff=staff,
        start_date__lte=today,
        is_hard_constraint=False
    ).filter(
        models.Q(end_date__isnull=True) | models.Q(end_date__gte=today)
    )
    for pref in prefs:
        # Pénalité si le shift contredit une préférence
        if pref.description and _shift_conflicts_preference(shift, pref):
            penalty += 50

    # ── 3. Équilibre de charge ─────────────────────────────
    # Pénalité proportionnelle au nombre de gardes déjà assignées
    already_assigned = context['assignments_count'].get(staff_id, 0)
    avg = context.get('avg_assignments', 0)
    if already_assigned > avg:
        penalty += (already_assigned - avg) * 20

    # ── 4. Changement de service sur la semaine ────────────
    week_services = context['week_services'].get(staff_id, set())
    if shift.care_unit.service_id not in week_services:
        if len(week_services) > 0:
            penalty += 30  # changement de service

    # ── 5. Week-ends ──────────────────────────────────────
    if today.weekday() >= 5:  # samedi ou dimanche
        weekends_done = context['weekends_count'].get(staff_id, 0)
        avg_weekends = context.get('avg_weekends', 0)
        if weekends_done > avg_weekends:
            penalty += (weekends_done - avg_weekends) * 25

    # ── 6. Service inconnu ────────────────────────────────
    from services.models import StaffServiceAssignment
    has_worked_here = StaffServiceAssignment.objects.filter(
        staff=staff,
        service=shift.care_unit.service
    ).exists()
    if not has_worked_here:
        penalty += 40

    # ── 7. Continuité de soins ────────────────────────────
    # Bonus si le staff était là le jour précédent dans ce service
    yesterday_assignments = context['yesterday_service'].get(
        shift.care_unit.service_id, set()
    )
    if staff_id in yesterday_assignments:
        penalty -= 20  # bonus continuité

    return penalty


def _get_max_nights(staff):
    """Récupère le max de nuits consécutives selon le contrat actif."""
    from django.utils import timezone
    today = timezone.now().date()
    contract = staff.contracts.filter(
        start_date__lte=today
    ).filter(
        models.Q(end_date__isnull=True) | models.Q(end_date__gte=today)
    ).first()

    if contract and contract.contract_type.night_shift_allowed:
        return 3  # valeur par défaut
    return 0


def _shift_conflicts_preference(shift, pref):
    """Vérifie si le shift contredit une préférence (logique simple)."""
    desc = pref.description.lower() if pref.description else ''
    shift_name = shift.shift_type.name.lower()
    if 'pas de nuit' in desc and 'nuit' in shift_name:
        return True
    if 'pas de week-end' in desc and shift.start_datetime.weekday() >= 5:
        return True
    return False