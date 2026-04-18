from django.contrib import admin
from .models import Preference, Rule

admin.site.register(Preference)
admin.site.register(Rule)
