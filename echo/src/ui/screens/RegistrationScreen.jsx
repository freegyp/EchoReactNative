import React, { useState, useEffect, useCallback, use } from 'react';
import { 
  StyleSheet, Text, View, ScrollView, TextInput, 
  TouchableOpacity, KeyboardAvoidingView, 
  Platform, ActivityIndicator, Alert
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
  onboardingContainer: { flex: 1, padding: 24, paddingTop: Platform.OS === 'ios' ? 40 : 24 },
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
});

export const RegistrationScreen = () => {
    const { updateProfile } = useRegInfoContext();
    
    const [step, setStep] = useState(1);
    const [isProcessing, setIsProcessing] = useState(false);
    const [formData, setFormData] = useState({
      name: '',
      gender: '',
      dob: '',
      locationInfo: '',
      sundayInfo: '',
      stateTags: []
    });
  
    const AVAILABLE_TAGS = [
      '#QuietQuitting', '#AmateurBarista', '#HustleHard', 
      '#CoffeeThenWine', '#DigitalNomad', '#PeopleWatcher', 
      '#MidnightEmo', '#Romantic', '#CityWalker'
    ];
  
    const handleTagToggle = useCallback((tag) => {
        setFormData(prev => {
          if (prev.stateTags.includes(tag)) {
            return { ...prev, stateTags: prev.stateTags.filter(t => t !== tag) };
          }
          if (prev.stateTags.length >= 3) return prev; // Max 3 tags
          return { ...prev, stateTags: [...prev.stateTags, tag] };
        });
    }, [setFormData]);

    const handleComplete = useCallback(async () => {
        await updateProfile({
            nickname: formData.name,
            gender: formData.gender.toLowerCase(),
            dob: formData.dob,
        });
    }, [formData, updateProfile]);
  
    const nextStep = useCallback(async () => {
        if (step < 4) {
            setStep(step + 1);
        } else {
            setIsProcessing(true);
            await handleComplete();
            setIsProcessing(false);
        }
    }, [step, setStep, setIsProcessing, handleComplete]);
  
    const isStepValid = () => {
      if (step === 1) return formData.name.trim() !== '' && formData.gender !== '' && formData.dob !== '';
      if (step === 2) return formData.locationInfo.trim() !== '';
      if (step === 3) return formData.sundayInfo.trim() !== '';
      if (step === 4) return formData.stateTags.length > 0;
      return true;
    };
  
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
  
    return (
      <SafeAreaView style={{flex: 1, backgroundColor: THEME.colors.bg_paper}}>
        <KeyboardAvoidingView style={{flex: 1}} behavior={Platform.OS === "ios" ? "padding" : "height"}>
          <Animated.View entering={FadeInRight} exiting={FadeOutLeft} style={styles.onboardingContainer}>
            
            {/* Progress Indicator */}
            <View style={styles.onboardingProgressHeader}>
              <View style={{flexDirection: 'row', gap: 8}}>
                {[1, 2, 3, 4].map(i => (
                  <View key={i} style={[styles.onboardingDot, i === step ? styles.onboardingDotActive : (i < step ? styles.onboardingDotPast : styles.onboardingDotFuture)]} />
                ))}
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
                      <TextInput value={formData.dob} onChangeText={t => setFormData({...formData, dob: t})} placeholder="YYYY-MM-DD" placeholderTextColor={THEME.colors.text_disabled} keyboardType="numeric" style={styles.obInput} />
                    </View>
                  </View>
                </Animated.View>
              )}
  
              {step === 2 && (
                <Animated.View entering={FadeInRight} exiting={FadeOutLeft} style={styles.stepContainerCenter}>
                  <View style={styles.labelRow}>
                    <Sparkles size={16} color={THEME.colors.accent} />
                    <Text style={[styles.labelText, {color: THEME.colors.accent}]}>Extracting: Location & Role</Text>
                  </View>
                  
                  <View style={styles.chatBubble}>
                    <Text style={styles.chatBubbleText}>"Most workdays, which corner of which city are you haunting?"</Text>
                  </View>
  
                  <TextInput value={formData.locationInfo} onChangeText={t => setFormData({...formData, locationInfo: t})} placeholder="e.g. Grinding in NYC, daylighting as a PM, hitting the gym by night..." placeholderTextColor="rgba(156, 137, 128, 0.4)" multiline autoFocus style={styles.obTextArea} />
                </Animated.View>
              )}
  
              {step === 3 && (
                <Animated.View entering={FadeInRight} exiting={FadeOutLeft} style={styles.stepContainerCenter}>
                  <View style={styles.labelRow}>
                    <Sparkles size={16} color={THEME.colors.accent} />
                    <Text style={[styles.labelText, {color: THEME.colors.accent}]}>Extracting: Lifestyle</Text>
                  </View>
                  
                  <View style={styles.chatBubble}>
                    <Text style={styles.chatBubbleText}>"A wide open Sunday afternoon. What's your default mode?"</Text>
                  </View>
  
                  <TextInput value={formData.sundayInfo} onChangeText={t => setFormData({...formData, sundayInfo: t})} placeholder="e.g. Finding a quiet indie cafe to read, or cycling by the river..." placeholderTextColor="rgba(156, 137, 128, 0.4)" multiline autoFocus style={styles.obTextArea} />
                </Animated.View>
              )}
  
              {step === 4 && (
                <Animated.View entering={FadeInRight} exiting={FadeOutLeft} style={styles.stepContainerCenter}>
                  <View style={styles.labelRow}>
                    <Cpu size={16} color={THEME.colors.accent} />
                    <Text style={[styles.labelText, {color: THEME.colors.accent}]}>Extracting: Vibe Nodes</Text>
                  </View>
                  
                  <View style={styles.chatBubble}>
                    <Text style={styles.chatBubbleText}>"Pick up to three tags that capture your current era."</Text>
                  </View>
                  
                  <Text style={[styles.labelText, {marginBottom: 16, marginTop: -8}]}>Select up to 3 tags</Text>
                  
                  <View style={styles.tagsContainer}>
                    {AVAILABLE_TAGS.map(tag => {
                      const isSelected = formData.stateTags.includes(tag);
                      return (
                        <TouchableOpacity key={tag} onPress={() => handleTagToggle(tag)} style={[styles.obTagBtn, isSelected ? styles.obTagBtnActive : {}]}>
                          <Text style={[styles.obTagBtnText, isSelected ? styles.obTagBtnTextActive : {}]}>{tag}</Text>
                        </TouchableOpacity>
                      )
                    })}
                  </View>
                </Animated.View>
              )}
            </View>
  
            {/* Footer Actions */}
            <View style={styles.onboardingFooter}>
              {step > 1 ? (
                <TouchableOpacity onPress={() => setStep(step - 1)} style={styles.obBackBtn}>
                  <Text style={styles.obBackBtnText}>Back</Text>
                </TouchableOpacity>
              ) : <View />}
              
              <TouchableOpacity onPress={nextStep} disabled={!isStepValid()} style={[styles.obNextBtn, !isStepValid() && styles.disabledBtn]}>
                <Text style={[styles.obNextBtnText, !isStepValid() && styles.disabledBtnText]}>{step === 4 ? 'Complete' : 'Continue'}</Text>
                {step < 4 && <ArrowRight size={18} color={isStepValid() ? '#fff' : THEME.colors.text_disabled} />}
              </TouchableOpacity>
            </View>
  
          </Animated.View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    );
  };