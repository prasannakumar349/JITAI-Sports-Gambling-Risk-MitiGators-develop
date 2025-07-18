from dataclasses import dataclass
from enum import Enum

# General constants
APP_NAME = 'JITAI Gambling Risk MitiGators'
VERSION = '1.0.0'

TRACKED_FB_TEAM = 'Florida Gators'

@dataclass
class GameStatus(Enum):
	NOT_FOUND = 'No game found'
	NOT_STARTED = 'Game not started'
	SCHEDULED = 'scheduled'
	IN_PROGRESS = 'in_progress'
	WINNING_DECISIVE = 'winning_decisive'
	WINNING_CLOSE = 'winning_close'
	TIED = 'tied'
	LOSING_CLOSE = 'losing_close'
	LOSING_DECISIVE = 'losing_decisive'
	WON_DECISIVE = 'won_decisive'
	WON_CLOSE = 'won_close'
	LOST_CLOSE = 'lost_close'
	LOST_DECISIVE = 'lost_decisive'
	COMPLETED = 'completed'

@dataclass
class GamePrediction(Enum):
	PREDICTED_WIN = 'predicted_win'
	PREDICTED_LOSE = 'predicted_lose'

@dataclass
class NotificationContent(Enum):
	PREDICTED_WIN = "The Gators are predicted to win, and so are you! Plan wisely to meet your health goals this game day."
	PREDICTED_LOSE = "Defeat the odds this game day by working hard to meet your health goals!"
	WINNING_DECISIVE = "The Gators are up, and you should be, too! Make sure you are up and moving to meet your health goals today."
	WINNING_CLOSE = "Don't let your guard down just yet! Keep working to meet your health goals for today's game!"
	TIED = "Florida is tied!"
	LOSING_CLOSE = "The Gators won't back down, so why should you? Work hard to meet your health goals today!"
	LOSING_DECISIVE = "The game isn't lost yet, and neither are your goals! Try to make healthy choices the rest of the game!"
	WON_DECISIVE = "When the Gators win, you win! Make this win count by meeting your health goals, too!"
	WON_CLOSE = "Match the Gators' energy by keeping up with your health goals for today! Keep up the good work to meet your health goals!"
	LOST_CLOSE = "Don't let a loss get you down! Keep an eye on your health journey, instead!"
	LOST_DECISIVE = "Just because the Gators lost doesn't mean you have to! Make healthy choices after the game!"
	NOT_STARTED = "The game hasn't started yet. Get ready to meet your health goals when it does!"

