import React, { useState } from 'react';
import { 
  StyleSheet, Text, View, TouchableOpacity, 
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { 
  Shield, Images, Zap, Eye, Search
} from 'lucide-react-native';

// --- Reanimated Imports ---
import Animated, { FadeInDown, FadeInRight, FadeOutLeft } from 'react-native-reanimated';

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

export function OnboardingScreen({ finishOnboarding }) {
  const [step, setStep] = useState(0);
  const [selectedVibe, setSelectedVibe] = useState(null);

  const VIBES = ["Neon Isolation", "Craving Chaos", "Existential Wanderlust", "Strictly Business", "Looking For Trouble"];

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
          
          {/* Step 0: The Hook */}
          {step === 0 && (
            <Animated.View entering={FadeInRight} exiting={FadeOutLeft} style={styles.introStep}>
              <View style={styles.introIconBox}>
                <Eye size={48} color={THEME.colors.accent} strokeWidth={1.5} />
              </View>
              <Text style={styles.introTitle}>Enter The Void.</Text>
              <Text style={styles.introDesc}>
                Echo doesn't ask who you want to date. It watches what your subconscious craves. No faces, no swiping, just pure aesthetic resonance.
              </Text>
            </Animated.View>
          )}

          {/* 👑 Step 1: Core Mechanics (Updated with Direct Action & AI Broker) */}
          {step === 1 && (
            <Animated.View entering={FadeInRight} exiting={FadeOutLeft} style={styles.introStep}>
              <Text style={[styles.introTitle, { marginBottom: 32 }]}>The Protocol</Text>
              <View style={{ gap: 24, paddingHorizontal: 16 }}>
                
                {/* 1. 更直白的 Visual Radar */}
                <View style={styles.introFeatureRow}>
                  <View style={styles.introFeatureIcon}><Images size={20} color={THEME.colors.accent} /></View>
                  <Text style={styles.introFeatureText}>
                    <Text style={{fontWeight: 'bold', color: THEME.colors.text_primary}}>Visual Radar: </Text> 
                    React to a stream of images. Echo translates your aesthetic instincts into a deep psychological map.
                  </Text>
                </View>
                
                {/* 2. 高级且有用的 AI Broker */}
                <View style={styles.introFeatureRow}>
                  <View style={styles.introFeatureIcon}><Search size={20} color={THEME.colors.accent} /></View>
                  <Text style={styles.introFeatureText}>
                    <Text style={{fontWeight: 'bold', color: THEME.colors.text_primary}}>The AI Broker: </Text> 
                    Whisper your ideal connection to the AI—a co-founder, a gym buddy, or a date. It will scour the hidden graph to find your exact match.
                  </Text>
                </View>

                {/* 3. 悬案试探 */}
                <View style={styles.introFeatureRow}>
                  <View style={styles.introFeatureIcon}><Zap size={20} color={THEME.colors.accent} /></View>
                  <Text style={styles.introFeatureText}>
                    <Text style={{fontWeight: 'bold', color: THEME.colors.text_primary}}>Phantom Probes: </Text> 
                    Test the waters with someone in your circle using camouflaged AI questions. Plausible deniability is strictly guaranteed.
                  </Text>
                </View>

              </View>
            </Animated.View>
          )}

          {/* Step 2: Interaction / Hook */}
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
                    Signal captured. The Void is calibrating to your frequency...
                  </Animated.Text>
                )}
              </View>
            </Animated.View>
          )}

          {/* Step 3: Privacy & Entry */}
          {step === 3 && (
            <Animated.View entering={FadeInRight} exiting={FadeOutLeft} style={styles.introStep}>
              <View style={[styles.introIconBox, { borderRadius: 24, padding: 20 }]}>
                <Shield size={40} color={THEME.colors.accent} strokeWidth={1.5} />
              </View>
              <Text style={styles.introTitle}>Zero-Trust Privacy</Text>
              <Text style={[styles.introDesc, { marginBottom: 48 }]}>
                Your subconscious is locked behind KMS encryption. You are a ghost in the machine until you choose to materialize.
              </Text>
              <TouchableOpacity onPress={finishOnboarding} style={styles.introEnterBtn} activeOpacity={0.8}>
                <Text style={styles.introEnterBtnText}>Initiate Sequence</Text>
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