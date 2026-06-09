import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { 
  StyleSheet, Text, View, ScrollView, TextInput, 
  TouchableOpacity, Image,
  Platform, ActivityIndicator, Alert,
  Keyboard, //TouchableWithoutFeedback
} from 'react-native';
// import { KeyboardAvoidingView } from 'react-native-keyboard-controller';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { SafeAreaView } from 'react-native-safe-area-context';
import { 
  ArrowRight, Cpu, Compass, BrainCircuit, Sparkles, MapPin, BatteryCharging, ShieldAlert,
  Camera, UserPlus, AtSign, CheckCircle, X, Loader2, Mic,
} from 'lucide-react-native';
import * as ImagePicker from 'expo-image-picker'; 

// --- Reanimated & BlurView Imports ---
import Animated, { FadeIn, FadeOut, FadeInDown, FadeInRight, FadeOutLeft } from 'react-native-reanimated';

import { ProfileAPI } from '@/api';
import { useRegInfoContext } from '@/wrappers/RegInfoContext';
import { useVoiceContext } from '@/wrappers/VoiceContext';
import { THEME } from '@/constants';

const styles = StyleSheet.create({
  // Shared Typography & Layout
  labelRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  labelText: { fontSize: 12, fontWeight: 'bold', color: THEME.colors.text_secondary, textTransform: 'uppercase', letterSpacing: 1 },
  
  // --- Onboarding Screen Styles ---
  onboardingContainer: { flexGrow: 1, padding: 24, paddingTop: Platform.OS === 'ios' ? 40 : 24 },
  processingContainerFull: { flex: 1, backgroundColor: THEME.colors.bg_paper, alignItems: 'center', justifyContent: 'center' },
  onboardingProgressHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 40 },
  onboardingDot: { height: 6, borderRadius: 3 },
  onboardingDotActive: { width: 32, backgroundColor: THEME.colors.accent },
  onboardingDotPast: { width: 16, backgroundColor: 'rgba(255, 126, 103, 0.4)' },
  onboardingDotFuture: { width: 16, backgroundColor: '#f0dcd3' },
  onboardingProgressText: { fontSize: 10, fontWeight: 'bold', color: THEME.colors.text_secondary, textTransform: 'uppercase', letterSpacing: 2 },
  onboardingContent: { flex: 1, justifyContent: 'center' },
  stepContainer: { flex: 1 },
  stepContainerCenter: { flex: 1, justifyContent: 'center' },
  stepTitle: { fontSize: 32, fontWeight: '900', color: THEME.colors.text_primary, marginBottom: 8, letterSpacing: -0.5 },
  stepSubtitle: { fontSize: 14, color: THEME.colors.text_secondary, lineHeight: 22 },
  
  // 👑 Avatar Styles
  avatarSection: { alignItems: 'center', marginBottom: 32 },
  avatarWrapper: { width: 100, height: 100, borderRadius: 50, backgroundColor: '#fff', borderWidth: 2, borderColor: THEME.colors.border, alignItems: 'center', justifyContent: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.1, shadowRadius: 16, elevation: 5 },
  avatarImage: { width: '100%', height: '100%', borderRadius: 50 },
  avatarPlaceholderText: { fontSize: 40, fontWeight: '900', color: THEME.colors.accent },
  cameraBadge: { position: 'absolute', bottom: -4, right: -4, width: 36, height: 36, borderRadius: 18, backgroundColor: THEME.colors.bg_contrast, alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: THEME.colors.bg_paper },

  obInputBox: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderWidth: 2, borderColor: 'transparent', borderRadius: 16, paddingHorizontal: 16, marginTop: 8 },
  obInputBoxActive: { borderColor: THEME.colors.accent, backgroundColor: '#fff9f2' },
  obInput: { flex: 1, paddingVertical: 16, fontSize: 18, color: THEME.colors.text_primary },
  obInputPrefix: { fontSize: 18, color: THEME.colors.accent, fontWeight: 'bold', marginRight: 4 },

  obGenderBtn: { flex: 1, paddingVertical: 14, borderRadius: 16, borderWidth: 2, borderColor: 'transparent', backgroundColor: '#fff', alignItems: 'center' },
  obGenderBtnActive: { borderColor: THEME.colors.accent, backgroundColor: '#fff9f2' },
  obGenderBtnText: { fontSize: 14, fontWeight: 'bold', color: '#9c8980' },
  obGenderBtnTextActive: { color: THEME.colors.accent },
  
  chatBubble: { backgroundColor: '#fff', padding: 24, borderRadius: 32, borderTopLeftRadius: 4, borderWidth: 1, borderColor: '#ffedd5', marginBottom: 32, maxWidth: '95%' },
  chatBubbleText: { fontSize: 24, fontWeight: '900', color: THEME.colors.text_primary, lineHeight: 32 },
  obTextArea: { fontSize: 20, color: THEME.colors.text_primary, borderBottomWidth: 1.5, borderBottomColor: 'rgba(156, 137, 128, 0.2)', paddingBottom: 16, minHeight: 100, textAlignVertical: 'top' },
  
  tagsContainer: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  obTagBtn: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: 20, backgroundColor: '#fff', borderWidth: 1, borderColor: '#f0dcd3' },
  obTagBtnActive: { backgroundColor: THEME.colors.accent, borderColor: THEME.colors.accent },
  obTagBtnText: { fontSize: 14, fontWeight: 'bold', color: '#9c8980' },
  obTagBtnTextActive: { color: '#fff' },
  
  onboardingFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 32, paddingBottom: Platform.OS === 'ios' ? 20 : 0 },
  obBackBtn: { paddingVertical: 12, paddingHorizontal: 16 },
  obBackBtnText: { fontSize: 14, fontWeight: 'bold', color: THEME.colors.text_secondary },
  obNextBtn: { height: 56, paddingHorizontal: 32, borderRadius: 28, backgroundColor: THEME.colors.bg_contrast, flexDirection: 'row', alignItems: 'center', gap: 8 },
  obNextBtnText: { fontSize: 18, fontWeight: 'bold', color: '#fff' },
  disabledBtn: { backgroundColor: THEME.colors.bg_disabled },
  disabledBtnText: { color: THEME.colors.text_disabled },
  skipBtn: { backgroundColor: 'transparent', borderWidth: 2, borderColor: THEME.colors.border },
  skipBtnText: { color: THEME.colors.text_secondary },
});

// 👑 极简版冷启动：不装逼，不考验文学素养，只问最核心的
const ONBOARDING_QUESTIONS = [
  {
    id: 'intentInfo',
    type: 'text',
    icon: Compass,
    label: 'Current Objective', // 极其直白
    question: 'What are you actually looking for right now?', 
    placeholder: 'e.g., Co-founder, gym buddy, dating, or just bored...',
  },
  {
    id: 'stateTags',
    type: 'tags',
    icon: Cpu,
    label: 'Cold Start Tags',
    question: 'Pick up to 3 tags to tune your initial radar.',
  }
];

// 标签也改得更加直白和视觉化，方便直接喂给 Feed API 搜图片
const AVAILABLE_TAGS = [
  '#Building', '#Exploring', '#HermitMode', 
  '#SociallyExhausted', '#LookingForTrouble', 
  '#Romantic', '#StrictlyBusiness', '#Aesthetics', '#NightOwl'
];

export const RegistrationScreen = () => {
  const { updateProfile, uploadAvatarImage, submitOnboardingSurvey, waitlistResults } = useRegInfoContext();
    
  const { requestVoiceInput } = useVoiceContext();

  const [step, setStep] = useState(1);
  const [isProcessing, setIsProcessing] = useState(false);
  
  const [formData, setFormData] = useState({
    name: '',
    handle: '', 
    gender: '',
    dob: '',
    avatarUri: null
  });

  const [surveyData, setSurveyData] = useState({
    locationInfo: '',
    sundayInfo: '',
    ickInfo: '',
    intentInfo: '',
    stateTags: []
  });

  const surveyPayload = useMemo(() => {
    const pairs = [];
    ONBOARDING_QUESTIONS.forEach(q => {
      const rawValue = surveyData[q.id];
      const answerString = Array.isArray(rawValue) ? rawValue.join(', ') : rawValue;
      if (answerString && answerString.trim() !== '') {
        pairs.push({
          question: q.label.replace('Extracting: ', ''), 
          answer: answerString.trim()
        });
      }
    });
    return { qa_pairs: pairs };
  }, [surveyData]);

  const TOTAL_STEPS = 1 + ONBOARDING_QUESTIONS.length;

  const handlePickAvatar = async () => {
    let result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.5,
    });

    if (!result.canceled) {
      setFormData(prev => ({ ...prev, avatarUri: result.assets[0].uri }));
    }
  };

  const handleTagToggle = useCallback((tag) => {
      setSurveyData(prev => {
        if (prev.stateTags.includes(tag)) {
          return { ...prev, stateTags: prev.stateTags.filter(t => t !== tag) };
        }
        if (prev.stateTags.length >= 3) return prev; 
        return { ...prev, stateTags: [...prev.stateTags, tag] };
      });
  }, []);

  const handleDobChange = useCallback((text) => {
    let cleaned = text.replace(/\D/g, '');
    if (cleaned.length > 8) cleaned = cleaned.substring(0, 8);
    let formatted = cleaned;
    if (cleaned.length > 6) {
      formatted = `${cleaned.substring(0, 4)}-${cleaned.substring(4, 6)}-${cleaned.substring(6)}`;
    } else if (cleaned.length > 4) {
      formatted = `${cleaned.substring(0, 4)}-${cleaned.substring(4)}`;
    }
    setFormData(prev => ({ ...prev, dob: formatted }));
  }, [setFormData]);

  const handleComplete = useCallback(async (is_full_survey = true) => {
    try {
      // 👑 1. 首先提交基础文本资料
      const payload = {
        nickname: formData.name.trim(),
        gender: formData.gender.toLowerCase(), // 确保后端的 GenderEnum 接受全小写
        dob: formData.dob,
      };

      // 只有当 handle 真正有内容时，才附带上去
      const cleanedHandle = formData.handle.toLowerCase().trim();
      if (cleanedHandle.length >= 3) {
        payload.handle = cleanedHandle;
      }

      await updateProfile(payload);

      // 👑 2. 如果用户选择了头像，则调用专用通道上传
      if (formData.avatarUri) {
          await uploadAvatarImage(formData.avatarUri); 
      }

      // 👑 3. 提交剩余的校准问卷
      if (is_full_survey) {
        await submitOnboardingSurvey(surveyPayload);
      } else {
        const pairs = [];
        if (waitlistResults) {
           ONBOARDING_QUESTIONS.forEach(q => {
             const rawValue = waitlistResults[q.id];
             const answerString = Array.isArray(rawValue) ? rawValue.join(', ') : rawValue;
             if (answerString && answerString.trim() !== '') {
               pairs.push({
                 question: q.label.replace('Extracting: ', ''),
                 answer: answerString.trim()
               });
             }
           });
        }
        await submitOnboardingSurvey({ qa_pairs: pairs });
      }
      
      return true; // 👑 运行到这里说明全部成功
      
    } catch (error) {
      // 👑 尝试提取后端 FastAPI 抛出的 specific detail
      // 兼容 Axios 结构 (error.response.data.detail) 或自定义 Fetch 抛出的错误结构
      const backendMessage = error.response?.data?.detail || error.detail || error.message;

      // 👑 拦截 Handle 被占用的 409 报错
      if (error.response?.status === 409 || (error.message && error.message.includes("409"))) {
        // 使用后端传来的确切提示词，如果没有则 fallback 到默认提示
        Alert.alert("Echo ID Taken", backendMessage || `The handle @${formData.handle} is already in use.`);
      } else {
        // 其他 500 或网络错误
        Alert.alert("Registration Error", backendMessage || "Something went wrong while sealing your identity. Please try again.");
      }
      return false; // 👑 返回失败状态
    }
  }, [formData, updateProfile, uploadAvatarImage, submitOnboardingSurvey, surveyPayload, waitlistResults]);

  const nextStep = useCallback(async () => {
      if (step < TOTAL_STEPS && !waitlistResults) {
          setStep(step + 1);
      } else {
          setIsProcessing(true);
          await handleComplete(step >= TOTAL_STEPS);
          setIsProcessing(false);
      }
  }, [step, TOTAL_STEPS, handleComplete, waitlistResults]);

  // 👑 新增：Handle 校验状态
  const [handleCheckLoading, setHandleCheckLoading] = useState(false);
  const [handleAvailable, setHandleAvailable] = useState(null);

  // 👑 实时监听 Handle 占用情况（带 500ms 防抖）
  useEffect(() => {
    const handle = formData.handle.toLowerCase().trim();
    
    // 如果为空，重置状态
    if (!handle) {
      setHandleAvailable(null);
      setHandleCheckLoading(false);
      return;
    }

    // 如果小于 3 个字符，直接判为不可用（无需请求后端）
    if (handle.length > 0 && handle.length < 3) {
      setHandleAvailable(false);
      setHandleCheckLoading(false);
      return;
    }

    setHandleCheckLoading(true);
    let unsubscribe = () => {};

    // ⏳ 设置 500ms 延迟，等用户打完字再查
    const timer = setTimeout(() => {
      unsubscribe = ProfileAPI.subscribeToHandle(handle, (exists) => {
        setHandleAvailable(!exists); // 如果 exists 为 true，说明被占用了，可用性为 false
        setHandleCheckLoading(false);
      });
    }, 500);

    // 清理函数：如果用户连续打字，清除上一次的 timer 和订阅
    return () => {
      clearTimeout(timer);
      if (typeof unsubscribe === 'function') unsubscribe();
    };
  }, [formData.handle]);

  useEffect(() => {
    if (step > 1 && waitlistResults) {
      handleComplete(true);
    }
  }, [waitlistResults, step, handleComplete]);

  // 👑 拦截按钮：如果输入了 handle 且被占用，或者正在 Loading，则禁用 Next 按钮
  const isStepValid = useMemo(() => {
    if (step === 1) {
      const basicValid = formData.name.trim() !== '' && formData.gender !== '' && formData.dob !== '';
      const handleValid = formData.handle === '' || handleAvailable === true; // Handle 要么没填，要么必须可用
      return basicValid && handleValid && !handleCheckLoading;
    }
    return true; 
  }, [step, formData, handleAvailable, handleCheckLoading]);

  const hasInputForCurrentStep = useMemo(() => {
    if (step === 1) return true; 
    const currentQ = ONBOARDING_QUESTIONS[step - 2]; 
    if (currentQ.type === 'text') {
      return surveyData[currentQ.id].trim() !== '';
    } else if (currentQ.type === 'tags') {
      return surveyData[currentQ.id].length > 0;
    }
    return false;
  }, [step, surveyData]);

  if (isProcessing) {
    return (
      <Animated.View entering={FadeIn} exiting={FadeOut} style={styles.processingContainerFull}>
        <BrainCircuit size={48} color={THEME.colors.accent} strokeWidth={1.5} style={{marginBottom: 24}} />
        <Text style={{fontSize: 24, fontWeight: '900', color: THEME.colors.text_primary, marginBottom: 8}}>Sealing Identity...</Text>
        <Text style={{fontSize: 14, color: THEME.colors.text_secondary}}>Initializing Echo Diplomat Protocols</Text>
      </Animated.View>
    );
  }

  const currentQuestion = step > 1 ? ONBOARDING_QUESTIONS[step - 2] : null;
  const CurrentIcon = currentQuestion?.icon || Sparkles;
  
  return (
    <SafeAreaView style={{flex: 1, backgroundColor: THEME.colors.bg_paper}}>
      <Animated.View entering={FadeInRight} exiting={FadeOutLeft} style={styles.onboardingContainer}>
        <KeyboardAwareScrollView
          style={{ flex: 1 }}
          contentContainerStyle={styles.onboardingContainer} // flexGrow: 1 会在这里生效
          keyboardShouldPersistTaps="handled" // 点击输入框外自动收起键盘
          bottomOffset={20} // 键盘弹起时，焦点输入框距离键盘的额外安全距离
          showsVerticalScrollIndicator={false}
        >

          <View style={styles.onboardingProgressHeader}>
            <View style={{flexDirection: 'row', gap: 8}}>
              {Array.from({length: TOTAL_STEPS}).map((_, i) => {
                const displayIndex = i + 1;
                return (
                  <View key={displayIndex} style={[styles.onboardingDot, displayIndex === step ? styles.onboardingDotActive : (displayIndex < step ? styles.onboardingDotPast : styles.onboardingDotFuture)]} />
                );
              })}
            </View>
            <Text style={styles.onboardingProgressText}>
              {step === 1 ? 'Identity' : 'Calibration'}
            </Text>
          </View>

          <View style={styles.onboardingContent}>
            {step === 1 && (
              <Animated.View entering={FadeInRight} exiting={FadeOutLeft} style={styles.stepContainer}>
                
                {/* 👑 Avatar Section */}
                <View style={styles.avatarSection}>
                  <TouchableOpacity onPress={handlePickAvatar} style={styles.avatarWrapper} activeOpacity={0.8}>
                    {formData.avatarUri ? (
                      <Image source={{ uri: formData.avatarUri }} style={styles.avatarImage} />
                    ) : (
                      <Text style={styles.avatarPlaceholderText}>
                        {formData.name ? formData.name.charAt(0).toUpperCase() : '?'}
                      </Text>
                    )}
                    <View style={styles.cameraBadge}>
                      <Camera size={14} color="#fff" />
                    </View>
                  </TouchableOpacity>
                </View>

                <Text style={[styles.stepTitle, {textAlign: 'center'}]}>Establish Presence</Text>
                <Text style={[styles.stepSubtitle, {textAlign: 'center', marginBottom: 32}]}>
                  Echo requires a clear identity to navigate your social network.
                </Text>
                
                <View style={{gap: 20}}>
                  {/* Name Input */}
                  <View>
                    <Text style={styles.labelText}>Display Name</Text>
                    <View style={[styles.obInputBox, formData.name ? styles.obInputBoxActive : {}]}>
                      <TextInput 
                        value={formData.name} 
                        onChangeText={t => setFormData({...formData, name: t})} 
                        placeholder="What do your friends call you?" 
                        placeholderTextColor={THEME.colors.text_disabled} 
                        maxLength={20} // 👑 新增：直接对齐后端的 max_length=20
                        style={styles.obInput} 
                      />
                    </View>
                  </View>

                  {/* 👑 Echo ID / Handle Input */}
                  <View>
                    <View style={[styles.labelRow, {justifyContent: 'space-between', marginBottom: 0}]}>
                      <Text style={styles.labelText}>Echo ID</Text>
                      <Text style={{fontSize: 10, color: THEME.colors.text_disabled}}>Optional</Text>
                    </View>
                    
                    <View style={[
                      styles.obInputBox, 
                      formData.handle ? styles.obInputBoxActive : {},
                      handleAvailable === false ? { borderColor: '#ef4444', backgroundColor: '#fef2f2' } : {} // 报错标红
                    ]}>
                      <Text style={styles.obInputPrefix}>@</Text>
                      <TextInput 
                        value={formData.handle} 
                        // 👑 修改：只允许字母、数字、下划线，直接从源头掐断其他字符
                        onChangeText={t => setFormData({...formData, handle: t.replace(/[^a-zA-Z0-9_]/g, '')})} 
                        placeholder="Unique identifier for discovery" 
                        placeholderTextColor={THEME.colors.text_disabled} 
                        autoCapitalize="none"
                        maxLength={20} // 👑 新增：对齐后端的 max_length=20
                        style={styles.obInput} 
                      />
                      
                      {/* 👑 实时状态 UI 反馈 */}
                      {handleCheckLoading && (
                        <ActivityIndicator size="small" color={THEME.colors.accent} style={{marginLeft: 8}} />
                      )}
                      {!handleCheckLoading && handleAvailable === true && (
                        <CheckCircle size={20} color="#22c55e" style={{marginLeft: 8}} />
                      )}
                      {!handleCheckLoading && handleAvailable === false && (
                        <X size={20} color="#ef4444" style={{marginLeft: 8}} />
                      )}
                    </View>

                    {/* 错误提示文字 */}
                    {!handleCheckLoading && handleAvailable === false && (
                      <Text style={{color: '#ef4444', fontSize: 12, marginTop: 6, fontWeight: '500'}}>
                        {formData.handle.length < 3 ? "Handle must be at least 3 characters." : "This Echo ID is already taken."}
                      </Text>
                    )}
                  </View>

                  {/* Gender Selection */}
                  <View>
                    <Text style={styles.labelText}>Biological / Identified Gender</Text>
                    <View style={{flexDirection: 'row', gap: 12, marginTop: 8}}>
                      {['Male', 'Female', 'Other'].map(g => (
                        <TouchableOpacity key={g} onPress={() => setFormData({...formData, gender: g})} style={[styles.obGenderBtn, formData.gender === g ? styles.obGenderBtnActive : {}]}>
                          <Text style={[styles.obGenderBtnText, formData.gender === g ? styles.obGenderBtnTextActive : {}]}>{g}</Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </View>

                  {/* DOB Input */}
                  <View>
                    <Text style={styles.labelText}>Date of Birth</Text>
                    <View style={[styles.obInputBox, formData.dob.length === 10 ? styles.obInputBoxActive : {}]}>
                      <TextInput 
                        value={formData.dob} 
                        onChangeText={handleDobChange} 
                        placeholder="YYYY-MM-DD" 
                        placeholderTextColor={THEME.colors.text_disabled} 
                        keyboardType="numeric" 
                        maxLength={10} 
                        style={styles.obInput} 
                      />
                    </View>
                  </View>
                </View>
              </Animated.View>
            )}

            {step > 1 && currentQuestion && (
              <View style={styles.stepContainerCenter}>
                <View style={styles.labelRow}>
                  <CurrentIcon size={16} color={THEME.colors.accent} />
                  <Text style={[styles.labelText, {color: THEME.colors.accent}]}>{currentQuestion.label}</Text>
                </View>
                
                <View style={styles.chatBubble}>
                  <Text style={styles.chatBubbleText}>{currentQuestion.question}</Text>
                </View>

                {currentQuestion.type === 'text' ? (
                  // 👑 改进后的带麦克风输入区
                  <View style={{ position: 'relative' }}>
                    <TextInput 
                      value={surveyData[currentQuestion.id]} 
                      onChangeText={t => setSurveyData({...surveyData, [currentQuestion.id]: t})} 
                      placeholder={currentQuestion.placeholder} 
                      placeholderTextColor="rgba(156, 137, 128, 0.4)" 
                      multiline 
                      autoFocus 
                      style={[styles.obTextArea, { paddingRight: 50 }]} // 给右边留出按钮空间
                    />
                    
                    <TouchableOpacity 
                      style={{
                        position: 'absolute',
                        right: 8,
                        bottom: 16, // 对齐底部下划线
                        backgroundColor: '#fff',
                        padding: 10,
                        borderRadius: 20,
                        shadowColor: '#000',
                        shadowOffset: { width: 0, height: 2 },
                        shadowOpacity: 0.05,
                        shadowRadius: 4,
                        elevation: 2,
                      }}
                      onPress={() => {
                        Keyboard.dismiss(); // 1. 先收起软键盘
                        setTimeout(() => {
                          requestVoiceInput((text) => {
                            // 2. 将语音识别结果追加到当前输入框
                            setSurveyData(prev => {
                              const oldText = prev[currentQuestion.id] || '';
                              return {
                                ...prev,
                                [currentQuestion.id]: oldText ? `${oldText} ${text}` : text
                              };
                            });
                          });
                        }, 100);
                      }}
                    >
                      <Mic size={20} color={THEME.colors.accent} />
                    </TouchableOpacity>
                  </View>

                ) : (
                  <>
                    <Text style={[styles.labelText, {marginBottom: 16, marginTop: -8}]}>Select up to 3 tags</Text>
                    <View style={styles.tagsContainer}>
                      {AVAILABLE_TAGS.map(tag => {
                        const isSelected = surveyData.stateTags.includes(tag);
                        return (
                          <TouchableOpacity key={tag} onPress={() => handleTagToggle(tag)} style={[styles.obTagBtn, isSelected ? styles.obTagBtnActive : {}]}>
                            <Text style={[styles.obTagBtnText, isSelected ? styles.obTagBtnTextActive : {}]}>{tag}</Text>
                          </TouchableOpacity>
                        )
                      })}
                    </View>
                  </>
                )}
              </View>
            )}
          </View>

          {/* Footer Actions */}
          <View style={styles.onboardingFooter}>
            {step > 1 ? (
              <TouchableOpacity onPress={() => setStep(step - 1)} style={styles.obBackBtn}>
                <Text style={styles.obBackBtnText}>Back</Text>
              </TouchableOpacity>
            ) : <View />}
            
            <TouchableOpacity 
              onPress={nextStep} 
              disabled={!isStepValid} 
              style={[
                styles.obNextBtn, 
                !isStepValid && styles.disabledBtn,
                step > 1 && !hasInputForCurrentStep && styles.skipBtn
              ]}
            >
              <Text style={[
                styles.obNextBtnText, 
                !isStepValid && styles.disabledBtnText,
                step > 1 && !hasInputForCurrentStep && styles.skipBtnText
              ]}>
                {step === 1 
                  ? 'Continue' 
                  : (!hasInputForCurrentStep 
                      ? 'Skip' 
                      : (step === TOTAL_STEPS ? 'Complete' : 'Continue') 
                    )
                }
              </Text>
              {step < TOTAL_STEPS && hasInputForCurrentStep && (
                <ArrowRight size={18} color={isStepValid ? '#fff' : THEME.colors.text_disabled} />
              )}
            </TouchableOpacity>
          </View>
        </KeyboardAwareScrollView>
      </Animated.View>
    </SafeAreaView>
  );
};