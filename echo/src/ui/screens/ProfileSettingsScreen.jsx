import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { 
  StyleSheet, Text, View, ScrollView, TextInput, 
  TouchableOpacity, KeyboardAvoidingView, Dimensions,
  Platform, ActivityIndicator, Alert, Modal
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { 
    MessageSquare, MessageCircle, Users, UserCircle, Send, Lock, Unlock, ChevronRight,
    Copy, Zap, Camera, Clock, ArrowLeft, Phone, Mail, Plus, Crown, ArrowRight as ArrowRightIcon,
    CheckCircle, PenTool, Heart, Sun, ArrowRight, X, Link as LinkIcon, Star, Feather,
    Search, Sparkles, LogOut, Compass, BrainCircuit, Activity, BookOpen, Cpu, Wand2, Shield, RefreshCcw
} from 'lucide-react-native';
import Svg, { Path, Rect, Line, Circle } from 'react-native-svg';

import { useNavigation } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';

// 👑 引入 Copilot
import { CopilotStep, walkthroughable, useCopilot } from 'react-native-copilot';

import Animated, { 
  FadeIn, FadeOut, FadeInDown, FadeOutDown, FadeInRight, FadeOutLeft, ZoomIn,
  useSharedValue, useAnimatedStyle, withRepeat, withSequence, withTiming 
} from 'react-native-reanimated';
import { BlurView } from 'expo-blur';

import { CameraView, useCameraPermissions } from 'expo-camera';

import QRCode from 'react-native-qrcode-svg';

import { captureRef } from 'react-native-view-shot';
import * as Sharing from 'expo-sharing';

import { THEME, LINK_PLATFORM_THEME } from '@/constants';

import { useRegInfoContext } from '@/wrappers/RegInfoContext';
import { useFirebaseAuthContext } from '@/wrappers/FirebaseAuthContext';

const { width, height } = Dimensions.get('window');

// 👑 初始化可被引导的高亮组件
const WalkthroughableView = walkthroughable(View);

// ==========================================
// CUSTOM SVGS FOR BROADCAST MODAL (不变)
// ==========================================
const InstagramSvg = ({ size = 20, color = "#fff" }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <Rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
    <Path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
    <Line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
  </Svg>
);

const RadioIcon = ({ size = 18, color = "#fff" }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <Circle cx="12" cy="12" r="2" />
    <Path d="M16.24 7.76a6 6 0 0 1 0 8.49m-8.48 0a6 6 0 0 1 0-8.49m11.31-2.82a10 10 0 0 1 0 14.14m-14.14 0a10 10 0 0 1 0-14.14" />
  </Svg>
);

// ==========================================
// 1. ALL STYLES (Combined) - 不变
// ==========================================
const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: THEME.colors.bg_paper },
    fullScreenOverlay: { flex: 1, backgroundColor: THEME.colors.bg_paper, position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, zIndex: 100 },
    screenContainer: { flex: 1 },
    screenContent: { padding: 24, paddingBottom: 100 }, 
    section: { marginBottom: 32 },
    flexBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    headerSafeArea: { backgroundColor: 'rgba(255,255,255,0.9)', borderBottomWidth: 1, borderBottomColor: THEME.colors.border },
    headerContainer: { height: 64, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 24 },
    headerTitle: { fontSize: 20, fontWeight: 'bold', color: THEME.colors.text_primary },
    headerProfileBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: THEME.colors.bg_card, borderWidth: 1, borderColor: THEME.colors.border, alignItems: 'center', justifyContent: 'center' },
    iconBtn: { padding: 8, borderRadius: 20 },
    labelRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
    labelText: { fontSize: 12, fontWeight: 'bold', color: THEME.colors.text_secondary, textTransform: 'uppercase', letterSpacing: 1 },
    dateText: { fontSize: 10, color: THEME.colors.text_secondary, fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace' },
    monoText: { fontSize: 12, fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace', color: THEME.colors.text_secondary },
    profileUserCard: { flexDirection: 'row', alignItems: 'center', padding: 24, backgroundColor: THEME.colors.bg_card, borderRadius: 32, borderWidth: 1, borderColor: THEME.colors.border, marginBottom: 32 },
    profileAvatarLarge: { width: 80, height: 80, borderRadius: 40, backgroundColor: THEME.colors.accent_bg, alignItems: 'center', justifyContent: 'center', marginRight: 20 },
    profileAvatarLetter: { color: THEME.colors.text_inverse, fontSize: 32, fontWeight: '900' },
    profileName: { fontSize: 24, fontWeight: '900', color: THEME.colors.text_primary },
    profileSince: { fontSize: 14, fontWeight: '500', color: THEME.colors.text_secondary, marginTop: 4 },
    plusBadgeSmall: { flexDirection: 'row', alignItems: 'center', gap: 2, backgroundColor: THEME.colors.accent, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 },
    plusBadgeSmallText: { fontSize: 8, fontWeight: 'bold', color: '#fff', letterSpacing: 1 },
    broadcastBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: THEME.colors.accent, paddingVertical: 16, borderRadius: 24, marginTop: -16, marginBottom: 32, shadowColor: THEME.colors.accent, shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.3, shadowRadius: 16, elevation: 6 },
    broadcastBtnText: { color: '#fff', fontSize: 14, fontWeight: 'bold', textTransform: 'uppercase', letterSpacing: 1 },
    bcOverlay: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(20, 16, 14, 0.85)' },
    bcDarkDimmer: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(24, 20, 18, 0.5)' },
    bcHeader: { position: 'absolute', top: 0, right: 0, zIndex: 100 },
    bcCloseBtn: { padding: 24, marginTop: Platform.OS === 'ios' ? 40 : 20 },
    posterContainer: { width: width * 0.85, maxWidth: 360, borderRadius: 36, shadowColor: '#000', shadowOffset: { width: 0, height: 15 }, shadowOpacity: 0.6, shadowRadius: 30, elevation: 15, overflow: 'hidden' },
    posterInner: { width: '100%', backgroundColor: '#1A1512', alignItems: 'center', position: 'relative', padding: 20, borderWidth: 1, borderColor: 'rgba(255, 204, 153, 0.1)' },
    bcOrb1: { position: 'absolute', top: -30, right: -40, width: 220, height: 220, borderRadius: 110, backgroundColor: '#FFCC99', opacity: 0.15 },
    bcOrb2: { position: 'absolute', bottom: -50, left: -30, width: 200, height: 200, borderRadius: 100, backgroundColor: '#E6A8A8', opacity: 0.12 },
    bcCardSolid: { width: '100%', padding: 24, alignItems: 'center', backgroundColor: 'rgba(255, 255, 255, 0.02)', borderWidth: 1, borderColor: 'rgba(255, 255, 255, 0.04)', borderRadius: 28, zIndex: 10 },
    contextHeader: { backgroundColor: 'rgba(255, 204, 153, 0.08)', paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, marginBottom: 20, borderWidth: 1, borderColor: 'rgba(255, 204, 153, 0.2)' },
    contextHeaderText: { color: 'rgba(255, 204, 153, 0.9)', fontSize: 10, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 1.5 },
    bcIndicatorRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 24 },
    bcIndicatorDot: { width: 5, height: 5, borderRadius: 2.5, backgroundColor: '#FFCC99' },
    bcIndicatorText: { color: '#FFCC99', fontSize: 10, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 2 },
    bcTitle: { fontSize: 22, color: 'rgba(255, 255, 255, 0.9)', textAlign: 'center', marginBottom: 28, lineHeight: 32, fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif', fontStyle: 'italic', fontWeight: '600' },
    bcTagsRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8, width: '100%' },
    bcTagPill: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 12, backgroundColor: 'rgba(255, 204, 153, 0.08)', borderWidth: 1, borderColor: 'rgba(255, 204, 153, 0.2)' },
    bcTagText: { fontSize: 10, fontWeight: 'bold', color: 'rgba(255, 204, 153, 0.8)', letterSpacing: 1 },
    watermarkContainer: { marginTop: 32, width: '100%', borderTopWidth: 1, borderColor: 'rgba(255, 255, 255, 0.08)', paddingTop: 20, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', zIndex: 10 },
    watermarkTextWrapper: { flex: 1, paddingRight: 12 },
    watermarkSubtitle: { fontSize: 10, color: 'rgba(255,255,255,0.4)', fontStyle: 'italic', marginBottom: 4 },
    watermarkTitle: { fontSize: 12, color: 'rgba(255, 204, 153, 0.8)', fontWeight: 'bold', letterSpacing: 1.5 },
    qrWrapper: { padding: 4, backgroundColor: '#fff', borderRadius: 6, transform: [{ rotate: '3deg' }], shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 4 },
    bcActionArea: { width: '100%', maxWidth: 360, marginTop: 32, alignItems: 'center' },
    bcIgBtn: { width: '100%', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12, backgroundColor: '#FFCC99', paddingVertical: 18, borderRadius: 28, shadowColor: '#FFCC99', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.3, shadowRadius: 20, elevation: 8 },
    bcIgBtnText: { color: '#2A1D16', fontSize: 13, fontWeight: 'bold', textTransform: 'uppercase', letterSpacing: 1 },
    premiumBanner: { backgroundColor: '#1c1917', borderRadius: 32, padding: 24, overflow: 'hidden', marginBottom: 32, shadowColor: '#1c1917', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.2, shadowRadius: 16, elevation: 6 },
    premiumBannerOrb: { position: 'absolute', top: '-20%', right: '-10%', width: 150, height: 150, backgroundColor: THEME.colors.bg_contrast, borderRadius: 75, opacity: 0.2 },
    premiumBannerIcon: { width: 48, height: 48, borderRadius: 24, backgroundColor: 'rgba(255,255,255,0.1)', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)' },
    premiumBannerTitle: { fontSize: 20, fontWeight: '900', color: '#fff', marginBottom: 4 },
    premiumBannerDesc: { fontSize: 14, color: '#d6d3d1', lineHeight: 20, marginBottom: 16 },
    premiumBannerBtn: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: THEME.colors.bg_contrast, paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20 },
    premiumBannerBtnText: { fontSize: 12, fontWeight: 'bold', color: '#fff', textTransform: 'uppercase', letterSpacing: 1 },
    activePremiumCard: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#fff7ed', borderWidth: 1, borderColor: '#ffedd5', borderRadius: 32, padding: 24, marginBottom: 32 },
    activePremiumIcon: { width: 40, height: 40, borderRadius: 20, backgroundColor: THEME.colors.accent, alignItems: 'center', justifyContent: 'center', shadowColor: THEME.colors.accent, shadowOffset: {width: 0, height: 4}, shadowOpacity: 0.3, shadowRadius: 8 },
    activePremiumTitle: { fontSize: 16, fontWeight: '900', color: THEME.colors.text_primary },
    activePremiumSubtitle: { fontSize: 12, fontWeight: '500', color: THEME.colors.text_secondary, marginTop: 2 },
    managePremiumBtn: { backgroundColor: '#fff', paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, borderWidth: 1, borderColor: '#fecdd3' },
    managePremiumBtnText: { fontSize: 12, fontWeight: 'bold', color: '#f43f5e' },
    getMoreBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#fbbf24', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16 },
    getMoreBtnText: { fontSize: 10, fontWeight: 'bold', color: '#fff' },
    settingsList: { backgroundColor: THEME.colors.bg_card, borderRadius: 24, borderWidth: 1, borderColor: THEME.colors.border, overflow: 'hidden' },
    settingItem: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 20 },
    settingItemTitleText: { fontSize: 16, fontWeight: 'bold', color: THEME.colors.text_primary },
    settingItemValueText: { fontSize: 16, fontWeight: '500', color: THEME.colors.text_secondary },
    divider: { height: 1, backgroundColor: THEME.colors.border, marginLeft: 20 },
    graphItemCard: { backgroundColor: THEME.colors.bg_card, borderRadius: 16, borderWidth: 1, borderColor: '#fff7ed', padding: 16, marginBottom: 12 },
    graphItemText: { fontSize: 14, fontWeight: '500', color: THEME.colors.text_primary, lineHeight: 20 },
    logoutBtn: { width: '100%', height: 56, borderRadius: 16, borderWidth: 2, borderColor: THEME.colors.border, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
    logoutBtnText: { fontSize: 16, fontWeight: 'bold', color: THEME.colors.text_secondary },
    versionText: { textAlign: 'center', fontSize: 12, color: '#d6d3d1', marginTop: 24, fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace' },
    accountItemBtn: { flexDirection: 'row', alignItems: 'center', padding: 16, borderRadius: 24, borderWidth: 1, borderColor: THEME.colors.border, backgroundColor: '#fff', marginBottom: 12 },
    accountPlatformIcon: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', marginRight: 16 },
    accountPlatformText: { fontSize: 16, fontWeight: 'bold', color: THEME.colors.text_primary },
    accountHandleText: { fontSize: 12, color: THEME.colors.text_secondary },
    addAccountBtn: { width: '100%', padding: 16, borderRadius: 16, borderWidth: 2, borderStyle: 'dashed', borderColor: THEME.colors.border, alignItems: 'center', marginTop: 4, flexDirection: 'row', justifyContent: 'center', gap: 8 },
    addAccountBtnText: { fontSize: 14, fontWeight: 'bold', color: THEME.colors.text_secondary },
    liveScanBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: THEME.colors.accent_bg, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16, shadowColor: THEME.colors.accent, shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.3, shadowRadius: 4, elevation: 3 },
    liveScanBtnText: { fontSize: 10, fontWeight: 'bold', color: '#fff' },
    mendCard: { backgroundColor: '#fff7ed', borderRadius: 24, padding: 24, alignItems: 'center', borderWidth: 1, borderColor: '#ffedd5', borderStyle: 'dashed', marginBottom: 16 },
    mendCardTitle: { fontSize: 16, fontWeight: 'bold', color: THEME.colors.text_primary, marginBottom: 8, marginTop: 12 },
    mendCardDesc: { fontSize: 13, color: THEME.colors.text_secondary, textAlign: 'center', lineHeight: 20, marginBottom: 20, paddingHorizontal: 16 },
    mendCardBtn: { backgroundColor: THEME.colors.bg_contrast, paddingHorizontal: 20, paddingVertical: 14, borderRadius: 20, flexDirection: 'row', alignItems: 'center', gap: 8, shadowColor: THEME.colors.accent, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.2, shadowRadius: 8, elevation: 4 },
    mendCardBtnText: { color: '#fff', fontSize: 13, fontWeight: 'bold' },
    cameraModalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.95)', alignItems: 'center', justifyContent: 'center' },
    cameraCloseBtn: { position: 'absolute', top: Platform.OS === 'ios' ? 60 : 40, right: 24, width: 44, height: 44, backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: 22, alignItems: 'center', justifyContent: 'center', zIndex: 10 },
    cameraFrameContainer: { width: 260, height: 340, borderRadius: 40, overflow: 'hidden', backgroundColor: '#1c1917', shadowColor: THEME.colors.accent, shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0.2, shadowRadius: 40, elevation: 10 },
    cameraFrameBorder: { ...StyleSheet.absoluteFillObject, borderWidth: 4, borderColor: 'rgba(255, 126, 103, 0.3)', borderRadius: 40, pointerEvents: 'none' },
    captureBtnOuter: { width: 80, height: 80, borderRadius: 40, borderWidth: 4, borderColor: '#fff', alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.1)' },
    captureBtnInner: { width: 56, height: 56, borderRadius: 28, backgroundColor: '#fff' },
});

// ==========================================
// MOCK DATA & HELPERS (不变)
// ==========================================
const PERSONA_ARCHETYPES = [
  { title: "A Quiet Observer in the Corner", tags: ["Social Battery: Low", "Vibe: Nostalgic", "Mode: Listening"] },
  { title: "Chasing Frequencies in the Rain", tags: ["State: Wandering", "Filter: Honest", "Core: Romantic"] },
  { title: "An Old Soul in a Rushed Era", tags: ["Era: Misplaced", "Pace: Deliberate", "Resonance: Rare"] },
  { title: "Navigating Midnight Epiphanies", tags: ["Mind: Restless", "Hours: Nocturnal", "Thoughts: Echoing"] },
  { title: "A Walking Paradox of Chaos and Calm", tags: ["Nature: Contradictory", "Empathy: High", "Walls: Guarded"] }
];

const getHashFromString = (str) => {
  let hash = 0;
  if (!str || str.length === 0) return hash;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash;
  }
  return Math.abs(hash);
};

// ==========================================
// MODALS (不变)
// ==========================================
export const BroadcastModal = ({ isOpen, onClose, uid }) => {
  const pulseOpacity = useSharedValue(0.4);
  const posterRef = useRef(null); 

  const persona = useMemo(() => {
    if (!uid) return PERSONA_ARCHETYPES[0];
    const index = getHashFromString(uid) % PERSONA_ARCHETYPES.length;
    return PERSONA_ARCHETYPES[index];
  }, [uid]);
  
  useEffect(() => {
    if (isOpen) {
      pulseOpacity.value = withRepeat(
        withSequence(withTiming(1, {duration: 1500}), withTiming(0.4, {duration: 1500})),
        -1, true
      );
    }
  }, [isOpen]);
  
  const pulseStyle = useAnimatedStyle(() => ({ opacity: pulseOpacity.value }));

  const handleShare = async () => {
    try {
      const imageUri = await captureRef(posterRef, { format: 'png', quality: 1 });
      const isAvailable = await Sharing.isAvailableAsync();
      if (!isAvailable) { alert("Sharing is not available on this device"); return; }
      await Sharing.shareAsync(imageUri, { mimeType: 'image/png', dialogTitle: 'My Identity Signature' });
      onClose(); 
    } catch (error) { console.error("Screenshot failed: ", error); }
  };

  if (!isOpen) return null;

  return (
    <Modal visible={isOpen} transparent animationType="fade" statusBarTranslucent>
      <View style={styles.bcOverlay}>
        <BlurView intensity={70} tint="dark" style={StyleSheet.absoluteFillObject} />
        <View style={styles.bcDarkDimmer} />
        <SafeAreaView style={styles.bcHeader}>
          <TouchableOpacity onPress={onClose} style={styles.bcCloseBtn} activeOpacity={0.7}>
            <X size={28} color="rgba(255, 204, 153, 0.5)" />
          </TouchableOpacity>
        </SafeAreaView>

        <Animated.View entering={ZoomIn.springify().damping(25).stiffness(200).delay(100)} style={styles.posterContainer}>
          <View ref={posterRef} collapsable={false} style={styles.posterInner}>
            <View style={styles.bcOrb1} />
            <View style={styles.bcOrb2} />
            <View style={styles.bcCardSolid}>
              <View style={styles.contextHeader}>
                <Text style={styles.contextHeaderText}>Identity Signature</Text>
              </View>
              <View style={styles.bcIndicatorRow}>
                <Animated.View style={[styles.bcIndicatorDot, pulseStyle]} />
                <Text style={styles.bcIndicatorText}>Broadcast My Frequency</Text>
              </View>
              <Text style={styles.bcTitle}>"{persona.title}"</Text>
              <View style={styles.bcTagsRow}>
                {persona.tags.map((tag, index) => (
                  <View key={`tag-${index}`} style={styles.bcTagPill}>
                    <Text style={styles.bcTagText}>{tag}</Text>
                  </View>
                ))}
              </View>
              <View style={styles.watermarkContainer}>
                 <View style={styles.watermarkTextWrapper}>
                    <Text style={styles.watermarkSubtitle}>Dare to match this vibration?</Text>
                    <Text style={styles.watermarkTitle}>FOLLOWECHO.COM</Text>
                 </View>
                 <View style={styles.qrWrapper}>
                    <QRCode value="https://followecho.com" size={44} backgroundColor="#fff" color="#2d2d2d" />
                 </View>
              </View>
            </View>
          </View>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(300)} style={styles.bcActionArea}>
          <TouchableOpacity style={styles.bcIgBtn} activeOpacity={0.8} onPress={handleShare}>
            <Feather size={18} color="#2A1D16" />
            <Text style={styles.bcIgBtnText}>Share My Signature (IG Story)</Text>
          </TouchableOpacity>
        </Animated.View>
      </View>
    </Modal>
  );
};

const CameraModal = ({ isOpen, onClose, }) => {
  const [permission, requestPermission] = useCameraPermissions();
  const [facing, setFacing] = useState('front');

  const { 
    uploadPhotoForAnalysis, 
    isPhotoAnalyzing: isAnalyzing, 
    photoAnalysisError: analyzeError,
    setPhotoAnalysisError: setAnalyzeError,
  } = useRegInfoContext();

  const cameraRef = useRef(null);

  const handleCapture = useCallback(async () => {
    const photo = await cameraRef.current.takePictureAsync({
      quality: 0.7, base64: false, exif: false,
    });
    await uploadPhotoForAnalysis(photo.uri, () => { onClose(); });
  }, [cameraRef, uploadPhotoForAnalysis, onClose,]);

  const toggleCamera = useCallback(() => { setFacing(facing === 'front' ? 'back' : 'front'); }, [setFacing, facing,]);

  if (!isOpen) return null;
  if (!permission) return <View />;

  if (!permission.granted) {
    return (
      <Modal visible={isOpen} transparent animationType="fade">
        <View style={styles.cameraModalOverlay}>
          <View style={{ backgroundColor: '#1c1917', padding: 24, borderRadius: 24, alignItems: 'center', width: '80%' }}>
             <Camera size={32} color={THEME.colors.accent} style={{marginBottom: 16}} />
             <Text style={{ color: '#fff', marginBottom: 24, textAlign: 'center', fontWeight: 'bold' }}>
               We need your permission to access the camera for Live Visual Scan.
             </Text>
             <TouchableOpacity onPress={requestPermission} style={{ backgroundColor: THEME.colors.accent, paddingHorizontal: 24, paddingVertical: 12, borderRadius: 24, width: '100%', alignItems: 'center' }}>
                <Text style={{ color: '#fff', fontWeight: 'bold' }}>Grant Permission</Text>
             </TouchableOpacity>
             <TouchableOpacity onPress={onClose} style={{ marginTop: 16, padding: 8 }}>
                <Text style={{ color: '#a8a29e', fontWeight: 'bold' }}>Cancel</Text>
             </TouchableOpacity>
          </View>
        </View>
      </Modal>
    );
  }

  return (
    <Modal visible={isOpen} transparent animationType="fade">
      <View style={styles.cameraModalOverlay}>
         <TouchableOpacity onPress={onClose} style={styles.cameraCloseBtn}><X size={24} color="#fff" /></TouchableOpacity>
         <View style={{alignItems: 'center', marginBottom: 32}}>
            <View style={{flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12}}>
              <Camera size={24} color={THEME.colors.accent} />
              <Text style={{fontSize: 24, fontWeight: '900', color: '#fff'}}>Live Visual Scan</Text>
            </View>
            <Text style={{color: '#a8a29e', textAlign: 'center', paddingHorizontal: 40, lineHeight: 20}}>
               To ensure authenticity, <Text style={{color: '#fff', fontWeight: 'bold'}}>only live photos are allowed</Text>. Photos are used to extract underlying emotional traits and are destroyed immediately. Zero retention.
            </Text>
         </View>
         <View style={styles.cameraFrameContainer}>
           <CameraView ref={cameraRef} style={StyleSheet.absoluteFillObject} facing={facing} animateShutter={false} />
           <View style={styles.cameraFrameBorder} />
           {!isAnalyzing && (
             <TouchableOpacity onPress={toggleCamera} style={{ position: 'absolute', top: 16, right: 16, padding: 8, backgroundColor: 'rgba(0,0,0,0.4)', borderRadius: 20, zIndex: 20 }}>
               <RefreshCcw size={18} color="#fff" />
             </TouchableOpacity>
           )}
           {isAnalyzing && (
             <BlurView intensity={30} tint="dark" style={[StyleSheet.absoluteFillObject, {justifyContent: 'center', alignItems: 'center'}]}>
                <ActivityIndicator size="large" color={THEME.colors.accent} style={{marginBottom: 16}} />
                <Text style={{color: THEME.colors.accent, fontWeight: 'bold', letterSpacing: 2, fontSize: 12}}>ANALYZING CORE TRAITS...</Text>
             </BlurView>
           )}
            {analyzeError && !isAnalyzing && (
             <View style={[StyleSheet.absoluteFillObject, { backgroundColor: 'rgba(69, 10, 10, 0.85)', justifyContent: 'center', alignItems: 'center', padding: 16 }]}>
                <Shield size={32} color="#f87171" style={{marginBottom: 12}} />
                <Text style={{color: '#fff', fontSize: 12, fontWeight: 'bold', textAlign: 'center', marginBottom: 16, lineHeight: 18}}>{analyzeError}</Text>
                <TouchableOpacity onPress={() => setAnalyzeError(null)} style={{ paddingHorizontal: 16, paddingVertical: 8, backgroundColor: '#fff', borderRadius: 20 }}>
                  <Text style={{color: '#7f1d1d', fontSize: 12, fontWeight: 'bold'}}>Try Again</Text>
                </TouchableOpacity>
             </View>
            )}
         </View>
         <View style={{height: 80, marginTop: 48, justifyContent: 'center', alignItems: 'center'}}>
           {!isAnalyzing && (
             <TouchableOpacity onPress={handleCapture} style={styles.captureBtnOuter} activeOpacity={0.7}><View style={styles.captureBtnInner} /></TouchableOpacity>
           )}
         </View>
      </View>
    </Modal>
  );
}

// ==========================================
// MAIN SCREEN EXPORT
// ==========================================
export const ProfileSettingsScreen = () => {
    const { firebaseUser, signOutFirebase } = useFirebaseAuthContext();
    const { 
        profile: userProfile, 
        graphTags, 
        socialLinks, 
        isPremium,
        isCompletenessLoaded, 
        isPersonalInfoComplete,
        openGlobalMendModal
    } = useRegInfoContext();
    
    const navigation = useNavigation();

    const [isCameraOpen, setIsCameraOpen] = useState(false);
    const [isBroadcastOpen, setIsBroadcastOpen] = useState(false);

    const credits = useMemo(() => userProfile?.intro_credits ?? 0, [userProfile]);
    const userLinks = useMemo(() => socialLinks.map(item => ({...item, ...LINK_PLATFORM_THEME[item.platform]})), [socialLinks]);

    const onOpenStore = useCallback(() => navigation.navigate('Store'), [navigation]);
    const onBack = useCallback(() => navigation.goBack(), [navigation]);
    const onLogout = useCallback(() => signOutFirebase(), [signOutFirebase]);
    const onAddAccount = useCallback(() => navigation.navigate('AddAccount'), [navigation]);
    const onOpenPremium = useCallback(() => { if (!isPremium) navigation.navigate('Subscription'); }, [navigation, isPremium]);
    
    const scrollViewRef = useRef(null);
    const targetYRef = useRef(0);

    // 👑 引入 Copilot
    const { start, copilotEvents } = useCopilot();
    const [tourPhase, setTourPhase] = useState(0);
    const hasStartedPhaseRef = useRef(0);

    // 1. 监听清理事件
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

    // 2. 组件加载时检查缓存，触发 Phase 1
    useEffect(() => {
      const checkTour = async () => {
        // 💡 测试阶段可以改一下 key 名字，比如 hasSeenProfileTour_test1
        const hasSeen = await AsyncStorage.getItem('hasSeenProfileTour_v1');
        if (!hasSeen) {
          setTourPhase(1);
          await AsyncStorage.setItem('hasSeenProfileTour_v1', 'true');
        }
      };
      // 等待一点时间，给图谱动画等留出渲染时间
      setTimeout(() => { checkTour(); }, 600);
    }, []);

    // 3. 终极发令枪
    useEffect(() => {
      if (tourPhase === 1 && hasStartedPhaseRef.current !== tourPhase) {
        const exactY = Math.max(0, targetYRef.current - 20);
        scrollViewRef.current?.scrollTo({ y: exactY, animated: true });

        const timer = setTimeout(() => {
          hasStartedPhaseRef.current = tourPhase;
          start(); 
        }, 800);
        return () => clearTimeout(timer);
      }
    }, [tourPhase, start]);


    return (
        <View style={styles.fullScreenOverlay}>
          <SafeAreaView style={styles.headerSafeArea}>
            <View style={styles.headerContainer}>
              <TouchableOpacity onPress={onBack} style={styles.iconBtn}>
                <ArrowLeft size={24} color={THEME.colors.text_secondary} />
              </TouchableOpacity>
              <Text style={[styles.headerTitle, { marginLeft: 12 }]}>Settings</Text>
            </View>
          </SafeAreaView>
      
          <ScrollView
            ref={scrollViewRef}
            style={styles.screenContainer}
            contentContainerStyle={styles.screenContent}
          >
            <View style={styles.profileUserCard}>
              <View style={styles.profileAvatarLarge}>
                <Text style={styles.profileAvatarLetter}>{userProfile?.nickname ? userProfile.nickname.substring(0,1).toUpperCase() : 'Y'}</Text>
              </View>
              <View>
                <View style={{flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4}}>
                  <Text style={styles.profileName}>{userProfile?.nickname || ''}</Text>
                  {isPremium && (
                      <View style={styles.plusBadgeSmall}>
                        <Crown size={10} color="#fff" strokeWidth={3} />
                        <Text style={styles.plusBadgeSmallText}>PLUS</Text>
                      </View>
                  )}
                </View>
                <Text style={styles.profileSince}>Echo Member since 2024</Text>
              </View>
            </View>

            <TouchableOpacity style={styles.broadcastBtn} activeOpacity={0.8} onPress={() => setIsBroadcastOpen(true)}>
              <RadioIcon size={18} color="#fff" />
              <Text style={styles.broadcastBtnText}>Generate Broadcast Persona</Text>
            </TouchableOpacity>

            {!isPremium ? (
              <TouchableOpacity onPress={onOpenPremium} style={styles.premiumBanner} activeOpacity={0.9}>
                <View style={styles.premiumBannerOrb} />
                <View style={{flexDirection: 'row', alignItems: 'flex-start', gap: 16}}>
                  <View style={styles.premiumBannerIcon}><Crown size={24} color={THEME.colors.bg_contrast} /></View>
                  <View style={{flex: 1}}>
                    <Text style={styles.premiumBannerTitle}>Upgrade to Echo Plus</Text>
                    <Text style={styles.premiumBannerDesc}>Unlock deep soul reports, limitless seeks, and custom AI coach scenarios.</Text>
                    <View style={styles.premiumBannerBtn}>
                      <Text style={styles.premiumBannerBtnText}>Explore Benefits</Text>
                      <ArrowRightIcon size={14} color="#fff" />
                    </View>
                  </View>
                </View>
              </TouchableOpacity>
            ) : (
              <View style={styles.activePremiumCard}>
                <View style={{flexDirection: 'row', alignItems: 'center', gap: 12}}>
                  <View style={styles.activePremiumIcon}><Crown size={20} color="#fff" strokeWidth={2} /></View>
                  <View>
                    <Text style={styles.activePremiumTitle}>Echo Plus Active</Text>
                    <Text style={styles.activePremiumSubtitle}>You have unlimited access.</Text>
                  </View>
                </View>
                <TouchableOpacity onPress={() => Alert.alert("Manage Subscription", "Redirecting to App Store...")} style={styles.managePremiumBtn}>
                  <Text style={styles.managePremiumBtnText}>Manage</Text>
                </TouchableOpacity>
              </View>
            )}
      
            <View style={styles.section}>
              <View style={[styles.labelRow, { marginBottom: 16 }]}>
                <UserCircle size={18} color={THEME.colors.accent} />
                <Text style={styles.labelText}>Basic Info</Text>
              </View>
              <View style={styles.settingsList}>
                <View style={styles.settingItem}>
                  <Text style={styles.settingItemTitleText}>Credits Balance</Text>
                  <View style={{flexDirection: 'row', alignItems: 'center', gap: 12}}>
                    <View style={{flexDirection: 'row', alignItems: 'center', gap: 4}}>
                      <Star size={14} color="#fbbf24" fill="#fbbf24" />
                      <Text style={styles.settingItemValueText}>{credits}</Text>
                    </View>
                    <TouchableOpacity onPress={onOpenStore} style={styles.getMoreBtn}>
                      <Plus size={12} color="#fff" strokeWidth={3} />
                      <Text style={styles.getMoreBtnText}>Get More</Text>
                    </TouchableOpacity>
                  </View>
                </View>
                <View style={styles.divider} />
                <View style={styles.settingItem}>
                  <Text style={styles.settingItemTitleText}>Gender</Text>
                  <Text style={styles.settingItemValueText}>{userProfile?.gender?.toUpperCase() || 'Male'}</Text>
                </View>
                <View style={styles.divider} />
                <View style={styles.settingItem}>
                  <Text style={styles.settingItemTitleText}>Date of Birth</Text>
                  <Text style={styles.settingItemValueText}>{userProfile?.dob || '2000.01.01'}</Text>
                </View>
              </View>
            </View>

            {/* 🎯 [4b] Copilot 靶点: Transmission Channels */}
            <CopilotStep 
              active={tourPhase === 1} 
              order={2} 
              name="channels" 
              text="Your linked identities. These are only revealed to others when a mutual resonance is confirmed."
            >
              <WalkthroughableView style={styles.section}>
                  <View style={[styles.labelRow, { marginBottom: 16 }]}>
                      <LinkIcon size={18} color={THEME.colors.accent} />
                      <Text style={styles.labelText}>Transmission Channels</Text>
                  </View>
                  {userLinks.map((link) => {
                      const Icon = link.icon;
                      return (
                          <TouchableOpacity key={link.id} style={styles.accountItemBtn} activeOpacity={0.7} onPress={() => navigation.navigate('AddAccount', { existingLink: link })}>
                              <View style={[styles.accountPlatformIcon, { backgroundColor: link.bg }]}><Icon size={22} color={link.color} /></View>
                              <View style={{flex: 1}}>
                                  <Text style={styles.accountPlatformText}>{link.platform}</Text>
                                  <Text style={styles.accountHandleText}>{link.handle}</Text>
                              </View>
                              <ChevronRight size={20} color={THEME.colors.border} />
                          </TouchableOpacity>
                      )
                  })}
                  <TouchableOpacity onPress={onAddAccount} style={styles.addAccountBtn}>
                      <Plus size={18} color={THEME.colors.text_secondary} />
                      <Text style={styles.addAccountBtnText}>Add New Channel</Text>
                  </TouchableOpacity>
              </WalkthroughableView>
            </CopilotStep>
      
            {/* 🎯 [4a] Copilot 靶点: How Echo Sees You */}
            <CopilotStep 
              active={tourPhase === 1} 
              order={1} 
              name="soulGraph" 
              text="This is your Soul Graph. It evolves automatically as you write journals and make choices in the app."
            >
              <WalkthroughableView
                style={styles.section}
                onLayout={(e) => {
                  targetYRef.current = e.nativeEvent.layout.y;
                }}
              >
                <View style={[styles.flexBetween, { marginBottom: 16 }]}>
                  <View style={styles.labelRow}>
                    <BrainCircuit size={18} color={THEME.colors.accent} />
                    <Text style={styles.labelText}>How Echo Sees You</Text>
                  </View>
                  {isPersonalInfoComplete && (
                      <TouchableOpacity onPress={() => setIsCameraOpen(true)} style={styles.liveScanBtn} activeOpacity={0.8}>
                        <Camera size={12} color="#fff" strokeWidth={2.5} />
                        <Text style={styles.liveScanBtnText}>Live Visual Scan</Text>
                      </TouchableOpacity>
                  )}
                </View>

                {!isCompletenessLoaded ? (
                    <View style={{ paddingVertical: 40, alignItems: 'center' }}>
                      <ActivityIndicator size="small" color={THEME.colors.accent} />
                    </View>
                ) : !isPersonalInfoComplete ? (
                    <Animated.View entering={FadeInDown} style={styles.mendCard}>
                      <Lock size={28} color="#fdba74" />
                      <Text style={styles.mendCardTitle}>Archive Incomplete</Text>
                      <Text style={styles.mendCardDesc}>Echo cannot generate a full reflection of your persona until you provide more fragments.</Text>
                      <TouchableOpacity style={styles.mendCardBtn} onPress={openGlobalMendModal} activeOpacity={0.8}>
                        <Wand2 size={16} color="#fff" />
                        <Text style={styles.mendCardBtnText}>Mend the Archive</Text>
                      </TouchableOpacity>
                    </Animated.View>
                ) : (
                    [ ...(graphTags || [])].map((tag, idx) => (
                      <Animated.View entering={FadeInDown.delay(idx * 100)} key={idx} style={styles.graphItemCard}>
                        <Text style={styles.graphItemText}>{tag.description}</Text>
                      </Animated.View>
                    ))
                )}
              </WalkthroughableView>
            </CopilotStep>
      
            <View style={{ marginTop: 24 }}>
              <TouchableOpacity onPress={onLogout} style={styles.logoutBtn}>
                <LogOut size={18} color={THEME.colors.text_secondary} />
                <Text style={styles.logoutBtnText}>Log Out</Text>
              </TouchableOpacity>
              <Text style={styles.versionText}>v2.0.0 • Graph Architecture</Text>
            </View>
          </ScrollView>

          <CameraModal isOpen={isCameraOpen} onClose={() => setIsCameraOpen(false)} />
          <BroadcastModal isOpen={isBroadcastOpen} onClose={() => setIsBroadcastOpen(false)} uid={firebaseUser.uid} />
        </View>
    )
};