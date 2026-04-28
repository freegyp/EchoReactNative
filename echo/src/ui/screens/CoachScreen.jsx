import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { 
  StyleSheet, Text, View, ScrollView, TextInput, 
  TouchableOpacity, 
  Platform, ActivityIndicator, Alert, Modal,
  Keyboard, TouchableWithoutFeedback
} from 'react-native';
import { KeyboardAvoidingView } from 'react-native-keyboard-controller';
import { SafeAreaView } from 'react-native-safe-area-context';
import { 
  MessageSquare, Users, UserCircle, Send, Lock, Unlock,
  Copy, Zap, Camera, Clock, ArrowLeft, Phone, Mail, Crown,
  CheckCircle, PenTool, Heart, Sun, ArrowRight, X, Link as LinkIcon, 
  Search, Sparkles, LogOut, Compass, BrainCircuit, Activity, BookOpen, Cpu, Wand2
} from 'lucide-react-native';
import Svg, { Path } from 'react-native-svg';

import { useNavigation } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';

// 👑 引入 Copilot
import { CopilotStep, walkthroughable, useCopilot } from 'react-native-copilot';

import { useRegInfoContext } from '@/wrappers/RegInfoContext';
import { useCoachContext } from '@/wrappers/CoachContext';

import Animated, { FadeIn, FadeOut, FadeInDown, FadeOutDown, FadeInRight, FadeOutLeft, Layout } from 'react-native-reanimated';
import { BlurView } from 'expo-blur';

import { THEME } from '@/constants';

// 👑 初始化可被引导的高亮组件
const WalkthroughableView = walkthroughable(View);
const WalkthroughableTouchableOpacity = walkthroughable(TouchableOpacity);

// ==========================================
// 1. ALL STYLES (Combined)
// ==========================================
const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: THEME.colors.bg_paper },
    fullScreenOverlay: { flex: 1, backgroundColor: THEME.colors.bg_paper, position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, zIndex: 100 },
    screenContainer: { flex: 1 },
    screenContent: { padding: 24, paddingBottom: 100 }, 
    section: { marginBottom: 32 },
    flexBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },

    // Shared Typography & Layout
    labelRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
    labelText: { fontSize: 12, fontWeight: 'bold', color: THEME.colors.text_secondary, textTransform: 'uppercase', letterSpacing: 1 },
    dateText: { fontSize: 10, color: THEME.colors.text_secondary, fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace' },
    monoText: { fontSize: 12, fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace', color: THEME.colors.text_secondary },

    // --- Coach Screen Specifics ---
    coachScrollContent: { padding: 24, paddingBottom: 40, flexGrow: 1 },
    whisperCard: { backgroundColor: THEME.colors.accent_bg, borderRadius: 32, padding: 24, marginBottom: 32 },
    whisperTag: { fontSize: 12, fontWeight: '900', textTransform: 'uppercase', letterSpacing: 1, color: 'rgba(255,255,255,0.9)' },
    whisperTitle: { fontSize: 20, fontWeight: 'bold', color: '#fff', marginVertical: 8, lineHeight: 28 },
    coachMiddleSection: { flex: 1, justifyContent: 'center' },
    typingContainer: { alignItems: 'center', justifyContent: 'center', marginVertical: 40 },
    focusCard: { backgroundColor: '#fff', borderRadius: 32, padding: 24, borderWidth: 2, borderColor: '#ffedd5' },
    focusCardTag: { backgroundColor: '#f5f5f4', alignSelf: 'flex-start', paddingHorizontal: 12, paddingVertical: 4, borderRadius: 16, marginBottom: 16 },
    focusCardTagText: { fontSize: 10, fontWeight: 'bold', color: THEME.colors.text_secondary },
    focusCardAnswer: { fontSize: 16, color: THEME.colors.text_primary, lineHeight: 24, marginBottom: 24 },
    focusCardCloseBtn: { width: '100%', height: 48, borderRadius: 16, backgroundColor: THEME.colors.bg_warm, alignItems: 'center', justifyContent: 'center' },
    focusCardCloseText: { fontSize: 14, fontWeight: 'bold', color: THEME.colors.text_primary },
    pillBtn: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderWidth: 1, borderColor: THEME.colors.border, borderRadius: 16, padding: 16, marginBottom: 12 },
    pillIconWrapper: { flexShrink: 1, width: 32, height: 32, borderRadius: 16, backgroundColor: THEME.colors.bg_warm, alignItems: 'center', justifyContent: 'center', marginRight: 12 },
    pillText: { flexShrink: 1, fontSize: 14, fontWeight: 'bold', color: THEME.colors.text_primary },
    coachInputSafeArea: { backgroundColor: 'rgba(255,255,255,0.9)', borderTopWidth: 1, borderTopColor: THEME.colors.border, padding: 16 },
    
    // Free Mode Coach Input
    lockedCoachInput: { backgroundColor: '#f5f5f4', borderWidth: 2, borderColor: '#e7e5e4', borderStyle: 'dashed', borderRadius: 20, padding: 16, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    lockedCoachIcon: { width: 32, height: 32, borderRadius: 16, backgroundColor: '#e7e5e4', alignItems: 'center', justifyContent: 'center' },
    lockedCoachText: { fontSize: 14, fontWeight: '500', color: THEME.colors.text_disabled },
    coachPlusBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: THEME.colors.bg_contrast, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 12 },
    coachPlusText: { fontSize: 10, fontWeight: 'bold', color: '#fff', letterSpacing: 1 },

    // Premium Mode Coach Input
    coachInputRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    coachActiveInput: { flex: 1, height: 48, backgroundColor: '#fff', borderWidth: 1, borderColor: THEME.colors.border, borderRadius: 24, paddingHorizontal: 20, fontSize: 16, color: THEME.colors.text_primary },
    coachSendBtn: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },

    searchBtnActive: { backgroundColor: THEME.colors.accent_bg, shadowColor: THEME.colors.accent, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8, elevation: 5 },
    searchBtnInactive: { backgroundColor: '#f5f5f4' },
});

const ICON_MAP = {
  reflection: BrainCircuit,
  relationship: Users,
  action: Compass,
  journaling: PenTool,
  default: Sparkles
};

export const CoachScreen = () => {
    const [sosQuery, setSosQuery] = useState('');
    const [stackedQuestion, setStackedQuestion] = useState('');
    const [activeFocusCard, setActiveFocusCard] = useState(null);

    const { tipQuestions, tipReply, isTyping, sendCoachQuestion } = useCoachContext();
    const { isPremium } = useRegInfoContext();

    const navigation = useNavigation();

    // 👑 引入 Copilot
    const { start, copilotEvents } = useCopilot();
    const [tourPhase, setTourPhase] = useState(0);
    const hasStartedPhaseRef = useRef(0);

    // 1. 监听结束事件，清理状态
    useEffect(() => {
      const handleStop = () => {
        setTourPhase(0);
        hasStartedPhaseRef.current = 0;
      };
      copilotEvents.on('stop', handleStop);
      copilotEvents.on('skip', handleStop);
      return () => {
        copilotEvents.off('stop', handleStop);
        copilotEvents.off('skip', handleStop);
      };
    }, [copilotEvents]);

    // 2. 组件加载时检查缓存，如果没看过就触发 Phase 1
    useEffect(() => {
      const checkTour = async () => {
        // 💡 测试阶段可以改一下 key 名字，比如 hasSeenCoachTour_v1
        const hasSeen = await AsyncStorage.getItem('hasSeenCoachTour_test1');
        if (!hasSeen) {
          setTourPhase(1);
          await AsyncStorage.setItem('hasSeenCoachTour_test1', 'true');
        }
      };
      // 等待一点时间，确保页面组件都已挂载再启动，避免 measure 失败
      setTimeout(() => { checkTour(); }, 400);
    }, []);

    // 3. 终极发令枪：防谋杀版
    useEffect(() => {
      if (tourPhase === 1 && hasStartedPhaseRef.current !== tourPhase) {
        const timer = setTimeout(() => {
          hasStartedPhaseRef.current = tourPhase;
          start(); 
        }, 500);
        return () => clearTimeout(timer);
      }
    }, [tourPhase, start]);

    const TIP_PILLS = useMemo(() => {
      return tipQuestions.map((item) => ({
        id: item.id,
        icon: ICON_MAP[item.category],
        text: item.text,
      }));
    }, [tipQuestions]);
  
    const handleAsk = useCallback(async (queryText) => {
      if (!queryText.trim()) return;
      setStackedQuestion("");
      await sendCoachQuestion(queryText.trim());
      setStackedQuestion(queryText.trim());
    }, [sendCoachQuestion, setStackedQuestion]);

    const onOpenPremium = useCallback(() => {
      if (!isPremium) {
        navigation.navigate('Subscription');
      }
    }, [navigation, isPremium]);

    useEffect(() => {
      if (stackedQuestion && tipReply) {
        setActiveFocusCard({ query: stackedQuestion, answer: tipReply });
      }
    }, [stackedQuestion, tipReply, setActiveFocusCard]);
  
    return (
      <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
        <KeyboardAvoidingView style={{flexGrow: 1}} behavior={Platform.OS === "ios" ? "padding" : "height"}>
          <View style={{flex: 1, backgroundColor: THEME.colors.bg_paper}}>
            <ScrollView style={{flex: 1}} contentContainerStyle={styles.screenContent}>
              <View style={styles.whisperCard}>
                <View style={styles.labelRow}>
                  <Sun size={18} color="rgba(255,255,255,0.7)" />
                  <Text style={styles.whisperTag}>Daily Whisper</Text>
                </View>
                <Text style={styles.whisperTitle}>"Your boundary is a filter, not a wall."</Text>
              </View>
    
              <View style={styles.coachMiddleSection}>
                {isTyping ? (
                  <Animated.View entering={FadeIn} exiting={FadeOut} style={styles.typingContainer}>
                    <ActivityIndicator size="large" color={THEME.colors.accent} />
                    <Text style={[styles.labelText, { marginTop: 12 }]}>Coach is reflecting...</Text>
                  </Animated.View>
                ) : activeFocusCard ? (
                  <Animated.View entering={FadeInDown} style={styles.focusCard}>
                    <View style={styles.focusCardTag}>
                      <Text style={styles.focusCardTagText}>You asked: "{activeFocusCard.query}"</Text>
                    </View>
                    <Text style={styles.focusCardAnswer}>{activeFocusCard.answer}</Text>
                    <TouchableOpacity onPress={() => setActiveFocusCard(null)} style={styles.focusCardCloseBtn}>
                      <Text style={styles.focusCardCloseText}>Close / Got it</Text>
                    </TouchableOpacity>
                  </Animated.View>
                ) : (
                  <Animated.View entering={FadeIn} style={{width: '100%', maxWidth: 320, alignSelf: 'center'}}>
                    <Text style={[styles.labelText, { textAlign: 'center', marginBottom: 24 }]}>Quick Actions</Text>
                    {TIP_PILLS.map((pill, i) => {
                      const Icon = pill.icon;
                      
                      // 🎯 [3a] Copilot 靶点: Recommended question button
                      // 只需要给列表里的第一个按钮套上引导壳，否则所有按钮的 order 都是一样的会冲突
                      if (i === 0) {
                        return (
                          <CopilotStep 
                            key={i} 
                            active={tourPhase === 1} 
                            order={1} 
                            name="recommendedBtn" 
                            text="Not sure what to ask? Tap a prompt to get deep psychological insights from Echo."
                          >
                            <WalkthroughableTouchableOpacity onPress={() => handleAsk(pill.text)} style={styles.pillBtn}>
                              <View style={styles.pillIconWrapper}>
                                <Icon size={16} color={THEME.colors.text_primary} />
                              </View>
                              <Text style={styles.pillText}>{pill.text}</Text>
                            </WalkthroughableTouchableOpacity>
                          </CopilotStep>
                        );
                      }

                      // 其他普通渲染
                      return (
                        <TouchableOpacity key={i} onPress={() => handleAsk(pill.text)} style={styles.pillBtn}>
                          <View style={styles.pillIconWrapper}>
                            <Icon size={16} color={THEME.colors.text_primary} />
                          </View>
                          <Text style={styles.pillText}>{pill.text}</Text>
                        </TouchableOpacity>
                      )
                    })}
                  </Animated.View>
                )}
              </View>
            </ScrollView>
    
            <SafeAreaView style={styles.coachInputSafeArea} edges={['bottom']}>
              
              {/* 🎯 [3b] Copilot 靶点: Question field */}
              <CopilotStep 
                active={tourPhase === 1} 
                order={2} 
                name="questionField" 
                text="Or directly confront your own anomalies. Echo Plus unlocks custom queries."
              >
                <WalkthroughableView>
                  {isPremium ? (
                    <View style={styles.coachInputRow}>
                      <TextInput 
                        value={sosQuery} 
                        onChangeText={setSosQuery} 
                        onSubmitEditing={() => handleAsk(sosQuery)}
                        placeholder="Type a custom scenario..." 
                        placeholderTextColor={THEME.colors.text_disabled}
                        style={styles.coachActiveInput} 
                        returnKeyType="send"
                      />
                      <TouchableOpacity onPress={() => handleAsk(sosQuery)} style={[styles.coachSendBtn, sosQuery ? styles.searchBtnActive : styles.searchBtnInactive]}>
                        <Send size={18} color={sosQuery ? "#fff" : THEME.colors.text_disabled} />
                      </TouchableOpacity>
                    </View>
                  ) : (
                    <TouchableOpacity onPress={onOpenPremium} style={styles.lockedCoachInput} activeOpacity={0.8}>
                      <View style={{flexDirection: 'row', alignItems: 'center', gap: 12}}>
                        <View style={styles.lockedCoachIcon}><Lock size={16} color="#a8a29e" /></View>
                        <Text style={styles.lockedCoachText}>Type a custom scenario...</Text>
                      </View>
                      <View style={styles.coachPlusBadge}>
                        <Crown size={12} color="#fff" strokeWidth={3} />
                        <Text style={styles.coachPlusText}>PLUS</Text>
                      </View>
                    </TouchableOpacity>
                  )}
                </WalkthroughableView>
              </CopilotStep>
              
            </SafeAreaView>
          </View>
        </KeyboardAvoidingView>
      </TouchableWithoutFeedback>
    );
};