from rest_framework.routers import DefaultRouter
from .views import PreferenceViewSet, RuleViewSet

router = DefaultRouter()
router.register(r'preferences', PreferenceViewSet)
router.register(r'rules', RuleViewSet)

urlpatterns = router.urls