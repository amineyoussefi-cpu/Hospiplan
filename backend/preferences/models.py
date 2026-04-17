from django.db import models

# Create your models here.
from django.db import models
from staff.models import Staff


class Preference(models.Model):
    class PreferenceType(models.TextChoices):
        PREFERENCE = 'preference', 'Préférence'
        CONSTRAINT = 'contrainte', 'Contrainte'

    staff = models.ForeignKey(
        Staff,
        on_delete=models.CASCADE,
        related_name='preferences'
    )
    type = models.CharField(
        max_length=50,
        choices=PreferenceType.choices,
        null=True, blank=True
    )
    description = models.TextField(null=True, blank=True)
    is_hard_constraint = models.BooleanField(default=False)
    start_date = models.DateField()
    end_date = models.DateField(null=True, blank=True)

    def __str__(self):
        return f"{self.staff} — {self.type}"


class Rule(models.Model):
    name = models.CharField(max_length=100)
    description = models.TextField(null=True, blank=True)
    rule_type = models.CharField(max_length=50, null=True, blank=True)  # max_hours, rest_time...
    value = models.DecimalField(max_digits=10, decimal_places=2)
    unit = models.CharField(max_length=20, null=True, blank=True)       # hours, days...
    valid_from = models.DateField()
    valid_to = models.DateField(null=True, blank=True)

    def __str__(self):
        return self.name

    @property
    def is_active(self):
        from django.utils import timezone
        today = timezone.now().date()
        if self.valid_to:
            return self.valid_from <= today <= self.valid_to
        return self.valid_from <= today