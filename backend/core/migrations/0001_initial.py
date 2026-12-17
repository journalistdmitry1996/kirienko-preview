import uuid
import core.models
from django.db import migrations, models

class Migration(migrations.Migration):
    initial = True
    dependencies = []
    operations = [
        migrations.CreateModel(name="Inquiry",fields=[
            ("id",models.UUIDField(default=uuid.uuid4,editable=False,primary_key=True,serialize=False)),
            ("created_at",models.DateTimeField(auto_now_add=True)),
            ("kind",models.CharField(choices=[("performance","Выступление"),("composition","Композиция"),("press","Материалы СМИ"),("other","Сотрудничество")],max_length=16)),
            ("name",models.CharField(max_length=100)),
            ("contact_type",models.CharField(choices=[("phone","Телефон"),("email","Email")],max_length=8)),
            ("contact",models.CharField(max_length=254)),
            ("details",models.CharField(blank=True,max_length=2000)),
            ("location_date",models.CharField(blank=True,max_length=160)),
            ("consent_version",models.CharField(max_length=100)),
            ("expires_at",models.DateTimeField(db_index=True)),
            ("closed_at",models.DateTimeField(blank=True,db_index=True,null=True)),
            ("status",models.CharField(choices=[("new","Новая"),("working","В работе"),("closed","Закрыта")],default="new",max_length=12)),
        ]),
        migrations.CreateModel(name="Event",fields=[
            ("id",models.BigAutoField(auto_created=True,primary_key=True,serialize=False,verbose_name="ID")),
            ("title",models.CharField(max_length=150)),
            ("city",models.CharField(max_length=80)),
            ("venue",models.CharField(max_length=160)),
            ("date",models.DateField()),
            ("time",models.TimeField(blank=True,null=True)),
            ("status",models.CharField(choices=[("planned","planned"),("on_sale","on_sale"),("sold_out","sold_out"),("postponed","postponed"),("cancelled","cancelled"),("completed","completed")],default="planned",max_length=12)),
            ("ticket_url",models.URLField(blank=True,max_length=500,validators=[core.models.validate_ticket])),
            ("description",models.CharField(blank=True,max_length=600)),
            ("published",models.BooleanField(default=False)),
        ]),
        migrations.CreateModel(name="ContentBlock",fields=[
            ("id",models.BigAutoField(auto_created=True,primary_key=True,serialize=False,verbose_name="ID")),
            ("key",models.SlugField(max_length=80,unique=True)),
            ("title",models.CharField(max_length=150)),
            ("text",models.TextField(max_length=6000)),
            ("published",models.BooleanField(default=False)),
        ]),
    ]
