from django.db import models

# Create your models here.

class Role(models.Model):
    name = models.CharField(max_length=100)

    def __str__(self):
        return self.name


class Specialty(models.Model):
    name = models.CharField(max_length=100)
    parent = models.ForeignKey(
        'self', null=True, blank=True,
        on_delete=models.SET_NULL,
        related_name='children'
    )

    def __str__(self):
        return self.name


class ContractType(models.Model):
    name = models.CharField(max_length=50)
    max_hours_per_week = models.IntegerField(null=True, blank=True)
    leave_days_per_year = models.IntegerField(null=True, blank=True)
    night_shift_allowed = models.BooleanField(default=True)

    def __str__(self):
        return self.name


class Certification(models.Model):
    name = models.CharField(max_length=150)
    dependencies = models.ManyToManyField(
        'self',
        through='CertificationDependency',
        symmetrical=False,
        related_name='required_by'
    )

    def __str__(self):
        return self.name


class CertificationDependency(models.Model):
    parent_cert = models.ForeignKey(
        Certification, on_delete=models.CASCADE, related_name='parent_deps'
    )
    required_cert = models.ForeignKey(
        Certification, on_delete=models.CASCADE, related_name='required_deps'
    )

    class Meta:
        unique_together = ('parent_cert', 'required_cert')


class Staff(models.Model):
    first_name = models.CharField(max_length=100)
    last_name = models.CharField(max_length=100)
    email = models.EmailField(max_length=255, unique=True)
    phone = models.CharField(max_length=20, null=True, blank=True)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    roles = models.ManyToManyField(Role, through='StaffRole', related_name='staff')
    specialties = models.ManyToManyField(Specialty, through='StaffSpecialty', related_name='staff')

    def __str__(self):
        return f"{self.first_name} {self.last_name}"


class StaffRole(models.Model):
    staff = models.ForeignKey(Staff, on_delete=models.CASCADE)
    role = models.ForeignKey(Role, on_delete=models.CASCADE)

    class Meta:
        unique_together = ('staff', 'role')


class StaffSpecialty(models.Model):
    staff = models.ForeignKey(Staff, on_delete=models.CASCADE)
    specialty = models.ForeignKey(Specialty, on_delete=models.CASCADE)

    class Meta:
        unique_together = ('staff', 'specialty')


class Contract(models.Model):
    staff = models.ForeignKey(Staff, on_delete=models.CASCADE, related_name='contracts')
    contract_type = models.ForeignKey(ContractType, on_delete=models.PROTECT)
    start_date = models.DateField()
    end_date = models.DateField(null=True, blank=True)
    workload_percent = models.IntegerField(default=100)


class StaffCertification(models.Model):
    staff = models.ForeignKey(Staff, on_delete=models.CASCADE, related_name='certifications')
    certification = models.ForeignKey(Certification, on_delete=models.CASCADE)
    obtained_date = models.DateField()
    expiration_date = models.DateField(null=True, blank=True)