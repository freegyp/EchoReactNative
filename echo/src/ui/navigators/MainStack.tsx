import React, { useEffect } from 'react';
import { createNativeStackNavigator, NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useNavigation } from '@react-navigation/native';

import BottomTabs from './BottomTab';
import { RegistrationScreen } from '@/ui/screens/RegistrationScreen';
import { AddAccountScreen } from '@/ui/screens/profile/AddAccountScreen';
import { SubscriptionScreen } from '@/ui/screens/SubscriptionScreen';
import { StoreScreen } from '@/ui/screens/StoreScreen';

import { EditProfileScreen } from '@/ui/screens/profile/EditProfileScreen';
import { MyQRCodeScreen } from '@/ui/screens/profile/MyQRCodeScreen';
import { SeekScreen } from '@/ui/screens/contacts/SeekScreen';

// 👑 引入新加的精确搜索页面 (确认一下你的实际存放路径)
import { SearchHandleScreen } from '@/ui/screens/contacts/SearchHandleScreen';
import { ScanEchoCodeScreen } from '@/ui/screens/contacts/ScanEchoCodeScreen';
import { PendingSparksScreen } from '@/ui/screens/contacts/PendingSparksScreen';
import { MatchedProfileScreen } from '@/ui/screens/contacts/MatchedProfileScreen';
import { OracleLogsScreen } from '@/ui/screens/contacts/OracleLogsScreen';
import { SyncImpressionScreen } from '@/ui/screens/contacts/SyncImpressionScreen';
import { DeepProbeScreen } from '@/ui/screens/contacts/DeepProbeScreen';

import { THEME } from '@/constants';
import { useRegInfoContext } from '@/wrappers/RegInfoContext';

// 👑 在类型定义中声明新页面
type RootStackParamList = {
  MainTabs: undefined;
  AddAccount: any;
  Registration: undefined;
  Subscription: undefined;
  Store: undefined;
  EditProfile: undefined;
  MyQRCode: undefined;
  SeekScreen: undefined;
  // 👑 声明 SearchHandleScreen，并允许接受可选的 handle 字符串参数
  SearchHandleScreen: { handle?: string } | undefined;
  ScanEchoCode: undefined;
  PendingSparks: undefined;
  MatchedProfileScreen: { user: any };
  OracleLogsScreen: { user: any };
  SyncImpressionScreen: { user: any };
  DeepProbeScreen: { user: any };
};

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function MainStack() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  // const { subscriptionMarked } = useRegInfoContext();

  // useEffect(() => {
  //   if (subscriptionMarked) {
  //     navigation.reset({
  //       index: 0,
  //       routes: [{ name: 'MainTabs' }],
  //     });
  //   } else {
  //     navigation.reset({
  //       index: 0,
  //       routes: [{ name: 'Subscription' }],
  //     });
  //   }
  // }, [subscriptionMarked]);

  return (
    <Stack.Navigator screenOptions={{ headerShown: false, contentStyle: { backgroundColor: THEME.colors.bg_paper } }}>
      <Stack.Screen name="MainTabs" component={BottomTabs} />
      <Stack.Screen name="AddAccount" component={AddAccountScreen} />
      <Stack.Screen name="Subscription" component={SubscriptionScreen} />
      <Stack.Screen name="Store" component={StoreScreen} />
      
      <Stack.Screen name="EditProfile" component={EditProfileScreen} />
      <Stack.Screen name="MyQRCode" component={MyQRCodeScreen} />
      <Stack.Screen name="SeekScreen" component={SeekScreen} />
      
      {/* 👑 将 SearchHandleScreen 注册进 Stack */}
      <Stack.Screen name="SearchHandleScreen" component={SearchHandleScreen} />
      <Stack.Screen name="ScanEchoCode" component={ScanEchoCodeScreen} />
      <Stack.Screen name="PendingSparks" component={PendingSparksScreen} />
      <Stack.Screen name="MatchedProfileScreen" component={MatchedProfileScreen} />
      <Stack.Screen name="OracleLogsScreen" component={OracleLogsScreen} />
      <Stack.Screen 
        name="SyncImpressionScreen" 
        component={SyncImpressionScreen} 
        options={{ presentation: 'formSheet' }} // 👑 iOS 上会自动变成优雅的卡片式弹窗抽屉
      />
      <Stack.Screen name="DeepProbeScreen" component={DeepProbeScreen} options={{ presentation: 'formSheet' }} />
    </Stack.Navigator>
  );
}