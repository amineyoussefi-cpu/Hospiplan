from rest_framework.routers import DefaultRouter
from .views import AbsenceTypeViewSet, AbsenceViewSet

router = DefaultRouter()
router.register(r'absence-types', AbsenceTypeViewSet)
router.register(r'absences', AbsenceViewSet)

urlpatterns = router.urls