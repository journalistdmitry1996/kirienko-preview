import json
from datetime import timedelta
from django.conf import settings
from django.http import JsonResponse
from django.middleware.csrf import get_token
from django.utils import timezone
from django.views.decorators.http import require_GET, require_POST
from django.views.decorators.cache import never_cache
from django.views.decorators.csrf import csrf_protect
from .forms import InquiryForm
from .models import Inquiry

@never_cache
@require_GET
def request_config(request):
    if not settings.REQUESTS_ENABLED:
        return JsonResponse({"enabled":False}, status=503)
    return JsonResponse({"enabled":True, "consentVersion":settings.CONSENT_VERSION, "csrfToken":get_token(request)})

@never_cache
@require_POST
@csrf_protect
def submit_request(request):
    if not settings.REQUESTS_ENABLED:
        return JsonResponse({"error":"disabled"},status=503)
    if request.content_type != "application/json":
        return JsonResponse({"error":"invalid_content_type"},status=415)
    try:
        data = json.loads(request.body)
    except (ValueError, UnicodeError):
        return JsonResponse({"error":"invalid_json"},status=400)
    if not isinstance(data,dict) or set(data) != set(InquiryForm.base_fields):
        return JsonResponse({"error":"invalid_fields"},status=400)
    if data["consent"] is not True or any(type(v) is not str for k,v in data.items() if k != "consent") or data["consent_version"] != settings.CONSENT_VERSION:
        return JsonResponse({"error":"invalid_consent_or_fields"},status=400)
    form = InquiryForm(data)
    if not form.is_valid():
        return JsonResponse({"error":"invalid_fields","fields":list(form.errors)},status=400)
    values = form.cleaned_data.copy()
    values.pop("consent")
    item = Inquiry.objects.create(**values, expires_at=timezone.now()+timedelta(days=settings.RETENTION_DAYS))
    return JsonResponse({"received":True,"id":str(item.pk)},status=201)
