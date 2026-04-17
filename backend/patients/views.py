from django.shortcuts import render

# Create your views here.
from rest_framework import viewsets, filters
from rest_framework.decorators import action
from rest_framework.response import Response
from django.utils import timezone
from .models import PatientLoad
from .serializers import PatientLoadSerializer


class PatientLoadViewSet(viewsets.ModelViewSet):
    queryset = PatientLoad.objects.all().select_related(
        'care_unit', 'care_unit__service'
    )
    serializer_class = PatientLoadSerializer
    filter_backends = [filters.SearchFilter]
    search_fields = ['care_unit__name', 'care_unit__service__name']

    # GET /api/patients/patient-loads/today/
    @action(detail=False, methods=['get'])
    def today(self, request):
        today = timezone.now().date()
        loads = PatientLoad.objects.filter(
            date=today
        ).select_related('care_unit', 'care_unit__service')
        serializer = PatientLoadSerializer(loads, many=True)
        return Response(serializer.data)

    # GET /api/patients/patient-loads/high_occupancy/
    @action(detail=False, methods=['get'])
    def high_occupancy(self, request):
        # Retourne les unités avec un taux d'occupation > 90%
        high = PatientLoad.objects.filter(
            occupancy_rate__gte=0.9
        ).select_related('care_unit', 'care_unit__service')
        serializer = PatientLoadSerializer(high, many=True)
        return Response(serializer.data)

    # GET /api/patients/patient-loads/by_care_unit/?care_unit_id=X
    @action(detail=False, methods=['get'])
    def by_care_unit(self, request):
        care_unit_id = request.query_params.get('care_unit_id')
        if not care_unit_id:
            return Response({'error': 'care_unit_id est requis'}, status=400)
        loads = PatientLoad.objects.filter(
            care_unit_id=care_unit_id
        ).order_by('-date')
        serializer = PatientLoadSerializer(loads, many=True)
        return Response(serializer.data)