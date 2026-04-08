import { StatusBar } from 'expo-status-bar';
import { StyleSheet, Text, View, Platform } from 'react-native';
import { useEffect, useState } from 'react';

import { NavigationContainer } from '@react-navigation/native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { KeyboardProvider } from "react-native-keyboard-controller";
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import Constants from 'expo-constants';
import Purchases, { LOG_LEVEL } from 'react-native-purchases';
import { GoogleSignin } from '@react-native-google-signin/google-signin';

import MainStack from '@/ui/navigators/MainStack';
import { FirebaseAuthContextProvider } from '@/wrappers/FirebaseAuthContext';
import { SignalsContextProvider } from '@/wrappers/SignalsContext';
import { RegInfoContextProvider } from '@/wrappers/RegInfoContext';
import { CoachContextProvider } from '@/wrappers/CoachContext';
import { SeekContextProvider } from '@/wrappers/SeekContext';
import { JournalsContextProvider } from '@/wrappers/JournalsContext';
import { ContactsContextProvider } from '@/wrappers/ContactsContext'
import { UpdateCheckHelper } from '@/wrappers/UpdateCheckHelper';
import { OnboardingHelper } from '@/wrappers/OnboardingHelper';
import { StageName } from '@/constants';

GoogleSignin.configure({
  webClientId: '158789665438-j0721fh4i4dokjgfr52du35qkj5pi0he.apps.googleusercontent.com',
});

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: true,
    shouldSetBadge: true,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

async function clearAllNotifications() {
  try {
    // 🗑️ 移除通知栏里所有属于你 App 的通知
    await Notifications.dismissAllNotificationsAsync();
    
    // 🔴 顺手把 App 图标上的小红点数字清零
    await Notifications.setBadgeCountAsync(0);
    
    console.log("✅ All notifications cleared & badge reset.");
  } catch (error) {
    console.error("❌ Failed to clear notifications:", error);
  }
}

export default function App() {
  const [channels, setChannels] = useState([]);
  const [notification, setNotification] = useState(undefined);

  useEffect(() => {
    if (Platform.OS === 'android') {
      Notifications.getNotificationChannelsAsync().then(value => setChannels(value ?? []));
    }
    const notificationListener = Notifications.addNotificationReceivedListener(notification => {
      setNotification(notification);
    });

    const responseListener = Notifications.addNotificationResponseReceivedListener(response => {
      console.log(response);
    });

    clearAllNotifications();

    return () => {
      notificationListener.remove();
      responseListener.remove();
    };
  }, []);

  useEffect(() => {
    Purchases.setLogLevel(LOG_LEVEL.VERBOSE);

    // Platform-specific API keys
    const iosApiKey = 'appl_XAmpGXrEfBuhJwiLzUtWuGQvDSB';
    const androidApiKey = 'test_dzULcBWOCoxWboBrPRJyIhoNktl';

    if (Platform.OS === 'ios') {
       Purchases.configure({apiKey: iosApiKey});
    } else if (Platform.OS === 'android') {
       Purchases.configure({apiKey: androidApiKey});
    }
  }, []);

  return (
    <KeyboardProvider>
      <SafeAreaProvider>
        <UpdateCheckHelper>
          <OnboardingHelper>
            <FirebaseAuthContextProvider>
              <SignalsContextProvider>
                <RegInfoContextProvider>
                  <ContactsContextProvider>
                    <CoachContextProvider>
                      <SeekContextProvider>
                        <JournalsContextProvider>
                          <NavigationContainer>
                            <MainStack />
                          </NavigationContainer>
                        </JournalsContextProvider>
                      </SeekContextProvider>
                    </CoachContextProvider>
                  </ContactsContextProvider>
                </RegInfoContextProvider>
              </SignalsContextProvider>
            </FirebaseAuthContextProvider>
          </OnboardingHelper>
        </UpdateCheckHelper>
      </SafeAreaProvider>
    </KeyboardProvider>
  );
}



