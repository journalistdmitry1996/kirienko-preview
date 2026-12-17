from django.urls import path
from core.admin import secure_admin
from core import views
urlpatterns = [
    path("admin/", secure_admin.urls),
    path("api/request-config/", views.request_config),
    path("api/requests/", views.submit_request),
]
