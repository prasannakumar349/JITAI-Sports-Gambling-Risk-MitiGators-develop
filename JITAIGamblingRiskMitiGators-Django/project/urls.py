"""
URL configuration for project project.

The `urlpatterns` list routes URLs to views. For more information please see:
    https://docs.djangoproject.com/en/5.1/topics/http/urls/
Examples:
Function views
    1. Add an import:  from my_app import views
    2. Add a URL to urlpatterns:  path('', views.home, name='home')
Class-based views
    1. Add an import:  from other_app.views import Home
    2. Add a URL to urlpatterns:  path('', Home.as_view(), name='home')
Including another URLconf
    1. Import the include() function: from django.urls import include, path
    2. Add a URL to urlpatterns:  path('blog/', include('blog.urls'))
"""
from django.contrib import admin
from django.urls import path
# Used for Heroku push
#from JITAIGamblingRiskMitiGators-Django.app.views import index, CreateUserView, poll_cfbd_view, CreateUserDataView, NotificationListView, CreateNotificationView, DeleteNotificationView, BulkDeleteNotificationsView, UserLoginView, UserUpdateView
# Used when running locally
from app.views import delete_all_notifications, delete_notification, index, CreateUserDataView, UserLoginView, ncaa_games_view, reddit_posts_view, reddit_comments_view, notifications_view

# Import drf-yasg components
from drf_yasg.views import get_schema_view 
from drf_yasg import openapi
from rest_framework import permissions

schema_view = get_schema_view(
    openapi.Info(title="JITAI Gambling Risk MitiGators API", default_version="v1"),
    public=True,
    permission_classes=(permissions.AllowAny,),
)

# Used to define API endpoints that our mobile app will interact with, rather than returning HTML pages for a web app

urlpatterns = [
    # API endpoints for testing
    path('admin/', admin.site.urls), # Django Admin page (http://127.0.0.1:8000/admin)
    path('', index, name = "index"), # to see database contents for testing (http://127.0.0.1:8000/), see templates -> index.html

    # API endpoints for app
    path('user/login/', UserLoginView.as_view(), name = 'user-login'),
    path('userdata/<int:user_id>/', CreateUserDataView.as_view(), name = 'user-data-create'),
	path('api/ncaa-games', ncaa_games_view, name='ncaa-games'),
	path('api/reddit-posts', reddit_posts_view, name='reddit_posts'),
	path('api/reddit-comments', reddit_comments_view, name='reddit_comments'),
	path('api/users/<str:user_id>/notifications/', notifications_view, name='notifications'),
    path('api/users/<str:user_id>/notifications/<str:notification_id>', delete_notification, name='delete_notification'),
	path('api/users/<str:user_id>/deleteAllNotifications', delete_all_notifications, name='delete_all_notifications'),
    
    # API endpoint for Swagger
    path('swagger/', schema_view.with_ui('swagger', cache_timeout = 0), name = 'schema-swagger-ui'),
]
