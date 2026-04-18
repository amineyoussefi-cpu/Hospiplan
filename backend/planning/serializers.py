from rest_framework import serializers
from staff.serializers import StaffListSerializer, CertificationSerializer
from services.serializers import CareUnitSerializer
from services.models import CareUnit
from .models import ShiftType, Shift, ShiftRequiredCertification, ShiftAssignment


class ShiftTypeSerializer(serializers.ModelSerializer):
    class Meta:
        model = ShiftType
        fields = '__all__'


class ShiftRequiredCertificationSerializer(serializers.ModelSerializer):
    certification_name = serializers.CharField(
        source='certification.name', read_only=True
    )

    class Meta:
        model = ShiftRequiredCertification
        fields = '__all__'


class ShiftAssignmentSerializer(serializers.ModelSerializer):
    staff_name = serializers.CharField(source='staff.__str__', read_only=True)
    shift_type_name = serializers.CharField(
        source='shift.shift_type.name', read_only=True
    )
    care_unit_name = serializers.CharField(
        source='shift.care_unit.name', read_only=True
    )
    shift_start = serializers.DateTimeField(
        source='shift.start_datetime', read_only=True
    )
    shift_end = serializers.DateTimeField(
        source='shift.end_datetime', read_only=True
    )

    class Meta:
        model = ShiftAssignment
        fields = '__all__'


# Serializer léger — pour les listes
class ShiftListSerializer(serializers.ModelSerializer):
    shift_type_name = serializers.CharField(
        source='shift_type.name', read_only=True
    )
    care_unit_name = serializers.CharField(
        source='care_unit.name', read_only=True
    )
    assigned_count = serializers.SerializerMethodField()

    class Meta:
        model = Shift
        fields = [
            'id', 'shift_type_name', 'care_unit_name',
            'start_datetime', 'end_datetime',
            'min_staff', 'max_staff', 'assigned_count'
        ]

    def get_assigned_count(self, obj):
        return obj.assignments.count()


# Serializer complet — pour le détail d'un shift
class ShiftDetailSerializer(serializers.ModelSerializer):
    shift_type = ShiftTypeSerializer(read_only=True)
    shift_type_id = serializers.PrimaryKeyRelatedField(
        queryset=ShiftType.objects.all(), source='shift_type', write_only=True
    )
    care_unit = CareUnitSerializer(read_only=True)
    care_unit_id = serializers.PrimaryKeyRelatedField(
        queryset=CareUnit.objects.all(), source='care_unit', write_only=True
    )
    certification_requirements = ShiftRequiredCertificationSerializer(
        many=True, read_only=True
    )
    assignments = ShiftAssignmentSerializer(many=True, read_only=True)
    is_understaffed = serializers.SerializerMethodField()

    class Meta:
        model = Shift
        fields = '__all__'

    def get_is_understaffed(self, obj):
        return obj.assignments.count() < obj.min_staff