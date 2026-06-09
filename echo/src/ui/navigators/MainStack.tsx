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

// 👑 引入新加的精确搜索页面 
import { SearchHandleScreen } from '@/ui/screens/contacts/SearchHandleScreen';
import { ScanEchoCodeScreen } from '@/ui/screens/contacts/ScanEchoCodeScreen';
import { PendingSparksScreen } from '@/ui/screens/contacts/PendingSparksScreen';
import { MatchedProfileScreen } from '@/ui/screens/contacts/MatchedProfileScreen';
import { ChatRoomScreen } from '@/ui/screens/contacts/ChatRoomScreen';
import { SyncImpressionScreen } from '@/ui/screens/contacts/SyncImpressionScreen';
import { DeepProbeScreen } from '@/ui/screens/contacts/DeepProbeScreen';

// 👑 引入刚刚加的剧场对局详情页
import { StoryGameDetailScreen } from '@/ui/screens/storygame/StoryGameDetailScreen';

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
  SearchHandleScreen: { handle?: string } | undefined;
  ScanEchoCode: undefined;
  PendingSparks: undefined;
  MatchedProfileScreen: { user: any };
  ChatRoomScreen: { user: any, autoFocus?: boolean };
  SyncImpressionScreen: { user: any };
  DeepProbeScreen: { user: any };
  
  // 👑 声明剧场详情页的参数类型，目前先允许不传或传可选参数（方便后续接数据扩展）
  StoryGameDetailScreen: { sessionId?: string } | undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function MainStack() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();

  return (
    <Stack.Navigator screenOptions={{ headerShown: false, contentStyle: { backgroundColor: THEME.colors.bg_paper } }}>
      <Stack.Screen name="MainTabs" component={BottomTabs} />
      <Stack.Screen name="AddAccount" component={AddAccountScreen} />
      <Stack.Screen name="Subscription" component={SubscriptionScreen} />
      <Stack.Screen name="Store" component={StoreScreen} />
      
      <Stack.Screen name="EditProfile" component={EditProfileScreen} />
      <Stack.Screen name="MyQRCode" component={MyQRCodeScreen} />
      <Stack.Screen name="SeekScreen" component={SeekScreen} />
      
      <Stack.Screen name="SearchHandleScreen" component={SearchHandleScreen} />
      <Stack.Screen name="ScanEchoCode" component={ScanEchoCodeScreen} />
      <Stack.Screen name="PendingSparks" component={PendingSparksScreen} />
      <Stack.Screen name="MatchedProfileScreen" component={MatchedProfileScreen} />
      <Stack.Screen name="ChatRoomScreen" component={ChatRoomScreen} />
      <Stack.Screen name="SyncImpressionScreen" component={SyncImpressionScreen} />
      <Stack.Screen name="DeepProbeScreen" component={DeepProbeScreen} />
      
      {/* 👑 将剧场详情页正式注册进全局 Stack */}
      <Stack.Screen name="StoryGameDetailScreen" component={StoryGameDetailScreen} />
    </Stack.Navigator>
  );
}