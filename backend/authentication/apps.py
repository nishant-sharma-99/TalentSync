from django.apps import AppConfig


class AuthenticationConfig(AppConfig):
    default_auto_field = 'django.db.models.BigAutoField'
    name = 'authentication'

    def ready(self):
        import sys
        if 'runserver' in sys.argv:
            import threading
            def run_seeder():
                try:
                    from .seeder import seed_jobs_if_empty
                    seed_jobs_if_empty()
                except Exception as e:
                    print(f"[*] Auto-seeding skipped during startup: {e}")
            threading.Thread(target=run_seeder, daemon=True).start()
