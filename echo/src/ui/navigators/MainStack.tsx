import React, { useState, useEffect, useRef } from 'react';
import { createNativeStackNavigator, NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useNavigation } from '@react-navigation/native';
// import { ChatDetailScreen } from '@/ui/screens/chats';
import BottomTabs from './BottomTab';
import { RegistrationScreen } from '@/ui/screens/RegistrationScreen';
import { AddAccountScreen } from '@/ui/screens/AddAccountScreen';
import { SubscriptionScreen } from '@/ui/screens/SubscriptionScreen';
import { StoreScreen } from '@/ui/screens/StoreScreen';

import { THEME } from '@/constants';
// import { useRegInfoContext } from '@/wrappers/RegInfoContext';

type RootStackParamList = {
  MainTabs: undefined;
  // ChatDetail: any;
  AddAccount: any;
  Registration: undefined;
  Subscription: undefined;
  Store: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function MainStack() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  // const {profileReady, profile} = useRegInfoContext();

  // useEffect(() => {
  //   if (!profileReady) {
  //     navigation.reset({
  //       index: 0,
  //       routes: [{ name: 'Registration' }],
  //     });
  //   }else if(!(profile as any).attributes?.subscription_tier){
  //     navigation.reset({
  //       index: 0,
  //       routes: [{ name: 'Subscription' }],
  //     });
  //   }else{
  //     navigation.reset({
  //       index: 0,
  //       routes: [{ name: 'MainTabs' }],
  //     });
  //   }
  // }, [profileReady, profile]);

  return (
    <Stack.Navigator screenOptions={{ headerShown: false, contentStyle: { backgroundColor: THEME.colors.bg_paper } }}>
      {/* <Stack.Screen name="MainTabs" component={BottomTabs} /> */}
      {/* <Stack.Screen name="ChatDetail" component={ChatDetailScreen} /> */}
      <Stack.Screen name="AddAccount" component={AddAccountScreen} />
      <Stack.Screen name="Subscription" component={SubscriptionScreen} />
      <Stack.Screen name="Registration" component={RegistrationScreen} />
      <Stack.Screen name="Store" component={StoreScreen} />
    </Stack.Navigator>
  );
}