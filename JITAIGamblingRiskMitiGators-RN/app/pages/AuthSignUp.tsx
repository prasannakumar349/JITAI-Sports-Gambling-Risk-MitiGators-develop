import React, { useState } from "react";
import { 
    StyleSheet, 
    View, 
    Text, 
    Alert, 
    TouchableOpacity, 
    TextInput, 
    SafeAreaView, 
    KeyboardAvoidingView, 
    Platform 
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import { Ionicons } from "@expo/vector-icons";
import { Colors } from "@/constants/Colors";
import { createUserWithEmailAndPassword, getAuth } from "firebase/auth";

export default function AuthSignUp() {
    const navigation = useNavigation();
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [passwordConfirmed, setPasswordConfirmed] = useState('');

    return (
        <SafeAreaView style={styles.container}>
            <KeyboardAvoidingView 
                style={styles.content}
                behavior={Platform.OS === "ios" ? "padding" : undefined}
            >
            {/* Back Button */}
            <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
                <Ionicons name="arrow-back" size={24} color={Colors.light.primary} />
            </TouchableOpacity>
                <View style={styles.header}>
                    <Text style={styles.title}>Create Your Account</Text>
                    <Text style={styles.subtitle}>
                        Enter your email and a secure password to get started.
                    </Text>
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
                        autoComplete="off"
                    />
                    <TextInput
                        style={styles.input}
                        placeholder="Confirm Password"
                        value={passwordConfirmed}
                        onChangeText={setPasswordConfirmed}
                        secureTextEntry
                        autoCapitalize="none"
                        autoComplete="off"
                    />
                    <Text style={styles.passwordHint}>
                        Password must be at least 8 characters, include a letter, and a number.
                    </Text>
                </View>

                <TouchableOpacity
                    style={styles.button}
                    activeOpacity={0.8}
                    onPress={() => confirmData(email, password, passwordConfirmed, navigation)}
                >
                    <Text style={styles.buttonText}>Create Account</Text>
                </TouchableOpacity>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
}

async function confirmData(email: string, password: string, passwordConfirmed: string, navigation: any) {
    if (!(email.includes("@") && email.includes("."))) {
        Alert.alert("Invalid Email", "Please enter a valid email address.");
        return;
    }
    if (password !== passwordConfirmed) {
        Alert.alert("Password Mismatch", "The passwords you entered do not match.");
        return;
    }
    if (password.length < 8) {
        Alert.alert("Password Too Short", "Passwords must be at least 8 characters long.");
        return;
    }
    if (!/\d/.test(password)) {
        Alert.alert("Invalid Password", "Passwords must include a numeric character.");
        return;
    }
    if (!/[a-zA-Z]/.test(password)) {
        Alert.alert("Invalid Password", "Passwords must include a letter.");
        return;
    }

    try {
        const auth = getAuth();
        const userCredential = await createUserWithEmailAndPassword(auth, email.toLowerCase(), password);
        const firebaseUID = userCredential.user.uid;

        console.log("Firebase Auth user created: ", firebaseUID);
        navigation.navigate('OnboardingBasicInfo', { firebaseUID, email } as never);
    } catch (error: any) {
        console.error("Error signing up:", error);
        Alert.alert("Sign Up Failed", error.message || "An error occurred while signing up for an account. Please try again.");
    }
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.light.background
    },
    content: {
        flex: 1,
        justifyContent: 'center',
        paddingHorizontal: 20,
    },
    header: {
        marginBottom: 40,
    },
    title: {
        fontSize: 28,
        fontWeight: 'bold',
        textAlign: 'center',
        color: Colors.light.primary
    },
    subtitle: {
        fontSize: 16,
        textAlign: 'center',
        color: Colors.light.secondary,
        marginTop: 10,
    },
    form: {
        marginBottom: 20,
    },
    input: {
        width: '100%',
        height: 50,
        backgroundColor: Colors.light.white,
        borderRadius: 10,
        borderWidth: 1,
        borderColor: Colors.light.border,
        paddingHorizontal: 15,
        marginBottom: 15,
        fontSize: 16
    },
    passwordHint: {
        fontSize: 12,
        color: Colors.light.tertiary,
        textAlign: 'center',
        marginTop: -5,
        marginBottom: 30,
    },
    button: {
        backgroundColor: Colors.light.button,
        borderRadius: 10,
        paddingVertical: 15,
        alignItems: 'center',
        justifyContent: 'center',
        shadowColor: Colors.light.black,
        shadowOpacity: 0.1,
        shadowRadius: 5,
        shadowOffset: { width: 0, height: 2 },
    },
    buttonText: {
        color: Colors.light.white,
        fontSize: 17,
        fontWeight: 'bold',
    },
    backButton: {
        position: "absolute",
        top: 20,
        left: 20,
        zIndex: 10,
    },  
});
