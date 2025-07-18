from rest_framework import serializers
from .models import UserData, User

# Serializes models to JSON for the front end
# Deserializes and validates data from the front end, then saves it to the database
# Best practice is one serializer per model

# Serializer for User
class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = '__all__' # Override with array syntax: ['field1', 'field2', ...]
        # required fields in models.py, but these are overidden temporarily
        extra_kwargs = {
            'birthDate': {'required': False, 'default': "2000-01-01"},
            'gender': {'required': False, 'default': "Other"},
            'first_name': {'required': False, 'default': ''},
            'last_name': {'required': False, 'default': ''},
            'height_feet': {'required': False, 'default': 0},
            'height_inches': {'required': False, 'default': 0},
            'firebase_uid': {'required': False, 'default': ''},
        }

    def create(self, validated_data):
        return User.objects.create(
            email = validated_data['email'],
            password = validated_data['password'],
            first_name = validated_data['first_name'],
            last_name = validated_data['last_name'],
            birthDate = validated_data['birthDate'],
            gender = validated_data['gender'],
            height_feet = validated_data['height_feet'],
            height_inches = validated_data['height_inches'],
            firebase_uid = validated_data['firebase_uid']
        )
    
    def update(self, instance, validated_data):
        # Update fields when new data comes from the basicinfo.tsx screen
        instance.first_name = validated_data.get('first_name', instance.first_name)
        instance.last_name = validated_data.get('last_name', instance.last_name)
        instance.birthDate = validated_data.get('birthDate', instance.birthDate)
        instance.gender = validated_data.get('gender', instance.gender)
        instance.height_feet = validated_data.get('height_feet', instance.height_feet)
        instance.height_inches = validated_data.get('height_inches', instance.height_inches)
        instance.save()
        return instance

    
# Serializer for UserData
class UserDataSerializer(serializers.ModelSerializer):
    class Meta:
        model = UserData
        fields = ['data_id', 'user', 'timestamp']        
        extra_kwargs = {}

    def create(self, validated_data):
        return UserData.objects.create()

    def update(self, instance, validated_data):
        # Update fields when new data comes from the BasicInfo.tsx screen
        #instance.goal_type = validated_data.get('goal_type', instance.goal_type)
        instance.weight_value = validated_data.get('weight_value', instance.weight_value)
        instance.feel_better_value = validated_data.get('feel_better_value', instance.feel_better_value)
        instance.save()
        return instance
