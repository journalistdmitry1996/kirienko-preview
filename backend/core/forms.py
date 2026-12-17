import re
from django import forms
from django.core.validators import validate_email
from .models import KINDS

class InquiryForm(forms.Form):
    kind = forms.ChoiceField(choices=KINDS)
    name = forms.CharField(max_length=100)
    contact_type = forms.ChoiceField(choices=[("phone","Phone"),("email","Email")])
    contact = forms.CharField(max_length=254)
    location_date = forms.CharField(max_length=160, required=False)
    details = forms.CharField(max_length=2000, required=False)
    consent = forms.BooleanField()
    consent_version = forms.CharField(max_length=100)
    def clean(self):
        data = super().clean()
        contact = data.get("contact","")
        if data.get("contact_type") == "email":
            try:
                validate_email(contact)
            except forms.ValidationError:
                self.add_error("contact","Некорректный email")
        elif data.get("contact_type") == "phone":
            if not re.fullmatch(r"\+?[0-9 ()-]{7,25}", contact) or not 7 <= len(re.sub(r"\D","",contact)) <= 15:
                self.add_error("contact","Некорректный номер")
        for field in ("name","contact","location_date","details"):
            if any((ord(c)<32 and c not in ("\n\r\t" if field=="details" else "")) or 0xD800 <= ord(c) <= 0xDFFF or 0x7F <= ord(c) <= 0x9F for c in data.get(field,"")):
                self.add_error(field,"Недопустимые символы")
        return data
