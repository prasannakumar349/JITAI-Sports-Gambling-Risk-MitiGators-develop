from django.core.management.base import BaseCommand
from firebase_admin import firestore
from datetime import datetime, timedelta
import pytz

class Command(BaseCommand):
    help = 'Sends check-in reminders to users who have not checked in today'

    def handle(self, *args, **options):
        db = firestore.client()
        eastern = pytz.timezone('America/New_York')
        now = datetime.now(eastern)
        today_start = now.replace(hour=0, minute=0, second=0, microsecond=0)

        if now.hour != 17:
            self.stdout.write('Not 5 PM Eastern yet. Skipping...')
            return

        try:
            users = db.collection('users').stream()
            
            for user in users:
                user_id = user.id
                
                # Check if user has checked in today
                progress_ref = db.collection('users').document(user_id).collection('progress')
                today_checkins = progress_ref.where('timestamp', '>=', today_start).limit(1).get()

                if not len(today_checkins):
                    # User hasn't checked in today, send notification
                    notifications_ref = db.collection('users').document(user_id).collection('notifications')
                    
                    notifications_ref.add({
                        'title': 'Daily Check-in Reminder',
                        'message': "Don't forget to log your daily progress! It's important to stay consistent.",
                        'type': 'reminder',
                        'timestamp': now,
                        'read': False
                    })
                    
                    self.stdout.write(f'Sent reminder to user {user_id}')

            self.stdout.write(self.style.SUCCESS('Successfully sent check-in reminders'))

        except Exception as e:
            self.stderr.write(self.style.ERROR(f'Error sending reminders: {str(e)}')) 