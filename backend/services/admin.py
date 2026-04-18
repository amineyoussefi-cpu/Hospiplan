from django.contrib import admin
from .models import Service, CareUnit, ServiceStatus, StaffServiceAssignment, StaffLoan

admin.site.register(Service)
admin.site.register(CareUnit)
admin.site.register(ServiceStatus)
admin.site.register(StaffServiceAssignment)
admin.site.register(StaffLoan)
