from rest_framework.routers import DefaultRouter
from django.urls import path
from .views import ShiftTypeViewSet, ShiftViewSet, ShiftAssignmentViewSet, GeneratePlanningView

router = DefaultRouter()
router.register(r'shift-types', ShiftTypeViewSet)
router.register(r'shifts', ShiftViewSet)
router.register(r'assignments', ShiftAssignmentViewSet)

urlpatterns = router.urls + [
    path('generate/', GeneratePlanningView.as_view()),
]