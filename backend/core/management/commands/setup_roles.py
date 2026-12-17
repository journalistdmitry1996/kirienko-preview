from django.contrib.auth.models import Group, Permission
from django.core.management.base import BaseCommand
from django.db import transaction

class Command(BaseCommand):
    help = "Set exact least-privilege permissions for managed staff groups; does not create users."
    @transaction.atomic
    def handle(self,*args,**options):
        matrix = {
            "Content editors": ("view_event","add_event","change_event","view_contentblock","add_contentblock","change_contentblock"),
            "Inquiry managers": ("view_inquiry","change_inquiry"),
        }
        for name, codes in matrix.items():
            perms = Permission.objects.filter(content_type__app_label="core",codename__in=codes)
            if perms.count() != len(codes):
                raise RuntimeError("Run migrations first")
            group,_ = Group.objects.get_or_create(name=name)
            group.permissions.set(perms)
        self.stdout.write("Managed staff groups configured")
