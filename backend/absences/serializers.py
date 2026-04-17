from rest_framework import serializers
from .models import AbsenceType, Absence


class AbsenceTypeSerializer(serializers.ModelSerializer):
    class Meta:
        model = AbsenceType
        fields = '__all__'


class AbsenceSerializer(serializers.ModelSerializer):
    staff_name = serializers.CharField(source='staff.__str__', read_only=True)
    absence_type_name = serializers.CharField(source='absence_type.name', read_only=True)
    is_ongoing = serializers.BooleanField(read_only=True)

    class Meta:
        model = Absence
        fields = '__all__'