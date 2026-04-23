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
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { ProfileAPI } from '@/api';

import { BannedScreen } from '@/ui/screens/BannedScreen';
import { LoadingScreen } from '@/ui/screens/LoadingScreen';
import { RegistrationScreen } from '@/ui/screens/RegistrationScreen';

import { useFirebaseAuthContext } from '@/wrappers/FirebaseAuthContext';
import { useSignalsContext } from "@/wrappers/SignalsContext";

export const RegInfoContext = createContext(null);

export const RegInfoContextProvider = (props) => {
  const { firebaseUser } = useFirebaseAuthContext();
  const { waitForSignal } = useSignalsContext();

  const [profile, setProfile] = useState(null);
  const [graphTags, setGraphTags] = useState([]);
  const [socialLinks, setSocialLinks] = useState([]);
  const [subscriptionMarked, setSubscriptionMarked] = useState(false);

  const [waitlistResults, setWaitlistResults] = useState(null);
  const [waitlistChecked, setWaitlistChecked] = useState(false);

  const [isPhotoAnalyzing, setIsPhotoAnalyzing] = useState(false);
  const [photoAnalysisError, setPhotoAnalysisError] = useState(null);

  const uploadPhotoForAnalysis = useCallback(async (localUri, onSuccess) => {
    if (firebaseUser) {
      setIsPhotoAnalyzing(true);
      setPhotoAnalysisError(null);
      const res = await ProfileAPI.uploadImageForAnalysis(localUri);
      const reqId = res.request_id;

      waitForSignal(reqId, (payload, eventType) => {
        setIsPhotoAnalyzing(false);
        if (eventType === "echo_lens_success") {
          onSuccess();
        }else if (eventType === "echo_lens_error" || eventType === "echo_lens_rejected") {
          setPhotoAnalysisError(payload.message);
        }
      });
    }
  }, [firebaseUser, waitForSignal, setIsPhotoAnalyzing, setPhotoAnalysisError,]);

  const isPremium = useMemo(() => {
    if (profile?.subscription_tier === "premium") {
      return true;
    }
    return false;
  }, [profile,]);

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

  const deleteUserLink = useCallback(async (linkId) => {
    if (firebaseUser) {
      await ProfileAPI.deleteUserLink(linkId);
    }
  }, [firebaseUser]);

  const markFreemiumSubscription = useCallback(async () => {
    if (firebaseUser) {
      await ProfileAPI.markFreemiumSubscription();
    }
  }, [firebaseUser]);

  const syncUserTimezone = useCallback(async () => {
    try {
      if (!firebaseUser) return;

      const currentTz = Intl.DateTimeFormat().resolvedOptions().timeZone;
      if (!currentTz) return;

      const cachedTz = await AsyncStorage.getItem('@user_timezone');

      if (currentTz === cachedTz) {
        return;
      }

      await ProfileAPI.updateTimezone(currentTz);
      await AsyncStorage.setItem('@user_timezone', currentTz);
    } catch (error) {
      console.error('[Timezone Sync] Local execution error', error);
    }
  }, [firebaseUser,]);

  useEffect(() => {
    if (firebaseUser) {
      syncUserTimezone();
    }
  }, [firebaseUser, syncUserTimezone,]);

  useEffect(() => {
    if (profile && profile.subscription_tier) {
      setSubscriptionMarked(true);
    }else{
      setSubscriptionMarked(false);
    }
  }, [profile, setSubscriptionMarked,]);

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

  useEffect(() => {
    (async () => {
      if (firebaseUser) {
        if (!waitlistChecked) {
          const res = await ProfileAPI.fetchWaitlistResults(firebaseUser.email);
          setWaitlistChecked(true);
          setWaitlistResults(res);
        }
      }
    })();
  }, [firebaseUser, setWaitlistResults, waitlistChecked, setWaitlistChecked])

  const contextValue = useMemo(() => ({
    profile, updateProfile, submitOnboardingSurvey, graphTags, socialLinks, subscriptionMarked,
    createOrUpdateUserLink, markFreemiumSubscription, isPremium, isPhotoAnalyzing, photoAnalysisError,
    setPhotoAnalysisError, uploadPhotoForAnalysis, waitlistResults, deleteUserLink
  }), [profile, updateProfile, submitOnboardingSurvey, graphTags, socialLinks, subscriptionMarked,
    createOrUpdateUserLink,  markFreemiumSubscription, isPremium, isPhotoAnalyzing, photoAnalysisError,
    setPhotoAnalysisError, uploadPhotoForAnalysis, waitlistResults, deleteUserLink
  ]);

  return (
    <RegInfoContext.Provider value={contextValue}>
      {
        profile?.nickname ? (
          profile.account_status === 'BANNED' ? <BannedScreen /> : props.children
        ) : (
          waitlistChecked ? <RegistrationScreen /> : <LoadingScreen />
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