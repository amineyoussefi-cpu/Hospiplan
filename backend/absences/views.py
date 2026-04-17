from django.shortcuts import render

# Create your views here.
from rest_framework import viewsets, filters
from rest_framework.decorators import action
from rest_framework.response import Response
from django.utils import timezone
from .models import AbsenceType, Absence
from .serializers import AbsenceTypeSerializer, AbsenceSerializer


class AbsenceTypeViewSet(viewsets.ModelViewSet):
    queryset = AbsenceType.objects.all()
    serializer_class = AbsenceTypeSerializer


class AbsenceViewSet(viewsets.ModelViewSet):
    queryset = Absence.objects.all().select_related('staff', 'absence_type')
    serializer_class = AbsenceSerializer
    filter_backends = [filters.SearchFilter]
    search_fields = ['staff__first_name', 'staff__last_name', 'absence_type__name']

    # GET /api/absences/absences/ongoing/
    @action(detail=False, methods=['get'])
    def ongoing(self, request):
        today = timezone.now().date()
        ongoing = Absence.objects.filter(
            start_date__lte=today,
            actual_end_date__isnull=True,
            expected_end_date__gte=today
        ).select_related('staff', 'absence_type')
        serializer = AbsenceSerializer(ongoing, many=True)
        return Response(serializer.data)

    # GET /api/absences/absences/unplanned/
    @action(detail=False, methods=['get'])
    def unplanned(self, request):
        unplanned = Absence.objects.filter(
            is_planned=False
        ).select_related('staff', 'absence_type')
        serializer = AbsenceSerializer(unplanned, many=True)
        return Response(serializer.data)

    # GET /api/absences/absences/by_staff/?staff_id=X
    @action(detail=False, methods=['get'])
    def by_staff(self, request):
        staff_id = request.query_params.get('staff_id')
        if not staff_id:
            return Response({'error': 'staff_id est requis'}, status=400)
        absences = Absence.objects.filter(
            staff_id=staff_id
        ).select_related('absence_type')
        serializer = AbsenceSerializer(absences, many=True)
        return Response(serializer.data)