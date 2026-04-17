from rest_framework import serializers
from staff.models import Staff
from .models import Service, CareUnit, ServiceStatus, StaffServiceAssignment, StaffLoan


class CareUnitSerializer(serializers.ModelSerializer):
    class Meta:
        model = CareUnit
        fields = '__all__'


class ServiceStatusSerializer(serializers.ModelSerializer):
    class Meta:
        model = ServiceStatus
        fields = '__all__'


class StaffServiceAssignmentSerializer(serializers.ModelSerializer):
    staff_name = serializers.CharField(
        source='staff.__str__', read_only=True
    )
    service_name = serializers.CharField(
        source='service.name', read_only=True
    )

    class Meta:
        model = StaffServiceAssignment
        fields = '__all__'


class StaffLoanSerializer(serializers.ModelSerializer):
    staff_name = serializers.CharField(
        source='staff.__str__', read_only=True
    )
    from_service_name = serializers.CharField(
        source='from_service.name', read_only=True
    )
    to_service_name = serializers.CharField(
        source='to_service.name', read_only=True
    )

    class Meta:
        model = StaffLoan
        fields = '__all__'


# Serializer léger — pour les listes
class ServiceListSerializer(serializers.ModelSerializer):
    manager_name = serializers.CharField(
        source='manager.__str__', read_only=True
    )

    class Meta:
        model = Service
        fields = ['id', 'name', 'manager', 'manager_name', 'bed_capacity', 'criticality_level']


# Serializer complet — pour le détail d'un service
class ServiceDetailSerializer(serializers.ModelSerializer):
    manager_name = serializers.CharField(
        source='manager.__str__', read_only=True
    )
    care_units = CareUnitSerializer(many=True, read_only=True)
    statuses = ServiceStatusSerializer(many=True, read_only=True)
    staff_assignments = StaffServiceAssignmentSerializer(many=True, read_only=True)

    class Meta:
        model = Service
        fields = '__all__'