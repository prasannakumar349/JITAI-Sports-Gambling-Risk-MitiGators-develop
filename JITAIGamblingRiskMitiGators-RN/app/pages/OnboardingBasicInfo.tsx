import React, { useState } from "react";
import {
  StyleSheet,
  View,
  Text,
  Image,
  TouchableOpacity,
  TextInput,
  ScrollView,
  SafeAreaView,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from "react-native";
import { CommonActions, useNavigation, useRoute } from "@react-navigation/native";
import { Ionicons } from "@expo/vector-icons";
import { Dropdown } from "react-native-element-dropdown";
import DateTimePickerModal from "react-native-modal-datetime-picker";
import { Colors } from "@/constants/Colors";
import User from "@/app/models/User";
import { useUser } from "@/context/UserContext";
import { doc, getFirestore, serverTimestamp, setDoc } from "firebase/firestore";
import { FirebaseError } from "firebase/app";
import AsyncStorage from "@react-native-async-storage/async-storage";

export default function BasicInfo() {
  const navigation = useNavigation();
  const route = useRoute();
  const { refreshUser } = useUser();
  const { firebaseUID, email } = route.params as { firebaseUID: string, email: string };

  const [genders] = useState([
    { label: "Male", value: "male" },
    { label: "Female", value: "female" },
  ]);
  const [heightFeet] = useState([...Array(9).keys()].map((n) => ({ value: n.toString() })));
  const [heightInches] = useState([...Array(12).keys()].map((n) => ({ value: n.toString() })));

  const [weight, setWeight] = useState("");
  const [heightInch, setHeightInches] = useState("");
  const [heightFt, setHeightFeet] = useState("");
  const [gender, setGender] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [birthDate, setBirthDate] = useState(new Date());
  const [isVisible, setIsVisible] = useState(false);
  const [birthDayStr, setBirthDayStr] = useState("Tap to select date of birth...");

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

          await AsyncStorage.setItem("hasCompletedOnboarding", "true");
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

  const handleDate = (selectedDate: Date) => {
    setBirthDate(selectedDate);
    setIsVisible(false);
    setBirthDayStr(selectedDate.toLocaleDateString());
  };

  const saveAndContinue = async (navigation: any) => {
    if (!weight || !gender || !heightInch || !heightFt || !firstName || !lastName) {
      Alert.alert("Missing Information", "Please complete all fields before continuing.");
      return;
    }

    if (isToday(birthDate)) {
      Alert.alert("Invalid Date of Birth", "Please enter a valid date of birth.");
      return;
    }

    const formattedBirthDate = birthDate.toISOString().split("T")[0];
    let currentUser: User = new User(firebaseUID, email, firstName, lastName, formattedBirthDate, gender, heightFt, heightInch, parseInt(weight), 0);
    await addNewUser(currentUser);
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView style={styles.content} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Back Button */}
        <TouchableOpacity style={styles.backButton} onPress={() => confirmCancelAccountCreation(navigation)}>
          <Ionicons name="arrow-back" size={24} color={Colors.light.primary} />
        </TouchableOpacity>
        <Image style={styles.image} source={require("./../../assets/images/clipboardgator.jpg")} />
          <View style={styles.header}>
            <Text style={styles.title}>Tell Us About Yourself</Text>
            <Text style={styles.subtitle}>
              Before we begin, we need some basic information to personalize your experience.
            </Text>
          </View>

          <View style={styles.form}>
            <Text style={styles.label}>Your Name</Text>
            <View style={styles.row}>
              <TextInput
                style={[styles.input, styles.halfInput]}
                placeholder="First Name"
                value={firstName}
                onChangeText={setFirstName}
              />
              <TextInput
                style={[styles.input, styles.halfInput]}
                placeholder="Last Name"
                value={lastName}
                onChangeText={setLastName}
              />
            </View>

            <Text style={styles.label}>Date of Birth</Text>
            <TouchableOpacity onPress={() => setIsVisible(true)}>
                <Text style={[styles.input, styles.dobInput, birthDayStr === "Tap to select date of birth..." && { color: Colors.light.placeholder }]}>
                {birthDayStr}
                </Text>
            </TouchableOpacity>
            <DateTimePickerModal
              isVisible={isVisible}
              mode="date"
              date={birthDate}
              onConfirm={handleDate}
              onCancel={() => setIsVisible(false)}
              minimumDate={new Date(1900, 0, 1)}
              maximumDate={new Date()}
            />

            <Text style={styles.label}>Gender</Text>
            <Dropdown
              style={styles.dropdown}
              data={genders}
              labelField="label"
              valueField="value"
              placeholder="Tap to select gender..."
              placeholderStyle={{ color: Colors.light.placeholder }}
              onChange={(item) => setGender(item.value)}
            />

            <Text style={styles.label}>Height</Text>
            <View style={styles.row}>
              {/* Dropdown for Feet */}
              <Dropdown
                style={[styles.dropdown, styles.halfInput]}
                data={heightFeet}
                labelField="value"
                valueField="value"
                placeholder={heightFt ? `${heightFt} ft.` : "Feet"}
                placeholderStyle={{ color: Colors.light.placeholder }}
                value={heightFt}
                onChange={(item) => setHeightFeet(item.value)}
                renderItem={(item) => (
                  <Text style={styles.dropdownItem}>{item.value} ft.</Text>
                )}
              />

              {/* Dropdown for Inches */}
              <Dropdown
                style={[styles.dropdown, styles.halfInput]}
                data={heightInches}
                labelField="value"
                valueField="value"
                placeholder={heightInch ? `${heightInch} in.` : "Inches"}
                placeholderStyle={{ color: Colors.light.placeholder }}
                value={heightInch}
                onChange={(item) => setHeightInches(item.value)}
                renderItem={(item) => (
                  <Text style={styles.dropdownItem}>{item.value} in.</Text>
                )}
              />
            </View>

            <Text style={styles.label}>Weight (lbs)</Text>
            <TextInput
              style={styles.input}
              placeholder="Tap to enter weight..."
              keyboardType="numeric"
              value={weight}
              onChangeText={setWeight}
            />
          </View>
        </ScrollView>

        <TouchableOpacity style={styles.button} onPress={() => saveAndContinue(navigation)}>
          <Text style={styles.buttonText}>Next</Text>
        </TouchableOpacity>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function confirmCancelAccountCreation(navigation: any) {
  Alert.alert(
    "Cancel Account Creation",
    "Are you sure you want to go back? Your account will not be created.",
    [
      {
        text: "No",
        style: "cancel",
      },
      {
        text: "Yes",
        style: "destructive",
        onPress: () =>
          navigation.dispatch(
            CommonActions.reset({
              index: 0,
              routes: [{ name: "(tabs)" }],
            })
          ),
      },
    ]
  );
}

const isToday = (date: Date) => {
  const today = new Date();
  return (
    date.getDate() === today.getDate() &&
    date.getMonth() === today.getMonth() &&
    date.getFullYear() === today.getFullYear()
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.light.background
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
  },
  scrollContent: {
    paddingBottom: 100,
  },
  header: {
    marginTop: 20,
    marginBottom: 30,
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    textAlign: "center",
    color: Colors.light.primary
  },
  subtitle: {
    fontSize: 16,
    textAlign: "center",
    color: Colors.light.secondary,
    marginTop: 10,
  },
  image: {
    width: 150,
    height: 150,
    alignSelf: "center",
    marginTop: 20,
  },
  form: {
    marginBottom: 30,
  },
  label: {
    fontSize: 14,
    color: Colors.light.primary,
    marginBottom: 5,
  },
  input: {
    height: 50,
    backgroundColor: Colors.light.white,
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: 10,
    paddingHorizontal: 15,
    marginBottom: 15,
    fontSize: 16,
  },
  dobInput: {
    paddingTop: 14
  },
  dropdown: {
    height: 50,
    backgroundColor: Colors.light.white,
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: 10,
    paddingHorizontal: 15,
    marginBottom: 15,
  },
  dropdownItem: {
    fontSize: 16,
    color: Colors.light.primary,
    paddingVertical: 10,
    marginLeft: 10
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  halfInput: {
    width: "48%",
  },
  button: {
    backgroundColor: Colors.light.button,
    height: 50,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    position: "absolute",
    bottom: 20,
    left: 20,
    right: 20,
  },
  buttonText: {
    color: Colors.light.white,
    fontSize: 17,
    fontWeight: "bold",
  },
  backButton: {
    position: "absolute",
    top: 20,
    zIndex: 10,
  },  
});
