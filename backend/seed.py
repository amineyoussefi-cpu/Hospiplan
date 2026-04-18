"""
HospiPlan — Script de seed volumique
Usage  : cd backend && python seed.py
Volume : 80 soignants, 5 services, 15 unités, shifts sur 30 jours
Mode   : idempotent (get_or_create partout)
"""

import os
import sys
import random
import django
from datetime import date, timedelta, datetime
from decimal import Decimal

# ── Bootstrap Django ───────────────────────────────────────
sys.path.insert(0, os.path.dirname(__file__))
os.environ.setdefault("DJANGO_SETTINGS_MODULE", "backend.settings")
django.setup()

from django.utils import timezone

from staff.models import (
    Role, Specialty, ContractType, Certification,
    Staff, StaffRole, StaffSpecialty, Contract, StaffCertification,
)
from services.models import Service, CareUnit, StaffServiceAssignment
from planning.models import ShiftType, Shift
from absences.models import AbsenceType, Absence
from preferences.models import Preference, Rule
from patients.models import PatientLoad

random.seed(42)          # reproductible
TODAY = date.today()

# ── Compteurs ──────────────────────────────────────────────
C = {k: 0 for k in [
    "Role", "Specialty", "ContractType", "Certification",
    "Staff", "Contract", "StaffCertification",
    "Service", "CareUnit", "StaffServiceAssignment",
    "ShiftType", "Shift",
    "AbsenceType", "Absence",
    "Preference", "Rule",
    "PatientLoad",
]}

def new(key, n=1):
    C[key] += n

# ══════════════════════════════════════════════════════════
# 1. RÔLES
# ══════════════════════════════════════════════════════════
ROLES_DEF = [
    "Médecin", "Infirmier", "Aide-soignant",
    "Cadre de santé", "Sage-femme", "Interne",
]
roles = {}
for name in ROLES_DEF:
    obj, created = Role.objects.get_or_create(name=name)
    roles[name] = obj
    if created: new("Role")

# ══════════════════════════════════════════════════════════
# 2. SPÉCIALITÉS (avec 2 sous-spécialités)
# ══════════════════════════════════════════════════════════
SPECS_PARENT = [
    "Urgences", "Cardiologie", "Pédiatrie",
    "Gériatrie", "Bloc opératoire", "Réanimation",
    "Chirurgie", "Neurologie",
]
specialties = {}
for name in SPECS_PARENT:
    obj, created = Specialty.objects.get_or_create(name=name, defaults={"parent": None})
    specialties[name] = obj
    if created: new("Specialty")

# Sous-spécialités
SUBSPECS = [
    ("Cardiologie interventionnelle", "Cardiologie"),
    ("Neurochirurgie", "Chirurgie"),
]
for name, parent_name in SUBSPECS:
    obj, created = Specialty.objects.get_or_create(
        name=name,
        defaults={"parent": specialties[parent_name]},
    )
    specialties[name] = obj
    if created: new("Specialty")

SPEC_LIST = list(specialties.values())

# ══════════════════════════════════════════════════════════
# 3. TYPES DE CONTRAT
# ══════════════════════════════════════════════════════════
CONTRACT_TYPES_DEF = [
    ("CDI",           35, 25, True),
    ("CDD",           35, 25, True),
    ("Temps partiel", 24, 25, False),
]
contract_types = {}
for name, hours, leave, night in CONTRACT_TYPES_DEF:
    obj, created = ContractType.objects.get_or_create(
        name=name,
        defaults=dict(max_hours_per_week=hours, leave_days_per_year=leave, night_shift_allowed=night),
    )
    contract_types[name] = obj
    if created: new("ContractType")

# ══════════════════════════════════════════════════════════
# 4. CERTIFICATIONS
# ══════════════════════════════════════════════════════════
CERTS_DEF = [
    "RCP", "Gestes d'urgence", "Soins intensifs",
    "Anesthésie", "Pédiatrie avancée", "Gériatrie avancée",
]
certifications = {}
for name in CERTS_DEF:
    obj, created = Certification.objects.get_or_create(name=name)
    certifications[name] = obj
    if created: new("Certification")

CERT_LIST = list(certifications.values())

# ══════════════════════════════════════════════════════════
# 5. STAFF — 80 soignants
# ══════════════════════════════════════════════════════════
PRENOMS_M = [
    "Jean", "Pierre", "Thomas", "Nicolas", "Antoine",
    "Julien", "Marc", "David", "Paul", "François",
    "Maxime", "Alexandre", "Sébastien", "Olivier", "Christophe",
    "Laurent", "Mathieu", "Karim", "Ibrahim", "Mehdi",
]
PRENOMS_F = [
    "Marie", "Sophie", "Claire", "Lucie", "Emma",
    "Isabelle", "Julie", "Céline", "Nathalie", "Camille",
    "Laura", "Amélie", "Sandrine", "Valérie", "Anne",
    "Fatima", "Nadia", "Leila", "Yasmine", "Sara",
]
NOMS = [
    "Martin", "Bernard", "Dupont", "Thomas", "Robert",
    "Richard", "Petit", "Durand", "Leroy", "Moreau",
    "Simon", "Laurent", "Lefebvre", "Michel", "Garcia",
    "David", "Bertrand", "Roux", "Vincent", "Fournier",
    "Morel", "Girard", "André", "Mercier", "Dupuis",
    "Lambert", "Bonnet", "François", "Martinez", "Benali",
]

# Pondération rôles : 40% infirmier, 25% aide-soignant, 20% médecin, 10% cadre, 5% autres
ROLE_POOL = (
    ["Infirmier"] * 40 +
    ["Aide-soignant"] * 25 +
    ["Médecin"] * 20 +
    ["Cadre de santé"] * 10 +
    ["Sage-femme"] * 3 +
    ["Interne"] * 2
)

staff_list = []
prenoms_pool = PRENOMS_M + PRENOMS_F
used_emails = set()

for i in range(80):
    prenom = prenoms_pool[i % len(prenoms_pool)]
    nom = NOMS[i % len(NOMS)]
    # Rend l'email unique si collision
    base_email = f"{prenom.lower().replace('é','e').replace('è','e').replace('ê','e').replace('ë','e')}.{nom.lower().replace('é','e').replace('è','e')}@al-amal.fr"
    email = base_email
    suffix = 1
    while email in used_emails:
        email = base_email.replace("@", f"{suffix}@")
        suffix += 1
    used_emails.add(email)

    is_active = random.random() < 0.90

    obj, created = Staff.objects.get_or_create(
        email=email,
        defaults=dict(
            first_name=prenom,
            last_name=nom,
            phone=f"06{random.randint(10000000, 99999999)}",
            is_active=is_active,
        ),
    )

    if created:
        new("Staff")
        # Rôle pondéré
        role_name = random.choice(ROLE_POOL)
        StaffRole.objects.get_or_create(staff=obj, role=roles[role_name])

    # Spécialités — assigne même aux soignants déjà existants qui n'en ont pas
    if not StaffSpecialty.objects.filter(staff=obj).exists():
        n_specs = random.randint(1, 2)
        for spec in random.sample(SPEC_LIST, n_specs):
            StaffSpecialty.objects.get_or_create(staff=obj, specialty=spec)

    # Certifications — assigne même aux soignants déjà existants qui n'en ont pas
    if not StaffCertification.objects.filter(staff=obj).exists():
        n_certs = random.randint(1, 3)
        for cert in random.sample(CERT_LIST, n_certs):
            _, cc = StaffCertification.objects.get_or_create(
                staff=obj, certification=cert,
                defaults=dict(
                    obtained_date=TODAY - timedelta(days=random.randint(365, 3 * 365)),
                    expiration_date=TODAY + timedelta(days=random.randint(365, 2 * 365)),
                ),
            )
            if cc: new("StaffCertification")

    staff_list.append(obj)

# Sous-listes utiles
cadres_medecins = [
    s for s in staff_list
    if StaffRole.objects.filter(staff=s, role__name__in=["Cadre de santé", "Médecin"]).exists()
]
if not cadres_medecins:
    cadres_medecins = staff_list[:5]

# ══════════════════════════════════════════════════════════
# 6. CONTRATS — un par soignant
# ══════════════════════════════════════════════════════════
CT_CDI  = contract_types["CDI"]
CT_CDD  = contract_types["CDD"]
CT_PART = contract_types["Temps partiel"]

for i, staff in enumerate(staff_list):
    if staff.contracts.exists():
        continue
    ct_choice = [CT_CDI, CT_CDI, CT_CDI, CT_CDD, CT_PART][i % 5]
    start = TODAY - timedelta(days=random.randint(365, 5 * 365))
    if ct_choice == CT_CDD:
        end = TODAY + timedelta(days=random.randint(90, 540))
    else:
        end = None
    workload = 100 if ct_choice in (CT_CDI, CT_CDD) else random.choice([50, 80])
    Contract.objects.create(
        staff=staff, contract_type=ct_choice,
        start_date=start, end_date=end, workload_percent=workload,
    )
    new("Contract")

# ══════════════════════════════════════════════════════════
# 7. SERVICES
# ══════════════════════════════════════════════════════════
SERVICES_DEF = [
    ("Urgences",        5, 30),
    ("Cardiologie",     4, 25),
    ("Pédiatrie",       3, 20),
    ("Gériatrie",       2, 40),
    ("Bloc opératoire", 5, 10),
]
services = {}
for idx, (name, crit, beds) in enumerate(SERVICES_DEF):
    manager = cadres_medecins[idx % len(cadres_medecins)]
    obj, created = Service.objects.get_or_create(
        name=name,
        defaults=dict(criticality_level=crit, bed_capacity=beds, manager=manager),
    )
    services[name] = obj
    if created: new("Service")

# ══════════════════════════════════════════════════════════
# 8. UNITÉS DE SOIN — 3 par service
# ══════════════════════════════════════════════════════════
UNITS_DEF = {
    "Urgences":        ["Salle de tri",         "Déchocage",              "SAUV"],
    "Cardiologie":     ["USC Cardio",            "Soins intensifs cardio", "Consultation cardio"],
    "Pédiatrie":       ["Pédiatrie générale",    "Néonatologie",           "Urgences pédiatriques"],
    "Gériatrie":       ["Court séjour",          "Long séjour",            "Hôpital de jour"],
    "Bloc opératoire": ["Salle 1",               "Salle 2",                "Réveil"],
}
care_units = {}           # "Salle de tri" → CareUnit
care_units_by_svc = {}    # "Urgences" → [CareUnit, ...]

for svc_name, unit_names in UNITS_DEF.items():
    care_units_by_svc[svc_name] = []
    for uname in unit_names:
        obj, created = CareUnit.objects.get_or_create(
            service=services[svc_name], name=uname,
        )
        care_units[uname] = obj
        care_units_by_svc[svc_name].append(obj)
        if created: new("CareUnit")

ALL_UNITS = list(care_units.values())

# ══════════════════════════════════════════════════════════
# 9. AFFECTATIONS STAFF → SERVICES
# ══════════════════════════════════════════════════════════
svc_list = list(services.values())
start_past = TODAY - timedelta(days=180)

for staff in staff_list:
    if staff.service_assignments.exists():
        continue
    # Service principal
    primary = random.choice(svc_list)
    StaffServiceAssignment.objects.get_or_create(
        staff=staff, service=primary, start_date=start_past,
    )
    new("StaffServiceAssignment")
    # Second service (50 % des cas)
    if random.random() < 0.50:
        others = [s for s in svc_list if s != primary]
        second = random.choice(others)
        second_start = start_past - timedelta(days=random.randint(1, 30))
        _, created2 = StaffServiceAssignment.objects.get_or_create(
            staff=staff, service=second, start_date=second_start,
        )
        if created2: new("StaffServiceAssignment")

# ══════════════════════════════════════════════════════════
# 10. TYPES DE SHIFT
# ══════════════════════════════════════════════════════════
SHIFT_TYPES_DEF = [
    ("Matin",      8,  True),
    ("Après-midi", 8,  True),
    ("Nuit",       10, True),
    ("Garde 12h",  12, True),
]
shift_types = {}
for name, dur, rest in SHIFT_TYPES_DEF:
    obj, created = ShiftType.objects.get_or_create(
        name=name,
        defaults=dict(duration_hours=dur, requires_rest_after=rest),
    )
    shift_types[name] = obj
    if created: new("ShiftType")

# Horaires (start_h, start_m, end_h, end_m, end_day_offset)
SHIFT_SCHEDULE = {
    "Matin":      (7,  0, 15, 0, 0),
    "Après-midi": (15, 0, 23, 0, 0),
    "Nuit":       (23, 0,  9, 0, 1),
    "Garde 12h":  (8,  0, 20, 0, 0),
}

# ══════════════════════════════════════════════════════════
# 11. SHIFTS — 30 prochains jours (matin/après-midi/nuit)
# ══════════════════════════════════════════════════════════
HIGH_CRIT_SVCS = {"Urgences", "Bloc opératoire"}
DAILY_TYPES = ["Matin", "Après-midi", "Nuit"]  # Garde 12h exclue des shifts auto

shifts_created = 0
for day_offset in range(30):
    d = TODAY + timedelta(days=day_offset)
    for svc_name, units in care_units_by_svc.items():
        is_high = svc_name in HIGH_CRIT_SVCS
        min_s = 3 if is_high else 2
        max_s = 5 if is_high else 4
        for cu in units:
            for stype_name in DAILY_TYPES:
                stype = shift_types[stype_name]
                sh, sm, eh, em, eday = SHIFT_SCHEDULE[stype_name]
                start_dt = timezone.make_aware(
                    datetime(d.year, d.month, d.day, sh, sm)
                )
                end_day = d + timedelta(days=eday)
                end_dt = timezone.make_aware(
                    datetime(end_day.year, end_day.month, end_day.day, eh, em)
                )
                _, created = Shift.objects.get_or_create(
                    care_unit=cu,
                    shift_type=stype,
                    start_datetime=start_dt,
                    defaults=dict(
                        end_datetime=end_dt,
                        min_staff=min_s,
                        max_staff=max_s,
                    ),
                )
                if created:
                    shifts_created += 1
new("Shift", shifts_created)

# ══════════════════════════════════════════════════════════
# 12. TYPES D'ABSENCE
# ══════════════════════════════════════════════════════════
ABSENCE_TYPES_DEF = [
    ("Congé annuel",        True),
    ("Maladie",             True),
    ("Formation",           False),
    ("Congé maternité",     True),
    ("Accident de travail", True),
    ("Congé sans solde",    False),
    ("Délégation syndicale",False),
]
absence_types = {}
for name, impacts in ABSENCE_TYPES_DEF:
    obj, created = AbsenceType.objects.get_or_create(
        name=name, defaults=dict(impacts_quota=impacts),
    )
    absence_types[name] = obj
    if created: new("AbsenceType")

AT_LIST = list(absence_types.values())

# ══════════════════════════════════════════════════════════
# 13. ABSENCES — 20 sur les 30 prochains jours
# ══════════════════════════════════════════════════════════
absence_staff_pool = random.sample(staff_list, min(20, len(staff_list)))

for i, staff in enumerate(absence_staff_pool):
    if staff.absences.exists():
        continue
    at = AT_LIST[i % len(AT_LIST)]
    offset_start = random.randint(0, 25)
    duration = random.randint(1, 14)
    abs_start = TODAY + timedelta(days=offset_start)
    abs_end = abs_start + timedelta(days=duration)
    _, created = Absence.objects.get_or_create(
        staff=staff, absence_type=at, start_date=abs_start,
        defaults=dict(
            expected_end_date=abs_end,
            is_planned=random.choice([True, True, False]),
        ),
    )
    if created: new("Absence")

# ══════════════════════════════════════════════════════════
# 14. PRÉFÉRENCES — 15 variées
# ══════════════════════════════════════════════════════════
PREFS_DEF = [
    # (description, type, is_hard)
    ("Pas de gardes de nuit",                        "contrainte", True),
    ("Pas de travail le week-end",                   "contrainte", True),
    ("Préfère les shifts du matin",                  "preference", False),
    ("Contrainte transport le lundi matin",          "contrainte", True),
    ("Pas plus de 3 nuits consécutives",             "contrainte", True),
    ("Disponible uniquement en journée",             "contrainte", True),
    ("Préfère les gardes de 12h",                    "preference", False),
    ("Évite les shifts du soir",                     "preference", False),
    ("Pas de travail le mercredi (enfants)",         "preference", False),
    ("Préfère être affecté aux Urgences",            "preference", False),
    ("Disponible pour les gardes supplémentaires",   "preference", False),
    ("Pas de double garde dans la semaine",          "preference", False),
    ("Préfère travailler avec l'équipe A",           "preference", False),
    ("Limite les déplacements entre services",       "preference", False),
    ("Congés imposés en août",                       "contrainte", False),
]

pref_staff_pool = random.sample(staff_list, min(15, len(staff_list)))

for i, (desc, ptype, hard) in enumerate(PREFS_DEF):
    staff = pref_staff_pool[i % len(pref_staff_pool)]
    _, created = Preference.objects.get_or_create(
        staff=staff, description=desc,
        defaults=dict(
            type=ptype,
            is_hard_constraint=hard,
            start_date=TODAY,
        ),
    )
    if created: new("Preference")

# ══════════════════════════════════════════════════════════
# 15. RÈGLES
# ══════════════════════════════════════════════════════════
RULES_DEF = [
    ("Heures max par semaine",      "max_hours",              Decimal("35"), "hours",
     "Maximum 35h de travail par semaine réglementaire"),
    ("Repos minimum entre shifts",  "rest_time",              Decimal("11"), "hours",
     "11h de repos minimum entre deux prises de poste"),
    ("Nuits consécutives maximum",  "max_consecutive_nights", Decimal("3"),  "days",
     "Maximum 3 nuits consécutives autorisées"),
    ("Week-ends max par mois",      "max_weekends_per_month", Decimal("2"),  "days",
     "Maximum 2 week-ends travaillés par mois"),
]
for name, rtype, value, unit, desc in RULES_DEF:
    _, created = Rule.objects.get_or_create(
        name=name,
        defaults=dict(
            rule_type=rtype, value=value, unit=unit,
            description=desc, valid_from=TODAY,
        ),
    )
    if created: new("Rule")

# ══════════════════════════════════════════════════════════
# 16. PATIENT LOAD — 14 derniers jours, par unité
# ══════════════════════════════════════════════════════════
for day_offset in range(1, 15):
    d = TODAY - timedelta(days=day_offset)
    for cu in ALL_UNITS:
        count = random.randint(5, 35)
        rate = round(random.uniform(0.40, 0.99), 2)
        _, created = PatientLoad.objects.get_or_create(
            care_unit=cu, date=d,
            defaults=dict(patient_count=count, occupancy_rate=rate),
        )
        if created: new("PatientLoad")

# ══════════════════════════════════════════════════════════
# RÉSUMÉ
# ══════════════════════════════════════════════════════════
print()
print("=" * 38)
print("        SEED TERMINÉ")
print("=" * 38)
rows = [
    ("Rôles",              "Role",                Role.objects.count()),
    ("Spécialités",        "Specialty",           Specialty.objects.count()),
    ("Types de contrat",   "ContractType",        ContractType.objects.count()),
    ("Certifications",     "Certification",       Certification.objects.count()),
    ("Soignants",          "Staff",               Staff.objects.count()),
    ("Contrats",           "Contract",            C["Contract"]),
    ("Spéc. assignées",    "-spec",               StaffSpecialty.objects.count()),
    ("Certif. assignées",  "StaffCertification",  StaffCertification.objects.count()),
    ("Services",           "Service",             Service.objects.count()),
    ("Unités de soin",     "CareUnit",            CareUnit.objects.count()),
    ("Affectations svc",   "StaffServiceAssignment", C["StaffServiceAssignment"]),
    ("Types de shift",     "ShiftType",           ShiftType.objects.count()),
    ("Shifts créés",       "Shift",               C["Shift"]),
    ("Types d'absence",    "AbsenceType",         AbsenceType.objects.count()),
    ("Absences",           "Absence",             C["Absence"]),
    ("Préférences",        "Preference",          C["Preference"]),
    ("Règles",             "Rule",                Rule.objects.count()),
    ("Charge patients",    "PatientLoad",         C["PatientLoad"]),
]
for label, _, count in rows:
    marker = " (nouveau)" if C.get(_, 0) > 0 else ""
    print(f"  {label:<22} : {count}{marker}")
print("=" * 38)
print()
