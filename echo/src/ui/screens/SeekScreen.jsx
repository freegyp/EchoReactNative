import React, { useState, useEffect, useCallback, useMemo, } from 'react';
import { 
  StyleSheet, Text, View, ScrollView, TextInput, 
  TouchableOpacity, KeyboardAvoidingView, 
  Platform, ActivityIndicator, Alert, Modal
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { 
  MessageSquare, MessageCircle, Users, UserCircle, Send, Lock, Unlock,
  Copy, Zap, Camera, Clock, ArrowLeft, Phone, Mail, Plus, Star, Check, Shield,
  CheckCircle, PenTool, Heart, Sun, ArrowRight as ArrowRightIcon, X, Link as LinkIcon, 
  Search, Sparkles, LogOut, Compass, BrainCircuit, Activity, BookOpen, Cpu, Wand2
} from 'lucide-react-native';
import Svg, { Path } from 'react-native-svg';

// --- React Navigation Imports ---
import { useNavigation } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';

import { useRegInfoContext } from '@/wrappers/RegInfoContext';
import { useSeekContext } from '@/wrappers/SeekContext';

// --- Reanimated & BlurView Imports ---
import Animated, { FadeIn, FadeOut, FadeInDown, FadeOutDown, FadeInRight, FadeOutLeft, Layout, useSharedValue, useAnimatedStyle, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import { BlurView } from 'expo-blur';

import { THEME } from '@/constants';

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: THEME.colors.bg_paper },
    fullScreenOverlay: { flex: 1, backgroundColor: THEME.colors.bg_paper, position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, zIndex: 100 },
    screenContainer: { flex: 1 },
    screenContent: { padding: 24, paddingBottom: 100 }, 
    section: { marginBottom: 32 },
    flexBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8, },
    // Shared Typography & Layout
    labelRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
    labelText: { fontSize: 12, fontWeight: 'bold', color: THEME.colors.text_secondary, textTransform: 'uppercase', letterSpacing: 1 },
    dateText: { fontSize: 10, color: THEME.colors.text_secondary, fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace' },
    monoText: { fontSize: 12, fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace', color: THEME.colors.text_secondary },
    // --- Seek Screen Specifics ---
    searchBoxContainer: { position: 'relative' },
    searchInput: { backgroundColor: THEME.colors.bg_card, borderWidth: 2, borderColor: 'transparent', borderRadius: 24, padding: 20, fontSize: 18, color: THEME.colors.text_primary, minHeight: 120, textAlignVertical: 'top' },
    searchBtn: { position: 'absolute', bottom: 16, right: 16, padding: 12, borderRadius: 24 },
    searchBtnActive: { backgroundColor: THEME.colors.accent_bg, shadowColor: THEME.colors.accent, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8, elevation: 5 },
    searchBtnInactive: { backgroundColor: '#f5f5f4' },
    processingContainer: { paddingVertical: 48, alignItems: 'center', justifyContent: 'center' },
    processingTitle: { fontSize: 20, fontWeight: 'bold', color: THEME.colors.text_primary, marginBottom: 8 },
    processingSubtitle: { fontSize: 14, color: THEME.colors.text_secondary },
    confirmingContainer: { marginTop: 8 },
    confirmingCard: { backgroundColor: '#fff', borderRadius: 24, padding: 24, borderWidth: 1, borderColor: THEME.colors.border, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.05, shadowRadius: 8, elevation: 3 },
    confirmingTitle: { fontSize: 16, fontWeight: 'bold', color: THEME.colors.text_primary },
    extractedTagsContainer: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 32 },
    extractedTag: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingLeft: 16, paddingRight: 8, paddingVertical: 8, backgroundColor: '#fff7ed', borderRadius: 20, borderWidth: 1, borderColor: '#ffedd5' },
    extractedTagText: { fontSize: 14, fontWeight: 'bold', color: '#9a3412' },
    removeTagBtn: { padding: 2, borderRadius: 12 },
    emptyTagsText: { fontSize: 14, color: THEME.colors.text_disabled, fontStyle: 'italic', paddingVertical: 8, paddingHorizontal: 4 },
    confirmingActions: { flexDirection: 'row', gap: 12 },
    editInputBtn: { flex: 1, paddingVertical: 14, borderRadius: 16, borderWidth: 2, borderColor: THEME.colors.border, alignItems: 'center', justifyContent: 'center' },
    editInputBtnText: { fontSize: 14, fontWeight: 'bold', color: THEME.colors.text_secondary },
    confirmSearchBtn: { flex: 2, paddingVertical: 14, borderRadius: 16, backgroundColor: THEME.colors.bg_contrast, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, shadowColor: THEME.colors.accent, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8, elevation: 4 },
    confirmSearchBtnText: { fontSize: 14, fontWeight: 'bold', color: '#fff' },
    searchingIconWrapper: { position: 'relative', marginBottom: 24, marginTop: 16, alignItems: 'center', justifyContent: 'center' },
    searchingOrb: { position: 'absolute', width: 60, height: 60, backgroundColor: THEME.colors.bg_contrast, borderRadius: 30, opacity: 0.3 },
    resultsContainer: { marginTop: 8 },
    newSearchText: { fontSize: 12, fontWeight: 'bold', color: THEME.colors.accent, textDecorationLine: 'underline' },
    card: { backgroundColor: '#fff', borderWidth: 1, borderColor: THEME.colors.border, borderRadius: 24, padding: 20, marginBottom: 16 },
    cardHeader: { flexDirection: 'row', alignItems: 'center', gap: 16, marginBottom: 16 },
    avatar: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
    avatarText: { fontSize: 24, fontWeight: 'bold' },
    cardHeaderText: { flex: 1 },
    cardTitle: { fontSize: 18, fontWeight: 'bold', color: THEME.colors.text_primary },
    cardSubtitle: { fontSize: 12, fontWeight: '500', color: THEME.colors.text_secondary },
    sparkBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20 },
    sparkBtnActive: { backgroundColor: THEME.colors.bg_contrast, elevation: 4, shadowColor: THEME.colors.accent, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8 },
    sparkBtnDisabled: { backgroundColor: '#f5f5f4', elevation: 0, shadowOpacity: 0 },
    sparkBtnText: { fontSize: 12, fontWeight: 'bold', color: '#fff' },
    sparkBtnTextDisabled: { color: THEME.colors.text_disabled },
    matchReasonBox: { backgroundColor: '#fff7ed', borderRadius: 16, padding: 16, borderWidth: 1, borderColor: '#ffedd5' },
    matchReasonText: { fontSize: 14, color: THEME.colors.text_primary, fontStyle: 'italic', lineHeight: 22 },
    creditsBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#fff', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20, borderWidth: 1, borderColor: THEME.colors.border, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 2, elevation: 1 },
    creditsText: { fontSize: 12, fontWeight: 'bold', color: THEME.colors.text_primary },

    // --- Error UI Specifics ---
    errorContainer: { alignItems: 'center', paddingVertical: 16 },
    errorIconWrapper: { width: 56, height: 56, borderRadius: 28, backgroundColor: '#fef2f2', borderWidth: 1, borderColor: '#fee2e2', alignItems: 'center', justifyContent: 'center', marginBottom: 16 },
    errorTitle: { fontSize: 18, fontWeight: '900', color: THEME.colors.text_primary, marginBottom: 8 },
    errorMessage: { fontSize: 14, color: THEME.colors.text_secondary, textAlign: 'center', lineHeight: 22, marginBottom: 24 },
    primaryButton: { flexDirection: 'row', backgroundColor: THEME.colors.bg_contrast, paddingVertical: 16, borderRadius: 16, alignItems: 'center', justifyContent: 'center', width: '100%', shadowColor: THEME.colors.accent, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.2, shadowRadius: 8, elevation: 3 },
    primaryButtonText: { color: '#fff', fontSize: 14, fontWeight: 'bold' },
});

// --- Mock Data ---
// const MOCK_SEEK_RESULTS = [
//     { id: 1, name: "Elena (Candidate_E)", role: "Art History · Cyclist", description: "Matches your preference for blonde hair and cycling. Frequently visits the modern art museum on weekends.", textColor: "#d97706", bgColor: "#fffbeb" },
//     { id: 2, name: "Sarah M.", role: "Architecture · Triathlete", description: "Avid cyclist. Mentioned a love for museum cafes in her psychological profile.", textColor: "#e11d48", bgColor: "#fff1f2" }
// ];

export const SeekScreen = () => {
    const [query, setQuery] = useState('');
    const { profile } = useRegInfoContext();
    const { 
      parsedIntents:extractedTags, step, setStep, 
      initiateSearchIntentProcessing, resetSeek,
      initiateSearchIntentConfirmation, searchedCandidates,
      sendSparkToContact, removeParsedIntent: handleRemoveTag,
      extractError,
    } = useSeekContext();

    const navigation = useNavigation();

    const [sparkedIds, setSparkedIds] = useState([]);
  
    // Bouncing animation value for the searching state
    const bounceY = useSharedValue(0);
  
    useEffect(() => {
      if (step === 'searching') {
        bounceY.value = withRepeat(
          withSequence(
            withTiming(-12, { duration: 350 }),
            withTiming(0, { duration: 350 })
          ),
          -1, // Infinite repeat
          true // Reverse
        );
      } else {
        bounceY.value = 0;
      }
    }, [step]);
  
    const animatedBounceStyle = useAnimatedStyle(() => ({
      transform: [{ translateY: bounceY.value }]
    }));

    const credits = useMemo(() => {
      return profile?.intro_credits ?? 0;
    }, [profile,]);

    const onOpenStore = useCallback(() => {
      navigation.navigate('Store');
    }, [navigation]);
  
    const handleExtract = useCallback(async () => {
      if (!query.trim()) return;
      await initiateSearchIntentProcessing(query);
    }, [query,]);
  
    const handleConfirmSearch = useCallback(async () => {
      await initiateSearchIntentConfirmation()
    }, [initiateSearchIntentConfirmation,]);
  
    const handleReset = useCallback(() => {
      resetSeek();
      setQuery('');
    }, [resetSeek, setQuery,]);

    const handleSpark = useCallback((id, ui_payload) => {
      sendSparkToContact(id, ui_payload);
      setSparkedIds(prev => [...prev, id]);
    }, [sendSparkToContact, setSparkedIds,]);
  
    return (
      <ScrollView style={styles.screenContainer} contentContainerStyle={styles.screenContent}>
        <View style={styles.section}>
          <View style={styles.flexBetween}>
            <View style={styles.labelRow}>
              <BrainCircuit size={14} color={THEME.colors.accent} />
              <Text style={styles.labelText}>I'm looking for...</Text>
            </View>
            <TouchableOpacity 
              onPress={onOpenStore} 
              style={[styles.creditsBadge, credits <= 0 && {borderColor: '#fca5a5'}]}
              activeOpacity={0.8}
            >
              <Star size={14} color="#fbbf24" fill="#fbbf24" />
              <Text style={[styles.creditsText, credits <= 0 && {color: '#ef4444'}]}>{credits} Credits</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.searchBoxContainer}>
            <TextInput 
              value={query} 
              onChangeText={setQuery}
              editable={step === 'idle' || step === 'confirming'}
              placeholder="e.g. A blonde girl to bike to the museum..." 
              placeholderTextColor={THEME.colors.text_disabled}
              multiline 
              style={[
                styles.searchInput,
                step === 'confirming' && { borderColor: THEME.colors.border },
                (step !== 'idle' && step !== 'confirming') && { opacity: 0.6, backgroundColor: THEME.colors.bg_disabled }
              ]}
            />
            {step === 'idle' && (
              <TouchableOpacity 
                onPress={handleExtract} 
                disabled={!query.trim()}
                style={[styles.searchBtn, query.trim() ? styles.searchBtnActive : styles.searchBtnInactive]}
              >
                <Sparkles size={20} color={query.trim() ? "#fff" : THEME.colors.text_disabled} strokeWidth={2.5} />
              </TouchableOpacity>
            )}
          </View>
        </View>
  
        {/* Parsing State */}
        {step === 'parsing' && (
          <Animated.View entering={FadeInDown} exiting={FadeOut} style={styles.processingContainer}>
            <ActivityIndicator size="large" color={THEME.colors.accent} style={{marginBottom: 16}} />
            <Text style={styles.processingTitle}>Analyzing your thought...</Text>
            <Text style={styles.processingSubtitle}>Extracting core traits and intents</Text>
          </Animated.View>
        )}
  
        {/* Confirming State */}
        {step === 'confirming' && (
          <Animated.View entering={FadeInDown} exiting={FadeOutDown} style={styles.confirmingContainer}>
            <View style={styles.confirmingCard}>
              {/* 3. 根据有无错误进行条件渲染 */}
              {extractError ? (
                <View style={styles.errorContainer}>
                  <View style={styles.errorIconWrapper}>
                    <Shield size={28} color="#f87171" />
                  </View>
                  <Text style={styles.errorTitle}>Signal Extraction Failed</Text>
                  <Text style={styles.errorMessage}>{extractError}</Text>
                  <TouchableOpacity 
                    onPress={resetSeek} 
                    style={styles.primaryButton}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.primaryButtonText}>Edit Input</Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <View>
                  <View style={styles.labelRow}>
                    <CheckCircle size={18} color={THEME.colors.accent} />
                    <Text style={styles.confirmingTitle}>Echo extracted these signals:</Text>
                  </View>
                  <View style={styles.extractedTagsContainer}>
                    {extractedTags.map((tag, i) => (
                      <Animated.View key={i} style={styles.extractedTag} entering={FadeIn} exiting={FadeOut}>
                        <Text style={styles.extractedTagText}>{tag.display_label}</Text>
                        <TouchableOpacity onPress={() => handleRemoveTag(tag)} style={styles.removeTagBtn} activeOpacity={0.6}>
                          <X size={14} color="#9a3412" style={{opacity: 0.5}} />
                        </TouchableOpacity>
                      </Animated.View>
                    ))}
                    {extractedTags.length === 0 && (
                      <Text style={styles.emptyTagsText}>No signals left. Please edit input.</Text>
                    )}
                  </View>
                  <View style={styles.confirmingActions}>
                    <TouchableOpacity onPress={() => setStep('idle')} style={styles.editInputBtn} activeOpacity={0.7}>
                      <Text style={styles.editInputBtnText}>Edit Input</Text>
                    </TouchableOpacity>
                    <TouchableOpacity onPress={handleConfirmSearch} style={styles.confirmSearchBtn} activeOpacity={0.8}>
                      <Search size={18} color="#fff" />
                      <Text style={styles.confirmSearchBtnText}>Confirm & Seek</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              )}
            </View>
          </Animated.View>
        )}
  
        {/* Searching State */}
        {step === 'searching' && (
          <Animated.View entering={FadeInDown} exiting={FadeOut} style={styles.processingContainer}>
            <View style={styles.searchingIconWrapper}>
              <View style={styles.searchingOrb} />
              <Animated.View style={animatedBounceStyle}>
                <Search size={40} color={THEME.colors.accent} strokeWidth={2.5} />
              </Animated.View>
            </View>
            <Text style={styles.processingTitle}>Searching Soul Map...</Text>
            <Text style={styles.processingSubtitle}>Finding resonances matching your signals</Text>
          </Animated.View>
        )}
  
        {/* Results State */}
        {step === 'results' && (
          <Animated.View entering={FadeInDown} style={styles.resultsContainer}>
            <View style={[styles.flexBetween, {marginBottom: 12}]}>
              <Text style={styles.labelText}>Matched Entities</Text>
              <TouchableOpacity onPress={handleReset}>
                <Text style={styles.newSearchText}>New Search</Text>
              </TouchableOpacity>
            </View>
            {searchedCandidates.map((c) => {
              const isSparked = sparkedIds.includes(c.id);
              return (
                <View key={c.id} style={styles.card}>
                  <View style={[styles.flexBetween, { marginBottom: 16, alignItems: 'flex-start' }]}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 }}>
                      <View style={[styles.avatar, {backgroundColor: c.bgColor}]}>
                        <Text style={[styles.avatarText, {color: c.textColor}]}>{c.name.substring(0,1)}</Text>
                      </View>
                      <View style={styles.cardHeaderText}>
                        <Text style={styles.cardTitle}>{c.name}</Text>
                        <Text style={styles.cardSubtitle}>{c.role}</Text>
                      </View>
                    </View>
                    <TouchableOpacity 
                      onPress={() => handleSpark(c.id, {name: c.name, role: c.role, textColor: c.textColor, bgColor: c.bgColor})}
                      disabled={isSparked}
                      style={[styles.sparkBtn, isSparked ? styles.sparkBtnDisabled : styles.sparkBtnActive]}
                      activeOpacity={0.8}
                    >
                      <Zap size={14} color={isSparked ? THEME.colors.text_disabled : '#fff'} />
                      <Text style={[styles.sparkBtnText, isSparked && styles.sparkBtnTextDisabled]}>
                        {isSparked ? 'Sparked' : 'Spark'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                  <View style={styles.matchReasonBox}>
                    <Text style={styles.matchReasonText}>"{c.description}"</Text>
                  </View>
                </View>
              );
            })}
          </Animated.View>
        )}
      </ScrollView>
    );
  };