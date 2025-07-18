from django.core.management.base import BaseCommand
from firebase_admin import firestore
from datetime import datetime, timedelta
import pytz
import requests

class Command(BaseCommand):
    help = 'Polls NCAA games and sends notifications for upcoming favorite team games'

    def handle(self, *args, **options):
        db = firestore.client()
        eastern = pytz.timezone('America/New_York')
        now = datetime.now(eastern)
        
        try:
            year = now.year
            month = str(now.month).zfill(2)
            day = str(now.day).zfill(2)
            
            url = f"https://ncaa-api.henrygd.me/scoreboard/basketball-men/d1/{year}/{month}/{day}/all-conf"
            response = requests.get(url)
            
            if response.status_code != 200:
                self.stderr.write(f"Failed to fetch games: {response.status_code}")
                return
                
            data = response.json()
            if not data.get('games'):
                return
                
            users = db.collection('users').stream()
            
            for user in users:
                user_data = user.to_dict()
                favorite_teams = user_data.get('favorite_teams', [])
                
                if not favorite_teams:
                    continue
                    
                notifications_ref = db.collection('users').document(user.id).collection('notifications')
                
                for entry in data['games']:
                    game = entry['game']
                    home_team = game['home']['names']['short']
                    away_team = game['away']['names']['short']
                    
                    if home_team in favorite_teams or away_team in favorite_teams:
                        start_time = game['startTime'].replace('ET', '').strip()
                        try:
                            game_time = datetime.strptime(start_time, '%I:%M%p')
                            game_time = game_time.replace(year=now.year, month=now.month, day=now.day)
                            game_time = eastern.localize(game_time)
                        except ValueError:
                            self.stderr.write(f"Could not parse time: {game['startTime']}")
                            continue
                        
                        # If game starts in less than 30 minutes
                        time_until_game = game_time - now
                        if timedelta(minutes=5) <= time_until_game <= timedelta(minutes=35):

                            # Check if we've already sent a notification for this game
                            recent_notifications = notifications_ref.where(
                                'gameID', '==', game['gameID']
                            ).where(
                                'type', '==', 'game_alert'
                            ).get()
                            
                            if not list(recent_notifications):
                                notifications_ref.add({
                                    'title': 'Game Alert',
                                    'message': f"{away_team} vs {home_team} starts in {round(time_until_game.total_seconds() / 60)} minutes!",
                                    'type': 'game_alert',
                                    'gameID': game['gameID'],
                                    'timestamp': now,
                                    'read': False
                                })
                                
                                self.stdout.write(
                                    f"Sent Game Alert notification to {user.id} for {away_team} vs {home_team}"
                                )
                        
                        # Modified game start detection to be more lenient
                        elif (game['gameState'] == 'live' and 
                              (game.get('contestClock', '').startswith('20:') or 
                               game.get('contestClock', '').startswith('19:'))):
                            # Add debug logging
                            self.stdout.write(f"Found live game: {away_team} vs {home_team}")
                            self.stdout.write(f"Contest clock: {game.get('contestClock', 'N/A')}")

                            recent_notifications = notifications_ref.where(
                                'gameID', '==', game['gameID']
                            ).where(
                                'type', '==', 'game_started'
                            ).get()
                            
                            if not list(recent_notifications):
                                notifications_ref.add({
                                    'title': 'Game Started',
                                    'message': f"{away_team} vs {home_team} has begun!",
                                    'type': 'game_started',
                                    'gameID': game['gameID'],
                                    'timestamp': now,
                                    'read': False
                                })
                                
                                self.stdout.write(
                                    f"Sent game start notification to {user.id} for {away_team} vs {home_team}"
                                )
            
            self.stdout.write(self.style.SUCCESS('Successfully checked games and sent notifications'))
            
        except Exception as e:
            self.stderr.write(self.style.ERROR(f'Error processing games: {str(e)}')) 