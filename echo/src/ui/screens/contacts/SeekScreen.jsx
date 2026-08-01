import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { 
  StyleSheet, Text, View, ScrollView, TextInput, 
  TouchableOpacity, KeyboardAvoidingView, 
  Platform, ActivityIndicator, Alert, Modal, Dimensions
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { 
  MessageSquare, MessageCircle, Users, UserCircle, Send, Lock, Unlock, Map,
  Copy, Zap, Camera, Clock, ArrowLeft, Phone, Mail, Plus, Star, Check, Share2, Scan,
  CheckCircle, PenTool, Heart, Sun, ArrowRight as ArrowRightIcon, X, Link as LinkIcon, 
  Search, Sparkles, LogOut, Compass, BrainCircuit, Activity, BookOpen, Cpu, Wand2, Shield
} from 'lucide-react-native';
import Svg, { Path, Rect, Line, Circle } from 'react-native-svg';

// --- React Navigation & Storage Imports ---
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';

// --- Copilot Imports ---
import { CopilotStep, walkthroughable, useCopilot } from 'react-native-copilot';

import { useRegInfoContext } from '@/wrappers/RegInfoContext';
import { useSeekContext } from '@/wrappers/SeekContext';

// --- Reanimated & BlurView Imports ---
import Animated, { 
  FadeIn, FadeOut, FadeInDown, FadeOutDown, FadeInRight, FadeOutLeft, Layout, useSharedValue, 
  useAnimatedStyle, withRepeat, withSequence, withTiming, ZoomIn, Easing 
} from 'react-native-reanimated';
import { BlurView } from 'expo-blur';

import { captureRef } from 'react-native-view-shot';
import * as Sharing from 'expo-sharing';
import QRCode from 'react-native-qrcode-svg';

import { THEME } from '@/constants';

// 👑 初始化可被引导的高亮组件
const WalkthroughableView = walkthroughable(View);
const WalkthroughableTouchableOpacity = walkthroughable(TouchableOpacity);

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: THEME.colors.bg_paper },
    fullScreenOverlay: { flex: 1, backgroundColor: THEME.colors.bg_paper, position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, zIndex: 100 },
    screenContainer: { flex: 1 },
    screenContent: { padding: 24, paddingBottom: 100 }, 
    section: { marginBottom: 32 },
    flexBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8, },
    labelRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
    labelText: { fontSize: 12, fontWeight: 'bold', color: THEME.colors.text_secondary, textTransform: 'uppercase', letterSpacing: 1 },
    dateText: { fontSize: 10, color: THEME.colors.text_secondary, fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace' },
    monoText: { fontSize: 12, fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace', color: THEME.colors.text_secondary },

    // 👑 新增：Header 专属样式
    headerSafeArea: { backgroundColor: 'rgba(250, 249, 246, 0.95)', borderBottomWidth: 1, borderBottomColor: THEME.colors.border, zIndex: 10 },
    headerContainer: { height: 64, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 24 },
    headerTitle: { fontSize: 18, fontWeight: 'bold', color: THEME.colors.text_primary },
    iconBtn: { padding: 8, borderRadius: 20, backgroundColor: THEME.colors.bg_card, borderWidth: 1, borderColor: THEME.colors.border },
    headerPlaceholder: { width: 38 }, // 占位符，宽度与 iconBtn 保持一致以居中标题
    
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

    // --- Empty Results (Lost in Void) ---
    lostCard: { backgroundColor: '#fff', borderRadius: 32, padding: 32, borderWidth: 1, borderColor: THEME.colors.border, alignItems: 'center', marginTop: 16 },
    lostIconBox: { width: 80, height: 80, borderRadius: 24, backgroundColor: '#fff7ed', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#ffedd5', transform: [{rotate: '3deg'}], marginBottom: 24 },
    lostTitle: { fontSize: 24, fontWeight: '900', color: THEME.colors.text_primary, marginBottom: 12 },
    lostSubtitle: { fontSize: 15, fontWeight: '500', color: THEME.colors.text_secondary, textAlign: 'center', lineHeight: 22, marginBottom: 32 },
    btnGroup: { width: '100%', gap: 12 },
    shareBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: THEME.colors.bg_contrast, paddingVertical: 16, borderRadius: 20 },
    shareBtnText: { color: '#fff', fontSize: 14, fontWeight: 'bold' },
    modifyBtn: { paddingVertical: 16, borderRadius: 20, borderWidth: 2, borderColor: THEME.colors.border, alignItems: 'center' },
    modifyBtnText: { color: THEME.colors.text_secondary, fontSize: 14, fontWeight: 'bold' },

    bcOverlay: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(20, 16, 14, 0.85)' },
    bcDarkDimmer: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(24, 20, 18, 0.5)' },
    bcCardContainer: { width: '100%', alignItems: 'center', paddingHorizontal: 24, zIndex: 20 },
    posterInner: { width: width * 0.85, maxWidth: 360, borderRadius: 36, backgroundColor: '#1C1714', alignItems: 'center', padding: 20, borderWidth: 1, borderColor: 'rgba(255, 204, 153, 0.15)', shadowColor: '#000', shadowOffset: { width: 0, height: 20 }, shadowOpacity: 0.6, shadowRadius: 40, elevation: 15 },
    contextHeader: { backgroundColor: 'rgba(255, 204, 153, 0.08)', paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, marginBottom: 16, borderWidth: 1, borderColor: 'rgba(255, 204, 153, 0.2)', zIndex: 10 },
    contextHeaderText: { color: 'rgba(255, 204, 153, 0.9)', fontSize: 10, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 1.5 },
    indicatorRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginBottom: 24, zIndex: 10 },
    indicatorText: { color: '#FFCC99', fontSize: 10, fontWeight: 'bold', letterSpacing: 1.5, textTransform: 'uppercase' },
    bcCardSolid: { width: '100%', padding: 24, alignItems: 'center', backgroundColor: 'rgba(255, 255, 255, 0.03)', borderWidth: 1, borderColor: 'rgba(255, 255, 255, 0.05)', borderRadius: 28, zIndex: 10, overflow: 'hidden' },
    bcOrb1: { position: 'absolute', top: -30, right: -40, width: 220, height: 220, borderRadius: 110, backgroundColor: '#FFCC99', opacity: 0.15, zIndex: 0 },
    iconWrapper: { width: 56, height: 56, borderRadius: 28, backgroundColor: 'rgba(255, 204, 153, 0.1)', borderWidth: 1, borderColor: 'rgba(255, 204, 153, 0.3)', alignItems: 'center', justifyContent: 'center', marginBottom: 24, zIndex: 10 },
    bcTitle: { fontSize: 22, color: 'rgba(255, 255, 255, 0.9)', textAlign: 'center', marginBottom: 16, fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif', fontStyle: 'italic', fontWeight: '600' },
    descriptionText: { color: 'rgba(255, 255, 255, 0.6)', fontSize: 11, textAlign: 'center', lineHeight: 18, marginBottom: 24, zIndex: 10, fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif' },
    highlightText: { color: '#FFCC99', fontWeight: 'bold', fontStyle: 'italic' },
    tagsArea: { alignItems: 'center', width: '100%', gap: 12, zIndex: 10 },
    rareBadge: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16, backgroundColor: 'rgba(255, 204, 153, 0.1)', borderWidth: 1, borderColor: 'rgba(255, 204, 153, 0.3)' },
    rareBadgeText: { color: '#FFCC99', fontSize: 9, fontWeight: 'bold', letterSpacing: 1 },
    redactedRow: { flexDirection: 'column', gap: 8, width: '100%', alignItems: 'center' },
    redactedBox: { backgroundColor: 'rgba(0, 0, 0, 0.4)', paddingHorizontal: 16, paddingVertical: 8, borderRadius: 8, width: '80%', alignItems: 'center' },
    redactedText: { color: 'rgba(255, 255, 255, 0.3)', fontSize: 10, fontStyle: 'italic', letterSpacing: 1 },
    watermarkContainer: { marginTop: 32, width: '100%', borderTopWidth: 1, borderColor: 'rgba(255, 255, 255, 0.08)', paddingTop: 20, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', zIndex: 10 },
    watermarkTextWrapper: { flex: 1, paddingRight: 12 },
    watermarkSubtitle: { fontSize: 10, color: 'rgba(255,255,255,0.4)', fontStyle: 'italic', marginBottom: 4 },
    watermarkTitle: { fontSize: 12, color: 'rgba(255, 204, 153, 0.8)', fontWeight: 'bold', letterSpacing: 1.5 },
    qrWrapper: { padding: 4, backgroundColor: '#fff', borderRadius: 6, transform: [{ rotate: '3deg' }], shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 4 },
    bcActionArea: { width: '100%', maxWidth: 360, marginTop: 32, alignItems: 'center', zIndex: 30 },
    bcIgBtn: { width: '100%', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, backgroundColor: '#FFCC99', paddingVertical: 18, borderRadius: 28, shadowColor: '#FFCC99', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.3, shadowRadius: 20, elevation: 8 },
    bcIgBtnText: { color: '#2A1D16', fontSize: 13, fontWeight: 'bold', textTransform: 'uppercase', letterSpacing: 1 },
    dismissBtn: { alignItems: 'center', paddingVertical: 16 },
    dismissBtnText: { color: 'rgba(255, 255, 255, 0.3)', fontSize: 10, fontWeight: 'bold', letterSpacing: 1, textTransform: 'uppercase' },

    blockOverlay: { ...StyleSheet.absoluteFillObject, zIndex: 50, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(250, 249, 246, 0.4)' },
    blockCard: { width: '80%', backgroundColor: '#fff', padding: 32, borderRadius: 32, alignItems: 'center', borderWidth: 1, borderColor: THEME.colors.border, shadowColor: THEME.colors.accent, shadowOffset: { width: 0, height: 12 }, shadowOpacity: 0.1, shadowRadius: 24, elevation: 10 },
    blockTitle: { fontSize: 20, fontWeight: 'bold', color: THEME.colors.text_primary, marginTop: 16, marginBottom: 8 },
    blockSubtitle: { fontSize: 13, color: THEME.colors.text_secondary, textAlign: 'center', lineHeight: 20, marginBottom: 24 },
    
    ghostIconBox: { width: 64, height: 64, borderRadius: 32, backgroundColor: '#fef2f2', alignItems: 'center', justifyContent: 'center', marginBottom: 16, borderWidth: 1, borderColor: '#fee2e2' },
    ghostCloseBtn: { position: 'absolute', top: 16, right: 16, padding: 8, zIndex: 10 },
});

const { width } = Dimensions.get('window');

const InstagramSvg = ({ size = 20, color = "#fff" }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <Rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
    <Path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
    <Line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
  </Svg>
);

export const SignalLostModal = ({ isOpen, onClose }) => {
  // ... (SignalLostModal content remains perfectly unchanged)
  const pulseOpacity = useSharedValue(0.4);
  const orbScale = useSharedValue(1);
  const posterRef = useRef(null); 
  
  useEffect(() => {
    if (isOpen) {
      pulseOpacity.value = withRepeat(
        withSequence(withTiming(1, {duration: 1500}), withTiming(0.4, {duration: 1500})),
        -1, true
      );
      orbScale.value = withRepeat(
        withSequence(
          withTiming(1.05, {duration: 4000, easing: Easing.inOut(Easing.ease)}), 
          withTiming(0.95, {duration: 4000, easing: Easing.inOut(Easing.ease)})
        ),
        -1, true
      );
    }
  }, [isOpen]);
  
  const pulseStyle = useAnimatedStyle(() => ({ opacity: pulseOpacity.value }));
  const orbStyle = useAnimatedStyle(() => ({ transform: [{ scale: orbScale.value }] }));

  const handleShare = async () => {
    try {
      const imageUri = await captureRef(posterRef, { format: 'png', quality: 1 });
      const isAvailable = await Sharing.isAvailableAsync();
      if (!isAvailable) { alert("Sharing is not available on this device"); return; }
      await Sharing.shareAsync(imageUri, { mimeType: 'image/png', dialogTitle: 'Seeking my anomaly on Echo' });
      onClose(); 
    } catch (error) { console.error("Screenshot failed: ", error); }
  };

  if (!isOpen) return null;

  return (
    <Modal visible={isOpen} transparent animationType="fade" statusBarTranslucent>
      <View style={styles.bcOverlay}>
        <BlurView intensity={70} tint="dark" style={StyleSheet.absoluteFillObject} />
        <View style={styles.bcDarkDimmer} />
        <SafeAreaView style={{ position: 'absolute', top: 0, right: 0, zIndex: 100 }}>
          <TouchableOpacity onPress={onClose} style={{ padding: 24, marginTop: Platform.OS === 'ios' ? 20 : 0 }} activeOpacity={0.7}>
            <X size={28} color="rgba(255, 204, 153, 0.4)" />
          </TouchableOpacity>
        </SafeAreaView>
        <Animated.View entering={FadeInDown.springify().damping(25).stiffness(200)} style={styles.bcCardContainer}>
          <View ref={posterRef} collapsable={false} style={styles.posterInner}>
            {/* 👑 替换 1：顶部标签 (雷达扫描已启动) */}
            <View style={styles.contextHeader}><Text style={styles.contextHeaderText}>Radar Sweep Initiated</Text></View>
            <View style={styles.indicatorRow}>
              <Animated.View style={[pulseStyle]}><Search size={14} color="#FFCC99" /></Animated.View>
              {/* 👑 替换 2：概率匹配 -> 未知特征 */}
              <Text style={styles.indicatorText}>Target Signature: Unknown</Text>
            </View>
            <View style={styles.bcCardSolid}>
              <Animated.View style={[styles.bcOrb1, orbStyle]} />
              <View style={styles.iconWrapper}>
                <Animated.View style={[pulseStyle]}><Map size={24} color="#FFCC99" /></Animated.View>
              </View>
              {/* 👑 替换 3：标题 -> 信号已投放 */}
              <Text style={styles.bcTitle}>Signal Deployed in the Void</Text>
              {/* 👑 替换 4：文案 -> 悬念挑战 */}
              <Text style={styles.descriptionText}>
                A blind signal has been cast into the network. <Text style={styles.highlightText}>Will you be the one to decode it?</Text>
              </Text>
              <View style={styles.tagsArea}>
                {/* 👑 替换 5：未知频率 -> 盲盒探针 */}
                <View style={styles.rareBadge}><Text style={styles.rareBadgeText}>[ BLIND PROBE ACTIVE ]</Text></View>
                <View style={styles.redactedRow}>
                  {/* 👑 替换 6：黑盒文字 -> 挑衅与安全感 */}
                  <View style={styles.redactedBox}><Text style={styles.redactedText}>Dare to answer...</Text></View>
                  <View style={styles.redactedBox}><Text style={styles.redactedText}>No tracks left behind...</Text></View>
                </View>
              </View>
              <View style={styles.watermarkContainer}>
                 <View style={styles.watermarkTextWrapper}>
                    {/* 👑 替换 7：扫码文案 */}
                    <Text style={styles.watermarkSubtitle}>Scan to enter the grid:</Text>
                    <Text style={styles.watermarkTitle}>FOLLOWECHO.COM</Text>
                 </View>
                 <View style={styles.qrWrapper}>
                    <QRCode value="https://followecho.com" size={44} backgroundColor="#fff" color="#2d2d2d" />
                 </View>
              </View>
            </View>
          </View>
          <View style={styles.bcActionArea}>
            <TouchableOpacity style={styles.bcIgBtn} activeOpacity={0.8} onPress={handleShare}>
              <InstagramSvg size={18} color="#2A1D16" />
              {/* 👑 替换 8：IG分享按钮文字 */}
              <Text style={styles.bcIgBtnText}>Drop to IG Story</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.dismissBtn} onPress={onClose}>
              <Text style={styles.dismissBtnText}>Abandon Search</Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
};

export const GhostWarningModal = ({ isOpen, onCancel, onProceed, onMend }) => {
  if (!isOpen) return null;
  return (
    <Modal visible={isOpen} transparent animationType="fade" statusBarTranslucent>
      <View style={styles.bcOverlay}>
        <BlurView intensity={30} tint="dark" style={StyleSheet.absoluteFillObject} />
        <Animated.View entering={ZoomIn.springify().damping(25).stiffness(200)} style={styles.blockCard}>
          <TouchableOpacity style={styles.ghostCloseBtn} onPress={onCancel}>
              <X size={24} color={THEME.colors.text_disabled} />
          </TouchableOpacity>
          <View style={styles.ghostIconBox}><Scan size={28} color="#ef4444" /></View>
          <Text style={[styles.blockTitle, {textAlign: 'center'}]}>Signal Weak</Text>
          <Text style={styles.blockSubtitle}>
            Your soul archive is empty. Echo can only introduce you as a <Text style={{fontWeight: 'bold', color: THEME.colors.text_primary}}>"Mysterious frequency from the void"</Text>.
            {"\n\n"}High-resonance souls tend to ignore static noise. Are you sure you want to proceed as a ghost?
          </Text>
          <View style={{ width: '100%', gap: 12 }}>
            <TouchableOpacity style={styles.primaryButton} onPress={onMend} activeOpacity={0.8}>
              <Wand2 size={16} color="#fff" style={{marginRight: 8}} />
              <Text style={styles.primaryButtonText}>Mend Archive (Boost Signal)</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.modifyBtn, {borderColor: 'transparent'}]} onPress={onProceed} activeOpacity={0.8}>
              <Text style={[styles.modifyBtnText, {color: THEME.colors.text_disabled}]}>Proceed as a Ghost</Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
};

export const SeekScreen = () => {
    const [query, setQuery] = useState('');
    const { 
      profile, isCompletenessLoaded, isPersonalInfoComplete, openGlobalMendModal 
    } = useRegInfoContext();
    const { 
      parsedIntents:extractedTags, step, setStep, 
      initiateSearchIntentProcessing, resetSeek,
      initiateSearchIntentConfirmation, searchedCandidates,
      sendSparkToContact, removeParsedIntent: handleRemoveTag, extractError,
    } = useSeekContext();

    const navigation = useNavigation();

    // 👑 引入 Copilot
    const { start, copilotEvents } = useCopilot();
    
    // 0 = 没引导, 1 = 刚进来的 Phase 1, 1.1 = 提取结果后的 Phase 1.1
    const [tourPhase, setTourPhase] = useState(0);

    const [sparkedIds, setSparkedIds] = useState([]);
    const [showAnomalyModal, setShowAnomalyModal] = useState(false);
    const [showGhostWarning, setShowGhostWarning] = useState(false);
    const [pendingSpark, setPendingSpark] = useState(null);
  
    const bounceY = useSharedValue(0);

    const hasStartedPhaseRef = useRef(0);

    // 👑 终极发令枪
    useEffect(() => {
      if ((tourPhase === 1 || tourPhase === 1.1) && hasStartedPhaseRef.current !== tourPhase) {
        
        console.log(`👉 准备定闹钟... 当前 Phase: ${tourPhase}`);
        const timer = setTimeout(() => {
          hasStartedPhaseRef.current = tourPhase; 
          console.log(`🚀 发令枪响！当前 Phase: ${tourPhase}`);
          
          start(); // 👈 撤回猛药：不要加任何参数！直接调用 start()
          
        }, 500); // 把时间放宽到 500ms
        
        return () => clearTimeout(timer);
      }
    }, [tourPhase, start]);
  
    // ========================================================
    // 👑 Copilot: 事件清理机制
    // ========================================================
    useEffect(() => {
      const handleStop = () => {
        console.log("🛑 Copilot 引导正常结束/跳过");
        setTourPhase(0);
        hasStartedPhaseRef.current = 0; // 解锁，为下一次 Phase 1.1 做准备
      };
      copilotEvents.on('stop', handleStop);
      copilotEvents.on('skip', handleStop);
      return () => {
        copilotEvents.off('stop', handleStop);
        copilotEvents.off('skip', handleStop);
      };
    }, [copilotEvents]);

    // ========================================================
    // 👑 Copilot: Phase 1 (Idle 状态的首次降临)
    // ========================================================
    useFocusEffect(
      useCallback(() => {
        const checkPhase1 = async () => {
          // 👑 修复 1：必须等档案加载完毕，且处于 idle 状态才触发
          if (isCompletenessLoaded && step === 'idle') {
            
            // 👑 修复 2：测试阶段，改一下 Key 的名字 (比如加个 _test1)，强制重新触发
            const hasSeen = await AsyncStorage.getItem('hasSeenSeekPhase1_test1');
            
            if (!hasSeen) {
              setTourPhase(1);
              
              await AsyncStorage.setItem('hasSeenSeekPhase1_test1', 'true');
            }
          }
        };
        checkPhase1();
      }, [isCompletenessLoaded, step, start]) // 👑 别忘了把 isCompletenessLoaded 加进依赖数组
    );

    // ========================================================
    // 👑 Copilot: Phase 1.1 (提取信号完毕后的显化)
    // ========================================================
    useEffect(() => {
      const checkPhase1_1 = async () => {
        if (step === 'confirming') {
          const hasSeen = await AsyncStorage.getItem('hasSeenSeekPhase1_1');
          if (!hasSeen) {
            setTourPhase(1.1); // 卸载 Phase 1 靶点，装载 1.1 靶点
            // setTimeout(() => start(), 800); // 给点时间让提取出来的卡片做动画
            await AsyncStorage.setItem('hasSeenSeekPhase1_1', 'true');
          }
        }
      };
      checkPhase1_1();
    }, [step, start]);

    // ... (Animations and Handlers remain unchanged) ...
    useEffect(() => {
      if (step === 'searching') {
        bounceY.value = withRepeat(withSequence(withTiming(-12, { duration: 350 }), withTiming(0, { duration: 350 })), -1, true);
      } else { bounceY.value = 0; }
    }, [step]);
  
    const animatedBounceStyle = useAnimatedStyle(() => ({ transform: [{ translateY: bounceY.value }] }));
    const credits = useMemo(() => profile?.intro_credits ?? 0, [profile]);

    const onOpenStore = useCallback(() => navigation.navigate('Store'), [navigation]);
    const handleExtract = useCallback(async () => { if (!query.trim()) return; await initiateSearchIntentProcessing(query); }, [query, initiateSearchIntentProcessing]);
    const handleConfirmSearch = useCallback(async () => await initiateSearchIntentConfirmation(), [initiateSearchIntentConfirmation]);
    const handleReset = useCallback(() => { resetSeek(); setQuery(''); }, [resetSeek]);

    // 👑 核心缝合：追加传递 query
    const executeSpark = useCallback((id, ui_payload) => {
      // 把当前用户的搜索词 (query) 作为 wingman_intro 传给上下文
      sendSparkToContact(id, query, ui_payload);
      setSparkedIds(prev => [...prev, id]);
    }, [sendSparkToContact, query]); // 👈 记得把 query 加入依赖数组

    const handleSparkClick = useCallback((id, ui_payload) => {
      if (!isCompletenessLoaded) return; 
      if (isPersonalInfoComplete) { executeSpark(id, ui_payload); } 
      else { setPendingSpark({ id, ui_payload }); setShowGhostWarning(true); }
    }, [isCompletenessLoaded, isPersonalInfoComplete, executeSpark]);

    const handleProceedAsGhost = useCallback(() => {
      if (pendingSpark) { executeSpark(pendingSpark.id, pendingSpark.ui_payload); }
      setShowGhostWarning(false); setPendingSpark(null);
    }, [pendingSpark, executeSpark]);

    const handleMendFromWarning = useCallback(() => {
      setShowGhostWarning(false); setPendingSpark(null); openGlobalMendModal();
    }, [openGlobalMendModal]);
  
    // 👑 抽离 Credits 的内部结构，方便进行条件包裹
    const CreditsBadgeContent = (
      <>
        <Star size={14} color="#fbbf24" fill="#fbbf24" />
        <Text style={[styles.creditsText, credits <= 0 && {color: '#ef4444'}]}>{credits} Credits</Text>
      </>
    );

    // 👑 抽离 TextInput 的内部结构
    const InputFieldContent = (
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
    );

    // 👑 抽离 Signals 的内部结构
    const ExtractedSignalsContent = (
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
          {extractedTags.length === 0 && <Text style={styles.emptyTagsText}>No signals left. Please edit input.</Text>}
        </View>
      </View>
    );

    return (
      <View style={styles.container}>
        
        {/* 👑 新增：顶部导航栏 (Top Bar) */}
        <SafeAreaView style={styles.headerSafeArea} edges={['top']}>
          <View style={styles.headerContainer}>
            <TouchableOpacity 
              style={styles.iconBtn} 
              activeOpacity={0.7} 
              onPress={() => navigation.goBack()}
            >
              <ArrowLeft size={20} color={THEME.colors.text_primary} />
            </TouchableOpacity>
            
            <Text style={styles.headerTitle}>AI Soul Seek</Text>
            
            {/* 右侧占位，确保标题完美居中 */}
            <View style={styles.headerPlaceholder} />
          </View>
        </SafeAreaView>

        {!isCompletenessLoaded && (
          <View style={[styles.blockOverlay, { backgroundColor: THEME.colors.bg_paper }]}>
            <ActivityIndicator size="large" color={THEME.colors.accent} />
          </View>
        )}

        <ScrollView style={styles.screenContainer} contentContainerStyle={styles.screenContent}>
          <View style={styles.section}>
            <View style={styles.flexBetween}>
              <View style={styles.labelRow}>
                <BrainCircuit size={14} color={THEME.colors.accent} />
                <Text style={styles.labelText}>I'm looking for...</Text>
              </View>

              {/* 🎯 [1b] Copilot 靶点: Credits (永远挂载，不加三元运算) */}
              <CopilotStep active={tourPhase === 1} order={2} name="credits" text="Deep matching requires energy. You start with free pulses. Use them wisely.">
                <WalkthroughableTouchableOpacity 
                  onPress={onOpenStore} 
                  style={[styles.creditsBadge, credits <= 0 && {borderColor: '#fca5a5'}]}
                  activeOpacity={0.8}
                >
                  {CreditsBadgeContent}
                </WalkthroughableTouchableOpacity>
              </CopilotStep>
            </View>

            <View style={styles.searchBoxContainer}>
              {/* 🎯 [1a] Copilot 靶点: Input (永远挂载，不加三元运算) */}
              <CopilotStep active={tourPhase === 1} order={1} name="input" text="Describe a trait, an activity, or the kind of connection you seek. Echo will decode your signals.">
                <WalkthroughableView style={{ width: '100%' }}>
                  {InputFieldContent}
                </WalkthroughableView>
              </CopilotStep>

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
    
          {step === 'parsing' && (
            <Animated.View entering={FadeInDown} exiting={FadeOut} style={styles.processingContainer}>
              <ActivityIndicator size="large" color={THEME.colors.accent} style={{marginBottom: 16}} />
              <Text style={styles.processingTitle}>Analyzing your thought...</Text>
              <Text style={styles.processingSubtitle}>Extracting core traits and intents</Text>
            </Animated.View>
          )}
    
          {step === 'confirming' && (
            <Animated.View entering={FadeInDown} exiting={FadeOutDown} style={styles.confirmingContainer}>
              <View style={styles.confirmingCard}>
                {extractError ? (
                  <View style={styles.errorContainer}>
                    <View style={styles.errorIconWrapper}><Shield size={28} color="#f87171" /></View>
                    <Text style={styles.errorTitle}>Signal Extraction Failed</Text>
                    <Text style={styles.errorMessage}>{extractError}</Text>
                    <TouchableOpacity onPress={resetSeek} style={styles.primaryButton} activeOpacity={0.8}><Text style={styles.primaryButtonText}>Edit Input</Text></TouchableOpacity>
                  </View>
                ) : (
                  <View>
                    
                    {/* 🎯 [1c] Copilot 靶点: Extracted Signals (永远挂载，不加三元运算，且 order 必须为 3) */}
                    <CopilotStep active={tourPhase === 1.1} order={3} name="signals" text="Review the signals Echo extracted. Did we catch your true intent? Verify before casting the search.">
                      <WalkthroughableView>
                        {ExtractedSignalsContent}
                      </WalkthroughableView>
                    </CopilotStep>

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
    
          {step === 'searching' && (
            <Animated.View entering={FadeInDown} exiting={FadeOut} style={styles.processingContainer}>
              <View style={styles.searchingIconWrapper}>
                <View style={styles.searchingOrb} />
                <Animated.View style={animatedBounceStyle}><Search size={40} color={THEME.colors.accent} strokeWidth={2.5} /></Animated.View>
              </View>
              <Text style={styles.processingTitle}>Searching Soul Map...</Text>
              <Text style={styles.processingSubtitle}>Finding resonances matching your signals</Text>
            </Animated.View>
          )}

          {step === 'no_results' && (
            <Animated.View entering={FadeInDown.springify()} style={styles.lostCard}>
              <View style={styles.lostIconBox}><Scan size={36} color={THEME.colors.accent} /></View>
              <Text style={styles.lostTitle}>Signal Lost in the Void</Text>
              <Text style={styles.lostSubtitle}>There is no entry matching the extracted signals. Why not share Echo to more friends and contacts?</Text>
              <View style={styles.btnGroup}>
                  <TouchableOpacity style={styles.shareBtn} onPress={() => setShowAnomalyModal(true)} activeOpacity={0.8}><Share2 size={18} color="#fff" /><Text style={styles.shareBtnText}>Share Echo</Text></TouchableOpacity>
                  <TouchableOpacity style={styles.modifyBtn} onPress={handleReset}><Text style={styles.modifyBtnText}>Modify Search</Text></TouchableOpacity>
              </View>
            </Animated.View>
          )}
    
          {step === 'results' && (
            <Animated.View entering={FadeInDown} style={styles.resultsContainer}>
              <View style={[styles.flexBetween, {marginBottom: 12}]}>
                <Text style={styles.labelText}>Matched Entities</Text>
                <TouchableOpacity onPress={handleReset}><Text style={styles.newSearchText}>New Search</Text></TouchableOpacity>
              </View>
              {searchedCandidates.map((c) => {
                const isSparked = sparkedIds.includes(c.id);
                return (
                  <View key={c.id} style={styles.card}>
                    <View style={[styles.flexBetween, { marginBottom: 16, alignItems: 'flex-start' }]}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 }}>
                        <View style={[styles.avatar, {backgroundColor: c.bgColor}]}><Text style={[styles.avatarText, {color: c.textColor}]}>{c.name.substring(0,1)}</Text></View>
                        <View style={styles.cardHeaderText}><Text style={styles.cardTitle}>{c.name}</Text><Text style={styles.cardSubtitle}>{c.role}</Text></View>
                      </View>
                      <TouchableOpacity
                        onPress={() => handleSparkClick(c.id, {name: c.name, role: c.role, textColor: c.textColor, bgColor: c.bgColor})}
                        disabled={isSparked}
                        style={[styles.sparkBtn, isSparked ? styles.sparkBtnDisabled : styles.sparkBtnActive]}
                        activeOpacity={0.8}
                      >
                        <Zap size={14} color={isSparked ? THEME.colors.text_disabled : '#fff'} />
                        <Text style={[styles.sparkBtnText, isSparked && styles.sparkBtnTextDisabled]}>{isSparked ? 'Sparked' : 'Spark'}</Text>
                      </TouchableOpacity>
                    </View>
                    <View style={styles.matchReasonBox}><Text style={styles.matchReasonText}>"{c.description}"</Text></View>
                  </View>
                );
              })}
            </Animated.View>
          )}

          <SignalLostModal isOpen={showAnomalyModal} onClose={() => setShowAnomalyModal(false)} />

          <GhostWarningModal 
            isOpen={showGhostWarning} 
            onCancel={() => setShowGhostWarning(false)}
            onProceed={handleProceedAsGhost}
            onMend={handleMendFromWarning}
          />
        </ScrollView>
      </View>
    );
};