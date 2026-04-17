from django.shortcuts import render

# Create your views here.
from rest_framework import viewsets, filters
from rest_framework.decorators import action
from rest_framework.response import Response
from .models import Service, CareUnit, ServiceStatus, StaffServiceAssignment, StaffLoan
from .serializers import (
    ServiceListSerializer, ServiceDetailSerializer,
    CareUnitSerializer, ServiceStatusSerializer,
    StaffServiceAssignmentSerializer, StaffLoanSerializer
)


class ServiceViewSet(viewsets.ModelViewSet):
    queryset = Service.objects.all().prefetch_related('care_units', 'statuses')
    filter_backends = [filters.SearchFilter]
    search_fields = ['name']

    def get_serializer_class(self):
        if self.action == 'list':
            return ServiceListSerializer
        return ServiceDetailSerializer

    # GET /api/services/{id}/staff/
    @action(detail=True, methods=['get'])
    def staff(self, request, pk=None):
        service = self.get_object()
        assignments = service.staff_assignments.filter(end_date__isnull=True)
        serializer = StaffServiceAssignmentSerializer(assignments, many=True)
        return Response(serializer.data)

    # GET /api/services/{id}/status_current/
    @action(detail=True, methods=['get'])
    def status_current(self, request, pk=None):
        service = self.get_object()
        current = service.statuses.filter(end_date__isnull=True).last()
        if not current:
            return Response({'status': None})
        serializer = ServiceStatusSerializer(current)
        return Response(serializer.data)

    # GET /api/services/critical/
    @action(detail=False, methods=['get'])
    def critical(self, request):
        critical_services = Service.objects.filter(criticality_level__gte=3)
        serializer = ServiceListSerializer(critical_services, many=True)
        return Response(serializer.data)


class CareUnitViewSet(viewsets.ModelViewSet):
    queryset = CareUnit.objects.all().select_related('service')
    serializer_class = CareUnitSerializer
    filter_backends = [filters.SearchFilter]
    search_fields = ['name', 'service__name']


class ServiceStatusViewSet(viewsets.ModelViewSet):
    queryset = ServiceStatus.objects.all().select_related('service')
    serializer_class = ServiceStatusSerializer


class StaffServiceAssignmentViewSet(viewsets.ModelViewSet):
    queryset = StaffServiceAssignment.objects.all().select_related('staff', 'service')
    serializer_class = StaffServiceAssignmentSerializer
    filter_backends = [filters.SearchFilter]
    search_fields = ['staff__first_name', 'staff__last_name', 'service__name']


class StaffLoanViewSet(viewsets.ModelViewSet):
    queryset = StaffLoan.objects.all().select_related('staff', 'from_service', 'to_service')
    serializer_class = StaffLoanSerializer