# Create your models here.
from django.db import models
from staff.models import Staff


class Service(models.Model):
    name = models.CharField(max_length=100)
    manager = models.ForeignKey(
        Staff,
        null=True, blank=True,
        on_delete=models.SET_NULL,
        related_name='managed_services'
    )
    bed_capacity = models.IntegerField()
    criticality_level = models.IntegerField(default=1)

    def __str__(self):
        return self.name


class CareUnit(models.Model):
    service = models.ForeignKey(
        Service,
        on_delete=models.CASCADE,
        related_name='care_units'
    )
    name = models.CharField(max_length=100)

    def __str__(self):
        return f"{self.name} ({self.service.name})"


class ServiceStatus(models.Model):
    class Status(models.TextChoices):
        OPEN = 'ouvert', 'Ouvert'
        CLOSED = 'ferme', 'Fermé'
        UNDERSTAFFED = 'sous-effectif', 'Sous-effectif'

    service = models.ForeignKey(
        Service,
        on_delete=models.CASCADE,
        related_name='statuses'
    )
    status = models.CharField(
        max_length=50,
        choices=Status.choices,
        null=True, blank=True
    )
    start_date = models.DateField()
    end_date = models.DateField(null=True, blank=True)

    def __str__(self):
        return f"{self.service.name} — {self.status}"


class StaffServiceAssignment(models.Model):
    staff = models.ForeignKey(
        Staff,
        on_delete=models.CASCADE,
        related_name='service_assignments'
    )
    service = models.ForeignKey(
        Service,
        on_delete=models.CASCADE,
        related_name='staff_assignments'
    )
    start_date = models.DateField()
    end_date = models.DateField(null=True, blank=True)

    class Meta:
        # Un staff ne peut pas être assigné deux fois au même service
        # sur la même période — à valider aussi en serializer
        unique_together = ('staff', 'service', 'start_date')

    def __str__(self):
        return f"{self.staff} → {self.service}"


class StaffLoan(models.Model):
    staff = models.ForeignKey(
        Staff,
        on_delete=models.CASCADE,
        related_name='loans'
    )
    from_service = models.ForeignKey(
        Service,
        on_delete=models.CASCADE,
        related_name='loans_out'
    )
    to_service = models.ForeignKey(
        Service,
        on_delete=models.CASCADE,
        related_name='loans_in'
    )
    start_date = models.DateField()
    end_date = models.DateField()

    def __str__(self):
        return f"{self.staff} : {self.from_service} → {self.to_service}"