import React, { useState, useEffect, useCallback } from 'react';
import { 
  StyleSheet, Text, View, ScrollView, TextInput, 
  TouchableOpacity, KeyboardAvoidingView, 
  Platform, ActivityIndicator, Alert, Modal
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { 
  MessageSquare, MessageCircle, Users, UserCircle, Send, Lock, Unlock,
  Copy, Zap, Camera, Clock, ArrowLeft, Phone, Mail, Plus,
  CheckCircle, PenTool, Heart, Sun, ArrowRight as ArrowRightIcon, X, Link as LinkIcon, 
  Search, Sparkles, LogOut, Compass, BrainCircuit, Activity, BookOpen, Cpu, Wand2, Trash2,
  Shield, Layers
} from 'lucide-react-native';
import Svg, { Path } from 'react-native-svg';

// --- React Navigation Imports ---
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';

// --- Reanimated & BlurView Imports ---
import Animated, { FadeIn, FadeOut, FadeInDown, FadeOutDown, FadeInRight, FadeOutLeft, Layout, useSharedValue, useAnimatedStyle, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import { BlurView } from 'expo-blur';

import { THEME } from '@/constants';

const styles = StyleSheet.create({
    // --- Intro Screen Styles ---
    introContainer: { flex: 1, backgroundColor: THEME.colors.bg_paper },
    introOrb: { position: 'absolute', borderRadius: 200 },
    introOrbTop: { top: '-5%', right: '-20%', width: 350, height: 350, backgroundColor: '#ffedd5', opacity: 0.6 },
    introOrbBottom: { bottom: '10%', left: '-20%', width: 300, height: 300, backgroundColor: '#fce7f3', opacity: 0.6 },
    introHeader: { padding: 24, alignItems: 'flex-end', height: 60 },
    introSkipBtn: { padding: 8 },
    introSkipText: { fontSize: 14, fontWeight: 'bold', color: THEME.colors.text_secondary },
    introContent: { flex: 1, justifyContent: 'center', paddingHorizontal: 24 },
    introStep: { alignItems: 'center' },
    introIconBox: { width: 112, height: 112, backgroundColor: '#fff', borderRadius: 32, alignItems: 'center', justifyContent: 'center', marginBottom: 40, borderWidth: 2, borderColor: '#fff0e6', transform: [{ rotate: '3deg' }], shadowColor: '#fed7aa', shadowOffset: { width: 0, height: 12 }, shadowOpacity: 0.5, shadowRadius: 24, elevation: 12 },
    introTitle: { fontSize: 32, fontWeight: '900', color: THEME.colors.text_primary, textAlign: 'center', marginBottom: 16, lineHeight: 38 },
    introDesc: { fontSize: 16, color: THEME.colors.text_secondary, textAlign: 'center', lineHeight: 24, fontWeight: '500', paddingHorizontal: 8 },
    introFeatureRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 16 },
    introFeatureIcon: { flexShrink: 1, padding: 12, backgroundColor: '#fff7ed', borderRadius: 16 },
    introFeatureText: { flexShrink: 1, fontSize: 14, color: THEME.colors.text_secondary, lineHeight: 22 },
    introVibesGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 12 },
    introVibePill: { paddingHorizontal: 20, paddingVertical: 12, backgroundColor: '#fff', borderRadius: 24, borderWidth: 1, borderColor: THEME.colors.border, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 4, elevation: 2 },
    introVibePillActive: { backgroundColor: THEME.colors.bg_contrast, borderColor: THEME.colors.accent, shadowColor: THEME.colors.accent, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8, elevation: 4 },
    introVibePillText: { fontSize: 14, fontWeight: 'bold', color: THEME.colors.text_secondary },
    introVibePillTextActive: { color: '#fff' },
    introVibeFeedback: { fontSize: 14, fontWeight: 'bold', color: THEME.colors.text_primary, fontStyle: 'italic', textAlign: 'center', lineHeight: 22 },
    introEnterBtn: { width: '100%', height: 56, backgroundColor: THEME.colors.bg_contrast, borderRadius: 28, alignItems: 'center', justifyContent: 'center', shadowColor: THEME.colors.accent, shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.35, shadowRadius: 12, elevation: 6 },
    introEnterBtnText: { color: '#fff', fontSize: 18, fontWeight: 'bold' },
    introFooter: { paddingHorizontal: 24, paddingBottom: 48, alignItems: 'center' },
    introDots: { flexDirection: 'row', gap: 8, marginBottom: 32 },
    introDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: THEME.colors.border },
    introDotActive: { width: 32, backgroundColor: THEME.colors.bg_contrast },
    introNextBtn: { width: '100%', height: 56, backgroundColor: THEME.colors.bg_contrast, borderRadius: 28, alignItems: 'center', justifyContent: 'center', shadowColor: THEME.colors.accent, shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.35, shadowRadius: 12, elevation: 6 },
    introNextBtnText: { color: '#fff', fontSize: 18, fontWeight: 'bold' },
});

// const ONBOARDING_STEPS = [
//     {
//       icon: Sparkles,
//       title: "Not Another Swiping App.",
//       subtitle: "Meet Echo. We don't do endless feeds. You are backed by two elite AI agents working for you: 'Shadow' and 'The Broker'."
//     },
//     {
//       icon: Fingerprint,
//       title: "Meet Your 'Shadow'.",
//       subtitle: "If you share your thoughts and goals, our 'Shadow' agent listens. It maps your psychological depth and visual assets to understand exactly who you are."
//     },
//     {
//       icon: Zap,
//       title: "Command 'The Broker'.",
//       subtitle: "If you tell us who to find, the Broker scouts the network. Spend a 'Credit' only when a highly curated, mutual introduction is secured."
//     }
// ];

export function OnboardingScreen({ finishOnboarding, }) {
  const [step, setStep] = useState(0);
  const [selectedVibe, setSelectedVibe] = useState(null);

  const VIBES = ["Urban Loneliness", "Seeking Deep Talks", "Existential Wanderlust", "Quiet Contentment"];

  const handleNext = () => {
    if (step < 3) setStep(step + 1);
  };

  return (
    <View style={styles.introContainer}>
      <View style={[styles.introOrb, styles.introOrbTop]} />
      <View style={[styles.introOrb, styles.introOrbBottom]} />

      <SafeAreaView style={{ flex: 1 }} edges={['top', 'bottom']}>
        <View style={styles.introHeader}>
          {step < 3 && (
            <TouchableOpacity onPress={() => setStep(3)} style={styles.introSkipBtn}>
              <Text style={styles.introSkipText}>Skip</Text>
            </TouchableOpacity>
          )}
        </View>

        <View style={styles.introContent}>
          {step === 0 && (
            <Animated.View entering={FadeInRight} exiting={FadeOutLeft} style={styles.introStep}>
              <View style={styles.introIconBox}>
                <Sparkles size={48} color={THEME.colors.accent} strokeWidth={1.5} />
              </View>
              <Text style={styles.introTitle}>Beyond the Surface.</Text>
              <Text style={styles.introDesc}>
                Echo is not a dating app for faces. It is a sanctuary for minds. No photo grids, only subconscious resonance.
              </Text>
            </Animated.View>
          )}

          {step === 1 && (
            <Animated.View entering={FadeInRight} exiting={FadeOutLeft} style={styles.introStep}>
              <Text style={[styles.introTitle, { marginBottom: 32 }]}>How Echo Works</Text>
              <View style={{ gap: 24, paddingHorizontal: 16 }}>
                <View style={styles.introFeatureRow}>
                  <View style={styles.introFeatureIcon}><PenTool size={20} color={THEME.colors.accent} /></View>
                  <Text style={styles.introFeatureText}><Text style={{fontWeight: 'bold', color: THEME.colors.text_primary}}>Record & Encrypt:</Text> Share your daily highs, lows, and hidden wishes. Zero-trust encrypted. Blank page anxiety? Answer a simple prompt, and we’ll write it for you.</Text>
                </View>
                <View style={styles.introFeatureRow}>
                  <View style={styles.introFeatureIcon}><Layers size={20} color={THEME.colors.accent} /></View>
                  <Text style={styles.introFeatureText}><Text style={{fontWeight: 'bold', color: THEME.colors.text_primary}}>Target & Resonate:</Text> Tell us who you seek. We locate them in the graph, then calculate deep psychological compatibility to surface your truest match.</Text>
                </View>
                <View style={styles.introFeatureRow}>
                  <View style={styles.introFeatureIcon}><MessageCircle size={20} color={THEME.colors.accent} /></View>
                  <Text style={styles.introFeatureText}><Text style={{fontWeight: 'bold', color: THEME.colors.text_primary}}>Your Private Coach:</Text> Navigating connections can be complex. Whenever you feel lost or unsure, your personal AI Coach is here to guide you.</Text>
                </View>
              </View>
            </Animated.View>
          )}

          {step === 2 && (
            <Animated.View entering={FadeInRight} exiting={FadeOutLeft} style={styles.introStep}>
              <Text style={[styles.introTitle, { marginBottom: 32, paddingHorizontal: 16 }]}>What resonates with you tonight?</Text>
              <View style={styles.introVibesGrid}>
                {VIBES.map(vibe => {
                  const isSelected = selectedVibe === vibe;
                  return (
                    <TouchableOpacity 
                      key={vibe} 
                      onPress={() => setSelectedVibe(vibe)}
                      style={[styles.introVibePill, isSelected && styles.introVibePillActive]}
                      activeOpacity={0.8}
                    >
                      <Text style={[styles.introVibePillText, isSelected && styles.introVibePillTextActive]}>{vibe}</Text>
                    </TouchableOpacity>
                  )
                })}
              </View>
              <View style={{ height: 80, justifyContent: 'center', marginTop: 16, paddingHorizontal: 16 }}>
                {selectedVibe && (
                  <Animated.Text entering={FadeInDown} style={styles.introVibeFeedback}>
                    Echo senses your frequency. There are thousands of minds waiting for this exact resonance.
                  </Animated.Text>
                )}
              </View>
            </Animated.View>
          )}

          {step === 3 && (
            <Animated.View entering={FadeInRight} exiting={FadeOutLeft} style={styles.introStep}>
              <View style={[styles.introIconBox, { borderRadius: 24, padding: 20 }]}>
                <Shield size={40} color={THEME.colors.accent} strokeWidth={1.5} />
              </View>
              <Text style={styles.introTitle}>Zero-Trust Privacy</Text>
              <Text style={[styles.introDesc, { marginBottom: 48 }]}>
                Your thoughts are KMS encrypted. You remain completely anonymous behind a pseudonym until you choose to reveal yourself.
              </Text>
              <TouchableOpacity onPress={finishOnboarding} style={styles.introEnterBtn} activeOpacity={0.8}>
                <Text style={styles.introEnterBtnText}>Enter Echo</Text>
              </TouchableOpacity>
            </Animated.View>
          )}
        </View>

        <View style={styles.introFooter}>
          {step < 3 && (
            <View style={styles.introDots}>
              {[0, 1, 2, 3].map(i => (
                <View key={i} style={[styles.introDot, i === step && styles.introDotActive]} />
              ))}
            </View>
          )}

          {step < 2 && (
            <TouchableOpacity onPress={handleNext} style={styles.introNextBtn} activeOpacity={0.8}>
              <Text style={styles.introNextBtnText}>Continue</Text>
            </TouchableOpacity>
          )}

          {step === 2 && (
            <View style={{ height: 56, width: '100%' }}>
              {selectedVibe && (
                <Animated.View entering={FadeInDown}>
                  <TouchableOpacity onPress={handleNext} style={styles.introNextBtn} activeOpacity={0.8}>
                    <Text style={styles.introNextBtnText}>Continue</Text>
                  </TouchableOpacity>
                </Animated.View>
              )}
            </View>
          )}
        </View>
      </SafeAreaView>
    </View>
  );
}