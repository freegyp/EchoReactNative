import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { 
  StyleSheet, Text, View, ScrollView, TextInput, 
  TouchableOpacity, KeyboardAvoidingView, Dimensions,
  Platform, ActivityIndicator, Alert, Modal, Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { 
    Users, UserCircle, Lock, Unlock, ChevronRight,
    Copy, Zap, Camera, Clock, Phone, Mail, Plus, Crown, ArrowRight as ArrowRightIcon,
    X, Link as LinkIcon, Star, LogOut, BrainCircuit, Wand2, Shield, RefreshCcw,
    QrCode // 👑 引入了二维码 Icon
} from 'lucide-react-native';

import { useNavigation } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';

// 👑 引入 Copilot
import { CopilotStep, walkthroughable, useCopilot } from 'react-native-copilot';

import Animated, { 
  FadeIn, FadeOut, FadeInDown, FadeOutDown, FadeInRight, FadeOutLeft,
} from 'react-native-reanimated';
import { BlurView } from 'expo-blur';
import { CameraView, useCameraPermissions } from 'expo-camera';

import { THEME, LINK_PLATFORM_THEME } from '@/constants';

import { useRegInfoContext } from '@/wrappers/RegInfoContext';
import { useFirebaseAuthContext } from '@/wrappers/FirebaseAuthContext';

const { width, height } = Dimensions.get('window');
const WalkthroughableView = walkthroughable(View);

// ==========================================
// ALL STYLES (Cleaned up)
// ==========================================
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: THEME.colors.bg_paper },
  fullScreenOverlay: { flex: 1, backgroundColor: THEME.colors.bg_paper, position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, zIndex: 100 },
  screenContainer: { flex: 1 },
  screenContent: { padding: 24, paddingBottom: 100 }, 
  section: { marginBottom: 32 },
  flexBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  
  // 👑 Header 修改：增加了两端对齐，以容纳右侧的二维码按钮
  headerSafeArea: { backgroundColor: 'rgba(255,255,255,0.9)', borderBottomWidth: 1, borderBottomColor: THEME.colors.border },
  headerContainer: { height: 64, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 24 },
  headerTitle: { fontSize: 20, fontWeight: 'bold', color: THEME.colors.text_primary },
  iconBtn: { padding: 8, borderRadius: 20, backgroundColor: THEME.colors.bg_card, borderWidth: 1, borderColor: THEME.colors.border },
  
  labelRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  labelText: { fontSize: 12, fontWeight: 'bold', color: THEME.colors.text_secondary, textTransform: 'uppercase', letterSpacing: 1 },
  
  // 👑 Profile Card 调整：适配点击交互
  profileUserCard: { flexDirection: 'row', alignItems: 'center', padding: 24, backgroundColor: THEME.colors.bg_card, borderRadius: 32, borderWidth: 1, borderColor: THEME.colors.border, marginBottom: 32 },
  profileAvatarLarge: { width: 80, height: 80, borderRadius: 40, backgroundColor: THEME.colors.accent_bg, alignItems: 'center', justifyContent: 'center', marginRight: 20 },
  profileAvatarImage: { width: 80, height: 80, borderRadius: 40 },
  profileAvatarLetter: { color: THEME.colors.text_inverse, fontSize: 32, fontWeight: '900' },
  profileName: { fontSize: 24, fontWeight: '900', color: THEME.colors.text_primary },
  profileSince: { fontSize: 14, fontWeight: '500', color: THEME.colors.text_secondary, marginTop: 4 },
  plusBadgeSmall: { flexDirection: 'row', alignItems: 'center', gap: 2, backgroundColor: THEME.colors.accent, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 },
  plusBadgeSmallText: { fontSize: 8, fontWeight: 'bold', color: '#fff', letterSpacing: 1 },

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
// MODALS
// ==========================================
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

    const credits = useMemo(() => userProfile?.intro_credits ?? 0, [userProfile]);
    const userLinks = useMemo(() => socialLinks.map(item => ({...item, ...LINK_PLATFORM_THEME[item.platform]})), [socialLinks]);

    const onOpenStore = useCallback(() => navigation.navigate('Store'), [navigation]);
    const onLogout = useCallback(() => signOutFirebase(), [signOutFirebase]);
    const onAddAccount = useCallback(() => navigation.navigate('AddAccount'), [navigation]);
    const onOpenPremium = useCallback(() => { if (!isPremium) navigation.navigate('Subscription'); }, [navigation, isPremium]);
    
    // 👑 新增的路由跳转
    const onEditProfile = useCallback(() => navigation.navigate('EditProfile'), [navigation]);
    const onOpenQRCode = useCallback(() => navigation.navigate('MyQRCode'), [navigation]);
    
    const scrollViewRef = useRef(null);
    const targetYRef = useRef(0);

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
        const hasSeen = await AsyncStorage.getItem('hasSeenProfileTour_v1');
        if (!hasSeen) {
          setTourPhase(1);
          await AsyncStorage.setItem('hasSeenProfileTour_v1', 'true');
        }
      };
      setTimeout(() => { checkTour(); }, 600);
    }, []);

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
          {/* 👑 Header 改造：加入了右侧的二维码按钮 */}
          <SafeAreaView style={styles.headerSafeArea}>
            <View style={styles.headerContainer}>
              <Text style={styles.headerTitle}>Profile & Settings</Text>
              <TouchableOpacity onPress={onOpenQRCode} style={styles.iconBtn} activeOpacity={0.7}>
                <QrCode size={20} color={THEME.colors.text_primary} />
              </TouchableOpacity>
            </View>
          </SafeAreaView>
      
          <ScrollView
            ref={scrollViewRef}
            style={styles.screenContainer}
            contentContainerStyle={styles.screenContent}
          >
            {/* 👑 Profile Card 改造：使其成为一个可点击的按钮，并带有右箭头 */}
            <TouchableOpacity style={styles.profileUserCard} activeOpacity={0.8} onPress={onEditProfile}>
              <View style={styles.profileAvatarLarge}>
                {userProfile?.avatar_url ? (
                  <Image source={{ uri: userProfile.avatar_url }} style={styles.profileAvatarImage} />
                ) : (
                  <Text style={styles.profileAvatarLetter}>
                    {userProfile?.nickname ? userProfile.nickname.substring(0,1).toUpperCase() : 'Y'}
                  </Text>
                )}
              </View>

              <View style={{ flex: 1 }}>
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
              
              {/* 指示可以点击进入编辑 */}
              <ChevronRight size={24} color={THEME.colors.text_disabled} />
            </TouchableOpacity>

            {/* {!isPremium ? (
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
            )} */}
      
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

            <CopilotStep active={tourPhase === 1} order={1} name="channels" text="Your linked identities. These are only revealed to others when a mutual resonance is confirmed.">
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
      
            {/* <CopilotStep active={tourPhase === 1} order={1} name="soulGraph" text="This is your Soul Graph. It evolves automatically as you write journals and make choices in the app.">
              <WalkthroughableView
                style={styles.section}
                onLayout={(e) => { targetYRef.current = e.nativeEvent.layout.y; }}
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
            </CopilotStep> */}
      
            <View style={{ marginTop: 24 }}>
              <TouchableOpacity onPress={onLogout} style={styles.logoutBtn}>
                <LogOut size={18} color={THEME.colors.text_secondary} />
                <Text style={styles.logoutBtnText}>Log Out</Text>
              </TouchableOpacity>
              <Text style={styles.versionText}>v2.0.0 • Graph Architecture</Text>
            </View>
          </ScrollView>

          <CameraModal isOpen={isCameraOpen} onClose={() => setIsCameraOpen(false)} />
        </View>
    )
};