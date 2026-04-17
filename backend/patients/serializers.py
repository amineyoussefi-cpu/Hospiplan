from rest_framework import serializers
from .models import PatientLoad


class PatientLoadSerializer(serializers.ModelSerializer):
    care_unit_name = serializers.CharField(source='care_unit.name', read_only=True)
    service_name = serializers.CharField(
        source='care_unit.service.name', read_only=True
    )

    class Meta:
        model = PatientLoad
        fields = '__all__'