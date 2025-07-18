import { StyleSheet, View, Text, TouchableOpacity, TextInput, Image, Alert } from 'react-native';
import { useRoute } from "@react-navigation/native";
import { useState } from "react";
import Checkbox from 'expo-checkbox';
import { getFirestore, doc, setDoc, serverTimestamp } from "firebase/firestore";
import { FirebaseError } from 'firebase/app';
import { Colors } from '@/constants/Colors';
import { useUser } from '@/context/UserContext';

export default function OnboardingGoals() {
    const route = useRoute();
    const { refreshUser } = useUser();
    const { currentUser } = route.params as { currentUser: any };

    const [feelBetter, setFeelBetter] = useState(false);
    const [loseWeight, setLoseWeight] = useState(false);

    // startWeight will automatically get initialized to the currentWeight (which is fetched from weight_value).
    const [startWeight, setStartWeight] = useState(currentUser.currentWeight || '');

    const [goalWeight, setGoalWeight] = useState('');

    async function addNewUser(currentUser: any) {
        try {
          const firestore = getFirestore();
      
          // Get the user ID
          const userId = currentUser.userId
      
          if (!userId) {
            throw new Error("Failed to retrieve user ID from Firebase.");
          }
      
          const userDocRef = doc(firestore, "users", userId);
          await setDoc(userDocRef, {
            email: currentUser.email,
            firstName: currentUser.firstName,
            lastName: currentUser.lastName,
            birthDate: currentUser.birthDate,
            gender: currentUser.gender,
            heightFeet: currentUser.heightFeet,
            heightInches: currentUser.heightInches,
            createdAt: serverTimestamp(),
            hasCompletedOnboarding: true
          });
      
          console.log("User details saved successfully in Firestore!");

          await refreshUser(); // This will automatically redirect the user out of onboarding
        } catch (error) {
          if (error instanceof FirebaseError) {
              const firebaseError = error as FirebaseError;
              if (firebaseError.code === "auth/email-already-in-use") {
                  Alert.alert("Account Already Exists", "An account using the email provided already exists. Please use a different email or log in.", [{ text: "OK" }]);
              } else {
                  console.error("Firebase sign up error:", error);
                  Alert.alert("Error", "An error occurred while creating an account. Please try again.", [{ text: "OK" }]);
              }
          } else {
              console.error("Sign up error:", error);
              Alert.alert("Error", "An error occurred while creating an account. Please try again.", [{ text: "OK" }]);
          }
        }
      }

    return (
        <View style={styles.container}>
            <Text style={{fontSize: 25, fontFamily: 'System'}}>
                What are your goals?
            </Text>
            <View style = {[styles.row, {marginTop: 25}]}>
                <Checkbox style={styles.checkbox} value={feelBetter} onValueChange={setFeelBetter} />
                <Text style={{fontSize: 15, fontFamily: 'System', color: '#C76E00'}}>
                Feel Better
                </Text>
                <Image
                    source={require('./../../assets/images/smiley.jpg')}
                    style={{width:25, height:25}}
                />
            </View>
            <View style = {[styles.row, {marginTop: 10}]}>
                <Checkbox style={styles.checkbox} value={loseWeight} onValueChange={setLoseWeight} />
                <Text style={{fontSize: 15, fontFamily: 'System', color: '#C76E00'}}>
                    Lose Weight
                </Text>
                <Image
                    source={require('./../../assets/images/lose.png')}
                    style={{width:25, height:25}}
                />
            </View>
            {loseWeight && <View>
                <View style={styles.goalWeightRow}>
                    <Text style={{fontSize: 15, fontFamily: 'System'}}>Goal Weight:</Text>
                    <TextInput
                        style={styles.weightBox}
                        placeholder="Enter a weight..."
                        keyboardType={"numeric"}
                        editable={true}
                        value={goalWeight}
                        defaultValue={goalWeight}
                        onChangeText={newWeight => setGoalWeight(newWeight)}
                        returnKeyType="done"/>
                </View>
            </View>
            }

            <TouchableOpacity style = {[styles.bottomObject, {marginTop: 150} ]} activeOpacity={0.5}
                onPress={() => addNewUser(currentUser)}>
                <Image
                    source={require('./../../assets/images/forwardarrow.png')}
                    style={{width: 50, height: 50}}
                />
            </TouchableOpacity>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.light.white,
        alignItems: 'center',
        justifyContent: "center"
    },
    checkbox: {
        margin: 8,
    },
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: "space-around",
        height: 40,
        width: 200,
        borderColor: Colors.light.border,
        borderWidth: 1.5,
        borderRadius: 10,
    },
    goalWeightRow: {
        flexDirection: "row", 
        alignItems: 'center',
        justifyContent:"flex-start", 
        paddingTop: 10
    },
    weightBox: {
        borderWidth: 1,
        borderColor: '#D3D3D3',
        marginRight: '5%',
        margin: 3,
        borderRadius: 10,
    },
    bottomObject: {
        alignItems: 'center',
        position: 'absolute',
        bottom: 30,
        alignSelf: 'flex-end',
        padding: 20
    },
});