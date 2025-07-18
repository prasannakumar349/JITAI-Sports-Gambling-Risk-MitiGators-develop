import React, { useEffect, useState } from 'react';
import { View, Text, Image, StyleSheet, TouchableOpacity, Modal, Button } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CommonConstants } from '@/constants/Common';
import { Colors } from '@/constants/Colors';
import { useUser } from '@/context/UserContext';

export default function Welcome() {
	const navigation = useNavigation();
	const { user, loading } = useUser();
	const [disclaimerVisible, setDisclaimerVisible] = useState(false);

	useEffect(() => {
		const checkLoginStatus = async () => {
			if (!user) {
				setDisclaimerVisible(true);
			}
		};

		checkLoginStatus();
	}, []);

	return (
		<SafeAreaView style={styles.container}>
			<Modal visible={disclaimerVisible} transparent={true} animationType="slide">
				<View style={styles.modalContainer}>
					<View style={styles.modalContent}>
						<Text style={styles.modalText}>
							By using this app, you acknowledge that this application is a prototype developed for testing and demonstration purposes only. It is not intended for public use or to provide medical advice. Any data entered into the app is used solely for testing purposes as part of a university research project and will not be shared outside of the research team. The app is provided "as is" without any warranties, and the developers disclaim all liability for harm or damages arising from its use.
						</Text>
						<Button title="I Understand" onPress={() => setDisclaimerVisible(false)}/>
					</View>
				</View>
			</Modal>
			<View style={styles.content}>
				<Image
					source={require('./../../assets/images/coolgator.png')}
					style={styles.logo}
				/>
				<Text style={styles.title}>Welcome to {CommonConstants.SHORT_APP_NAME}</Text>
				<Text style={styles.subtitle}>Get started on your health journey today.</Text>
			</View>
			<TouchableOpacity
				style={styles.button}
				activeOpacity={0.7}
				onPress={() => navigation.navigate('AuthSignUp' as never)}>
				<Text style={styles.buttonText}>Get Started</Text>
			</TouchableOpacity>

			<TouchableOpacity
				style={styles.signInSection}
				activeOpacity={0.7}
				onPress={() => navigation.navigate('AuthLogIn' as never)}>
				<Text style={styles.signInButtonText}>
					Already have an account?&nbsp;&nbsp;
					<Text style={styles.signInButton}>
						Sign In
					</Text>
				</Text>
			</TouchableOpacity>
		</SafeAreaView>
	);
}

const styles = StyleSheet.create({
	container: {
		flex: 1,
		backgroundColor: Colors.light.white
	},
	content: {
		flex: 1,
		justifyContent: 'flex-start',
		alignItems: 'center',
		paddingHorizontal: 20,
		paddingTop: 80,
	},
	logo: {
		width: 150,
		height: 150,
		resizeMode: 'contain',
		marginBottom: 30,
	},
	title: {
		fontSize: 32,
		fontWeight: 'bold',
		textAlign: 'center',
		color: Colors.light.primary,
		marginBottom: 10,
	},
	subtitle: {
		fontSize: 18,
		textAlign: 'center',
		color: Colors.light.secondary,
		marginBottom: 40,
	},
	button: {
		backgroundColor: Colors.light.button,
		borderRadius: 10,
		paddingVertical: 15,
		marginHorizontal: 20,
		marginBottom: 20,
		shadowColor: Colors.light.black,
		shadowOpacity: 0.2,
		shadowRadius: 5,
		shadowOffset: { width: 0, height: 3 },
		position: 'absolute',
		bottom: 70,
		left: 0,
		right: 0,
	},
	buttonText: {
		color: Colors.light.white,
		fontSize: 17,
		fontWeight: '600',
		textAlign: 'center',
	},
	modalContainer: {
		flex: 1,
		justifyContent: 'center',
		alignItems: 'center',
		backgroundColor: 'rgba(0, 0, 0, 0.5)',
	},
	modalContent: {
		backgroundColor: '#fff',
		padding: 20,
		borderRadius: 10,
		width: '80%',
		alignItems: 'center',
	},
	modalText: {
		fontSize: 16,
		textAlign: 'center',
		marginBottom: 20,
	},
	signInSection: {
		marginTop: 20,
		alignSelf: 'center',
		alignContent: 'center',
		alignItems: 'center',
		position: 'absolute',
		bottom: 55,
		left: 0,
		right: 0,
	},
	signInButtonText: {
		fontSize: 16,
		fontWeight: '400',
		color: Colors.light.tertiary,
	},
	signInButton: {
		color: Colors.light.button,
		fontWeight: 'bold'
	}
});
