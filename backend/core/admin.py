from django.contrib import admin
from django_otp.admin import OTPAdminSite
from django.utils import timezone
from .models import Inquiry, Event, ContentBlock

secure_admin = OTPAdminSite(name="secure_admin")
secure_admin.site_header = "Андрей Кириенко — управление сайтом"

class InquiryAdmin(admin.ModelAdmin):
    list_display = ("id","created_at","kind","status","expires_at")
    list_filter = ("kind","status")
    readonly_fields = ("id","created_at","kind","name","contact_type","contact","details","location_date","consent_version","expires_at","closed_at")
    actions = None
    def has_add_permission(self, request):
        return False
    def save_model(self, request, obj, form, change):
        if obj.status == "closed" and not obj.closed_at:
            obj.closed_at = timezone.now()
        elif obj.status != "closed":
            obj.closed_at = None
        super().save_model(request,obj,form,change)

secure_admin.register(Inquiry, InquiryAdmin)
secure_admin.register(Event, type("EventAdmin",(admin.ModelAdmin,),{"list_display":("title","city","date","status","published"),"list_filter":("published","status")}))
secure_admin.register(ContentBlock, type("ContentAdmin",(admin.ModelAdmin,),{"list_display":("key","title","published")}))
