from django.contrib import admin
from .models import ShiftType, Shift, ShiftRequiredCertification, ShiftAssignment

admin.site.register(ShiftType)
admin.site.register(Shift)
admin.site.register(ShiftRequiredCertification)
admin.site.register(ShiftAssignment)
