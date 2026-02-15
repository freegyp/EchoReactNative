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

import { ProfileAPI } from '@/api';
import { LoadingScreen } from '@/ui/screens/LoadingScreen';

export const RegInfoContext = createContext(null);

export const RegInfoContextProvider = (props) => {
  const { signOut } = useAuthenticator();

  const [profileReady, setProfileReady] = useState(false);
  const [profile, setProfile] = useState(null);
  const [profileChecked, setProfileChecked] = useState(false);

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
    await signOut();
    setProfile(null);
    setProfileReady(false);
    setProfileChecked(false);
  }, [signOut, setProfile, setProfileReady, setProfileChecked]);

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
  }), [profileReady, profile, fetchProfile, updateProfile, registerProfile, signOutAndClearProfile]);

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