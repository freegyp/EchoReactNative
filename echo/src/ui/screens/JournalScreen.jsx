import React, { useState, useEffect, useCallback } from 'react';
import { 
  StyleSheet, Text, View, ScrollView, TextInput, 
  TouchableOpacity, KeyboardAvoidingView, 
  Platform, ActivityIndicator, Alert, Modal
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { 
  MessageSquare, Users, UserCircle, Send, Lock, Unlock,
  Copy, Zap, Camera, Clock, ArrowLeft, Phone, Mail, 
  CheckCircle, PenTool, Heart, Sun, ArrowRight, X, Link as LinkIcon, 
  Search, Sparkles, LogOut, Compass, BrainCircuit, Activity, BookOpen, Cpu, Wand2
} from 'lucide-react-native';
import Svg, { Path } from 'react-native-svg';

// --- React Navigation Imports ---
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';

// --- Reanimated & BlurView Imports ---
import Animated, { FadeIn, FadeOut, FadeInDown, FadeOutDown, FadeInRight, FadeOutLeft, Layout } from 'react-native-reanimated';
import { BlurView } from 'expo-blur';

import { THEME } from '@/constants';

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
    // Journal Screen Specifics
    journalInput: { backgroundColor: THEME.colors.bg_card, borderWidth: 2, borderColor: THEME.colors.border, borderRadius: 24, padding: 24, fontSize: 18, color: THEME.colors.text_primary, minHeight: 200, textAlignVertical: 'top', marginBottom: 16 },
    journalInputEditing: { borderColor: THEME.colors.accent },
    primaryBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', height: 56, borderRadius: 28, backgroundColor: THEME.colors.bg_contrast, gap: 8 },
    primaryBtnText: { color: THEME.colors.text_inverse, fontSize: 18, fontWeight: 'bold' },
    magicDraftBtn: { width: 56, height: 56, borderRadius: 28, backgroundColor: THEME.colors.bg_card, borderWidth: 2, borderColor: THEME.colors.border, alignItems: 'center', justifyContent: 'center' },
    cancelBtn: { alignItems: 'center', padding: 8, marginTop: -4 },
    cancelBtnText: { fontSize: 12, fontWeight: 'bold', color: THEME.colors.text_secondary },
    entryCard: { backgroundColor: 'rgba(255,255,255,0.6)', borderRadius: 24, borderWidth: 1, borderColor: THEME.colors.border, padding: 20, marginBottom: 16, position: 'relative', overflow: 'hidden' },
    entryCardEditing: { borderColor: THEME.colors.accent },
    entryIndicator: { position: 'absolute', top: 0, bottom: 0, left: 0, width: 4 },
    entryHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, paddingLeft: 8 },
    entryTime: { fontSize: 10, fontWeight: 'bold', color: THEME.colors.text_secondary, textTransform: 'uppercase', letterSpacing: 1 },
    entryActions: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    editBtn: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff7ed', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 12, gap: 4 },
    editBtnText: { fontSize: 10, fontWeight: 'bold', color: THEME.colors.accent },
    entryText: { fontSize: 14, color: THEME.colors.text_primary, paddingLeft: 8, fontStyle: 'italic', lineHeight: 20 },
    // --- Temporary Draft Modal Styles ---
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

const TemporaryDraftModal = ({ isVisible, onClose, onSeal }) => {
    const [step, setStep] = useState(0);
    const [answer, setAnswer] = useState('');
    const [isGenerating, setIsGenerating] = useState(false);
    const [finalDraft, setFinalDraft] = useState('');
  
    const QUESTIONS = [
      "What is on your mind at this very moment?",
      "If this feeling were a color or a temperature, what would it be?",
      "Ultimately, what does this mean to you right now?"
    ];
  
    useEffect(() => {
      if (isVisible) {
        setStep(0);
        setAnswer('');
        setIsGenerating(false);
        setFinalDraft('');
      }
    }, [isVisible]);
  
    const handleNext = () => {
      if (!answer.trim()) return;
      if (step < QUESTIONS.length - 1) {
        setStep(step + 1);
        setAnswer('');
      } else {
        setIsGenerating(true);
        setTimeout(() => {
          setIsGenerating(false);
          setFinalDraft("Today's mood is like an early autumn breeze, carrying a touch of amber nostalgia. Though a bit lost, writing these fragments down brings a peaceful sense of release.");
        }, 2000);
      }
    };
  
    if (!isVisible) return null;
  
    return (
      <Animated.View entering={FadeIn} exiting={FadeOut} style={[StyleSheet.absoluteFill, { zIndex: 999, justifyContent: 'flex-end' }]}>
        <TouchableOpacity style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(255, 249, 242, 0.4)' }]} onPress={onClose} activeOpacity={1} />
        <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={{ padding: 16, paddingBottom: Platform.OS === 'ios' ? 40 : 24 }}>
          <Animated.View entering={FadeInDown.springify().damping(15)} exiting={FadeOutDown} layout={Layout.springify().damping(15).stiffness(100)} style={styles.temporaryCardWrapper}>
            <BlurView intensity={85} tint="light" style={styles.temporaryBlurContent}>
              <View style={styles.temporaryHeader}>
                <Sparkles size={14} color={THEME.colors.accent} />
                <Text style={styles.temporaryHeaderText}>ECHO WHISPER</Text>
              </View>
              {isGenerating ? (
                <Animated.View entering={FadeIn} exiting={FadeOut} style={styles.temporaryGenerating}>
                  <ActivityIndicator size="small" color={THEME.colors.accent} />
                  <Text style={styles.temporaryGeneratingText}>Weaving your thoughts into words...</Text>
                </Animated.View>
              ) : finalDraft ? (
                <Animated.View entering={FadeIn.delay(150)} exiting={FadeOut} layout={Layout.springify()}>
                  <Text style={styles.temporaryFinalText}>"{finalDraft}"</Text>
                  <TouchableOpacity onPress={() => { onSeal(finalDraft); onClose(); }} style={styles.temporarySealBtn}>
                    <Lock size={16} color="#fff" />
                    <Text style={styles.temporarySealBtnText}>Seal as Today's Entry</Text>
                  </TouchableOpacity>
                </Animated.View>
              ) : (
                <Animated.View key={`step-${step}`} entering={FadeIn.delay(100)} exiting={FadeOut} layout={Layout.springify()}>
                  <Text style={styles.temporaryQuestionText}>{QUESTIONS[step]}</Text>
                  <TextInput value={answer} onChangeText={setAnswer} placeholder="Tap to type, let your thoughts flow..." placeholderTextColor="rgba(156, 137, 128, 0.4)" autoFocus onSubmitEditing={handleNext} style={styles.temporaryInput} />
                  <View style={styles.temporaryActions}>
                    <Text style={styles.temporaryStepIndicator}>{step + 1} / {QUESTIONS.length}</Text>
                    <TouchableOpacity onPress={handleNext} disabled={!answer.trim()} style={[styles.temporaryNextBtn, answer.trim() ? styles.temporaryNextBtnActive : {}]}>
                      <Text style={[styles.temporaryNextBtnText, answer.trim() ? styles.temporaryNextBtnTextActive : {}]}>{step === QUESTIONS.length - 1 ? 'Complete' : 'Next'}</Text>
                    </TouchableOpacity>
                  </View>
                </Animated.View>
              )}
            </BlurView>
          </Animated.View>
        </KeyboardAvoidingView>
      </Animated.View>
    );
  };

export const JournalScreen = () => {
    const [entry, setEntry] = useState('');
    const [editingId, setEditingId] = useState(null);
    const [isDraftModalVisible, setIsDraftModalVisible] = useState(false);
    
    const [entries, setEntries] = useState([
      { id: 1, timestamp: Date.now() - (2 * 60 * 60 * 1000), text: "Felt really anxious at the networking event. Need to focus on my breathing next time.", sealed: true },
      { id: 2, timestamp: Date.now() - (48 * 60 * 60 * 1000), text: "Had a great coffee chat with Elena today. The vibe was immaculate.", sealed: true }
    ]);
  
    const formatTime = (ts) => {
      const d = new Date(ts);
      return `${d.getMonth()+1}/${d.getDate()} • ${d.getHours()}:${d.getMinutes().toString().padStart(2, '0')}`;
    };
  
    const handleSeal = (customText) => {
      const textToSave = customText || entry;
      if (!textToSave.trim()) return;
  
      if (editingId && !customText) {
        setEntries(entries.map(e => e.id === editingId ? { ...e, text: textToSave } : e));
        setEditingId(null);
      } else {
        setEntries([{ id: Date.now(), timestamp: Date.now(), text: textToSave, sealed: true }, ...entries]);
        if (customText) setEditingId(null);
      }
      setEntry('');
    };
  
    const handleEdit = (item) => {
      setEntry(item.text);
      setEditingId(item.id);
    };
  
    const cancelEdit = () => {
      setEditingId(null);
      setEntry('');
    };
  
    return (
      <View style={{ flex: 1 }}>
        <KeyboardAvoidingView style={{flex: 1}} behavior={Platform.OS === "ios" ? "padding" : "height"}>
          <ScrollView style={styles.screenContainer} contentContainerStyle={styles.screenContent}>
            <View style={styles.section}>
              <View style={[styles.flexBetween, { marginBottom: 12 }]}>
                <View style={styles.labelRow}>
                  <PenTool size={14} color={THEME.colors.accent} />
                  <Text style={styles.labelText}>{editingId ? "Modifying Thought" : "Private Thoughts"}</Text>
                </View>
                <Text style={styles.dateText}>{new Date().toLocaleDateString()}</Text>
              </View>
              
              <TextInput 
                value={entry} onChangeText={setEntry} placeholder="Clear your mind. No one else will read this..." 
                placeholderTextColor={THEME.colors.text_disabled} multiline
                style={[styles.journalInput, editingId && styles.journalInputEditing]}
              />
              
              <View style={{ flexDirection: 'column', gap: 12 }}>
                <View style={{ flexDirection: 'row', gap: 12 }}>
                  <TouchableOpacity onPress={() => setIsDraftModalVisible(true)} style={styles.magicDraftBtn}>
                    <Wand2 size={20} color={THEME.colors.accent} />
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => handleSeal()} disabled={!entry.trim()} style={[styles.primaryBtn, { flex: 1 }, !entry.trim() && styles.disabledBtn]}>
                    {editingId ? <PenTool size={18} color={entry.trim() ? "#fff" : THEME.colors.text_disabled} /> : <Lock size={18} color={entry.trim() ? "#fff" : THEME.colors.text_disabled} />}
                    <Text style={[styles.primaryBtnText, !entry.trim() && styles.disabledBtnText]}>{editingId ? "Update Entry" : "Seal Entry"}</Text>
                  </TouchableOpacity>
                </View>
                {editingId && (
                  <TouchableOpacity onPress={cancelEdit} style={styles.cancelBtn}>
                    <Text style={styles.cancelBtnText}>Cancel Edit</Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>
  
            <View style={styles.section}>
              <View style={[styles.labelRow, { marginBottom: 16 }]}>
                <Clock size={14} color={THEME.colors.text_secondary} />
                <Text style={styles.labelText}>Past Entries</Text>
              </View>
              {entries.map((item) => {
                const isEditable = (Date.now() - item.timestamp) < 24 * 60 * 60 * 1000;
                const isCurrentlyEditing = editingId === item.id;
                return (
                  <View key={item.id} style={[styles.entryCard, isCurrentlyEditing && styles.entryCardEditing]}>
                    <View style={[styles.entryIndicator, { backgroundColor: isCurrentlyEditing ? THEME.colors.accent : '#e7e5e4' }]} />
                    <View style={styles.entryHeader}>
                      <Text style={styles.entryTime}>{formatTime(item.timestamp)}</Text>
                      <View style={styles.entryActions}>
                        {isEditable && !isCurrentlyEditing && (
                          <TouchableOpacity onPress={() => handleEdit(item)} style={styles.editBtn}>
                            <PenTool size={10} color={THEME.colors.accent} />
                            <Text style={styles.editBtnText}>Edit</Text>
                          </TouchableOpacity>
                        )}
                        {isEditable ? <Unlock size={14} color={THEME.colors.accent} /> : <Lock size={14} color={THEME.colors.text_disabled} />}
                      </View>
                    </View>
                    <Text style={[styles.entryText, isCurrentlyEditing && { opacity: 0.4 }]}>{item.text}</Text>
                  </View>
                );
              })}
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
  
        <TemporaryDraftModal isVisible={isDraftModalVisible} onClose={() => setIsDraftModalVisible(false)} onSeal={handleSeal} />
      </View>
    );
};