import uuid
from urllib.parse import urlsplit
from django.core.exceptions import ValidationError
from django.db import models

KINDS = [(k, v) for k, v in [("performance","Выступление"),("composition","Композиция"),("press","Материалы СМИ"),("other","Сотрудничество")]]
STATUS = [(k,k) for k in ("planned","on_sale","sold_out","postponed","cancelled","completed")]
def validate_ticket(value):
    if not value:
        return
    try:
        p = urlsplit(value)
        ok = (p.scheme == "https" and p.hostname in {"afisha.yandex.ru","www.afisha.ru","afisha.ru"} and p.netloc == p.hostname and not p.username and not p.password and not p.port)
    except ValueError:
        ok = False
    if not ok:
        raise ValidationError("Разрешены только HTTPS-ссылки билетных площадок из списка.")

class Inquiry(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    created_at = models.DateTimeField(auto_now_add=True)
    kind = models.CharField(max_length=16, choices=KINDS)
    name = models.CharField(max_length=100)
    contact_type = models.CharField(max_length=8, choices=[("phone","Телефон"),("email","Email")])
    contact = models.CharField(max_length=254)
    details = models.CharField(max_length=2000, blank=True)
    location_date = models.CharField(max_length=160, blank=True)
    consent_version = models.CharField(max_length=100)
    expires_at = models.DateTimeField(db_index=True)
    closed_at = models.DateTimeField(null=True, blank=True, db_index=True)
    status = models.CharField(max_length=12, choices=[("new","Новая"),("working","В работе"),("closed","Закрыта")], default="new")
    def __str__(self):
        return str(self.pk)

class Event(models.Model):
    title = models.CharField(max_length=150)
    city = models.CharField(max_length=80)
    venue = models.CharField(max_length=160)
    date = models.DateField()
    time = models.TimeField(null=True, blank=True)
    status = models.CharField(max_length=12, choices=STATUS, default="planned")
    ticket_url = models.URLField(max_length=500, blank=True, validators=[validate_ticket])
    description = models.CharField(max_length=600, blank=True)
    published = models.BooleanField(default=False)
    def __str__(self):
        return self.title

class ContentBlock(models.Model):
    key = models.SlugField(max_length=80, unique=True)
    title = models.CharField(max_length=150)
    text = models.TextField(max_length=6000)
    published = models.BooleanField(default=False)
    def __str__(self):
        return self.key
