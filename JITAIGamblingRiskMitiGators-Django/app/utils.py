# app/utils.py
# from exponent_server_sdk import PushClient, PushMessage
# import os
# import cfbd
# import redis
# from .constants import *

# redis_client = redis.StrictRedis.from_url('redis://localhost:6379/0')
# def send_push_notification_next_game(header, push_token, message):
#     response = PushClient().publish(
#         PushMessage(
#             to = push_token,
#             title = header,
#             body = message,
#         )
#     )
# def check_game_status(apiInstance):
#     scoreboard = apiInstance.get_scoreboard()
#     curr_team = TRACKED_FB_TEAM
#     curr_game = None
#     for game in scoreboard:
#         if game.home_team.name == curr_team or game.away_team.name == curr_team:
#             curr_game = game
#             break
#     if not curr_game:
#         return GameStatus.NOT_FOUND, "", 0, "", 0
#     if curr_game.status == GameStatus.SCHEDULED:
#         return GameStatus.NOT_STARTED, curr_game.home_team.name, 0, curr_game.away_team.name, 0
#     if curr_game.home_team == curr_team:
#         florida_score = curr_game.home_team.points
#         opponent_score = curr_game.away_team.points
#     else:
#         florida_score = curr_game.away_team.points
#         opponent_score = curr_game.home_team.points
#     score_diff = florida_score - opponent_score
#     if curr_game.status == GameStatus.IN_PROGRESS:
#         if score_diff >= 14:
#             return GameStatus.WINNING_DECISIVE, curr_game.home_team.name, curr_game.home_team.points, curr_game.away_team.name, curr_game.away_team.points
#         elif 1 <= score_diff < 14:
#             return GameStatus.WINNING_CLOSE, curr_game.home_team.name, curr_game.home_team.points, curr_game.away_team.name, curr_game.away_team.points
#         elif score_diff == 0:
#             return GameStatus.TIED, curr_game.home_team.name, curr_game.home_team.points, curr_game.away_team.name, curr_game.away_team.points
#         elif -14 < score_diff <= -1:
#             return GameStatus.LOSING_CLOSE, curr_game.home_team.name, curr_game.home_team.points, curr_game.away_team.name, curr_game.away_team.points
#         else:
#             return GameStatus.LOSING_DECISIVE, curr_game.home_team.name, curr_game.home_team.points, curr_game.away_team.name, curr_game.away_team.points
#     elif curr_game.status == GameStatus.COMPLETED:
#         if score_diff >= 14:
#             return GameStatus.WON_DECISIVE, curr_game.home_team.name, curr_game.home_team.points, curr_game.away_team.name, curr_game.away_team.points
#         elif 1 <= score_diff < 14:
#             return GameStatus.WON_CLOSE, curr_game.home_team.name, curr_game.home_team.points, curr_game.away_team.name, curr_game.away_team.points
#         elif -14 < score_diff <= -1:
#             return GameStatus.LOST_CLOSE, curr_game.home_team.name, curr_game.home_team.points, curr_game.away_team.name, curr_game.away_team.points
#         else:
#             return GameStatus.LOST_DECISIVE, curr_game.home_team.name, curr_game.home_team.points, curr_game.away_team.name, curr_game.away_team.points
#     elif curr_game.status == GameStatus.SCHEDULED:
#         return GameStatus.NOT_STARTED, curr_game.home_team.name, 0, curr_game.away_team.name, 0

# def send_notification(game_status: str, home_team: str, home_score: int, away_team: str, away_score: int):
#     push_token = os.getenv('EXPO_PUSH_TOKEN')
#     if push_token:
#         message = {
#             GamePrediction.PREDICTED_WIN: NotificationContent.PREDICTED_WIN,
#             GamePrediction.PREDICTED_LOSE: NotificationContent.PREDICTED_LOSE,
#             GameStatus.WINNING_DECISIVE: f"{NotificationContent.WINNING_DECISIVE} Current score: {home_team}: {home_score}, {away_team}: {away_score}",
#             GameStatus.WINNING_CLOSE: f"{NotificationContent.WINNING_CLOSE} Current score: {home_team}: {home_score}, {away_team}: {away_score}",
#             GameStatus.TIED: f"{NotificationContent.TIED} Current score: {home_team}: {home_score}, {away_team}: {away_score}",
#             GameStatus.LOSING_CLOSE: f"{NotificationContent.LOSING_CLOSE} Current score: {home_team}: {home_score}, {away_team}: {away_score}",
#             GameStatus.LOSING_DECISIVE: f"{NotificationContent.LOSING_DECISIVE} Current score: {home_team}: {home_score}, {away_team}: {away_score}",
#             GameStatus.WON_DECISIVE: f"{NotificationContent.WON_DECISIVE} Current score: {home_team}: {home_score}, {away_team}: {away_score}",
#             GameStatus.WON_CLOSE: f"{NotificationContent.WON_CLOSE} Current score: {home_team}: {home_score}, {away_team}: {away_score}",
#             GameStatus.LOST_CLOSE: f"{NotificationContent.LOST_CLOSE} Current score: {home_team}: {home_score}, {away_team}: {away_score}",
#             GameStatus.LOST_DECISIVE: f"{NotificationContent.LOST_DECISIVE} Current score: {home_team}: {home_score}, {away_team}: {away_score}",
#             GameStatus.NOT_STARTED: NotificationContent.NOT_STARTED
#         }[game_status]
#         print(f"Game status: {game_status}")
#         current_score = f"{home_score} - {away_score}"
#         last_score = redis_client.get('last_score')
#         print(f"Last score: {last_score}")
#         if game_status == GameStatus.NOT_STARTED:
#             last_score = GameStatus.NOT_STARTED
#         else:
#             if last_score is not None:
#                 last_score = last_score.decode('utf-8')
#             else:
#                 last_score = ""
#             if last_score != current_score:
#                 send_push_notification_next_game("Health Notification", push_token, message)
#                 redis_client.set('last_score', current_score)