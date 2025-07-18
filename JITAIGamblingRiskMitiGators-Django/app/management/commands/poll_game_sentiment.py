from django.core.management.base import BaseCommand
from django.utils import timezone
from firebase_admin import firestore
import requests
import time
import logging
from datetime import datetime
import pytz
import os
from statistics import mean
from collections import Counter

logger = logging.getLogger(__name__)

class Command(BaseCommand):
    help = 'Polls NCAA games and Reddit sentiment to send contextual notifications'

    TEAM_SUBREDDITS = {
        'Florida': 'FloridaGators',
        'Florida St.': 'FSUSports',
        'Alabama': 'rolltide',
        'Georgia': 'GeorgiaBulldogs',
        'Miami (FL)': 'MiamiHurricanes',
        'Auburn': 'wde',
        'Tennessee': 'ockytop'
    }

    SENTIMENT_GROUPS = {
        'positive': ['admiration', 'approval', 'joy', 'optimism', 'pride', 'excitement'],
        'negative': ['disappointment', 'anger', 'annoyance', 'disgust', 'disapproval', 'sadness'],
        'anxious': ['nervousness', 'fear', 'worry', 'confusion'],
        'neutral': ['neutral', 'realization', 'curiosity']
    }

    def get_contextual_message(self, sentiment_group, home_team, away_team, home_score, away_score, is_favorite_home):
        favorite_team = home_team if is_favorite_home else away_team
        favorite_score = home_score if is_favorite_home else away_score
        opponent_score = away_score if is_favorite_home else home_score
        
        messages = {
            'positive': [
                f"Fans are feeling great about {favorite_team}! Remember, the joy of the game is in supporting your team, not in betting on them.",
                f"The energy is high for {favorite_team}! Channel that excitement into cheering, not gambling.",
                f"What a performance by {favorite_team}! Celebrate responsibly and enjoy the moment."
            ],
            'negative': [
                f"It's just one game. Don't let emotions drive financial decisions - stay strong!",
                f"Tough moments are part of sports. Focus on supporting your team through thick and thin.",
                f"Keep your head up! Making bets when frustrated often leads to regret."
            ],
            'anxious': [
                f"Feeling tense about the game? Take a deep breath. Gambling won't help ease the anxiety.",
                f"Close game! Remember to enjoy the excitement without risking your financial well-being.",
                f"Stay calm and enjoy the game. The stress isn't worth making impulsive betting decisions."
            ],
            'neutral': [
                f"Stay level-headed and enjoy the game for what it is - entertainment!",
                f"Keep that balanced perspective - it's just a game, not a betting opportunity.",
                f"Good approach staying neutral! Remember, the best bet is no bet at all."
            ]
        }

        import random
        base_message = random.choice(messages[sentiment_group])
        score_update = f"\n\nCurrent score: {favorite_team} {favorite_score} - {opponent_score} {away_team if is_favorite_home else home_team}"
        
        return base_message + score_update

    def get_reddit_sentiment(self, subreddit, client_id, client_secret):
        headers = {'User-Agent': 'JITAI_App/1.0'}
        auth = requests.auth.HTTPBasicAuth(client_id, client_secret)
        
        # Get token
        auth_response = requests.post(
            'https://www.reddit.com/api/v1/access_token',
            auth=auth,
            data={'grant_type': 'client_credentials'},
            headers=headers
        )
        
        token = auth_response.json().get('access_token')
        headers['Authorization'] = f'Bearer {token}'

        # Get recent posts
        posts_response = requests.get(
            f'https://oauth.reddit.com/r/{subreddit}/new.json?limit=5',
            headers=headers
        )
        
        posts = posts_response.json()['data']['children'][:5]  # Limit to top 5 posts
        all_emotions = []

        for post in posts:
            post_id = post['data']['id']
            
            # Get comments for each post
            comments_response = requests.get(
                f'https://oauth.reddit.com/r/{subreddit}/comments/{post_id}.json',
                headers=headers
            )
            
            try:
                comments_data = comments_response.json()[1]['data']['children'][:20]  # Limit to first 20 comments
                for comment in comments_data:
                    if 'body' in comment['data']:
                        # Use the existing sentiment analysis pipeline
                        from transformers import pipeline
                        emotion_pipeline = pipeline("text-classification", model="SamLowe/roberta-base-go_emotions")
                        result = emotion_pipeline(comment['data']['body'])
                        all_emotions.append(result[0])
            except Exception as e:
                logger.error(f"Error processing comments: {e}")
                continue

        # Calculate dominant sentiment group
        if not all_emotions:
            return 'neutral'

        # Group emotions and get the dominant group
        emotion_counts = Counter(emotion['label'] for emotion in all_emotions)
        
        # Apply weighting to non-neutral sentiments
        weighted_emotion_counts = {}
        for emotion, count in emotion_counts.items():
            # Weight non-neutral emotions more heavily (3x)
            if emotion in self.SENTIMENT_GROUPS['neutral']:
                weighted_emotion_counts[emotion] = count
            else:
                weighted_emotion_counts[emotion] = count * 3
        
        # Calculate group scores with weighted emotions
        group_scores = {
            group: sum(weighted_emotion_counts.get(emotion, 0) for emotion in emotions)
            for group, emotions in self.SENTIMENT_GROUPS.items()
        }
        
        # If all sentiments are neutral, return neutral
        if all(count == 0 for group, count in group_scores.items() if group != 'neutral'):
            return 'neutral'
        
        return max(group_scores.items(), key=lambda x: x[1])[0]

    def handle(self, *args, **options):
        db = firestore.client()
        client_id = os.getenv('REDDIT_CLIENT_ID')
        client_secret = os.getenv('REDDIT_CLIENT_SECRET')

        while True:
            try:
                eastern = pytz.timezone('US/Eastern')
                now = datetime.now(eastern)
                year = now.year
                month = str(now.month).zfill(2)
                day = str(now.day).zfill(2)

                url = f"https://ncaa-api.henrygd.me/scoreboard/basketball-men/d1/{year}/{month}/{day}/all-conf"
                games_response = requests.get(url)
                games_data = games_response.json()

                if not games_data.get('games'):
                    time.sleep(300)  # Wait for 5 minutes if no games
                    continue

                for entry in games_data['games']:
                    game = entry['game']
                    
                    # Skip if game hasn't started or is final
                    if game['gameState'] not in ['live']:
                        continue

                    home_team = game['home']['names']['short']
                    away_team = game['away']['names']['short']

                    home_subreddit = self.TEAM_SUBREDDITS.get(home_team)
                    away_subreddit = self.TEAM_SUBREDDITS.get(away_team)

                    if not (home_subreddit or away_subreddit):
                        continue

                    # Get users who have favorited either team
                    users_ref = db.collection('users')
                    users = users_ref.stream()

                    for user in users:
                        user_data = user.to_dict()
                        favorite_teams = user_data.get('favorite_teams', [])

                        if home_team in favorite_teams:
                            sentiment = self.get_reddit_sentiment(home_subreddit, client_id, client_secret)
                            message = self.get_contextual_message(
                                sentiment,
                                home_team,
                                away_team,
                                game['home'].get('score', 0),
                                game['away'].get('score', 0),
                                True
                            )
                        elif away_team in favorite_teams:
                            sentiment = self.get_reddit_sentiment(away_subreddit, client_id, client_secret)
                            message = self.get_contextual_message(
                                sentiment,
                                home_team,
                                away_team,
                                game['home'].get('score', 0),
                                game['away'].get('score', 0),
                                False
                            )
                        else:
                            continue

                        # Check if we've sent a similar notification recently
                        recent_notif = (
                            db.collection('users')
                            .document(user.id)
                            .collection('notifications')
                            .where('type', '==', 'sentiment_alert')
                            .where('gameID', '==', game['gameID'])
                            .order_by('timestamp', direction=firestore.Query.DESCENDING)
                            .limit(1)
                            .get()
                        )

                        # Only send if no notification in last 5 minutes
                        should_send = True
                        if recent_notif:
                            last_notif = recent_notif[0]
                            last_time = last_notif.to_dict().get('timestamp')
                            if last_time:
                                # Convert Firestore timestamp to datetime
                                last_time_dt = last_time.timestamp()
                                current_time = datetime.now(pytz.UTC).timestamp()
                                if (current_time - last_time_dt) < 300:  # 5 minutes in seconds
                                    should_send = False

                        if should_send:
                            notification_data = {
                                'title': 'Game Alert',
                                'message': message,
                                'type': 'sentiment_alert',
                                'gameID': game['gameID'],
                                'sentiment': sentiment,
                                'timestamp': firestore.SERVER_TIMESTAMP,
                                'read': False
                            }
                            db.collection('users').document(user.id).collection('notifications').add(notification_data)
                            logger.info(f"Sent sentiment-based notification to user {user.id} for game {game['gameID']}")

                time.sleep(300)  # Poll every 5 minutes

            except Exception as e:
                logger.error(f"Error in sentiment polling loop: {e}")
                time.sleep(300)  # Wait for 5 minutes on error 