from django.shortcuts import render

# Create your views here.
from rest_framework.views import APIView
from rest_framework import viewsets, filters
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework import status
from django.utils import timezone
from .models import ShiftType, Shift, ShiftAssignment
from .serializers import (
    ShiftTypeSerializer, ShiftListSerializer,
    ShiftDetailSerializer, ShiftAssignmentSerializer
)
from .generator import generate_planning
from datetime import date


class ShiftTypeViewSet(viewsets.ModelViewSet):
    queryset = ShiftType.objects.all()
    serializer_class = ShiftTypeSerializer


class ShiftViewSet(viewsets.ModelViewSet):
    queryset = Shift.objects.all().select_related(
        'shift_type', 'care_unit'
    ).prefetch_related('assignments', 'certification_requirements')
    filter_backends = [filters.SearchFilter]
    search_fields = ['care_unit__name', 'shift_type__name']

    def get_serializer_class(self):
        if self.action == 'list':
            return ShiftListSerializer
        return ShiftDetailSerializer

    # GET /api/planning/shifts/today/
    @action(detail=False, methods=['get'])
    def today(self, request):
        today = timezone.now().date()
        shifts = Shift.objects.filter(start_datetime__date=today)
        serializer = ShiftListSerializer(shifts, many=True)
        return Response(serializer.data)

    # GET /api/planning/shifts/understaffed/
    @action(detail=False, methods=['get'])
    def understaffed(self, request):
        all_shifts = Shift.objects.prefetch_related('assignments')
        result = [s for s in all_shifts if s.assignments.count() < s.min_staff]
        serializer = ShiftListSerializer(result, many=True)
        return Response(serializer.data)

    # POST /api/planning/shifts/{id}/assign/
    @action(detail=True, methods=['post'])
    def assign(self, request, pk=None):
        shift = self.get_object()
        staff_id = request.data.get('staff_id')

        if not staff_id:
            return Response(
                {'error': 'staff_id est requis'},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Vérifie que le shift n'est pas complet
        if shift.max_staff and shift.assignments.count() >= shift.max_staff:
            return Response(
                {'error': 'Ce shift a atteint son nombre maximum de staff'},
                status=status.HTTP_400_BAD_REQUEST
            )

        assignment, created = ShiftAssignment.objects.get_or_create(
            shift=shift, staff_id=staff_id
        )

        if not created:
            return Response(
                {'error': 'Ce staff est déjà assigné à ce shift'},
                status=status.HTTP_400_BAD_REQUEST
            )

        serializer = ShiftAssignmentSerializer(assignment)
        return Response(serializer.data, status=status.HTTP_201_CREATED)

    # DELETE /api/planning/shifts/{id}/unassign/
    @action(detail=True, methods=['delete'])
    def unassign(self, request, pk=None):
        shift = self.get_object()
        staff_id = request.data.get('staff_id')

        deleted, _ = ShiftAssignment.objects.filter(
            shift=shift, staff_id=staff_id
        ).delete()

        if not deleted:
            return Response(
                {'error': 'Assignation introuvable'},
                status=status.HTTP_404_NOT_FOUND
            )

        return Response(status=status.HTTP_204_NO_CONTENT)


class ShiftAssignmentViewSet(viewsets.ModelViewSet):
    queryset = ShiftAssignment.objects.all().select_related('shift', 'staff')
    serializer_class = ShiftAssignmentSerializer
    filter_backends = [filters.SearchFilter]
    search_fields = ['staff__first_name', 'staff__last_name']
    
    

class GeneratePlanningView(APIView):
    """
    POST /api/planning/generate/
    Body :
    {
        "start_date": "2026-04-21",
        "end_date":   "2026-04-27",
        "service_ids": [1, 2]   ← optionnel
    }
    """
    def post(self, request):
        start_str = request.data.get('start_date')
        end_str = request.data.get('end_date')
        service_ids = request.data.get('service_ids', None)

        if not start_str or not end_str:
            return Response(
                {'error': 'start_date et end_date sont requis'},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            start_date = date.fromisoformat(start_str)
            end_date = date.fromisoformat(end_str)
        except ValueError:
            return Response(
                {'error': 'Format de date invalide. Utilisez YYYY-MM-DD'},
                status=status.HTTP_400_BAD_REQUEST
            )

        if end_date < start_date:
            return Response(
                {'error': 'end_date doit être après start_date'},
                status=status.HTTP_400_BAD_REQUEST
            )

        assignments, score = generate_planning(start_date, end_date, service_ids)

        return Response({
            'message': f"{len(assignments)} assignation(s) générée(s)",
            'score': score,
        }, status=status.HTTP_201_CREATED)