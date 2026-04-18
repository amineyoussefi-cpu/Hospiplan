from django.contrib import admin
from .models import (
    Role, Specialty, ContractType, Certification, CertificationDependency,
    Staff, StaffRole, StaffSpecialty, Contract, StaffCertification,
)

admin.site.register(Role)
admin.site.register(Specialty)
admin.site.register(ContractType)
admin.site.register(Certification)
admin.site.register(CertificationDependency)
admin.site.register(Staff)
admin.site.register(StaffRole)
admin.site.register(StaffSpecialty)
admin.site.register(Contract)
admin.site.register(StaffCertification)
