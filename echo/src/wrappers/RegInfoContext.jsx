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
  import { ProfileAPI } from '@/api';

  export const RegInfoContext = createContext(null);

  export const RegInfoContextProvider = (props) => {
    const [profileReady, setProfileReady] = useState(false);
    const [profile, setProfile] = useState(null);

    const fetchProfile = useCallback(async () => {
      const response = await ProfileAPI.fetchProfile();
      if (response.statusCode === 404){
        setProfile(null);
      }else{
        setProfile(response);
      }
    }, []);

    const updateProfile = useCallback(async (prof) => {
      const response = await ProfileAPI.updateProfile(prof);
      if (response.statusCode === 404){
        setProfile(null);
      }else{
        setProfile(response);
      }
    }, []);

    const registerProfile = useCallback(async (prof) => {
      const response = await ProfileAPI.registerProfile(prof);
      if (response.statusCode === 404){
        setProfile(null);
      }else{
        console.log(response);
        setProfile(response);
      }
    }, []);

    useEffect(() => {
      fetchProfile();
    }, [fetchProfile]);

    useEffect(() => {
      if (profile){
        setProfileReady(true);
      }
    }, [profile, setProfileReady]);

    const contextValue = useMemo(() => ({
      profileReady, profile, fetchProfile, updateProfile, registerProfile,
    }), [profileReady, profile, fetchProfile, updateProfile, registerProfile]);

    return (
      <RegInfoContext.Provider value={contextValue}>
        {props.children}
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