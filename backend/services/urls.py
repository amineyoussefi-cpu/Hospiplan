from rest_framework.routers import DefaultRouter
from .views import (
    ServiceViewSet, CareUnitViewSet, ServiceStatusViewSet,
    StaffServiceAssignmentViewSet, StaffLoanViewSet
)

router = DefaultRouter()
router.register(r'services', ServiceViewSet)
router.register(r'care-units', CareUnitViewSet)
router.register(r'statuses', ServiceStatusViewSet)
router.register(r'assignments', StaffServiceAssignmentViewSet)
router.register(r'loans', StaffLoanViewSet)

urlpatterns = router.urls