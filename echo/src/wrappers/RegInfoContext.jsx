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

import { GlobalMendModal } from '@/ui/unit/GlobalMendModal';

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

  const [isCompletenessLoaded, setIsCompletenessLoaded] = useState(false);
  const [isPersonalInfoComplete, setIsPersonalInfoComplete] = useState(false);
  
  const [isMendModalOpen, setIsMendModalOpen] = useState(false);
  const [mendQuestion, setMendQuestion] = useState(null);
  const [isMending, setIsMending] = useState(false);

  const fetchProfileCompleteness = useCallback(async () => {
    try {
      setIsCompletenessLoaded(false);
      const res = await ProfileAPI.getGraphCompleteness();
      console.log("Graph complete results:", res);
      setIsPersonalInfoComplete(res.is_complete);

      // if (!res.data.is_complete) {
      //   setMendQuestion(res.question); // 例如: "最近一次让你感到绝对宁静的时刻是什么？"
      // }
    } catch (e) {
      console.error(e);
      // 容错处理：获取失败时，为了不卡死用户，可以先放行，或者提示网络错误
      setIsPersonalInfoComplete(true); 
    } finally {
      setIsCompletenessLoaded(true);
    }
  }, [setIsCompletenessLoaded, setIsPersonalInfoComplete,]);

  // 👑 新增：打开 Modal 并极速获取题目
  const openGlobalMendModal = useCallback(async () => {
    setIsMendModalOpen(true);
    setMendQuestion(null); // 清空上次的题目，显示加载中
    try {
      const res = await ProfileAPI.getQuickMendQuestion();
      if (res.status === 'success' && res.question) {
        setMendQuestion(res.question);
      }
    } catch (e) {
      console.error("Failed to fetch mend question", e);
      // 兜底防卡死
      setMendQuestion({
        category: "fallback",
        question: "If you had to brand yourself with one brutally accurate 'toxic' trait, what is it?"
      });
    }
  }, [setIsMendModalOpen, setMendQuestion, ]);

  // 👑 新增：提交答案，走异步队列并监听 Signal
  const submitGlobalMendAnswer = useCallback(async (answerText) => {
    if (!firebaseUser || !mendQuestion) return;
    setIsMending(true);
    
    try {
      // 构造 Pydantic 需要的 Payload
      const payload = {
        // 如果你需要顺便更新 gender 和 dob，可以从 profile 里取
        // gender: profile?.gender,
        // dob: profile?.dob,
        quick_answer: {
          question: mendQuestion.question,
          answer: answerText
        }
      };

      const res = await ProfileAPI.submitQuickMendAnswer(payload);
      const reqId = res.request_id; // 从后端的返回中拿到 request_id

      // 监听 Cloud Tasks (Worker) 处理完毕的信号
      // 假设你在后端的事件类型叫 "quick_mend_success" 或 "quick_mend_error"
      waitForSignal(reqId, (signalPayload, eventType) => {
        setIsMending(false);
        if (eventType === "archive_mended_success") {
          // 处理成功，关闭弹窗，刷新结界状态和图谱
          setIsMendModalOpen(false);
          fetchProfileCompleteness();
          // 你也可以在这里加个轻微震动反馈 Haptics
        } else {
          Alert.alert("Graph Sync Failed", signalPayload.message || "Something went wrong in the void.");
        }
      });
    } catch (e) {
      console.error("Submit mend answer failed", e);
      setIsMending(false);
      Alert.alert("Transmission Error", "Failed to send echo. Try again.");
    }
  }, [firebaseUser, mendQuestion, waitForSignal, fetchProfileCompleteness, setIsMending,
    setIsMendModalOpen, 
  ]);

  useEffect(() => {
    if (profile?.nickname) {
      fetchProfileCompleteness();
    }
  }, [profile, fetchProfileCompleteness,]);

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

  const uploadAvatarImage = useCallback(async (localUri) => {
    if (firebaseUser) {
      await ProfileAPI.uploadAvatarImage(localUri);
    }
  }, [firebaseUser,]);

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
    setPhotoAnalysisError, uploadPhotoForAnalysis, waitlistResults, deleteUserLink, isCompletenessLoaded,
    isPersonalInfoComplete, openGlobalMendModal, uploadAvatarImage,
  }), [profile, updateProfile, submitOnboardingSurvey, graphTags, socialLinks, subscriptionMarked,
    createOrUpdateUserLink,  markFreemiumSubscription, isPremium, isPhotoAnalyzing, photoAnalysisError,
    setPhotoAnalysisError, uploadPhotoForAnalysis, waitlistResults, deleteUserLink, isCompletenessLoaded,
    isPersonalInfoComplete, openGlobalMendModal, uploadAvatarImage,
  ]);

  return (
    <RegInfoContext.Provider value={contextValue}>
      {
        profile?.nickname ? (
          profile.account_status === 'BANNED' ? <BannedScreen /> : (
            <>
              {props.children}
              {/* 👑 将 Modal 挂载在这里，只要登录了就能随时唤起 */}
              <GlobalMendModal 
                isOpen={isMendModalOpen} 
                onClose={() => !isMending && setIsMendModalOpen(false)}
                questionObj={mendQuestion}
                onSubmit={submitGlobalMendAnswer}
                isSubmitting={isMending}
              />
            </>
          )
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