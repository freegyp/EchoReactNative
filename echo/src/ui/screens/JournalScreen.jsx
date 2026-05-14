import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { 
  StyleSheet, Text, View, ScrollView, TextInput, 
  TouchableOpacity, 
  Platform, ActivityIndicator, Alert,
  Keyboard, TouchableWithoutFeedback
} from 'react-native';
import { KeyboardAvoidingView } from 'react-native-keyboard-controller';
import { 
  Lock, Unlock, Trash2, Crown, Sparkles, PenTool, Wand2, Clock
} from 'lucide-react-native';
import * as Location from 'expo-location';

import { useNavigation } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';

// 👑 引入 Copilot
import { CopilotStep, walkthroughable, useCopilot } from 'react-native-copilot';

import { useJournalsContext } from '@/wrappers/JournalsContext';
import { useSignalsContext } from '@/wrappers/SignalsContext'; 
import { useRegInfoContext } from '@/wrappers/RegInfoContext';

import Animated, { 
  FadeIn, FadeOut, FadeInDown, FadeOutDown, Layout
} from 'react-native-reanimated';
import { BlurView } from 'expo-blur';
import { THEME } from '@/constants';

// 👑 初始化可被引导的高亮组件
const WalkthroughableView = walkthroughable(View);
const WalkthroughableTouchableOpacity = walkthroughable(TouchableOpacity);

// ==========================================
// 1. ALL STYLES (Cleaned up, Oracle removed)
// ==========================================
const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: THEME.colors.bg_paper },
    screenContainer: { flex: 1 },
    screenContent: { padding: 24, paddingBottom: 100 }, 
    section: { marginBottom: 32 },
    flexBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    labelRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
    labelText: { fontSize: 12, fontWeight: 'bold', color: THEME.colors.text_secondary, textTransform: 'uppercase', letterSpacing: 1 },
    dateText: { fontSize: 10, color: THEME.colors.text_secondary, fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace' },
    
    // Journal Specific
    journalInput: { backgroundColor: THEME.colors.bg_card, borderWidth: 2, borderColor: THEME.colors.border, borderRadius: 24, padding: 24, fontSize: 18, color: THEME.colors.text_primary, minHeight: 200, textAlignVertical: 'top', marginBottom: 16 },
    journalInputEditing: { borderColor: THEME.colors.accent },
    journalStatsRow: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 12 },
    journalStatsText: { fontSize: 10, fontWeight: 'bold', color: THEME.colors.text_secondary },
    journalLockedOverlayBox: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, borderRadius: 24, overflow: 'hidden' },
    journalBlurOverlay: { flex: 1, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: THEME.colors.border, borderRadius: 24 },
    journalLockedTitle: { fontSize: 14, fontWeight: 'bold', color: THEME.colors.text_primary, marginBottom: 8 },
    journalUpgradeBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#fff', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 4, elevation: 2 },
    journalUpgradeBadgeText: { fontSize: 10, fontWeight: 'bold', color: THEME.colors.accent, textTransform: 'uppercase', letterSpacing: 0.5 },
    primaryBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', height: 56, borderRadius: 28, backgroundColor: THEME.colors.bg_contrast, gap: 8 },
    primaryBtnText: { color: THEME.colors.text_inverse, fontSize: 18, fontWeight: 'bold' },
    magicDraftBtn: { width: 56, height: 56, borderRadius: 28, backgroundColor: THEME.colors.bg_card, borderWidth: 2, borderColor: THEME.colors.border, alignItems: 'center', justifyContent: 'center' },
    editActionsRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: -4, paddingHorizontal: 4 },
    cancelBtn: { alignItems: 'center', padding: 8 },
    cancelBtnText: { fontSize: 12, fontWeight: 'bold', color: THEME.colors.text_secondary },
    deleteBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, padding: 8 },
    deleteBtnText: { fontSize: 12, fontWeight: 'bold', color: '#f87171' },
    entryCard: { backgroundColor: 'rgba(255,255,255,0.6)', borderRadius: 24, borderWidth: 1, borderColor: THEME.colors.border, padding: 20, marginBottom: 16, position: 'relative', overflow: 'hidden' },
    entryCardEditing: { borderColor: THEME.colors.accent },
    entryIndicator: { position: 'absolute', top: 0, bottom: 0, left: 0, width: 4 },
    entryHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, paddingLeft: 8 },
    entryTime: { fontSize: 10, fontWeight: 'bold', color: THEME.colors.text_secondary, textTransform: 'uppercase', letterSpacing: 1 },
    entryActions: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    editBtn: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff7ed', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 12, gap: 4 },
    editBtnText: { fontSize: 10, fontWeight: 'bold', color: THEME.colors.accent },
    entryText: { fontSize: 14, color: THEME.colors.text_primary, paddingLeft: 8, fontStyle: 'italic', lineHeight: 20 },
    
    // Draft Modal
    temporaryCardWrapper: { borderRadius: 32, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255, 255, 255, 0.6)' },
    temporaryBlurContent: { padding: 24, backgroundColor: 'rgba(255, 255, 255, 0.25)' },
    temporaryHeader: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 20 },
    temporaryHeaderText: { fontSize: 10, fontWeight: '900', color: THEME.colors.accent, letterSpacing: 1.5 },
    temporaryGenerating: { alignItems: 'center', paddingVertical: 32 },
    temporaryGeneratingText: { marginTop: 16, fontSize: 14, color: THEME.colors.text_secondary, fontWeight: '500' },
    temporaryFinalText: { fontSize: 16, color: THEME.colors.text_primary, lineHeight: 28, fontStyle: 'italic', marginBottom: 32 },
    temporarySealBtn: { backgroundColor: THEME.colors.bg_contrast, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8 },
    temporarySealBtnText: { color: THEME.colors.text_inverse, fontWeight: 'bold', fontSize: 16 },
    temporaryQuestionText: { fontSize: 22, fontWeight: '800', color: THEME.colors.text_primary, marginBottom: 24, lineHeight: 32 },
    temporaryInput: { fontSize: 18, color: THEME.colors.text_primary, paddingVertical: 12, borderBottomWidth: 1.5, borderBottomColor: 'rgba(156, 137, 128, 0.2)', marginBottom: 32 },
    temporaryActions: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    temporaryStepIndicator: { fontSize: 12, fontWeight: 'bold', color: 'rgba(156, 137, 128, 0.5)', fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace' },
    temporaryNextBtn: { paddingHorizontal: 20, paddingVertical: 12, borderRadius: 20, backgroundColor: 'transparent', borderWidth: 1, borderColor: 'transparent' },
    temporaryNextBtnActive: { backgroundColor: 'rgba(255, 255, 255, 0.6)', borderColor: 'rgba(255, 255, 255, 0.8)' },
    temporaryNextBtnText: { color: THEME.colors.text_disabled, fontWeight: '900', fontSize: 14 },
    temporaryNextBtnTextActive: { color: THEME.colors.accent },
});

// ==========================================
// 2. TEMPORARY DRAFT MODAL (保持不变)
// ==========================================
const TemporaryDraftModal = ({ isVisible, onClose, onSeal, questions = [], onSubmitAnswers, isGenerating, finalDraft }) => {
    const [step, setStep] = useState(0);
    const [answer, setAnswer] = useState('');
    const [collectedAnswers, setCollectedAnswers] = useState([]); 
  
    useEffect(() => { if (isVisible) { setStep(0); setAnswer(''); setCollectedAnswers([]); } }, [isVisible]);
  
    const handleNext = useCallback(() => {
      if (!answer.trim()) return;
      if (finalDraft) { onSeal(finalDraft); onClose(); }
      const newAnswers = [...collectedAnswers, { question: questions[step], answer: answer.trim() }];
      if (step < questions.length - 1) { setCollectedAnswers(newAnswers); setStep(step + 1); setAnswer(''); } 
      else { onSubmitAnswers(newAnswers); }
    }, [finalDraft, onSeal, answer, setAnswer, step, setStep, setCollectedAnswers, onSubmitAnswers, onClose,]);
  
    if (!isVisible || questions.length === 0) return null;
  
    return (
      <Animated.View entering={FadeIn} exiting={FadeOut} style={[StyleSheet.absoluteFill, { zIndex: 999, justifyContent: 'flex-end' }]}>
        <TouchableOpacity style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(255, 249, 242, 0.4)' }]} onPress={onClose} activeOpacity={1} />
        <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={{ padding: 16, paddingBottom: Platform.OS === 'ios' ? 40 : 24 }}>
          <Animated.View entering={FadeInDown.springify().damping(15)} exiting={FadeOutDown} layout={Layout.springify().damping(15).stiffness(100)} style={styles.temporaryCardWrapper}>
            <BlurView intensity={85} tint="light" style={styles.temporaryBlurContent}>
              <View style={styles.temporaryHeader}><Sparkles size={14} color={THEME.colors.accent} /><Text style={styles.temporaryHeaderText}>ECHO WHISPER</Text></View>
              {isGenerating ? (
                <Animated.View entering={FadeIn} exiting={FadeOut} style={styles.temporaryGenerating}><ActivityIndicator size="small" color={THEME.colors.accent} /><Text style={styles.temporaryGeneratingText}>Weaving your thoughts into words...</Text></Animated.View>
              ) : finalDraft ? (
                <Animated.View entering={FadeIn.delay(150)} exiting={FadeOut} layout={Layout.springify()}><Text style={styles.temporaryFinalText}>"{finalDraft}"</Text><TouchableOpacity onPress={() => { onSeal(finalDraft); onClose(); }} style={styles.temporarySealBtn}><Lock size={16} color="#fff" /><Text style={styles.temporarySealBtnText}>Seal as Today's Entry</Text></TouchableOpacity></Animated.View>
              ) : (
                <Animated.View key={`step-${step}`} entering={FadeIn.delay(100)} exiting={FadeOut} layout={Layout.springify()}>
                  <Text style={styles.temporaryQuestionText}>{questions[step]}</Text>
                  <TextInput value={answer} onChangeText={setAnswer} placeholder="Tap to type, let your thoughts flow..." placeholderTextColor="rgba(156, 137, 128, 0.4)" autoFocus onSubmitEditing={handleNext} style={styles.temporaryInput} />
                  <View style={styles.temporaryActions}>
                    <Text style={styles.temporaryStepIndicator}>{step + 1} / {questions.length}</Text>
                    <TouchableOpacity onPress={handleNext} disabled={!answer.trim()} style={[styles.temporaryNextBtn, answer.trim() ? styles.temporaryNextBtnActive : {}]}><Text style={[styles.temporaryNextBtnText, answer.trim() ? styles.temporaryNextBtnTextActive : {}]}>{step === questions.length - 1 ? 'Complete' : 'Next'}</Text></TouchableOpacity>
                  </View>
                </Animated.View>
              )}
            </BlurView>
          </Animated.View>
        </KeyboardAvoidingView>
      </Animated.View>
    );
};

// ==========================================
// 3. JOURNAL CONTENT (Cleaned up Oracle checks)
// ==========================================
const JournalContent = () => {
  const [entry, setEntry] = useState('');
  const [editingId, setEditingId] = useState(null);
  
  const [isDraftModalVisible, setIsDraftModalVisible] = useState(false);
  const [isPreparingDraft, setIsPreparingDraft] = useState(false);
  const [quizQuestions, setQuizQuestions] = useState([]);
  const [isGeneratingDraft, setIsGeneratingDraft] = useState(false);
  const [generatedDraft, setGeneratedDraft] = useState('');

  const [isSealing, setIsSealing] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const { 
    journals: entries, createJournal, editJournal, deleteJournal,
    generateCheckInQuiz, submitCheckInQuizAnswer
  } = useJournalsContext();

  const { waitForSignal } = useSignalsContext(); 
  const { profile, isPremium } = useRegInfoContext();
  const navigation = useNavigation();

  const MAX_ENTRIES = useMemo(() => profile?.journal_daily_limit ?? 0, [profile]);
  const MAX_WORDS = useMemo(() => profile?.journal_char_limit ?? 0, [profile]);
  const entriesToday = useMemo(() => profile?.journal_posts_today ?? 0, [profile]);
  const isLocked = useMemo(() => !editingId && entriesToday >= MAX_ENTRIES, [editingId, entriesToday, MAX_ENTRIES]);

  // 👑 Copilot 逻辑保持完全不变
  const { start, copilotEvents } = useCopilot();
  const [tourPhase, setTourPhase] = useState(0);
  const hasStartedPhaseRef = useRef(0);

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

  useEffect(() => {
    const checkTour = async () => {
      const hasSeen = await AsyncStorage.getItem('hasSeenJournalTour_v1');
      if (!hasSeen) {
        setTourPhase(1);
        await AsyncStorage.setItem('hasSeenJournalTour_v1', 'true');
      }
    };
    checkTour();
  }, []);

  useEffect(() => {
    if (tourPhase === 1 && hasStartedPhaseRef.current !== tourPhase) {
      const timer = setTimeout(() => {
        hasStartedPhaseRef.current = tourPhase;
        start(); 
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [tourPhase, start]);


  const formatTime = (ts) => {
    const d = new Date(ts);
    return `${d.getMonth()+1}/${d.getDate()} • ${d.getHours()}:${d.getMinutes().toString().padStart(2, '0')}`;
  };

  const onOpenPremium = useCallback(() => { if (!isPremium) navigation.navigate('Subscription'); }, [navigation, isPremium]);

  const handleSeal = useCallback(async (customText) => {
    try {
      const textToSave = customText || entry;
      if (!textToSave.trim()) return;
      if (isSealing) return;
      setIsSealing(true);
      if (editingId) { await editJournal(editingId, {content: textToSave}); setEditingId(null); } 
      else { await createJournal({content: textToSave}); }
      setEntry('');
    } catch (error) { Alert.alert('Error', error.message); } finally { setIsSealing(false); }
  }, [entry, setEntry, isSealing, setIsSealing, editingId, setEditingId, createJournal, editJournal]);

  const handleEdit = useCallback((item) => { setEntry(item.content); setEditingId(item.id); }, [setEntry, setEditingId]);
  const cancelEdit = useCallback(() => { setEditingId(null); setEntry(''); }, [setEntry, setEditingId]);

  const handleDelete = useCallback(async (id) => {
    try {
      if (editingId === id) {
        setIsDeleting(true); await deleteJournal(editingId); setEditingId(null); setEntry('');
      }
    } catch (error) { Alert.alert('Error', error.message); } finally { setIsDeleting(false); }
  }, [editingId, setEditingId, setEntry, deleteJournal, isDeleting, setIsDeleting]);


  const handleOpenDraft = useCallback(async () => {
    setIsPreparingDraft(true);
    try {
      let lat = 0; let lng = 0;
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status === 'granted') {
        try {
          const location = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
          lat = location.coords.latitude; lng = location.coords.longitude;
        } catch (locError) { console.warn('获取位置失败', locError); }
      }
      const reqId = await generateCheckInQuiz(lat, lng);
      waitForSignal(reqId, (payload, eventType) => {
        setIsPreparingDraft(false);
        if (eventType === 'checkin_ready') {
          const questionsArray = payload.questions || [];
          setQuizQuestions(questionsArray); setGeneratedDraft(''); setIsDraftModalVisible(true);
        } else { Alert.alert("Error", payload.message || "Failed to prepare check-in."); }
      });
    } catch (error) { setIsPreparingDraft(false); Alert.alert('Error', "Could not connect to the whisper engine."); }
  }, [generateCheckInQuiz, waitForSignal, setQuizQuestions, setGeneratedDraft, setIsDraftModalVisible, setIsPreparingDraft]);

  const handleSubmitAnswers = useCallback(async (answers) => {
    setIsGeneratingDraft(true);
    try {
      const reqId = await submitCheckInQuizAnswer(answers);
      waitForSignal(reqId, (payload, eventType) => {
        setIsGeneratingDraft(false);
        if (eventType === 'journal_draft_ready') { setGeneratedDraft(payload.draft_content); } 
        else { Alert.alert("Error", payload.message || "Failed to generate draft."); }
      });
    } catch (error) { setIsGeneratingDraft(false); Alert.alert('Error', "Could not generate draft."); }
  }, [submitCheckInQuizAnswer, waitForSignal, setIsGeneratingDraft, setGeneratedDraft]);

  return (
    <View style={{ flex: 1 }}>
      <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
        <KeyboardAvoidingView style={{flexGrow: 1}} behavior={Platform.OS === "ios" ? "padding" : "height"}>
          <ScrollView style={styles.screenContainer} contentContainerStyle={styles.screenContent}>
          <View style={styles.section}>
              <View style={[styles.flexBetween, { marginBottom: 12 }]}>
                <View style={styles.labelRow}>
                  <PenTool size={14} color={THEME.colors.accent} />
                  <Text style={styles.labelText}>{editingId ? "Modifying Thought" : "Private Thoughts"}</Text>
                </View>
                <Text style={styles.dateText}>{new Date().toLocaleDateString()}</Text>
              </View>
              
              <CopilotStep active={tourPhase === 1} order={1} name="entryField" text="Leave a fragment of your mind here.">
                <WalkthroughableView style={{ position: 'relative' }}>
                  <TextInput 
                    value={entry} 
                    onChangeText={setEntry} 
                    maxLength={MAX_WORDS}
                    placeholder="Clear your mind. No one else will read this..." 
                    placeholderTextColor={THEME.colors.text_disabled} 
                    multiline
                    editable={!isSealing && !isDeleting && !isLocked}
                    style={[
                      styles.journalInput, 
                      editingId && styles.journalInputEditing,
                      (isSealing || isDeleting || isLocked) && { opacity: 0.6, backgroundColor: THEME.colors.bg_disabled }
                    ]}
                  />

                  {isLocked && (
                    <TouchableOpacity 
                      activeOpacity={0.8}
                      onPress={!isPremium ? onOpenPremium : undefined}
                      style={styles.journalLockedOverlayBox}
                    >
                      <BlurView intensity={20} tint="light" style={styles.journalBlurOverlay}>
                        <Lock size={32} color={THEME.colors.text_disabled} style={{marginBottom: 12}} />
                        <Text style={styles.journalLockedTitle}>Daily limit reached</Text>
                        {!isPremium && (
                          <View style={styles.journalUpgradeBadge}>
                            <Crown size={12} color={THEME.colors.accent} />
                            <Text style={styles.journalUpgradeBadgeText}>Upgrade to Echo Plus</Text>
                          </View>
                        )}
                      </BlurView>
                    </TouchableOpacity>
                  )}
                </WalkthroughableView>
              </CopilotStep>

              <View style={styles.journalStatsRow}>
                <Text style={[styles.journalStatsText, entriesToday >= MAX_ENTRIES && {color: THEME.colors.accent}]}>
                  Entries today: {entriesToday} / {MAX_ENTRIES}
                </Text>
                <Text style={[styles.journalStatsText, entry.length >= MAX_WORDS && {color: '#ef4444'}]}>
                  Words: {entry.length} / {MAX_WORDS}
                </Text>
              </View>
              
              <View style={{ flexDirection: 'column', gap: 12, marginTop: 8  }}>
                <View style={{ flexDirection: 'row', gap: 12 }}>
                  
                  <CopilotStep active={tourPhase === 1} order={2} name="magicBtn" text="Not sure what to write? Answer a few questions and let Echo weave your thoughts into a draft.">
                    <WalkthroughableTouchableOpacity 
                      onPress={handleOpenDraft} 
                      disabled={isSealing || isDeleting || isPreparingDraft}
                      style={[styles.magicDraftBtn, (isSealing || isDeleting || isPreparingDraft) && { opacity: 0.6 }]}
                    >
                      {isPreparingDraft ? (
                        <ActivityIndicator size="small" color={THEME.colors.accent} />
                      ) : (
                        <Wand2 size={20} color={THEME.colors.accent} />
                      )}
                    </WalkthroughableTouchableOpacity>
                  </CopilotStep>

                  <TouchableOpacity 
                    onPress={() => handleSeal()} 
                    disabled={!entry.trim() || isSealing || isDeleting} 
                    style={[styles.primaryBtn, { flex: 1 }, (!entry.trim() || isSealing || isDeleting) && { opacity: 0.5 }]}
                  >
                    {isSealing ? (
                      <ActivityIndicator size="small" color="#fff" />
                    ) : editingId ? (
                      <PenTool size={18} color={entry.trim() ? "#fff" : THEME.colors.text_disabled} />
                    ) : (
                      <Lock size={18} color={entry.trim() ? "#fff" : THEME.colors.text_disabled} />
                    )}
                    <Text style={[styles.primaryBtnText, (!entry.trim() || isSealing || isDeleting) && { color: THEME.colors.text_disabled }]}>
                      {isSealing ? (editingId ? "Updating..." : "Sealing...") : (editingId ? "Update Entry" : "Seal Entry")}
                    </Text>
                  </TouchableOpacity>
                </View>

                {editingId && (
                  <View style={styles.editActionsRow}>
                    <TouchableOpacity 
                      onPress={cancelEdit} 
                      disabled={isSealing || isDeleting}
                      style={[styles.cancelBtn, (isSealing || isDeleting) && { opacity: 0.5 }]}
                    >
                      <Text style={styles.cancelBtnText}>Cancel Edit</Text>
                    </TouchableOpacity>
                    <TouchableOpacity 
                      onPress={() => handleDelete(editingId)} 
                      disabled={isSealing || isDeleting}
                      style={[styles.deleteBtn, (isSealing || isDeleting) && { opacity: 0.5 }]}
                    >
                      {isDeleting ? (
                        <ActivityIndicator size="small" color="#f87171" />
                      ) : (
                        <Trash2 size={12} color="#f87171" />
                      )}
                      <Text style={styles.deleteBtnText}>
                        {isDeleting ? 'Deleting...' : 'Delete Entry'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            </View>

            <View style={styles.section}>
              <View style={[styles.labelRow, { marginBottom: 16 }]}>
                <Clock size={14} color={THEME.colors.text_secondary} />
                <Text style={styles.labelText}>Past Entries</Text>
              </View>
              
              {entries.map((item, index) => {
                const isEditable = !item.locked; 
                const isCurrentlyEditing = editingId === item.id;
                
                return (
                  <View key={item.id} style={[styles.entryCard, isCurrentlyEditing && styles.entryCardEditing]}>
                    <View style={[styles.entryIndicator, { backgroundColor: isCurrentlyEditing ? THEME.colors.accent : '#e7e5e4' }]} />
                    <View style={styles.entryHeader}>
                      <Text style={styles.entryTime}>{formatTime(new Date(item.created_at))}</Text>
                      
                      <View style={styles.entryActions}>
                        {isEditable && !isCurrentlyEditing && (
                           index === 0 ? (
                            <CopilotStep active={tourPhase === 1} order={3} name="editBtn" text="You can always rewrite your past.">
                              <WalkthroughableTouchableOpacity onPress={() => handleEdit(item)} style={styles.editBtn}>
                                <PenTool size={10} color={THEME.colors.accent} />
                                <Text style={styles.editBtnText}>Edit</Text>
                              </WalkthroughableTouchableOpacity>
                            </CopilotStep>
                           ) : (
                            <TouchableOpacity onPress={() => handleEdit(item)} style={styles.editBtn}>
                              <PenTool size={10} color={THEME.colors.accent} />
                              <Text style={styles.editBtnText}>Edit</Text>
                            </TouchableOpacity>
                           )
                        )}
                        {isEditable ? <Unlock size={14} color={THEME.colors.accent} /> : <Lock size={14} color={THEME.colors.text_disabled} />}
                      </View>
                    </View>
                    <Text style={[styles.entryText, isCurrentlyEditing && { opacity: 0.4 }]}>
                      {item.content}
                    </Text>
                  </View>
                );
              })}
            </View>
          </ScrollView>
          <TemporaryDraftModal 
            isVisible={isDraftModalVisible} 
            onClose={() => setIsDraftModalVisible(false)} 
            onSeal={handleSeal}
            questions={quizQuestions}
            onSubmitAnswers={handleSubmitAnswers}
            isGenerating={isGeneratingDraft}
            finalDraft={generatedDraft}
          />
        </KeyboardAvoidingView>
      </TouchableWithoutFeedback>
    </View>
  );
};

// ==========================================
// 4. MAIN DASHBOARD EXPORT
// ==========================================
export const JournalScreen = () => {
  return (
    <View style={styles.container}>
      <JournalContent />
    </View>
  );
};