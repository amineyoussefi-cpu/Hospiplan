from django.db import models

# Create your models here.
from django.db import models
from staff.models import Staff


class AbsenceType(models.Model):
    name = models.CharField(max_length=50)
    impacts_quota = models.BooleanField(default=True)

    def __str__(self):
        return self.name


class Absence(models.Model):
    staff = models.ForeignKey(
        Staff,
        on_delete=models.CASCADE,
        related_name='absences'
    )
    absence_type = models.ForeignKey(
        AbsenceType,
        on_delete=models.PROTECT
    )
    start_date = models.DateField()
    expected_end_date = models.DateField()
    actual_end_date = models.DateField(null=True, blank=True)
    is_planned = models.BooleanField(default=True)

    def __str__(self):
        return f"{self.staff} — {self.absence_type.name} ({self.start_date})"

    @property
    def is_ongoing(self):
        from django.utils import timezone
        today = timezone.now().date()
        end = self.actual_end_date or self.expected_end_date
        return self.start_date <= today <= end