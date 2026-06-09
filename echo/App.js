import { StatusBar } from 'expo-status-bar';
import { 
  StyleSheet, 
  Text, 
  View, 
  Platform,
  TouchableOpacity,
  ActivityIndicator
} from 'react-native';
import { useEffect, useState } from 'react';

import { NavigationContainer } from '@react-navigation/native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { KeyboardProvider } from "react-native-keyboard-controller";
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import Constants from 'expo-constants';
import Purchases, { LOG_LEVEL } from 'react-native-purchases';
import { GoogleSignin } from '@react-native-google-signin/google-signin';

// 👑 引入 CopilotProvider
import { CopilotProvider, useCopilot } from 'react-native-copilot';

import MainStack from '@/ui/navigators/MainStack';
import { FirebaseAuthContextProvider } from '@/wrappers/FirebaseAuthContext';
import { SignalsContextProvider } from '@/wrappers/SignalsContext';
import { VoiceContextProvider } from '@/wrappers/VoiceContext';
import { RegInfoContextProvider } from '@/wrappers/RegInfoContext';
import { SeekContextProvider } from '@/wrappers/SeekContext';
import { ContactsContextProvider } from '@/wrappers/ContactsContext'
import { UpdateCheckHelper } from '@/wrappers/UpdateCheckHelper';
import { OnboardingHelper } from '@/wrappers/OnboardingHelper';
import { NotificationContextProvider } from '@/wrappers/NotificationContext';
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

// 👑 Echo 最终版高级气泡：连箭头也完美匹配！
const EchoCustomTooltip = () => {
  // 从 Hook 中解构出所需的一切
  const { 
    isFirstStep, 
    isLastStep, 
    goToNext, 
    goToPrev, 
    stop, 
    currentStep,
    arrowStyle, // 👈 核心：解构出库传递的动态箭头样式
  } = useCopilot();

  // 🛡️ 终极防御：如果底层数据还没就绪，先渲染一个幽灵转圈圈，绝不崩溃！
  if (!currentStep) {
    return (
      <View style={{ padding: 20, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator color="#FFCC99" />
      </View>
    );
  }

  return (
    // 外层加一个 View 来包含提示框和箭头
    <View style={{ flex: 1, position: 'relative' }}>
      
      {/* 👑 核心魔法：渲染指向目标的箭头 */}
      {/* 我们使用一个 View 来渲染三角形箭头，接收动态计算的 arrowStyle， */}
      {/* 然后强制覆盖默认的颜色样式为 #1c1917 (与提示框一致) */}
      <View style={[
        arrowStyle, // 👈 库计算出的动态位置样式
        { 
          // 🛡️ 防御性样式覆盖：强制将箭头颜色改为深色
          // 库可能会使用 borderBottomColor 或 borderTopColor 等来渲染三角形，
          // 为了简单和覆盖大多数情况，我们直接强制将箭头的“底色”设为深色。
          borderBottomColor: '#1c1917', 
        }
      ]} />
      
      {/* 引导气泡的主体内容 */}
      <View style={{ padding: 20 }}>
        {/* 引导文案 */}
        <Text style={{ color: '#fff', fontSize: 14, lineHeight: 22, marginBottom: 24, fontWeight: '500' }}>
          {currentStep.text}
        </Text>
        
        {/* 按钮操作区 */}
        <View style={{ flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center', gap: 16 }}>
          {!isLastStep && (
            <TouchableOpacity onPress={stop} style={{ padding: 8 }}>
              <Text style={{ color: 'rgba(255,255,255,0.4)', fontSize: 12, fontWeight: 'bold', textTransform: 'uppercase', letterSpacing: 1 }}>Skip</Text>
            </TouchableOpacity>
          )}

          {!isFirstStep && (
            <TouchableOpacity onPress={goToPrev} style={{ padding: 8 }}>
              <Text style={{ color: 'rgba(255,255,255,0.6)', fontSize: 12, fontWeight: 'bold', textTransform: 'uppercase', letterSpacing: 1 }}>Back</Text>
            </TouchableOpacity>
          )}

          <TouchableOpacity 
            onPress={() => {
              if (isLastStep) {
                stop();
              } else {
                goToNext();
              }
            }} 
            style={{ 
              backgroundColor: '#FFCC99', 
              paddingHorizontal: 20, 
              paddingVertical: 10, 
              borderRadius: 20,
              shadowColor: '#FFCC99',
              shadowOffset: { width: 0, height: 4 },
              shadowOpacity: 0.3,
              shadowRadius: 8,
              elevation: 4
            }}
          >
            <Text style={{ color: '#2A1D16', fontSize: 12, fontWeight: '900', textTransform: 'uppercase', letterSpacing: 1 }}>
              {isLastStep ? 'Got it' : 'Next'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
};

export default function App() {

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

  // 👑 新增：定义 Deep Linking 配置
  const linking = {
    prefixes: ['https://followecho.com', 'echo://'],
    config: {
      screens: {
        // 核心魔法：匹配 /inapp/profiles/@yupeng
        // 这里的 @:handle 意味着它会匹配 @ 符号，并把后面的内容提取为 route.params.handle
        SearchHandleScreen: 'inapp/profiles/@:handle',
        
        // 你可以随时在这里补充其他的路由映射
        // MainTabs: 'inapp/home',
      },
    },
  };

  return (
    <KeyboardProvider>
      <SafeAreaProvider>
        {/* 👑 CopilotProvider 包裹在这里，确保它覆盖整个 App 层级 */}
        <CopilotProvider
          // verticalOffset={Platform.OS === 'ios' ? 44 : 24} // 避开状态栏/刘海
          tooltipStyle={{
            backgroundColor: '#1c1917', // 极深灰/黑色背景，契合深网调性
            borderRadius: 16,
            padding: 0,
          }}
          stepNumberComponent={() => null} // 隐藏默认的数字圆圈标识 (保持极简)
          tooltipComponent={EchoCustomTooltip}
          // labels={{
          //   skip: "Skip",
          //   previous: "Back",
          //   next: "Next",
          //   finish: "Got it"
          // }}
        >
          <UpdateCheckHelper>
            <OnboardingHelper>
              <NotificationContextProvider>
                <FirebaseAuthContextProvider>
                  <VoiceContextProvider>
                    <SignalsContextProvider>
                      <RegInfoContextProvider>
                        <ContactsContextProvider>
                          <SeekContextProvider>
                            <NavigationContainer linking={linking}>
                              <MainStack />
                            </NavigationContainer>
                          </SeekContextProvider>
                        </ContactsContextProvider>
                      </RegInfoContextProvider>
                    </SignalsContextProvider>
                  </VoiceContextProvider>
                </FirebaseAuthContextProvider>
              </NotificationContextProvider>
            </OnboardingHelper>
          </UpdateCheckHelper>
        </CopilotProvider>
      </SafeAreaProvider>
    </KeyboardProvider>
  );
}