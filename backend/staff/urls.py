from rest_framework.routers import DefaultRouter
from .views import (
    RoleViewSet, SpecialtyViewSet, ContractTypeViewSet,
    CertificationViewSet, StaffViewSet,
    StaffRoleViewSet, StaffSpecialtyViewSet,
)

router = DefaultRouter()
router.register(r'roles', RoleViewSet)
router.register(r'specialties', SpecialtyViewSet)
router.register(r'contract-types', ContractTypeViewSet)
router.register(r'certifications', CertificationViewSet)
router.register(r'staff', StaffViewSet)
router.register(r'staff-roles', StaffRoleViewSet)
router.register(r'staff-specialties', StaffSpecialtyViewSet)

urlpatterns = router.urls