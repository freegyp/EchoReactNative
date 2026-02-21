import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { 
  StyleSheet, View, Text, TouchableOpacity, TextInput, ScrollView, 
  StatusBar, Platform, KeyboardAvoidingView, Modal, Dimensions,
  ActivityIndicator, Animated, Easing
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { 
  MessageCircle, Heart, UserCircle, Plus, Send, ArrowLeft, ArrowRight,
  MoreHorizontal, Lock, ChevronRight, Camera, Coffee, Sun, Calendar, X, Check,
  Mail, Phone, CheckCircle, MessageSquare, Link, Copy, Globe, Search, Bookmark, 
  Sparkles, LogOut, Loader2, Cloud, ArrowDown, Star, Crown, Coins, Fingerprint,
  Zap,
} from 'lucide-react-native';
import { SafeAreaProvider, SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { THEME } from '@/constants';

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: THEME.colors.bg_paper },
    scrollContent: { padding: 24, paddingBottom: 100 },

    // --- NEW: Onboarding Screen Styles ---
    onboardHeader: { paddingHorizontal: 24, paddingTop: 16, alignItems: 'flex-end', zIndex: 10 },
    skipButton: { padding: 8 },
    skipText: { fontSize: 14, fontWeight: 'bold', color: THEME.colors.text_secondary },
    onboardContent: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 32, zIndex: 10 },
    onboardIconWrapper: { width: 128, height: 128, backgroundColor: '#fff', borderRadius: 40, alignItems: 'center', justifyContent: 'center', marginBottom: 40, borderWidth: 2, borderColor: '#fff0e6', transform: [{ rotate: '3deg' }], shadowColor: '#fed7aa', shadowOffset: { width: 0, height: 12 }, shadowOpacity: 0.5, shadowRadius: 24, elevation: 12 },
    onboardTitle: { fontSize: 32, fontWeight: '900', color: THEME.colors.text_primary, textAlign: 'center', marginBottom: 16, lineHeight: 38 },
    onboardSubtitle: { fontSize: 16, color: THEME.colors.text_secondary, textAlign: 'center', lineHeight: 24, fontWeight: '500' },
    onboardFooter: { paddingHorizontal: 24, paddingBottom: 24, alignItems: 'center', zIndex: 10 },
    dotsRow: { flexDirection: 'row', gap: 8, marginBottom: 32 },
    dot: { height: 8, borderRadius: 4 },
    dotActive: { width: 32, backgroundColor: THEME.colors.accent },
    dotInactive: { width: 8, backgroundColor: THEME.colors.border },
    onboardButton: { width: '100%', height: 56, backgroundColor: THEME.colors.bg_contrast, borderRadius: 28, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, shadowColor: '#fed7aa', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.4, shadowRadius: 16, elevation: 8 },
    onboardButtonText: { color: '#fff', fontSize: 18, fontWeight: 'bold' },
    onboardBgBlob1: { position: 'absolute', top: '20%', right: -100, width: 300, height: 300, borderRadius: 150, backgroundColor: '#ffedd5', opacity: 0.5 },
    onboardBgBlob2: { position: 'absolute', bottom: '20%', left: -100, width: 300, height: 300, borderRadius: 150, backgroundColor: '#fce7f3', opacity: 0.5 },
});

const ONBOARDING_STEPS = [
    {
      icon: Sparkles,
      title: "Not Another Swiping App.",
      subtitle: "Meet Echo. We don't do endless feeds. You are backed by two elite AI agents working for you: 'Shadow' and 'The Broker'."
    },
    {
      icon: Fingerprint,
      title: "Meet Your 'Shadow'.",
      subtitle: "If you share your thoughts and goals, our 'Shadow' agent listens. It maps your psychological depth and visual assets to understand exactly who you are."
    },
    {
      icon: Zap,
      title: "Command 'The Broker'.",
      subtitle: "If you tell us who to find, the Broker scouts the network. Spend a 'Credit' only when a highly curated, mutual introduction is secured."
    }
];

export function OnboardingScreen({ finishOnboarding, }) {
    const [step, setStep] = useState(0);
    const insets = useSafeAreaInsets();
  
    const handleNext = () => {
      if (step < ONBOARDING_STEPS.length - 1) {
        setStep(prev => prev + 1);
      } else {
        finishOnboarding();
      }
    };
  
    const handleSkip = () => {
      finishOnboarding();
    };
  
    const currentData = ONBOARDING_STEPS[step];
    const IconComponent = currentData.icon;
  
    return (
      <View style={[styles.container, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
        {/* Decorative background blobs */}
        <View style={styles.onboardBgBlob1} />
        <View style={styles.onboardBgBlob2} />
  
        <View style={styles.onboardHeader}>
          <TouchableOpacity onPress={handleSkip} style={styles.skipButton}>
            <Text style={styles.skipText}>Skip</Text>
          </TouchableOpacity>
        </View>
  
        <View style={styles.onboardContent}>
          <View style={styles.onboardIconWrapper}>
            <IconComponent size={56} color={THEME.colors.bg_contrast} strokeWidth={1.5} />
          </View>
          <Text style={styles.onboardTitle}>{currentData.title}</Text>
          <Text style={styles.onboardSubtitle}>{currentData.subtitle}</Text>
        </View>
  
        <View style={styles.onboardFooter}>
          <View style={styles.dotsRow}>
            {ONBOARDING_STEPS.map((_, i) => (
              <View key={i} style={[styles.dot, i === step ? styles.dotActive : styles.dotInactive]} />
            ))}
          </View>
          <TouchableOpacity style={styles.onboardButton} onPress={handleNext} activeOpacity={0.8}>
            <Text style={styles.onboardButtonText}>
              {step === ONBOARDING_STEPS.length - 1 ? 'Get Started' : 'Next'}
            </Text>
            <ArrowRight size={20} color="#fff" />
          </TouchableOpacity>
        </View>
      </View>
    );
  }