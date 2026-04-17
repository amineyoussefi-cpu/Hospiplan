from django.db import models

# Create your models here.
from staff.models import Staff, Certification
from services.models import CareUnit


class ShiftType(models.Model):
    name = models.CharField(max_length=50)
    duration_hours = models.IntegerField()
    requires_rest_after = models.BooleanField(default=True)

    def __str__(self):
        return self.name


class Shift(models.Model):
    care_unit = models.ForeignKey(
        CareUnit,
        on_delete=models.CASCADE,
        related_name='shifts'
    )
    shift_type = models.ForeignKey(
        ShiftType,
        on_delete=models.PROTECT,
        related_name='shifts'
    )
    start_datetime = models.DateTimeField()
    end_datetime = models.DateTimeField()
    min_staff = models.IntegerField(default=1)
    max_staff = models.IntegerField(null=True, blank=True)
    required_certifications = models.ManyToManyField(
        Certification,
        through='ShiftRequiredCertification',
        related_name='shifts'
    )

    def __str__(self):
        return f"{self.shift_type.name} — {self.care_unit.name} ({self.start_datetime.date()})"


class ShiftRequiredCertification(models.Model):
    shift = models.ForeignKey(
        Shift,
        on_delete=models.CASCADE,
        related_name='certification_requirements'
    )
    certification = models.ForeignKey(
        Certification,
        on_delete=models.CASCADE
    )

    class Meta:
        unique_together = ('shift', 'certification')


class ShiftAssignment(models.Model):
    shift = models.ForeignKey(
        Shift,
        on_delete=models.CASCADE,
        related_name='assignments'
    )
    staff = models.ForeignKey(
        Staff,
        on_delete=models.CASCADE,
        related_name='shift_assignments'
    )
    assigned_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        # Un staff ne peut pas être assigné deux fois au même shift
        unique_together = ('shift', 'staff')

    def __str__(self):
        return f"{self.staff} → {self.shift}"