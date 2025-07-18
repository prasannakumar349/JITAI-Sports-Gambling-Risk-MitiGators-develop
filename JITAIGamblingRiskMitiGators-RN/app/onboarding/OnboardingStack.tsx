import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import Welcome from "@/app/pages/Welcome";
import AuthLogIn from "@/app/pages/AuthLogIn";
import AuthSignUp from "@/app/pages/AuthSignUp";
import BasicInfo from "@/app/pages/OnboardingBasicInfo";
import OnboardingGoals from "@/app/pages/OnboardingGoals";

const Onboarding = createNativeStackNavigator();

export default function OnboardingStack() {
  return (
    <Onboarding.Navigator>
      <Onboarding.Screen
        name="Welcome"
        component={Welcome}
        options={{ headerShown: false }}
      />
      <Onboarding.Screen
        name="AuthSignUp"
        component={AuthSignUp}
		    options={{ headerShown: false }}
      />
      <Onboarding.Screen
        name="AuthLogIn"
        component={AuthLogIn}
		    options={{ headerShown: false }}
      />
      <Onboarding.Screen
        name="OnboardingBasicInfo"
        component={BasicInfo}
		    options={{ headerShown: false }}
      />
      <Onboarding.Screen
        name="OnboardingGoals"
        component={OnboardingGoals}
		    options={{ headerShown: false }}
      />
    </Onboarding.Navigator>
  );
}