import React, { useState } from 'react';
import { 
  StyleSheet, Text, View, TouchableOpacity, 
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
// 引入更符合“面具/读心”调性的原生矢量图标
import { 
  Smile, Brain, VenetianMask, Sparkles
} from 'lucide-react-native';

// --- Reanimated Imports ---
import Animated, { FadeInDown, FadeInRight, FadeOutLeft } from 'react-native-reanimated';

// 假设 THEME 在你的 constants 里已经定义好
import { THEME } from '@/constants';

const styles = StyleSheet.create({
    introContainer: { flex: 1, backgroundColor: THEME.colors.bg_paper },
    introOrb: { position: 'absolute', borderRadius: 200 },
    introOrbTop: { top: '-5%', right: '-20%', width: 350, height: 350, backgroundColor: '#ffedd5', opacity: 0.6 },
    introOrbBottom: { bottom: '10%', left: '-20%', width: 300, height: 300, backgroundColor: '#fce7f3', opacity: 0.6 },
    introHeader: { padding: 24, alignItems: 'flex-end', height: 60 },
    introSkipBtn: { padding: 8 },
    introSkipText: { fontSize: 14, fontWeight: 'bold', color: THEME.colors.text_secondary },
    introContent: { flex: 1, justifyContent: 'center', paddingHorizontal: 24 },
    introStep: { alignItems: 'center' },
    // 图标容器：增加了一点上浮的阴影，让它像塔罗牌一样悬浮
    introIconBox: { width: 112, height: 112, backgroundColor: '#fff', borderRadius: 32, alignItems: 'center', justifyContent: 'center', marginBottom: 40, borderWidth: 2, borderColor: '#fff0e6', transform: [{ rotate: '3deg' }], shadowColor: '#fed7aa', shadowOffset: { width: 0, height: 12 }, shadowOpacity: 0.5, shadowRadius: 24, elevation: 12 },
    // 标题：字号拉大，符合“大字报”策略
    introTitle: { fontSize: 36, fontWeight: '900', color: THEME.colors.text_primary, textAlign: 'center', marginBottom: 16, lineHeight: 42 },
    introDesc: { fontSize: 18, color: THEME.colors.text_secondary, textAlign: 'center', lineHeight: 28, fontWeight: '500', paddingHorizontal: 8 },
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

  // 稍微把 Vibe 改得更符合“读心/找朋友”的语境
  const VIBES = ["Craving Deep Talks", "Just Wanna Play", "Feeling Mysterious", "Need a Vibe Check", "Looking for My Crowd"];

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
          
          {/* Step 0: 破除尴尬 */}
          {step === 0 && (
            <Animated.View entering={FadeInRight} exiting={FadeOutLeft} style={styles.introStep}>
              <View style={styles.introIconBox}>
                <Smile size={48} color={THEME.colors.accent} strokeWidth={1.5} />
              </View>
              <Text style={styles.introTitle}>Don't worry about embarrassment!</Text>
              <Text style={styles.introDesc}>
                Leave your social anxiety at the door. No fake profiles, no pressure. Just a safe space to be completely yourself.
              </Text>
            </Animated.View>
          )}

          {/* Step 1: 趣味读心 */}
          {step === 1 && (
            <Animated.View entering={FadeInRight} exiting={FadeOutLeft} style={styles.introStep}>
              <View style={[styles.introIconBox, { transform: [{ rotate: '-3deg' }] }]}>
                <Brain size={48} color={THEME.colors.accent} strokeWidth={1.5} />
              </View>
              <Text style={styles.introTitle}>We read you in fun ways~</Text>
              <Text style={styles.introDesc}>
                Flip through visual cards, drop anonymous whispers, and answer quirky questions to map your unique mind.
              </Text>
            </Animated.View>
          )}

          {/* Step 2: 面具下的共鸣 (核心高潮) */}
          {step === 2 && (
            <Animated.View entering={FadeInRight} exiting={FadeOutLeft} style={styles.introStep}>
               <View style={[styles.introIconBox, { borderRadius: 56 }]}>
                <VenetianMask size={48} color={THEME.colors.accent} strokeWidth={1.5} />
              </View>
              <Text style={styles.introTitle}>And you'll find minds alike under masks~</Text>
              <Text style={styles.introDesc}>
                Connect with the coolest crowd based on pure resonance, ready to bring your vibe to offline masked socials.
              </Text>
            </Animated.View>
          )}

          {/* Step 3: 登机前的仪式感 (原封不动保留，极其出彩) */}
          {step === 3 && (
            <Animated.View entering={FadeInRight} exiting={FadeOutLeft} style={styles.introStep}>
               <View style={[styles.introIconBox, { height: 80, width: 80, borderRadius: 40, marginBottom: 24, borderWidth: 0, backgroundColor: 'transparent', shadowOpacity: 0 }]}>
                 <Sparkles size={40} color={THEME.colors.accent} />
               </View>
              <Text style={[styles.introTitle, { marginBottom: 32, paddingHorizontal: 16, fontSize: 32 }]}>What's on your mind right now?</Text>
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
                    Mask secured. Prepping your radar...
                  </Animated.Text>
                )}
              </View>
              
              {/* 仅当选了 Vibe 之后才浮现最终的进入按钮，游戏化拉满 */}
              {selectedVibe && (
                 <Animated.View entering={FadeInDown} style={{ width: '100%', marginTop: 24 }}>
                   <TouchableOpacity onPress={finishOnboarding} style={styles.introEnterBtn} activeOpacity={0.8}>
                     <Text style={styles.introEnterBtnText}>Put on the Mask</Text>
                   </TouchableOpacity>
                 </Animated.View>
              )}
            </Animated.View>
          )}
        </View>

        {/* Footer 进度条 */}
        <View style={styles.introFooter}>
          {step < 3 && (
            <View style={styles.introDots}>
              {[0, 1, 2].map(i => (
                <View key={i} style={[styles.introDot, i === step && styles.introDotActive]} />
              ))}
            </View>
          )}

          {step < 3 && (
            <TouchableOpacity onPress={handleNext} style={styles.introNextBtn} activeOpacity={0.8}>
              <Text style={styles.introNextBtnText}>Continue</Text>
            </TouchableOpacity>
          )}
        </View>
      </SafeAreaView>
    </View>
  );
}