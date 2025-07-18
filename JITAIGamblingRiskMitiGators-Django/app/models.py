from django.db import models
from django.contrib.auth.hashers import check_password as django_check_password

# Create your models here.

# Best practice is one model per database table, so each model represents a table.

# User model
class User(models.Model):
    user_id = models.AutoField(primary_key=True)
    email = models.EmailField(unique=True)
    first_name = models.CharField(max_length=100, default="")
    last_name = models.CharField(max_length=100, default="")
    birthDate = models.DateField()
    gender = models.CharField(max_length=10, choices=[('male', 'Male'), ('female', 'Female')])
    height_feet = models.CharField(max_length=10, default="")
    height_inches = models.CharField(max_length=10, default="")
    password = models.CharField(max_length=128, blank=True, null=True)
    firebase_uid = models.CharField(max_length=128, unique=True, null=True, blank=True)

    USERNAME_FIELD = 'email'
    REQUIRED_FIELDS = ['user_id', 'first_name', 'last_name', 'birthDate', 'gender', 'height_feet', 'height_inches', 'password', 'firebase_uid']  # Add any additional required fields here

    # When an instance is referenced, prints the user ID and name instead of the default "User object (1)"
    def __str__(self):
        return f"User ID: {self.user_id}, Email: {self.email}"

    def check_password(self, password_entered):
        if (password_entered == self.password):
            return True
        else:
            return False
        
# UserData model
class UserData(models.Model):
    data_id = models.AutoField(primary_key=True)
    user = models.ForeignKey(User, on_delete=models.CASCADE)  # Foreign key to User, CASCADE -> all related UserData instances will be deleted if User is deleted
    timestamp = models.DateTimeField(auto_now_add=True)  # Automatically sets the field to the current date and time
    weight_value = models.DecimalField(max_digits=4, decimal_places=1, null=True, blank=True)  # Weight in pounds (optional, depends on goal type)
    feel_better_value = models.IntegerField(null=True, blank=True)  # Scale of 1 to 5 (optional, depends on goal type)

    # When an instance is referenced, prints the user name and timestamp instead of the default "User object (1)"
    def __str__(self):
        return f"Data for {self.user.email} at {self.timestamp}"
    
# NotificationData model
class NotificationData(models.Model):
    notification_id = models.AutoField(primary_key=True)
    user = models.ForeignKey(User, on_delete=models.CASCADE)  # Foreign key to User, CASCADE -> all related NotificationData instances will be deleted if User is deleted
    notification_title = models.CharField(max_length=255, default="Default Title")
    notification_message = models.CharField(max_length=255)
    timestamp = models.DateTimeField(auto_now_add=True)  # Automatically sets the field to the current date and time
    read_status = models.BooleanField(default=False)

     # When an instance is referenced, prints the user name and timestamp instead of the default "User object (1)"
    def __str__(self):
        return f"Notification for {self.user.email} at {self.timestamp}"
    
# NCAAGame model to store game data
class NCAAGame(models.Model):
    game_id = models.AutoField(primary_key=True)
    start_time = models.DateTimeField()
    away_team_name = models.CharField(max_length=100)
    away_team_score = models.IntegerField(null=True, blank=True)
    away_team_winner = models.BooleanField(default=False)
    home_team_name = models.CharField(max_length=100)
    home_team_score = models.IntegerField(null=True, blank=True) 
    home_team_winner = models.BooleanField(default=False)
    game_state = models.CharField(max_length=20, default="pre")  # pre, live, post
    status = models.CharField(max_length=100, default="SCHEDULED")
    time_remaining = models.CharField(max_length=50, null=True, blank=True)

    def __str__(self):
        return f"{self.away_team_name} vs {self.home_team_name} at {self.start_time}"

    class Meta:
        ordering = ['start_time']
