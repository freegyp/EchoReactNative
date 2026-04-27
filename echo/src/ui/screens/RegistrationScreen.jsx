import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { 
  StyleSheet, Text, View, ScrollView, TextInput, 
  TouchableOpacity, 
  Platform, ActivityIndicator, Alert,
  Keyboard, TouchableWithoutFeedback
} from 'react-native';
import { KeyboardAvoidingView } from 'react-native-keyboard-controller';
import { SafeAreaView } from 'react-native-safe-area-context';
import { 
  ArrowRight, Cpu, Compass, BrainCircuit, Sparkles, MapPin, BatteryCharging, ShieldAlert
} from 'lucide-react-native';
import Svg, { Path } from 'react-native-svg';

// --- React Navigation Imports ---
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';

// --- Reanimated & BlurView Imports ---
import Animated, { FadeIn, FadeOut, FadeInDown, FadeOutDown, FadeInRight, FadeOutLeft, Layout } from 'react-native-reanimated';
import { BlurView } from 'expo-blur';

import { useRegInfoContext } from '@/wrappers/RegInfoContext';

import { THEME } from '@/constants';

const styles = StyleSheet.create({
  // Shared Typography & Layout
  labelRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  labelText: { fontSize: 12, fontWeight: 'bold', color: THEME.colors.text_secondary, textTransform: 'uppercase', letterSpacing: 1 },
  dateText: { fontSize: 10, color: THEME.colors.text_secondary, fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace' },

  // --- Login Screen Styles ---
  loginContainer: { flex: 1, backgroundColor: THEME.colors.bg_paper, justifyContent: 'center', alignItems: 'center', padding: 24 },
  loginOrb: { position: 'absolute', borderRadius: 150 },
  loginOrbTop: { top: '-10%', left: '-20%', width: 300, height: 300, backgroundColor: '#ff9f89', opacity: 0.25 },
  loginOrbBottom: { bottom: '-10%', right: '-10%', width: 250, height: 250, backgroundColor: '#ff7e67', opacity: 0.2 },
  loginOrbCenter: { top: '50%', left: '50%', transform: [{translateX: -125}, {translateY: -125}], width: 250, height: 250, backgroundColor: '#ff9f89', opacity: 0.2 },
  loginContent: { width: '100%', maxWidth: 360, alignItems: 'center', zIndex: 10 },
  loginLogoBox: { width: 80, height: 80, borderRadius: 24, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', marginBottom: 32, borderWidth: 1, borderColor: '#ffedd5', elevation: 8, shadowColor: '#ff9f89', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.2, shadowRadius: 12 },
  loginTitle: { fontSize: 36, fontWeight: '900', color: THEME.colors.text_primary, marginBottom: 8, letterSpacing: -0.5 },
  loginSubtitle: { fontSize: 16, fontWeight: '500', color: THEME.colors.text_secondary, marginBottom: 48, textAlign: 'center' },
  loginBtnContainer: { width: '100%', gap: 16 },
  appleBtn: { width: '100%', height: 56, borderRadius: 28, backgroundColor: '#1A1A1A', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12 },
  appleBtnText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  googleBtn: { width: '100%', height: 56, borderRadius: 28, backgroundColor: '#fff', borderWidth: 1, borderColor: '#e5e5e5', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12, elevation: 2, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 3 },
  googleBtnText: { color: '#333', fontSize: 16, fontWeight: '600' },
  loginFooterText: { marginTop: 48, fontSize: 12, color: '#a8a29e', textAlign: 'center', lineHeight: 20, paddingHorizontal: 16 },

  // --- Onboarding Screen Styles ---
  onboardingContainer: { flexGrow: 1, padding: 24, paddingTop: Platform.OS === 'ios' ? 40 : 24 },
  processingContainerFull: { flex: 1, backgroundColor: THEME.colors.bg_paper, alignItems: 'center', justifyContent: 'center' },
  onboardingProgressHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 48 },
  onboardingDot: { height: 6, borderRadius: 3 },
  onboardingDotActive: { width: 32, backgroundColor: THEME.colors.accent },
  onboardingDotPast: { width: 16, backgroundColor: 'rgba(255, 126, 103, 0.4)' },
  onboardingDotFuture: { width: 16, backgroundColor: '#f0dcd3' },
  onboardingProgressText: { fontSize: 10, fontWeight: 'bold', color: THEME.colors.text_secondary, textTransform: 'uppercase', letterSpacing: 2 },
  onboardingContent: { flex: 1, justifyContent: 'center' },
  stepContainer: { flex: 1 },
  stepContainerCenter: { flex: 1, justifyContent: 'center' },
  stepTitle: { fontSize: 32, fontWeight: '900', color: THEME.colors.text_primary, marginBottom: 8 },
  stepSubtitle: { fontSize: 14, color: THEME.colors.text_secondary },
  obInput: { backgroundColor: '#fff', borderWidth: 2, borderColor: 'transparent', borderRadius: 16, padding: 16, fontSize: 18, color: THEME.colors.text_primary, marginTop: 8 },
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

const ONBOARDING_QUESTIONS = [
  {
    id: 'locationInfo',
    type: 'text',
    icon: MapPin,
    label: 'Extracting: Reality Anchor',
    question: '"Most workdays, which corner of which city are you haunting? And what\'s your current grind?"',
    placeholder: 'e.g. Grinding in NYC, daylighting as a PM, hitting the gym by night...',
  },
  {
    id: 'sundayInfo',
    type: 'text',
    icon: BatteryCharging,
    label: 'Extracting: Energy Mode',
    question: '"A wide open Sunday afternoon. What\'s your default mode?"',
    placeholder: 'e.g. Finding a quiet indie cafe to read, or cycling by the river...',
  },
  {
    id: 'ickInfo',
    type: 'text',
    icon: ShieldAlert,
    label: 'Extracting: Boundaries',
    question: '"What’s an instant vibe-killer for you? The kind of energy that makes you want to leave the room."',
    placeholder: 'e.g. People who constantly interrupt, forced small talk, or chaotic crowds...',
  },
  {
    id: 'intentInfo',
    type: 'text',
    icon: Compass,
    label: 'Extracting: Intent',
    question: '"If Echo connects you with someone genuinely interesting today, what role are you hoping they play?"',
    placeholder: 'e.g. Just someone to grab coffee and talk tech, or a gym accountability partner...',
  },
  {
    id: 'stateTags',
    type: 'tags',
    icon: Cpu,
    label: 'Extracting: Vibe Nodes',
    question: '"Pick up to three tags that capture your current era."',
  }
];

const AVAILABLE_TAGS = [
  '#QuietQuitting', '#AmateurBarista', '#HustleHard', 
  '#CoffeeThenWine', '#DigitalNomad', '#PeopleWatcher', 
  '#MidnightEmo', '#Romantic', '#CityWalker'
];

export const RegistrationScreen = () => {
  const { updateProfile, submitOnboardingSurvey, waitlistResults } = useRegInfoContext();
    
  const [step, setStep] = useState(1);
  const [isProcessing, setIsProcessing] = useState(false);
  
  // 扩展了 formData 以支持新增的问题
  const [formData, setFormData] = useState({
    name: '',
    gender: '',
    dob: ''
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
      
      // 👑 这里的 if 已经完美过滤掉了空项
      if (answerString && answerString.trim() !== '') {
        pairs.push({
          question: q.label.replace('Extracting: ', ''), 
          answer: answerString.trim()
        });
      }
    });
    return { qa_pairs: pairs };
  }, [surveyData]);

  // 动态计算总步数：基础页(1) + 动态问题数量
  const TOTAL_STEPS = 1 + ONBOARDING_QUESTIONS.length;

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
    // 1. 剥离纯数字：用正则把所有不是数字的字符（包括横杠）全干掉
    let cleaned = text.replace(/\D/g, '');

    // 2. 限制长度：出生日期最多只有 8 位数字 (YYYYMMDD)
    if (cleaned.length > 8) {
      cleaned = cleaned.substring(0, 8);
    }

    // 3. 重新组装装扮：根据当前输入的长度，动态插入横杠
    let formatted = cleaned;
    if (cleaned.length > 6) {
      // 已经输入到日子了，例如 19910818 -> 1991-08-18
      formatted = `${cleaned.substring(0, 4)}-${cleaned.substring(4, 6)}-${cleaned.substring(6)}`;
    } else if (cleaned.length > 4) {
      // 刚输入到月份，例如 199108 -> 1991-08
      formatted = `${cleaned.substring(0, 4)}-${cleaned.substring(4)}`;
    }

    // 4. 更新回 State
    setFormData(prev => ({ ...prev, dob: formatted }));
  }, [setFormData]);

  const handleComplete = useCallback(async (is_full_survey = true) => {
    await updateProfile({
        nickname: formData.name,
        gender: formData.gender.toLowerCase(),
        dob: formData.dob,
    });

    if (is_full_survey) {
      console.log("Submitting onboarding survey - is full survey.")
      // 直接提交上面 useMemo 洗干净的数据
      await submitOnboardingSurvey(surveyPayload);
    } else {
      // 如果是从 waitlist 跳转过来的，也需要清洗数据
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
}, [formData, updateProfile, submitOnboardingSurvey, surveyPayload, waitlistResults]);

  const nextStep = useCallback(async () => {
      if (step < TOTAL_STEPS && !waitlistResults) {
          setStep(step + 1);
      } else {
          setIsProcessing(true);
          await handleComplete(step >= TOTAL_STEPS);
          setIsProcessing(false);
      }
  }, [step, TOTAL_STEPS, handleComplete, waitlistResults]);

  useEffect(() => {
    if (step > 1 && waitlistResults) {
      handleComplete(true);
    }
  }, [waitlistResults, step, handleComplete, ])

  // 👑 动态校验逻辑
  // const isStepValid = useMemo(() => {
  //   if (step === 1) return formData.name.trim() !== '' && formData.gender !== '' && formData.dob !== '';
    
  //   // 根据当前 step 获取对应的动态问题配置
  //   const currentQ = ONBOARDING_QUESTIONS[step - 2]; 
  //   if (currentQ.type === 'text') {
  //     return surveyData[currentQ.id].trim() !== '';
  //   } else if (currentQ.type === 'tags') {
  //     return surveyData[currentQ.id].length > 0;
  //   }
  //   return true;
  // }, [formData, surveyData])

  // 👑 1. 第一页强制必填，后面的页永远为 true (允许跳过)
  const isStepValid = useMemo(() => {
    if (step === 1) return formData.name.trim() !== '' && formData.gender !== '' && formData.dob !== '';
    return true; // 后面的步骤全放行
  }, [step, formData]);

  // 👑 2. 新增：判断当前步骤用户是否输入了内容
  const hasInputForCurrentStep = useMemo(() => {
    if (step === 1) return true; // 第一页必定有输入才让过
    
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
        <View style={[styles.loginOrb, styles.loginOrbCenter]} />
        <BrainCircuit size={48} color={THEME.colors.accent} strokeWidth={1.5} style={{marginBottom: 24}} />
        <Text style={styles.loginTitle}>Building Soul Map...</Text>
        <Text style={styles.loginSubtitle}>Extracting entities & matching nodes</Text>
      </Animated.View>
    );
  }

  // 取出当前渲染的动态问题 (如果 step > 1)
  const currentQuestion = step > 1 ? ONBOARDING_QUESTIONS[step - 2] : null;
  const CurrentIcon = currentQuestion?.icon || Sparkles;
  
    return (
      <SafeAreaView style={{flex: 1, backgroundColor: THEME.colors.bg_paper}}>
        <KeyboardAvoidingView style={{flex: 1}} behavior={Platform.OS === "ios" ? "padding" : "height"}>
          <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
            <Animated.View entering={FadeInRight} exiting={FadeOutLeft} style={styles.onboardingContainer}>
              
              {/* Progress Indicator */}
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
                  {step === 1 ? 'Identity' : step === 4 ? 'Vibe' : 'Soul Seed'}
                </Text>
              </View>
    
              <View style={styles.onboardingContent}>
                {step === 1 && (
                  <Animated.View entering={FadeInRight} exiting={FadeOutLeft} style={styles.stepContainer}>
                    <Text style={styles.stepTitle}>Who are you?</Text>
                    <Text style={styles.stepSubtitle}>Let's establish your baseline.</Text>
                    
                    <View style={{marginTop: 32, gap: 24}}>
                      <View>
                        <Text style={styles.labelText}>Name</Text>
                        <TextInput value={formData.name} onChangeText={t => setFormData({...formData, name: t})} placeholder="What should we call you?" placeholderTextColor={THEME.colors.text_disabled} style={styles.obInput} />
                      </View>
    
                      <View>
                        <Text style={styles.labelText}>Gender</Text>
                        <View style={{flexDirection: 'row', gap: 12, marginTop: 8}}>
                          {['Male', 'Female', 'Other'].map(g => (
                            <TouchableOpacity key={g} onPress={() => setFormData({...formData, gender: g})} style={[styles.obGenderBtn, formData.gender === g ? styles.obGenderBtnActive : {}]}>
                              <Text style={[styles.obGenderBtnText, formData.gender === g ? styles.obGenderBtnTextActive : {}]}>{g}</Text>
                            </TouchableOpacity>
                          ))}
                        </View>
                      </View>
    
                      <View>
                        <Text style={styles.labelText}>Date of Birth</Text>
                        <TextInput value={formData.dob} onChangeText={handleDobChange} placeholder="YYYY-MM-DD" placeholderTextColor={THEME.colors.text_disabled} keyboardType="numeric" maxLength={10} style={styles.obInput} />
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
                      <TextInput 
                        value={surveyData[currentQuestion.id]} 
                        onChangeText={t => setSurveyData({...surveyData, [currentQuestion.id]: t})} 
                        placeholder={currentQuestion.placeholder} 
                        placeholderTextColor="rgba(156, 137, 128, 0.4)" 
                        multiline 
                        autoFocus 
                        style={styles.obTextArea} 
                      />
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
                    // 👑 如果是第2页及以后，且没输入任何东西，应用 Skip 的样式 (线框透明底)
                    step > 1 && !hasInputForCurrentStep && styles.skipBtn
                  ]}
                >
                  <Text style={[
                    styles.obNextBtnText, 
                    !isStepValid && styles.disabledBtnText,
                    // 👑 如果是 Skip 状态，文字颜色变灰
                    step > 1 && !hasInputForCurrentStep && styles.skipBtnText
                  ]}>
                    {step === 1 
                      ? 'Continue' 
                      : (!hasInputForCurrentStep 
                          ? 'Skip' // 没输入：显示 Skip
                          : (step === TOTAL_STEPS ? 'Complete' : 'Continue') // 有输入：显示 Continue / Complete
                        )
                    }
                  </Text>
                  {/* 只有在非 Skip 且非最后一页时，才显示箭头图标 */}
                  {step < TOTAL_STEPS && hasInputForCurrentStep && (
                    <ArrowRight size={18} color={isStepValid ? '#fff' : THEME.colors.text_disabled} />
                  )}
                </TouchableOpacity>
              </View>
    
            </Animated.View>
          </TouchableWithoutFeedback>
        </KeyboardAvoidingView>
      </SafeAreaView>
    );
  };