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
// import firestore from '@react-native-firebase/firestore';
import Purchases from 'react-native-purchases';

import { ProfileAPI } from '@/api';
import { LoadingScreen } from '@/ui/screens/LoadingScreen';
import { RegistrationScreen } from '@/ui/screens/RegistrationScreen';

import { useFirebaseAuthContext } from '@/wrappers/FirebaseAuthContext';

// import { THEME } from '@/constants';

export const RegInfoContext = createContext(null);

export const RegInfoContextProvider = (props) => {
  const { firebaseUser } = useFirebaseAuthContext();
  const [profile, setProfile] = useState(null);

  const updateProfile = useCallback(async (_profile) => {
    if (firebaseUser) {
      await ProfileAPI.updateProfile(_profile);
    }
  }, [firebaseUser]);

  const submitOnboardingSurvey = useCallback(async (survey) => {
    if (firebaseUser) {
      await ProfileAPI.submitOnboardingSurvey(survey);
    }
  }, [firebaseUser]);

  useEffect(() => {
    if (firebaseUser) {
      const unsubscribe = ProfileAPI.subscribeToProfile(firebaseUser.uid, setProfile);

      return () => {
        unsubscribe();
      };
    }
  }, [firebaseUser, setProfile]);

  const contextValue = useMemo(() => ({
    profile, updateProfile, submitOnboardingSurvey,
  }), [profile, updateProfile, submitOnboardingSurvey,]);

  return (
    <RegInfoContext.Provider value={contextValue}>
      {
        profile ? props.children : <RegistrationScreen />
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