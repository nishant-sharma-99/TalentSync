from django.core.management.base import BaseCommand
from authentication.seeder import seed_jobs_if_empty

class Command(BaseCommand):
    help = 'Seeds realistic tech jobs into the database'

    def add_arguments(self, parser):
        parser.add_argument(
            '--force',
            action='store_true',
            help='Forces seeding even if the job database is not empty',
        )

    def handle(self, *args, **options):
        force = options['force']
        self.stdout.write('[*] Initiating job seeder...')
        count = seed_jobs_if_empty(force=force)
        if count > 0:
            self.stdout.write(self.style.SUCCESS(f'[+] Successfully seeded {count} jobs.'))
        else:
            self.stdout.write(self.style.WARNING('[!] No new jobs were seeded (either database is already seeded, or duplicates were skipped). Use --force to override.'))
