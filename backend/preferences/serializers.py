from rest_framework import serializers
from .models import Preference, Rule


class PreferenceSerializer(serializers.ModelSerializer):
    staff_name = serializers.CharField(source='staff.__str__', read_only=True)
    is_active = serializers.SerializerMethodField()

    class Meta:
        model = Preference
        fields = '__all__'

    def get_is_active(self, obj):
        from django.utils import timezone
        today = timezone.now().date()
        if obj.end_date:
            return obj.start_date <= today <= obj.end_date
        return obj.start_date <= today


class RuleSerializer(serializers.ModelSerializer):
    is_active = serializers.BooleanField(read_only=True)

    class Meta:
        model = Rule
        fields = '__all__'