from django.shortcuts import render

# Create your views here.
from rest_framework import viewsets, filters
from rest_framework.decorators import action
from rest_framework.response import Response
from .models import Role, Specialty, ContractType, Certification, Staff, StaffRole, StaffSpecialty
from .serializers import (
    RoleSerializer, SpecialtySerializer, ContractTypeSerializer,
    CertificationSerializer, StaffListSerializer, StaffDetailSerializer,
    StaffRoleSerializer, StaffSpecialtySerializer,
)


class RoleViewSet(viewsets.ModelViewSet):
    queryset = Role.objects.all()
    serializer_class = RoleSerializer


class SpecialtyViewSet(viewsets.ModelViewSet):
    queryset = Specialty.objects.all()
    serializer_class = SpecialtySerializer


class ContractTypeViewSet(viewsets.ModelViewSet):
    queryset = ContractType.objects.all()
    serializer_class = ContractTypeSerializer


class CertificationViewSet(viewsets.ModelViewSet):
    queryset = Certification.objects.all()
    serializer_class = CertificationSerializer


class StaffRoleViewSet(viewsets.ModelViewSet):
    queryset = StaffRole.objects.all()
    serializer_class = StaffRoleSerializer


class StaffSpecialtyViewSet(viewsets.ModelViewSet):
    queryset = StaffSpecialty.objects.all()
    serializer_class = StaffSpecialtySerializer


class StaffViewSet(viewsets.ModelViewSet):
    queryset = Staff.objects.all().prefetch_related('roles', 'specialties')
    filter_backends = [filters.SearchFilter]
    search_fields = ['first_name', 'last_name', 'email']

    # Serializer différent selon l'action
    def get_serializer_class(self):
        if self.action == 'list':
            return StaffListSerializer
        return StaffDetailSerializer

    # Route custom : /staff/{id}/contracts/
    @action(detail=True, methods=['get'])
    def contracts(self, request, pk=None):
        staff = self.get_object()
        contracts = staff.contracts.all()
        from .serializers import ContractSerializer
        serializer = ContractSerializer(contracts, many=True)
        return Response(serializer.data)

    # Route custom : /staff/active/
    @action(detail=False, methods=['get'])
    def active(self, request):
        active_staff = Staff.objects.filter(is_active=True)
        serializer = StaffListSerializer(active_staff, many=True)
        return Response(serializer.data)