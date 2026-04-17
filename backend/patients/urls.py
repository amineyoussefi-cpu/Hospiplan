from rest_framework.routers import DefaultRouter
from .views import PatientLoadViewSet

router = DefaultRouter()
router.register(r'patient-loads', PatientLoadViewSet)

urlpatterns = router.urls