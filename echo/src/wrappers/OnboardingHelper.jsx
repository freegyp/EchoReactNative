import React, {
    useCallback,
    useEffect,
    useMemo,
    useState
} from "react";
import { 
    StyleSheet, View, Text, 
  } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { OnboardingScreen } from "@/ui/screens/OnboardingScreen";

export function OnboardingHelper(props) {
    const [finishedInitialCheck, setFinishedInitialCheck] = useState(false);
    const [checkedOnboarding, setCheckedOnboarding] = useState(false);

    const checkOnboarding = useCallback(async () => {
        try {
            const value = await AsyncStorage.getItem('@has_seen_onboarding');
            setFinishedInitialCheck(true);
            if (value === 'true') setCheckedOnboarding(true);
            else setCheckedOnboarding(false);
        } catch (error) {
            setCheckedOnboarding(false);
        }
        console.log("Checked onboarding...");
    }, [setCheckedOnboarding, setFinishedInitialCheck,]);

    const completeOnboarding = useCallback(async () => {
        try {
          await AsyncStorage.setItem('@has_seen_onboarding', 'true');
          setFinishedInitialCheck(true);
          setCheckedOnboarding(true);
        } catch (e) {
          console.error("保存 Onboarding 状态失败", e);
        }
    }, [setFinishedInitialCheck, setCheckedOnboarding,]);

    useEffect(() => {
        checkOnboarding();
    }, [checkOnboarding, ]);

    if (!finishedInitialCheck){
        return <View />;
    }

    if (checkedOnboarding) {
        return props.children;
    }

    return <OnboardingScreen finishOnboarding={completeOnboarding} />;
}