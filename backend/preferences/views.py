from django.shortcuts import render
from django.db import models
# Create your views here.
from rest_framework import viewsets, filters
from rest_framework.decorators import action
from rest_framework.response import Response
from django.utils import timezone
from .models import Preference, Rule
from .serializers import PreferenceSerializer, RuleSerializer


class PreferenceViewSet(viewsets.ModelViewSet):
    queryset = Preference.objects.all().select_related('staff')
    serializer_class = PreferenceSerializer
    filter_backends = [filters.SearchFilter]
    search_fields = ['staff__first_name', 'staff__last_name', 'description']

    # GET /api/preferences/preferences/hard_constraints/
    @action(detail=False, methods=['get'])
    def hard_constraints(self, request):
        constraints = Preference.objects.filter(
            is_hard_constraint=True
        ).select_related('staff')
        serializer = PreferenceSerializer(constraints, many=True)
        return Response(serializer.data)

    # GET /api/preferences/preferences/by_staff/?staff_id=X
    @action(detail=False, methods=['get'])
    def by_staff(self, request):
        staff_id = request.query_params.get('staff_id')
        if not staff_id:
            return Response({'error': 'staff_id est requis'}, status=400)
        prefs = Preference.objects.filter(staff_id=staff_id)
        serializer = PreferenceSerializer(prefs, many=True)
        return Response(serializer.data)


class RuleViewSet(viewsets.ModelViewSet):
    queryset = Rule.objects.all()
    serializer_class = RuleSerializer
    filter_backends = [filters.SearchFilter]
    search_fields = ['name', 'rule_type']

    # GET /api/preferences/rules/active/
    @action(detail=False, methods=['get'])
    def active(self, request):
        today = timezone.now().date()
        active_rules = Rule.objects.filter(
            valid_from__lte=today
        ).filter(
            models.Q(valid_to__isnull=True) | models.Q(valid_to__gte=today)
        )
        serializer = RuleSerializer(active_rules, many=True)
        return Response(serializer.data)