import React, { useState } from "react";
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  TextInput,
  Alert,
  SafeAreaView,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import { Ionicons } from "@expo/vector-icons";
import { AppUrls } from "@/constants/AppUrls";
import { Colors } from "@/constants/Colors";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { getAuth, signInWithEmailAndPassword } from "firebase/auth";
import { FirebaseError } from "firebase/app";
import { useUser } from "@/context/UserContext";

export default function LogInScreen() {
  const navigation = useNavigation();
  const { refreshUser } = useUser();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const handleLoginPress = () => handleLogin(email, password);

  async function handleLogin(email: string, password: string) {
    try {
      const auth = getAuth();
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;
  
      if (!user) {
        throw new Error("Failed to authenticate user.");
      }
  
      const idToken = await user.getIdToken();
      const response = await fetch(`${AppUrls.API_URL}/user/login/?id_token=${idToken}`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
        },
      });
  
      if (response.ok) {
        await AsyncStorage.setItem("hasCompletedOnboarding", "true");
        await refreshUser();
      } else {
        const errorData = await response.json();
        console.error("Backend error:", errorData);
        Alert.alert("Error", errorData.error || "Failed to log in.", [{ text: "OK" }]);
      }
    } catch (error) {
      if (error instanceof FirebaseError) {
        const firebaseError = error as FirebaseError;
        if (firebaseError.code === "auth/invalid-credential") {
          Alert.alert("Invalid Password", "The password you entered is invalid. Please enter a valid password try again.", [{ text: "OK" }]);
        } else if(firebaseError.code === "auth/invalid-email") {
          Alert.alert("Invalid Email", "The email you entered is invalid. Please enter a valid email and try again.", [{ text: "OK" }]);
        } else {
          console.error("Firebase login error:", error);
          Alert.alert("Error", `A Firebase error occurred while logging in. Please try again. ${error.code}`, [{ text: "OK" }]);
        }
      } else {
        console.error("Login error:", error);
        Alert.alert("Error", `An error occurred while logging in. Please try again. ${error}`, [{ text: "OK" }]);
      }
    }
  }

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        style={styles.innerContainer}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        {/* Back Button */}
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color={Colors.light.primary} />
        </TouchableOpacity>

        <View style={styles.header}>
          <Text style={styles.title}>Welcome back!</Text>
          <Text style={styles.subtitle}>Please log in to continue.</Text>
        </View>

        <View style={styles.form}>
          <TextInput
            style={styles.input}
            placeholder="Email"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
          />
          <TextInput
            style={styles.input}
            placeholder="Password"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            autoCapitalize="none"
          />
        </View>

        <TouchableOpacity style={styles.button} activeOpacity={0.8} onPress={handleLoginPress}>
          <Text style={styles.buttonText}>Log In</Text>
        </TouchableOpacity>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.light.background
  },
  innerContainer: {
    flex: 1,
    paddingHorizontal: 20,
    justifyContent: "center",
  },
  header: {
    marginBottom: 30,
    alignItems: "center",
  },
  title: {
    fontSize: 28,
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
  form: {
    marginBottom: 30,
  },
  input: {
    height: 50,
    backgroundColor: Colors.light.white,
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: 10,
    paddingHorizontal: 15,
    marginBottom: 20,
    fontSize: 16,
  },
  button: {
    backgroundColor: Colors.light.button,
    height: 50,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: Colors.light.black,
    shadowOpacity: 0.1,
    shadowRadius: 5,
    shadowOffset: { width: 0, height: 2 },
  },
  buttonText: {
    color: Colors.light.white,
    fontSize: 17,
    fontWeight: "bold",
  },
  backButton: {
    position: "absolute",
    top: 20,
    left: 20,
    zIndex: 10,
  },  
});
