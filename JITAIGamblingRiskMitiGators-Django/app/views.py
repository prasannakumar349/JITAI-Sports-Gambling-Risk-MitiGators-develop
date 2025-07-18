from django.shortcuts import render
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from firebase_admin import auth as firebase_auth
from rest_framework.authentication import BaseAuthentication
from rest_framework.exceptions import AuthenticationFailed
from firebase_admin import firestore
import os
import cfbd
import pytz
from django.http import JsonResponse
from datetime import date, datetime, timedelta
from django.views.decorators.csrf import csrf_exempt
from .models import NCAAGame
from django.views.decorators.http import require_http_methods
import requests
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from time import sleep
from requests.auth import HTTPBasicAuth
from transformers import pipeline


import logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

from .constants import *

def index(request):
    context = {
        "APP_NAME": APP_NAME
    }
    
    return render(request, "index.html", context)

class FirebaseAuthentication(BaseAuthentication):
    def authenticate(self, request):
        auth_header = request.headers.get("Authorization")
        if not auth_header or not auth_header.startswith("Bearer "):
            return None
        
        id_token = auth_header.split(" ")[1]
        try:
            decoded_token = firebase_auth.verify_id_token(id_token)
            user_email = decoded_token.get("email")
            return (user_email, None)
        except Exception as e:
            raise AuthenticationFailed("Invalid Firebase ID token")

class CreateUserDataView(APIView):
    def post(self, request, user_id):
        try:
            user_data = request.data
            db = firestore.client()
            
            # Add user progress data to Firestore
            user_data_ref = db.collection("users").document(user_id).collection("progress").add({
                "weight_value": user_data.get("weight_value", 0),
                "feel_better_value": user_data.get("feel_better_value", 0),
                "timestamp": firestore.SERVER_TIMESTAMP,
            })

            return Response({"message": "User progress logged successfully.", "data_id": user_data_ref[1].id}, status=status.HTTP_201_CREATED)

        except Exception as e:
            return Response({"error": "Failed to log user progress: " + str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

class UserLoginView(APIView):
    def get(self, request):
        id_token = request.query_params.get('id_token')

        if not id_token:
            return Response({"error": "ID token is missing"}, status=status.HTTP_400_BAD_REQUEST)

        try:
            # Verify the Firebase ID token
            decoded_token = firebase_auth.verify_id_token(id_token)
            user_id = decoded_token["uid"]

            # Fetch user details from Firestore
            db = firestore.client()
            user_doc = db.collection("users").document(user_id).get()

            if user_doc.exists:
                user_data = user_doc.to_dict()
                user_data["user_id"] = user_id
                return Response(user_data, status=status.HTTP_200_OK)
            else:
                return Response({"error": "User not found in Firestore."}, status=status.HTTP_404_NOT_FOUND)

        except Exception as e:
            print(f"Error verifying ID token: {e}")
            return Response({"error": "Invalid ID token or authentication failed"}, status=status.HTTP_401_UNAUTHORIZED)

@csrf_exempt
@require_http_methods(["GET"])
def ncaa_games_view(request):
    if request.method == 'GET':
        date_param = request.GET.get('date')
        search_query = request.GET.get('search', '').lower()
        
        try:
            if date_param:
                date_obj = datetime.strptime(date_param, '%Y-%m-%d')
            else:
                date_obj = datetime.now()

            year = date_obj.year
            month = str(date_obj.month).zfill(2)
            day = str(date_obj.day).zfill(2)

            url = f"https://ncaa-api.henrygd.me/scoreboard/basketball-men/d1/{year}/{month}/{day}/all-conf"
            response = requests.get(url)
            
            if response.status_code != 200:
                if response.status_code == 404:
                    return JsonResponse({'games': []})
                logger.error(f"API request failed with status code {response.status_code}")
                return JsonResponse({'error': f"API request failed with status code {response.status_code}"}, status=502)

            try:
                data = response.json()
            except ValueError as e:
                logger.error(f"Failed to parse JSON response: {str(e)}")
                return JsonResponse({'error': "Invalid response from NCAA API"}, status=502)

            if not isinstance(data, dict):
                logger.error(f"Unexpected API response format: {data}")
                return JsonResponse({'error': "Invalid response format from NCAA API"}, status=502)

            if not data.get('games'):
                return JsonResponse({'games': []})

            formatted_games = []
            for entry in data['games']:
                game = entry['game']
                formatted_game = {
                    'gameID': game['gameID'],
                    'home': {
                        'name': game['home']['names']['short'],
                        'score': game['home'].get('score', '-'),
                        'winner': game['home'].get('winner', False)
                    },
                    'away': {
                        'name': game['away']['names']['short'],
                        'score': game['away'].get('score', '-'),
                        'winner': game['away'].get('winner', False)
                    },
                    'status': game.get('finalMessage', 'HALFTIME'),
                    'startTime': game.get('startTime', 'TBD'),
                    'timeRemaining': game.get('contestClock', 'FINAL' if game.get('finalMessage') else 'TBD'),
                    'gameState': game['gameState']
                }
                
                # Filter games based on search query
                if search_query:
                    home_team = formatted_game['home']['name'].lower()
                    away_team = formatted_game['away']['name'].lower()
                    if search_query in home_team or search_query in away_team:
                        formatted_games.append(formatted_game)
                else:
                    formatted_games.append(formatted_game)

            # Sort games by state (live, upcoming, completed)
            ongoing = [g for g in formatted_games if 'live' in g['gameState']]
            upcoming = [g for g in formatted_games if 'pre' in g['gameState']]
            completed = [g for g in formatted_games if 'final' in g['gameState']]
            
            sorted_games = ongoing + upcoming + completed

            return JsonResponse({'games': sorted_games})

        except Exception as e:
            return JsonResponse({'error': str(e)}, status=500)

    return JsonResponse({'error': 'Method not allowed'}, status=405)

@csrf_exempt
@require_http_methods(["GET"])
def reddit_posts_view(request):
    if request.method == 'GET':
        team_param = request.GET.get('team')
        
        CLIENT_ID = os.getenv('REDDIT_CLIENT_ID')
        CLIENT_SECRET = os.getenv('REDDIT_CLIENT_SECRET')
        USER_AGENT = 'JITAI_App/1.0'

        try:
            auth = HTTPBasicAuth(CLIENT_ID, CLIENT_SECRET)
            headers = {'User-Agent': USER_AGENT}
            auth_response = requests.post(
                'https://www.reddit.com/api/v1/access_token',
                auth=auth,
                data={'grant_type': 'client_credentials'},
                headers=headers
            )
            
            token = auth_response.json().get('access_token')
            
            url = f"https://oauth.reddit.com/r/{team_param}/top.json?limit=10"
            headers.update({'Authorization': f'Bearer {token}'})
            
            max_retries = 3
            retry_count = 0
            
            while retry_count < max_retries:
                response = requests.get(url, headers=headers)
                
                if response.status_code == 429:  # Rate limited
                    retry_count += 1
                    if retry_count < max_retries:
                        sleep(2 ** retry_count)  # Exponential backoff
                        continue
                    return JsonResponse({'error': 'Rate limited by Reddit API'}, status=429)
                
                if response.status_code != 200:
                    if response.status_code == 404:
                        return JsonResponse({'posts': []})
                    logger.error(f"API request failed with status code {response.status_code}")
                    return JsonResponse({'error': f"API request failed with status code {response.status_code}"}, status=502)

                try:
                    data = response.json()
                except ValueError as e:
                    logger.error(f"Failed to parse JSON response: {str(e)}")
                    return JsonResponse({'error': "Invalid response from Reddit API"}, status=502)

                if 'error' in data:
                    logger.error(f"Reddit API error: {data['error']}")
                    return JsonResponse({'error': f"Reddit API error: {data['error']}"}, status=502)

                if not isinstance(data, dict):
                    logger.error(f"Unexpected API response format: {data}")
                    return JsonResponse({'error': "Invalid response format from Reddit API"}, status=502)
                
                if not data.get('data'):
                    return JsonResponse({'posts': []})
                
                source = data['data']['children']
                final_data = []
                for i in source:
                    try:
                        final_data.append(i['data'])
                    except KeyError as e:
                        logger.error(f"Missing data in post: {str(e)}")
                        continue

                if not final_data:
                    return JsonResponse({'posts': []})

                sorted_data = sorted(final_data, key=lambda x: (x.get('ups', 0), x.get('num_comments', 0)), reverse=True)

                return JsonResponse({'posts': sorted_data})

        except Exception as e:
            logger.error(f"Reddit API error: {str(e)}")
            return JsonResponse({'error': str(e)}, status=500)

    return JsonResponse({'error': 'Method not allowed'}, status=405)

@csrf_exempt
@require_http_methods(["GET"])
def reddit_comments_view(request):
    if request.method == 'GET':
        team_param = request.GET.get('team')
        id_param = request.GET.get('id')
        
        CLIENT_ID = os.getenv('REDDIT_CLIENT_ID')
        CLIENT_SECRET = os.getenv('REDDIT_CLIENT_SECRET')
        USER_AGENT = 'JITAI_App/1.0'

        try:
            auth = HTTPBasicAuth(CLIENT_ID, CLIENT_SECRET)
            headers = {'User-Agent': USER_AGENT}
            auth_response = requests.post(
                'https://www.reddit.com/api/v1/access_token',
                auth=auth,
                data={'grant_type': 'client_credentials'},
                headers=headers
            )
            
            token = auth_response.json().get('access_token')
            
            url = f"https://oauth.reddit.com/r/{team_param}/comments/{id_param}.json"
            headers.update({'Authorization': f'Bearer {token}'})
            
            max_retries = 3
            retry_count = 0
            
            while retry_count < max_retries:
                response = requests.get(url, headers=headers)
                
                if response.status_code == 429:  # Rate limited
                    retry_count += 1
                    if retry_count < max_retries:
                        sleep(2 ** retry_count)  # Exponential backoff
                        continue
                    return JsonResponse({'error': 'Rate limited by Reddit API'}, status=429)
                
                if response.status_code != 200:
                    if response.status_code == 404:
                        return JsonResponse({'comments': []})
                    logger.error(f"API request failed with status code {response.status_code}")
                    return JsonResponse({'error': f"API request failed with status code {response.status_code}"}, status=502)

                try:
                    data = response.json()
                except ValueError as e:
                    logger.error(f"Failed to parse JSON response: {str(e)}")
                    return JsonResponse({'error': "Invalid response from Reddit API"}, status=502)

                if 'error' in data:
                    logger.error(f"Reddit API error: {data['error']}")
                    return JsonResponse({'error': f"Reddit API error: {data['error']}"}, status=502)

                if not isinstance(data, list):
                    logger.error(f"Unexpected API response format: {data}")
                    return JsonResponse({'error': "Invalid response format from Reddit API"}, status=502)
                
                if not data[0]:
                    return JsonResponse({'comments': []})

                final_data = []
                for i in data[1]['data']['children']:
                    try:
                        final_data.append({
                            'author': i['data']['author'],
                            'body': i['data']['body'],
                            'created_utc': i['data']['created_utc']
                        })
                    except KeyError as e:
                        logger.error(f"Missing data in comment: {str(e)}")
                        continue

                if final_data:
                    final_data = analyze_sentiment(final_data)

                if not final_data:
                    return JsonResponse({'comments': []})
                
                return JsonResponse({'comments': final_data})

        except Exception as e:
            logger.error(f"Reddit API error: {str(e)}")
            return JsonResponse({'error': str(e)}, status=500)

    return JsonResponse({'error': 'Method not allowed'}, status=405)

def analyze_sentiment(comments):
    """
    Analyzes sentiment of each comment and adds the top emotion with its confidence score.
    """
    # Limit to first 50 comments
    comments = comments[:50]
    
    for comment in comments:
        emotion_pipeline = pipeline("text-classification", model="SamLowe/roberta-base-go_emotions")
        results = emotion_pipeline(comment['body'])

        top_emotion = max(results, key=lambda x: x["score"])

        comment['emotion'] = top_emotion['label']
        comment['emotion_score'] = top_emotion['score']
    return comments

@csrf_exempt
@api_view(['GET', 'POST'])
def notifications_view(request, user_id):
    """
    GET: List notifications for a user
    POST: Create test notifications for a user
    """
    if request.method == 'GET':
        try:
            db = firestore.client()
            notifications_ref = db.collection('users').document(user_id).collection('notifications')
            notifications = notifications_ref.order_by('timestamp', direction=firestore.Query.DESCENDING).limit(20).get()
            
            notifications_list = []
            for notif in notifications:
                notif_data = notif.to_dict()
                notifications_list.append({
                    'id': notif.id,
                    'title': notif_data.get('title'),
                    'message': notif_data.get('message'),
                    'type': notif_data.get('type'),
                    'timestamp': notif_data.get('timestamp'),
                    'read': notif_data.get('read', False)
                })
            
            return JsonResponse({'notifications': notifications_list})
            
        except Exception as e:
            return JsonResponse({'error': str(e)}, status=500)
    
    elif request.method == 'POST':
        try:
            # For testing: Create some sample notifications
            db = firestore.client()
            notifications_ref = db.collection('users').document(user_id).collection('notifications')
            
            # Clear existing test notifications
            existing_docs = notifications_ref.get()
            for doc in existing_docs:
                doc.reference.delete()
            
            # Create new test notifications
            now = datetime.now()
            
            notifications_ref.add({
                'title': 'Game Alert',
                'message': 'Florida vs Kentucky game starts in 30 minutes!',
                'type': 'game_alert',
                'timestamp': now,
                'read': False
            })
            
            notifications_ref.add({
                'title': 'Final Score',
                'message': 'Duke defeats North Carolina 82-78',
                'type': 'game_result',
                'timestamp': now - timedelta(hours=5),
                'read': False
            })
            
            notifications_ref.add({
                'title': 'Daily Check-in Reminder',
                'message': "Don't forget to log your daily progress!",
                'type': 'reminder',
                'timestamp': now - timedelta(days=1),
                'read': False
            })
            
            return JsonResponse({'message': 'Test notifications created successfully'})
            
        except Exception as e:
            return JsonResponse({'error': str(e)}, status=500)

@csrf_exempt
@api_view(['DELETE'])
def delete_notification(request, user_id,notification_id):
    """
    Delete a specific notification
    """
    try:
        db = firestore.client()
        notification_ref = (
            db.collection('users')
            .document(user_id)
            .collection('notifications')
            .document(notification_id)
        )
        
        notification = notification_ref.get()
        if not notification.exists:
            return Response(
                {'error': 'Notification not found'}, 
                status=status.HTTP_404_NOT_FOUND
            )
            
        notification_ref.delete()
        
        return Response(status=status.HTTP_204_NO_CONTENT)
        
    except Exception as e:
        return Response(
            {'error': str(e)}, 
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )

@csrf_exempt
@api_view(['DELETE'])
def delete_all_notifications(request, user_id):
    """
    Delete all notifications for a specific user
    """
    try:
        db = firestore.client()
        notifications_ref = (
            db.collection('users')
            .document(user_id)
            .collection('notifications')
        )
        
        # Get all notifications
        notifications = notifications_ref.stream()
        
        # Delete each notification
        deleted_count = 0
        for notification in notifications:
            notification.reference.delete()
            deleted_count += 1
            
        if deleted_count == 0:
            return Response(
                {'message': 'No notifications found to delete'},
                status=status.HTTP_200_OK
            )
            
        return Response(
            {'message': f'Successfully deleted {deleted_count} notifications'},
            status=status.HTTP_200_OK
        )
        
    except Exception as e:
        return Response(
            {'error': str(e)},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )
