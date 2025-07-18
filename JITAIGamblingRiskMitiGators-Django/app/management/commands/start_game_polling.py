from django.core.management.base import BaseCommand
import subprocess
import sys

class Command(BaseCommand):
    help = 'Starts the NCAA game polling process'

    def handle(self, *args, **options):
        try:
            self.stdout.write('Starting NCAA game polling...')
            subprocess.run([
                sys.executable,
                'manage.py',
                'poll_ncaa_games'
            ], check=True)
        except KeyboardInterrupt:
            self.stdout.write(self.style.SUCCESS('Polling stopped'))
        except Exception as e:
            self.stderr.write(self.style.ERROR(f'Error: {e}')) 