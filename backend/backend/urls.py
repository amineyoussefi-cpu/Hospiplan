"""
URL configuration for backend project.

The `urlpatterns` list routes URLs to views. For more information please see:
    https://docs.djangoproject.com/en/6.0/topics/http/urls/
Examples:
Function views
    1. Add an import:  from my_app import views
    2. Add a URL to urlpatterns:  path('', views.home, name='home')
Class-based views
    1. Add an import:  from other_app.views import Home
    2. Add a URL to urlpatterns:  path('', Home.as_view(), name='home')
Including another URLconf
    1. Import the include() function: from django.urls import include, path
    2. Add a URL to urlpatterns:  path('blog/', include('blog.urls'))
"""
from django.contrib import admin
from django.urls import path, include
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView

urlpatterns = [
    path('admin/', admin.site.urls),
    path('api/staff/', include('staff.urls')),
    path('api/services/', include('services.urls')),
    path('api/planning/', include('planning.urls')),
    path('api/absences/', include('absences.urls')),
    path('api/preferences/', include('preferences.urls')),
    path('api/patients/', include('patients.urls')),
    
    # Auth JWT
    path('api/token/', TokenObtainPairView.as_view()),         # obtenir le token
    path('api/token/refresh/', TokenRefreshView.as_view()),    # rafraîchir le token
]