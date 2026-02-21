import { StatusBar } from 'expo-status-bar';
import { StyleSheet, Text, View, Platform } from 'react-native';
import { useEffect, useState } from 'react';
import { Amplify } from 'aws-amplify';
import { Authenticator, useAuthenticator } from "@aws-amplify/ui-react-native";
import { fetchAuthSession, getCurrentUser } from 'aws-amplify/auth';
import { NavigationContainer } from '@react-navigation/native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import config from './amplify_outputs.json';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import Constants from 'expo-constants';
import Purchases, { LOG_LEVEL } from 'react-native-purchases';

import MainStack from '@/ui/navigators/MainStack';
import { RegInfoContextProvider } from '@/wrappers/RegInfoContext';
import { WSConnContextProvider } from '@/wrappers/WSConnContext';
import { ContactsContextProvider } from '@/wrappers/ContactsContext'
import { ChatContextProvider } from '@/wrappers/ChatContext';
import { UpdateCheckHelper } from '@/wrappers/UpdateCheckHelper';
import { OnboardingHelper } from '@/wrappers/OnboardingHelper';
import { StageName } from '@/constants';

// ------------------------------------------------------------------
// 🚀 步骤 1: 先让 Amplify 自动解析 Gen 2 配置
// 这会确保 Auth 和 Data (GraphQL) 被正确加载并转换为 camelCase
// ------------------------------------------------------------------
Amplify.configure(config);

// ------------------------------------------------------------------
// 🚀 步骤 2: 获取解析后的配置，并追加 REST API
// ------------------------------------------------------------------

// 1. 拿到刚才自动生成的干净配置
const existingConfig = Amplify.getConfig();

// 2. 从原始 JSON 中提取我们的自定义 REST 信息
const customApi = config.custom?.EchoBackend;

// 3. 重新配置，把 REST 缝合进去
if (customApi) {
  Amplify.configure({
    ...existingConfig, // 保留现有的 Auth 和 GraphQL
    API: {
      ...existingConfig.API, // 🔥 关键：保留自动生成的 GraphQL 配置
      REST: {
        EchoBackend: {
          endpoint: customApi.endpoint,
          region: customApi.region,
          authorizationType: customApi.authorizationType,
          paths: ['/'] // 🚨 必不可少的路径匹配符
        }
      }
    }
  });
}

console.log('Amplify Config:', JSON.stringify(Amplify.getConfig(), null, 2));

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
    <SafeAreaProvider>
      <UpdateCheckHelper>
        <OnboardingHelper>
          <Authenticator.Provider>
            <Authenticator>
              <RegInfoContextProvider>
                <WSConnContextProvider>
                  <ContactsContextProvider>
                      <ChatContextProvider>
                        <NavigationContainer>
                          <MainStack />
                        </NavigationContainer>
                      </ChatContextProvider>
                  </ContactsContextProvider>
                </WSConnContextProvider>
              </RegInfoContextProvider>
            </Authenticator>
          </Authenticator.Provider>
        </OnboardingHelper>
      </UpdateCheckHelper>
    </SafeAreaProvider>
  );
}

