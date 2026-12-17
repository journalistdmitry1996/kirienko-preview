from datetime import timedelta
from django.core.management.base import BaseCommand
from django.db.models import Q
from django.utils import timezone
from core.models import Inquiry

class Command(BaseCommand):
    help = "Delete expired requests and requests closed at least 30 days ago; no personal data in output."
    def add_arguments(self, parser):
        parser.add_argument("--apply",action="store_true")
    def handle(self,*args,**options):
        now = timezone.now()
        qs = Inquiry.objects.filter(Q(expires_at__lte=now)|Q(closed_at__lte=now-timedelta(days=30)))
        if options["apply"]:
            count,_ = qs.delete()
            self.stdout.write(f"Deleted: {count}")
        else:
            self.stdout.write(f"Dry run: {qs.count()}")
