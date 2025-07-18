import React, { useLayoutEffect, useState } from "react";
import {
  StyleSheet,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Alert,
} from "react-native";
import { Dropdown } from "react-native-element-dropdown";
import DateTimePickerModal from "react-native-modal-datetime-picker";
import { getAuth, signOut, updateProfile } from "firebase/auth";
import { getFirestore, doc, updateDoc } from "firebase/firestore";
import { useUser } from "@/context/UserContext";
import { Colors } from "@/constants/Colors";
import { useNavigation } from "expo-router";
import { Ionicons } from "@expo/vector-icons";

export default function Profile() {
  const { user } = useUser();
  const navigation = useNavigation();
  
  const auth = getAuth();
  const firestore = getFirestore();

  const [firstName, setFirstName] = useState(user?.firstName);
  const [lastName, setLastName] = useState(user?.lastName);
  const [email] = useState(user?.email || "");
  const [gender, setGender] = useState(user?.gender || "");
  const [birthDate, setBirthDate] = useState(
	user?.birthDate ? new Date(user.birthDate + 'T00:00:00Z') : new Date()
  );  
  const [heightFeet, setHeightFeet] = useState(user?.heightFeet || "0");
  const [heightInches, setHeightInches] = useState(user?.heightInches || "0");

  const [isDatePickerVisible, setDatePickerVisibility] = useState(false);

  const genders = [
    { label: "Male", value: "male" },
    { label: "Female", value: "female" }
  ];
  const heightFeetOptions = [...Array(9).keys()].map((n) => ({ value: n.toString() }));
  const heightInchesOptions = [...Array(12).keys()].map((n) => ({ value: n.toString() }));

  const handleSaveChanges = async () => {
    try {
      const displayName = `${firstName} ${lastName}`;
      await updateProfile(auth.currentUser!, { displayName });

      if (auth.currentUser) {
        const userDoc = doc(firestore, "users", auth.currentUser.uid);
        await updateDoc(userDoc, {
          displayName,
          firstName,
          lastName,
          gender,
          birthDate: birthDate.toISOString().split("T")[0],
          heightFeet,
          heightInches,
        });
    
        Alert.alert("Profile Updated", "Your profile was successfully updated.");
      } else {
        console.error("Error updating profile. User not found.");
        Alert.alert("Error", "Failed to update profile. Please try again.");
      }
    } catch (error) {
      console.error("Error updating profile:", error);
      Alert.alert("Error", "Failed to update profile. Please try again.");
    }
  };

  const handleLogout = async () => {
    try {
      Alert.alert(
        "Log Out",
        "Are you sure you want to log out?",
        [
        {
          text: "Cancel",
          style: "cancel",
        },
        {
          text: "Log Out",
          style: "destructive",
          onPress: async () => {
              await signOut(auth);
          },
        },
        ],
        { cancelable: false }
      );
    } catch (error) {
      console.error("Logout error:", error);
      Alert.alert("Error", "Failed to log out. Please try again.");
    }
  };

  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <TouchableOpacity onPress={handleLogout} style={styles.logoutButton}>
		      <Ionicons name="log-out-outline" size={24} color={Colors.light.primary} />
        </TouchableOpacity>
      ),
    });
  }, [navigation]);

  return (
    <View style={styles.rootContainer}>
		<ScrollView contentContainerStyle={styles.container}>
			<View style={styles.section}>
				<Text style={styles.sectionTitle}>Personal Information</Text>

				<View style={styles.row}>
          <Text style={styles.label}>First Name</Text>
          <TextInput
            style={styles.input}
            placeholder="First Name"
            value={firstName}
            onChangeText={setFirstName}
          />
				</View>

				<View style={styles.row}>
          <Text style={styles.label}>Last Name</Text>
          <TextInput
            style={styles.input}
            placeholder="Last Name"
            value={lastName}
            onChangeText={setLastName}
          />
				</View>

				<View style={styles.row}>
				<Text style={styles.label}>Email</Text>
				<Text style={styles.text}>{email}</Text>
				</View>
			</View>

			<View style={styles.section}>
				<Text style={styles.sectionTitle}>Additional Info</Text>

				<View style={styles.row}>
					<Text style={styles.label}>Gender</Text>
					<Dropdown
						style={styles.input}
						data={genders}
						labelField="label"
						valueField="value"
						placeholder="Tap to select gender..."
						placeholderStyle={{ color: Colors.light.placeholder }}
						value={gender}
						onChange={(item) => setGender(item.value)}
					/>
				</View>

				<View style={styles.row}>
				<Text style={styles.label}>Date of Birth</Text>
				<TouchableOpacity onPress={() => setDatePickerVisibility(true)}>
					<Text style={styles.input}>{birthDate.toLocaleDateString()}</Text>
				</TouchableOpacity>
				<DateTimePickerModal
					isVisible={isDatePickerVisible}
					mode="date"
					date={birthDate || new Date()}
					minimumDate={new Date(1930, 0, 1)}
					maximumDate={new Date()}
					onConfirm={(date) => {
					setBirthDate(date);
					setDatePickerVisibility(false);
					}}
					onCancel={() => setDatePickerVisibility(false)}
				/>
				</View>

				<View style={styles.row}>
				<Text style={styles.label}>Height</Text>
				<View style={styles.heightRow}>
					<Dropdown
					style={[styles.input, styles.halfDropdown]}
					data={heightFeetOptions}
					labelField="value"
					valueField="value"
					placeholder={heightFeet ? `${heightFeet} ft.` : "Feet"}
					value={heightFeet}
					onChange={(item) => setHeightFeet(item.value)}
					renderItem={(item) => (
						<Text style={styles.dropdownItem}>{item.value} ft.</Text>
					)}
					/>
					<Dropdown
					style={[styles.input, styles.halfDropdown]}
					data={heightInchesOptions}
					labelField="value"
					valueField="value"
					placeholder={heightInches ? `${heightInches} in.` : "Inches"}
					value={heightInches}
					onChange={(item) => setHeightInches(item.value)}
					renderItem={(item) => (
						<Text style={styles.dropdownItem}>{item.value} in.</Text>
					)}
					/>
				</View>
				</View>
			</View>

			<TouchableOpacity style={styles.saveButton} onPress={handleSaveChanges}>
				<Text style={styles.saveButtonText}>Save Changes</Text>
			</TouchableOpacity>
		</ScrollView>
	</View>
  );
}

const styles = StyleSheet.create({
  rootContainer: {
	  backgroundColor: Colors.light.background,
  },
  container: {
    padding: 20,
    backgroundColor: Colors.light.background,
  },
  section: {
    marginBottom: 30,
    borderRadius: 10,
    backgroundColor: Colors.light.white,
    padding: 15,
    shadowColor: "#000",
    shadowOpacity: 0.1,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 5,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 15,
    color: Colors.light.primary,
  },
  row: {
    marginBottom: 15,
  },
  label: {
    fontSize: 14,
    fontWeight: "bold",
    color: Colors.light.primary,
    marginBottom: 5,
  },
  text: {
	marginTop: 5,
	marginLeft: 1,
    fontSize: 16,
    color: Colors.light.secondary,
  },
  input: {
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: 8,
    padding: 10,
    fontSize: 16,
    backgroundColor: Colors.light.white,
  },
  dropdown: {
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: 8,
    paddingHorizontal: 10,
    backgroundColor: Colors.light.white,
  },
  dropdownItem: {
    fontSize: 16,
    color: Colors.light.primary,
    paddingVertical: 10,
    marginLeft: 10
  },
  heightRow: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  halfDropdown: {
    width: "48%",
  },
  saveButton: {
    backgroundColor: Colors.light.button,
    padding: 15,
    borderRadius: 8,
    alignItems: "center",
  },
  saveButtonText: {
    fontSize: 16,
    fontWeight: "bold",
    color: Colors.light.white,
  },
  logoutButton: {
    marginRight: 15,
  },
  logoutButtonText: {
    color: Colors.light.primary,
    fontSize: 16,
    fontWeight: "bold",
  },
});
