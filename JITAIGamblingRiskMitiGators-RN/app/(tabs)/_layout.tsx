// app/(tabs)/_layout.tsx (or TabNavigator.tsx)
import React, { useState, useEffect } from "react";
import { ActivityIndicator, View } from "react-native";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";

import HomeScreen from "@/app/pages/HomeScreen";
import PopularGames from "@/app/pages/PopularGames";
import NCAAGames from "@/app/pages/NCAAGames";
import Notifications from "@/app/pages/Notifications";
import Profile from "@/app/pages/Profile";
import OnboardingStack from "@/app/onboarding/OnboardingStack";

import { useUser } from "@/context/UserContext";

const Tab = createBottomTabNavigator();

export default function TabNavigator() {
  const [hasOnboarded, setHasOnboarded] = useState(false);
  const { user, loading } = useUser();

  useEffect(() => {
    async function checkOnboarding() {
      try {
        const status = await AsyncStorage.getItem("hasCompletedOnboarding");
        //AsyncStorage.removeItem("hasCompletedOnboarding"); // For testing
        setHasOnboarded(status === "true");
      } catch (err) {
        console.error("Error reading onboarding status:", err);
      } finally {
        //setLoading(false);
      }
    }
    checkOnboarding();
  }, []);

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  if (!hasOnboarded || !user) {
    if (!hasOnboarded) {
      console.log("Onboarding not completed");

      if (user) {
        console.log("But the user is logged in...");
        setHasOnboarded(true);
      }
    }
    console.log("Either onboarding not completed or user not logged in");
    return <OnboardingStack />;
  }

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ focused, color, size }) => {
          let iconName;
          if (route.name === "Home") iconName = focused ? "home" : "home-outline";
          else if (route.name === "Popular") iconName = focused  ? "star" : "star-outline";
          else if (route.name === "Schedule") iconName = focused ? "calendar" : "calendar-outline";
          else if (route.name === "Notifications") iconName = focused ? "notifications" : "notifications-outline";
          else if (route.name === "Profile") iconName = focused ? "person" : "person-outline";

          return <Ionicons name={iconName} size={size} color={color} />;
        },
        tabBarActiveTintColor: "black",
        tabBarInactiveTintColor: "gray",
        headerShown: true,
      })}
    >
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="Schedule" component={NCAAGames} />
      <Tab.Screen name="Popular" component={PopularGames} />
      <Tab.Screen name="Notifications" component={Notifications} />
      <Tab.Screen name="Profile" component={Profile} />
    </Tab.Navigator>
  );
}

