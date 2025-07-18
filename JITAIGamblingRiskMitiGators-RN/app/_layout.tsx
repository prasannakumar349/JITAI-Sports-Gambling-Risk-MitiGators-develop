import { DefaultTheme, ThemeProvider } from "@react-navigation/native";
import { useFonts } from "expo-font";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { useEffect, useState } from "react";
import "react-native-reanimated";
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { UserProvider } from "@/context/UserContext";
import { initializeApp, getApps } from "firebase/app";
import { firebaseConfig } from "@/utils/FirebaseConfig";

// Prevent the splash screen from auto-hiding before asset loading is complete
SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [loaded] = useFonts({
    SpaceMono: require("../assets/fonts/SpaceMono-Regular.ttf"),
  });
  const [firebaseReady, setFirebaseReady] = useState(false);

  useEffect(() => {
    if (loaded) {
      SplashScreen.hideAsync();

      // Initialize Firebase only if not already initialized
      if (!getApps().length) {
        initializeApp(firebaseConfig);
      }

      setFirebaseReady(true);
    }
  }, [loaded]);

  if (!loaded || !firebaseReady) {
    return null; // Prevent rendering until fonts and Firebase are ready
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <UserProvider>
        <ThemeProvider value={DefaultTheme}>
          <Stack>
            <Stack.Screen name="(tabs)" options={{ title: "Home", headerShown: false }} />
            <Stack.Screen name="pages/ProgressHistory" options={{ title: "Progress History" }} />
            <Stack.Screen name="+not-found" />
          </Stack>
        </ThemeProvider>
      </UserProvider>
    </GestureHandlerRootView>
  );
}
