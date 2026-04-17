from django.db import models

# Create your models here.
from services.models import CareUnit


class PatientLoad(models.Model):
    care_unit = models.ForeignKey(
        CareUnit,
        on_delete=models.CASCADE,
        related_name='patient_loads'
    )
    date = models.DateField()
    patient_count = models.IntegerField()
    occupancy_rate = models.FloatField(null=True, blank=True)

    class Meta:
        # Une seule entrée par unité par jour
        unique_together = ('care_unit', 'date')

    def __str__(self):
        return f"{self.care_unit.name} — {self.date} ({self.patient_count} patients)"