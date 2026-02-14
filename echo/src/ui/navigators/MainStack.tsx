import React, { useState, useEffect, useRef } from 'react';
import { createNativeStackNavigator, NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useNavigation } from '@react-navigation/native';
import { ChatDetailScreen } from '@/ui/screens/chats';
import BottomTabs from './BottomTab';
import { RegistrationScreen } from '@/ui/screens/RegistrationScreen';
import { AddAccountScreen } from '@/ui/screens/AddAccountScreen';

import { THEME } from '@/constants';
import { useRegInfoContext } from '@/wrappers/RegInfoContext';

type RootStackParamList = {
  MainTabs: undefined;
  ChatDetail: any;
  AddAccount: any;
  Registration: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function ChatsStack() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const {profileReady} = useRegInfoContext();

  useEffect(() => {
    if (!profileReady) {
      navigation.reset({
        index: 0,
        routes: [{ name: 'Registration' }],
      });
    }else{
      navigation.reset({
        index: 0,
        routes: [{ name: 'MainTabs' }],
      });
    }
  }, [profileReady]);

  return (
    <Stack.Navigator screenOptions={{ headerShown: false, contentStyle: { backgroundColor: THEME.colors.bg_paper } }}>
      <Stack.Screen name="MainTabs" component={BottomTabs} />
      <Stack.Screen name="ChatDetail" component={ChatDetailScreen} />
      <Stack.Screen name="AddAccount" component={AddAccountScreen} />
      <Stack.Screen name="Registration" component={RegistrationScreen} />
    </Stack.Navigator>
  );
}