import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useRef,
} from "react";
import {
  Alert,
  // AsyncStorage,
} from 'react-native';
import { useAuthenticator } from "@aws-amplify/ui-react-native";
import Purchases from 'react-native-purchases';

import { ProfileAPI } from '@/api';
import { LoadingScreen } from '@/ui/screens/LoadingScreen';

export const RegInfoContext = createContext(null);

export const RegInfoContextProvider = (props) => {
  const { signOut } = useAuthenticator();

  const [profileReady, setProfileReady] = useState(false);
  const [profile, setProfile] = useState(null);
  const [profileChecked, setProfileChecked] = useState(false);

  const markFreeSubscription = useCallback(async () => {
    const response = await ProfileAPI.markFreeSubscription();
    if (response.statusCode === 404){
      setProfile(null);
    }else{
      setProfile(response);
    }
    setProfileChecked(true);
  }, [setProfileChecked, setProfile,]);

  const fetchProfile = useCallback(async () => {
    const response = await ProfileAPI.fetchProfile();
    if (response.statusCode === 404){
      setProfile(null);
    }else{
      setProfile(response);
    }
    setProfileChecked(true);
  }, [setProfileChecked, setProfile,]);

  const updateProfile = useCallback(async (prof) => {
    const response = await ProfileAPI.updateProfile(prof);
    if (response.statusCode === 404){
      setProfile(null);
    }else{
      setProfile(response);
    }
    setProfileChecked(true);
  }, [setProfileChecked, setProfile,]);

  const registerProfile = useCallback(async (prof) => {
    const response = await ProfileAPI.registerProfile(prof);
    if (response.statusCode === 404){
      setProfile(null);
    }else{
      console.log(response);
      setProfile(response);
    }
    setProfileChecked(true);
  }, [setProfileChecked, setProfile,]);

  const registerPushNotifications = useCallback(async () => {
    const response = await ProfileAPI.registerPushNotifications();
    console.log('🔗 ProfileAPI.registerPushNotifications response:', response);
  }, []);

  const signOutAndClearProfile = useCallback(async () => {
    await ProfileAPI.unregisterPushNotifications();
    await Purchases.logOut();
    await signOut();
    setProfile(null);
    setProfileReady(false);
    setProfileChecked(false);
  }, [signOut, setProfile, setProfileReady, setProfileChecked]);

  useEffect(() => {
    if (profile){
      (async () => {
        try {
          // 1. 初始化 SDK (如果你还没做的话)
          if (!Purchases.isConfigured()) {
             Purchases.configure({ apiKey: "appl_XAmpGXrEfBuhJwiLzUtWuGQvDSB" });
          }
      
          // 2. 🔥 将苹果的匿名身份与你的业务 UUID 强行绑定 🔥
          const { customerInfo, created } = await Purchases.logIn(profile._id);
          
          console.log("RevenueCat 身份绑定成功!", customerInfo);
          
        } catch (e) {
          console.error("RevenueCat 绑定失败", e);
        }
      })();
    }
  }, [profile,]);

  useEffect(() => {
    fetchProfile();
  }, [fetchProfile]);

  useEffect(() => {
    if (profile){
      setProfileReady(true);
    }
  }, [profile, setProfileReady]);

  useEffect(() => {
    (async () => {
      if (profileReady){
        await registerPushNotifications();
      }
    })();
  }, [registerPushNotifications, profileReady]);

  const contextValue = useMemo(() => ({
    profileReady, profile, fetchProfile, updateProfile, registerProfile, signOutAndClearProfile,
    markFreeSubscription,
  }), [
    profileReady, profile, fetchProfile, updateProfile, registerProfile, signOutAndClearProfile,
    markFreeSubscription,
  ]);

  return (
    <RegInfoContext.Provider value={contextValue}>
      {
        profileChecked ? props.children : (
          <LoadingScreen />
        )
      }
    </RegInfoContext.Provider>
  );
};

export const useRegInfoContext = () => {
  const ctx = useContext(RegInfoContext)
  if ( ctx === null ) {
    throw new Error(`You're not supposed to access registration info context without an ancetor provider for it`)
  }
  return ctx
};