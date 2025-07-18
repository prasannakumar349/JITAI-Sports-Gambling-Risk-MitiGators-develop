from django.core.management.base import BaseCommand
from django.utils import timezone
from firebase_admin import firestore
import requests
import time
import logging
from datetime import datetime
import pytz

logger = logging.getLogger(__name__)

class Command(BaseCommand):
    help = 'Polls NCAA games for score updates and sends notifications'
    
    @staticmethod
    def get_motivation_message(home_score, away_score, is_favorite_home, is_final=False):
        score_diff = abs(home_score - away_score)
        is_decisive = score_diff > 10  # Define decisive as >10 point difference
        is_winning = (is_favorite_home and home_score > away_score) or (not is_favorite_home and away_score > home_score)
		
        if is_final:
            if is_winning:
                if is_decisive:
                    return "Big win! Celebrate responsibly and remember - it's all about balance and enjoying the journey."
                return "What a game! Close calls make things exciting, but keeping a healthy mindset is always the best strategy."
            else:
                if is_decisive:
                    return "Not the outcome you hoped for, but every game is part of a bigger journey. Stay responsible and keep things fun!"
                return "Tough loss, but every experience is a learning opportunity. Stay positive and play responsibly!"
        else:
            if is_winning:
                if is_decisive:
                    return "Things are looking great! Keep that positive energy going and enjoy the moment responsibly."
                return "It's a tight game! Stay focused and remember that patience and smart decisions always pay off."
            else:
                if is_decisive:
                    return "Not every game goes as planned, but staying grounded and making responsible choices always wins in the long run."
                return "It's a battle! Whether in sports or life, perseverance matters—keep a level head and enjoy the ride."

    def handle(self, *args, **options):
        while True:
            try:
                self.poll_games()
                # TODO: Adjust polling interval based on game state and server load
                time.sleep(10)
            except Exception as e:
                logger.error(f"Error in polling loop: {e}")
                time.sleep(10)

    def poll_games(self):
        db = firestore.client()
        users_ref = db.collection('users')
        users = users_ref.stream()

        # Get current date in Eastern Time
        eastern = pytz.timezone('US/Eastern')
        now = datetime.now(eastern)
        year = now.year
        month = str(now.month).zfill(2)
        day = str(now.day).zfill(2)

        # Fetch all games for today
        url = f"https://ncaa-api.henrygd.me/scoreboard/basketball-men/d1/{year}/{month}/{day}/all-conf"
        response = requests.get(url)
        
        if response.status_code != 200:
            logger.error(f"NCAA API request failed with status {response.status_code}")
            return

        try:
            data = response.json()
        except Exception as e:
            logger.error(f"Failed to parse NCAA API response: {e}")
            return

        if not data.get('games'):
            return

        for user in users:
            user_data = user.to_dict()
            favorite_teams = user_data.get('favorite_teams', [])
            
            if not favorite_teams:
                continue
            
            for entry in data['games']:
                game = entry['game']
                game_id = game['gameID']
                home_team = game['home']['names']['short']
                away_team = game['away']['names']['short']

                # Skip if neither team is favorited
                if home_team not in favorite_teams and away_team not in favorite_teams:
                    continue

                # Skip if game hasn't started
                if game['gameState'] not in ['live', 'final']:
                    continue
                
                # Get the last score sent for this game
                last_notification_ref = (
                    db.collection('users')
                    .document(user.id)
                    .collection('tracked_game_scoring')
                    .document(game_id)
                    .get()
                )

                last_scores = {}
                if last_notification_ref.exists:
                    last_scores = last_notification_ref.to_dict().get('scores', {})

                current_scores = {
                    'home': game['home'].get('score'),
                    'away': game['away'].get('score')
                }
                
                if game['gameState'] == 'final':
                    final_notif_ref = (
                        db.collection('users')
                        .document(user.id)
                        .collection('notifications')
                        .where('gameID', '==', game_id)
                        .where('type', '==', 'game_final')
                        .limit(1)
                        .get()
                    )
                    
                    if not list(final_notif_ref):
                        # Delete any existing score update notifications for this game
                        notifications_ref = db.collection('users').document(user.id).collection('notifications')
                        score_updates = notifications_ref.where('type', '==', 'game_alert').get()
                        for notif in score_updates:
                            notif_data = notif.to_dict()
                            if home_team in notif_data.get('message', '') and away_team in notif_data.get('message', ''):
                                notif.reference.delete()

                        prev_final_scores = notifications_ref.where('type', '==', 'game_final').get()
                        for notif in prev_final_scores:
                            notif_data = notif.to_dict()
                            if home_team in notif_data.get('message', '') and away_team in notif_data.get('message', ''):
                                notif.reference.delete()

                        # Determine if favorite team is home team
                        is_favorite_home = home_team in favorite_teams
                        motivation_msg = self.get_motivation_message(
                            home_score=int(game['home'].get('score', 0)),
                            away_score=int(game['away'].get('score', 0)),
                            is_favorite_home=is_favorite_home,
                            is_final=True
                        )

                        notification_data = {
                            'title': 'Final Score',
                            'message': f"{away_team} {game['away'].get('score')} - {game['home'].get('score')} {home_team}\n\n{motivation_msg}",
                            'type': 'game_final',
                            'gameID': game_id,
                            'timestamp': firestore.SERVER_TIMESTAMP,
                            'read': False
                        }
                        db.collection('users').document(user.id).collection('notifications').add(notification_data)
                        logger.info(f"Sent final score notification to user {user.id} for game {game_id}")
                    continue

                # Check if scores have changed
                if current_scores != last_scores and all(current_scores.values()):
                    # Delete previous notifications for this game
                    notifications_ref = db.collection('users').document(user.id).collection('notifications')
                    old_notifications = notifications_ref.where('type', '==', 'game_alert').get()
                    for notif in old_notifications:
                        notif_data = notif.to_dict()
                        if home_team in notif_data.get('message', '') and away_team in notif_data.get('message', ''):
                            notif.reference.delete()
                    
                    is_favorite_home = home_team in favorite_teams
                    motivation_msg = self.get_motivation_message(
                        home_score=int(game['home'].get('score', 0)),
                        away_score=int(game['away'].get('score', 0)),
                        is_favorite_home=is_favorite_home
                    )

                    notification_data = {
                        'title': 'Score Update',
                        'message': f"{home_team} {current_scores['home']} - {current_scores['away']} {away_team}\n\n{motivation_msg}",
                        'type': 'game_alert',
                        'gameID': game_id,
                        'timestamp': firestore.SERVER_TIMESTAMP,
                        'read': False
                    }

                    # Add notification to user's notifications collection
                    db.collection('users').document(user.id).collection('notifications').add(notification_data)

                    # Update scoring record
                    db.collection('users').document(user.id).collection('tracked_game_scoring').document(game_id).set({
                        'scores': current_scores,
                        'timestamp': firestore.SERVER_TIMESTAMP
                    })

                    logger.info(f"Sent score update notification to user {user.id} for game {game_id}") 