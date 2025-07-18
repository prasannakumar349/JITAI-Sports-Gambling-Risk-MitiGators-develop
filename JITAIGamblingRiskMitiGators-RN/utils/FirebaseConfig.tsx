import { initializeApp, getApps, getApp } from "firebase/app";
import * as firebaseAuth from 'firebase/auth';
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";
import AsyncStorage from "@react-native-async-storage/async-storage";

const getReactNativePersistence = (firebaseAuth as any).getReactNativePersistence;

const firebaseConfig = {
  apiKey: "AIzaSyCeVm6oKlaz_D089ourBXZ8Jqu4WUi0wRw",
  authDomain: "jitaimitigators.firebaseapp.com",
  projectId: "jitaimitigators",
  storageBucket: "jitaimitigators.firebasestorage.app",
  messagingSenderId: "362516980614",
  appId: "1:362516980614:web:ae4621fac9259299418207",
  measurementId: "G-3Z063CV4YC",
};

const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();

// Initialize Firebase Auth with AsyncStorage persistence
const auth = firebaseAuth.initializeAuth(app, {
	persistence: getReactNativePersistence(AsyncStorage),
  });
  
const firestore = getFirestore(app);
const storage = getStorage(app);

export { app, auth, firebaseConfig, firestore, storage };
