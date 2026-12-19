import json
from datetime import timedelta
from django.test import TestCase, Client, override_settings
from django.utils import timezone
from django.contrib.auth import get_user_model
from django.core.management import call_command
from django.core.exceptions import ValidationError
from io import StringIO
from pathlib import Path
from tempfile import TemporaryDirectory
from .models import Inquiry, Event, ContentBlock

@override_settings(REQUESTS_ENABLED=True,CONSENT_VERSION="test-v1")
class IntakeTests(TestCase):
    def setUp(self):
        self.client=Client(enforce_csrf_checks=True)
        self.token=self.client.get("/api/request-config/",secure=True).json()["csrfToken"]
        self.payload={"kind":"composition","name":"Synthetic","contact_type":"email","contact":"test@example.invalid","details":"Test only","location_date":"","consent":True,"consent_version":"test-v1"}
    def send(self, payload=None, token=True, **kw):
        headers={"HTTP_X_CSRFTOKEN":self.token} if token else {}
        headers["HTTP_ORIGIN"] = "https://testserver"
        headers.update(kw)
        return self.client.post("/api/requests/",json.dumps(self.payload if payload is None else payload),content_type="application/json",secure=True,**headers)
    def test_valid(self):
        r=self.send()
        self.assertEqual(r.status_code,201)
        self.assertEqual(Inquiry.objects.count(),1)
        self.assertNotIn("Synthetic",r.content.decode())
    def test_csrf(self):
        self.assertEqual(self.send(token=False).status_code,403)
        self.assertEqual(self.send(HTTP_ORIGIN="https://evil.example").status_code,403)
        self.assertFalse(Inquiry.objects.exists())
    def test_bad_consent_and_schema(self):
        for patch in ({"consent":False},{"consent":"true"},{"consent_version":"old"},{"contact":"bad"},{"details":"x"*2001},{"unexpected":"x"},{"name":123}):
            self.assertEqual(self.send({**self.payload,**patch}).status_code,400)
        self.assertFalse(Inquiry.objects.exists())
    @override_settings(REQUESTS_ENABLED=False)
    def test_disabled(self):
        self.assertEqual(self.send().status_code,503)
        self.assertEqual(self.client.get("/api/request-config/",secure=True).status_code,503)
        self.assertFalse(Inquiry.objects.exists())
    def test_admin_requires_otp(self):
        u=get_user_model().objects.create_user("staff",password="synthetic-only-password",is_staff=True,is_superuser=True)
        self.client.force_login(u)
        r=self.client.get("/admin/",secure=True)
        self.assertEqual(r.status_code,302)
        self.assertIn("/admin/login/",r.url)
    def test_retention(self):
        self.send()
        Inquiry.objects.update(expires_at=timezone.now()-timedelta(days=1))
        call_command("purge_inquiries",stdout=StringIO())
        self.assertEqual(Inquiry.objects.count(),1)
        call_command("purge_inquiries","--apply",stdout=StringIO())
        self.assertFalse(Inquiry.objects.exists())
    def test_export(self):
        self.send()
        Event.objects.create(title="Public event",city="Test",venue="Test",date="2027-01-01",published=True)
        Event.objects.create(title="Hidden event",city="Test",venue="Test",date="2027-01-01")
        ContentBlock.objects.create(key="public",title="Public",text="Public content",published=True)
        ContentBlock.objects.create(key="hidden",title="Hidden",text="Private draft")
        with TemporaryDirectory() as d:
            call_command("export_public",d,stdout=StringIO())
            s=(Path(d)/"content-data.js").read_text()
            self.assertIn("Public event",s)
            self.assertNotIn("Hidden event",s)
            self.assertNotIn("Synthetic",s)
            self.assertNotIn("Private draft",(Path(d)/"content-blocks.json").read_text())
            snapshot=json.loads((Path(d)/"published.json").read_text())
            self.assertEqual(snapshot["version"],1)
            self.assertEqual([event["title"] for event in snapshot["events"]],["Public event"])
            self.assertEqual(set(snapshot["content"]),{"public"})
            self.assertNotIn("inquiries",snapshot)
    def test_ticket_url(self):
        for url in ("https://afisha.yandex.ru.evil.example/","https://afisha.yandex.ru@evil.example/","http://afisha.yandex.ru/"):
            e=Event(title="x",city="x",venue="x",date="2027-01-01",ticket_url=url)
            with self.assertRaises(ValidationError):
                e.full_clean()

    def test_roles(self):
        from django.contrib.auth.models import Group
        from django_otp.plugins.otp_totp.models import TOTPDevice
        call_command("setup_roles",stdout=StringIO())
        user=get_user_model().objects.create_user("editor",password="synthetic-only-password",is_staff=True)
        user.groups.add(Group.objects.get(name="Content editors"))
        self.assertTrue(user.has_perm("core.change_event"))
        self.assertFalse(user.has_perm("core.view_inquiry"))
        device=TOTPDevice.objects.create(user=user,name="test")
        self.client.force_login(user)
        session=self.client.session
        session["otp_device_id"]=device.persistent_id
        session.save()
        self.assertEqual(self.client.get("/admin/core/event/",secure=True).status_code,200)
        self.assertEqual(self.client.get("/admin/core/inquiry/",secure=True).status_code,403)
    def test_managers_cannot_delete_requests(self):
        from django.contrib.auth.models import Group
        call_command("setup_roles",stdout=StringIO())
        user=get_user_model().objects.create_user("manager",is_staff=True)
        user.groups.add(Group.objects.get(name="Inquiry managers"))
        self.assertTrue(user.has_perm("core.view_inquiry"))
        self.assertFalse(user.has_perm("core.delete_inquiry"))
        self.assertFalse(user.has_perm("core.change_event"))

    def raw(self, body, content_type="application/json"):
        return self.client.post("/api/requests/",body,content_type=content_type,secure=True,
            HTTP_X_CSRFTOKEN=self.token,HTTP_ORIGIN="https://testserver")
    def test_strict_json(self):
        valid=json.dumps(self.payload)
        for body in (valid[:-1]+',"consent":true}', b'{"a": "\xff"}',
                     b'{"a": NaN}', b"["*2000+b"]"*2000, b"null"):
            self.assertEqual(self.raw(body).status_code,400)
        self.assertEqual(self.raw(valid.encode("utf-16")).status_code,400)
        self.assertEqual(self.raw(valid,"text/plain").status_code,415)
        self.assertFalse(Inquiry.objects.exists())
    def test_body_limit(self):
        self.assertEqual(self.raw(b"x"*16385).status_code,413)
        self.assertFalse(Inquiry.objects.exists())
    def test_unicode_and_control_characters(self):
        for patch in ({"details":"\ud800"},{"name":"\u0000"},{"name":"foo\nbar"},{"contact":"a\u007fb@example.invalid"}):
            self.assertEqual(self.send({**self.payload,**patch}).status_code,400)
        self.assertFalse(Inquiry.objects.exists())
    def test_no_cache_or_personal_data(self):
        r=self.send()
        self.assertEqual(r.status_code,201)
        self.assertIn("no-store",r["Cache-Control"])
        self.assertNotIn(self.payload["contact"],r.content.decode())
        item=Inquiry.objects.get()
        self.assertEqual(item.consent_version,"test-v1")
        self.assertLess(item.created_at,item.expires_at)
