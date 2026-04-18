from rest_framework import serializers
from .models import (
    Role, Specialty, ContractType, Certification,
    Staff, Contract, StaffCertification, StaffRole, StaffSpecialty,
)


class RoleSerializer(serializers.ModelSerializer):
    class Meta:
        model = Role
        fields = '__all__'


class SpecialtySerializer(serializers.ModelSerializer):
    class Meta:
        model = Specialty
        fields = '__all__'


class ContractTypeSerializer(serializers.ModelSerializer):
    class Meta:
        model = ContractType
        fields = '__all__'


class CertificationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Certification
        fields = ['id', 'name']


class ContractSerializer(serializers.ModelSerializer):
    # Affiche le nom du type de contrat en lecture
    contract_type_name = serializers.CharField(
        source='contract_type.name', read_only=True
    )

    class Meta:
        model = Contract
        fields = '__all__'


class StaffCertificationSerializer(serializers.ModelSerializer):
    certification_name = serializers.CharField(
        source='certification.name', read_only=True
    )

    class Meta:
        model = StaffCertification
        fields = '__all__'


class StaffRoleSerializer(serializers.ModelSerializer):
    class Meta:
        model = StaffRole
        fields = '__all__'


class StaffSpecialtySerializer(serializers.ModelSerializer):
    class Meta:
        model = StaffSpecialty
        fields = '__all__'


# Serializer léger — pour les listes
class StaffListSerializer(serializers.ModelSerializer):
    roles = RoleSerializer(many=True, read_only=True)

    class Meta:
        model = Staff
        fields = ['id', 'first_name', 'last_name', 'email', 'is_active', 'roles']


# Serializer complet — pour le détail d'un staff
class StaffDetailSerializer(serializers.ModelSerializer):
    roles = RoleSerializer(many=True, read_only=True)
    specialties = SpecialtySerializer(many=True, read_only=True)
    contracts = ContractSerializer(many=True, read_only=True)
    certifications = StaffCertificationSerializer(many=True, read_only=True)

    class Meta:
        model = Staff
        fields = '__all__'