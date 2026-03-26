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
  const [graphTags, setGraphTags] = useState([]);
  const [socialLinks, setSocialLinks] = useState([]);

  const tagsOnUpdate = useCallback(async (exists) => {
    if (exists){
      const res = await ProfileAPI.getGraphTraits();
      setGraphTags(res.tags);
    }else{
      setGraphTags([]);
    }
  }, [setGraphTags]);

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

  const createOrUpdateUserLink = useCallback(async (socialLink) => {
    if (firebaseUser) {
      await ProfileAPI.createOrUpdateUserLink(socialLink);
    }
  }, [firebaseUser]);

  useEffect(() => {
    if (firebaseUser) {
      const unsubscribeProf = ProfileAPI.subscribeToProfile(firebaseUser.uid, setProfile);
      const unsubscribeTags = ProfileAPI.subscribeToGraphTraits(firebaseUser.uid, tagsOnUpdate);
      const unsubscribeSocL = ProfileAPI.subscribeToCurrentUserLinks(firebaseUser.uid, setSocialLinks);

      return () => {
        unsubscribeProf();
        unsubscribeTags();
        unsubscribeSocL();
      };
    }
  }, [firebaseUser, setProfile, tagsOnUpdate]);

  const contextValue = useMemo(() => ({
    profile, updateProfile, submitOnboardingSurvey, graphTags, socialLinks, createOrUpdateUserLink
  }), [profile, updateProfile, submitOnboardingSurvey, graphTags, socialLinks, createOrUpdateUserLink]);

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