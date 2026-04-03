import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { 
  StyleSheet, Text, View, ScrollView, TextInput, 
  TouchableOpacity, KeyboardAvoidingView, 
  Platform, ActivityIndicator, Alert, Modal
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { 
    MessageSquare, MessageCircle, Users, UserCircle, Send, Lock, Unlock,
    Copy, Zap, Camera, Clock, ArrowLeft, Phone, Mail, Plus, Crown, ArrowRight as ArrowRightIcon,
    CheckCircle, PenTool, Heart, Sun, ArrowRight, X, Link as LinkIcon, Star,
    Search, Sparkles, LogOut, Compass, BrainCircuit, Activity, BookOpen, Cpu, Wand2
} from 'lucide-react-native';
import Svg, { Path } from 'react-native-svg';

// --- React Navigation Imports ---
import { useNavigation } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';

// --- Reanimated & BlurView Imports ---
import Animated, { FadeIn, FadeOut, FadeInDown, FadeOutDown, FadeInRight, FadeOutLeft, Layout } from 'react-native-reanimated';
import { BlurView } from 'expo-blur';

import { THEME, LINK_PLATFORM_THEME } from '@/constants';

import { useRegInfoContext } from '@/wrappers/RegInfoContext';
import { useFirebaseAuthContext } from '@/wrappers/FirebaseAuthContext';

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: THEME.colors.bg_paper },
    fullScreenOverlay: { flex: 1, backgroundColor: THEME.colors.bg_paper, position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, zIndex: 100 },
    screenContainer: { flex: 1 },
    screenContent: { padding: 24, paddingBottom: 100 }, 
    section: { marginBottom: 32 },
    flexBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    
    // Header
    headerSafeArea: { backgroundColor: 'rgba(255,255,255,0.9)', borderBottomWidth: 1, borderBottomColor: THEME.colors.border },
    headerContainer: { height: 64, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 24 },
    headerTitle: { fontSize: 20, fontWeight: 'bold', color: THEME.colors.text_primary },
    headerProfileBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: THEME.colors.bg_card, borderWidth: 1, borderColor: THEME.colors.border, alignItems: 'center', justifyContent: 'center' },
    iconBtn: { padding: 8, borderRadius: 20 },

    // Shared Typography & Layout
    labelRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
    labelText: { fontSize: 12, fontWeight: 'bold', color: THEME.colors.text_secondary, textTransform: 'uppercase', letterSpacing: 1 },
    dateText: { fontSize: 10, color: THEME.colors.text_secondary, fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace' },
    monoText: { fontSize: 12, fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace', color: THEME.colors.text_secondary },

    // --- Profile Screen Styles ---
    profileUserCard: { flexDirection: 'row', alignItems: 'center', padding: 24, backgroundColor: THEME.colors.bg_card, borderRadius: 32, borderWidth: 1, borderColor: THEME.colors.border, marginBottom: 32 },
    profileAvatarLarge: { width: 80, height: 80, borderRadius: 40, backgroundColor: THEME.colors.accent_bg, alignItems: 'center', justifyContent: 'center', marginRight: 20 },
    profileAvatarLetter: { color: THEME.colors.text_inverse, fontSize: 32, fontWeight: '900' },
    profileName: { fontSize: 24, fontWeight: '900', color: THEME.colors.text_primary },
    profileSince: { fontSize: 14, fontWeight: '500', color: THEME.colors.text_secondary, marginTop: 4 },
    plusBadgeSmall: { flexDirection: 'row', alignItems: 'center', gap: 2, backgroundColor: THEME.colors.accent, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 },
    plusBadgeSmallText: { fontSize: 8, fontWeight: 'bold', color: '#fff', letterSpacing: 1 },

    // Premium Upgrade Banner
    premiumBanner: { backgroundColor: '#1c1917', borderRadius: 32, padding: 24, overflow: 'hidden', marginBottom: 32, shadowColor: '#1c1917', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.2, shadowRadius: 16, elevation: 6 },
    premiumBannerOrb: { position: 'absolute', top: '-20%', right: '-10%', width: 150, height: 150, backgroundColor: THEME.colors.bg_contrast, borderRadius: 75, opacity: 0.2 },
    premiumBannerIcon: { width: 48, height: 48, borderRadius: 24, backgroundColor: 'rgba(255,255,255,0.1)', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)' },
    premiumBannerTitle: { fontSize: 20, fontWeight: '900', color: '#fff', marginBottom: 4 },
    premiumBannerDesc: { fontSize: 14, color: '#d6d3d1', lineHeight: 20, marginBottom: 16 },
    premiumBannerBtn: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: THEME.colors.bg_contrast, paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20 },
    premiumBannerBtnText: { fontSize: 12, fontWeight: 'bold', color: '#fff', textTransform: 'uppercase', letterSpacing: 1 },
    
    // Premium Active Status
    activePremiumCard: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#fff7ed', borderWidth: 1, borderColor: '#ffedd5', borderRadius: 32, padding: 24, marginBottom: 32 },
    activePremiumIcon: { width: 40, height: 40, borderRadius: 20, backgroundColor: THEME.colors.accent, alignItems: 'center', justifyContent: 'center', shadowColor: THEME.colors.accent, shadowOffset: {width: 0, height: 4}, shadowOpacity: 0.3, shadowRadius: 8 },
    activePremiumTitle: { fontSize: 16, fontWeight: '900', color: THEME.colors.text_primary },
    activePremiumSubtitle: { fontSize: 12, fontWeight: '500', color: THEME.colors.text_secondary, marginTop: 2 },
    managePremiumBtn: { backgroundColor: '#fff', paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, borderWidth: 1, borderColor: '#fecdd3' },
    managePremiumBtnText: { fontSize: 12, fontWeight: 'bold', color: '#f43f5e' },
    
    // Get More Credits Btn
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

    // Connected Accounts list inside Profile
    accountItemBtn: { flexDirection: 'row', alignItems: 'center', padding: 16, borderRadius: 24, borderWidth: 1, borderColor: THEME.colors.border, backgroundColor: '#fff', marginBottom: 12 },
    accountPlatformIcon: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', marginRight: 16 },
    accountPlatformText: { fontSize: 16, fontWeight: 'bold', color: THEME.colors.text_primary },
    accountHandleText: { fontSize: 12, color: THEME.colors.text_secondary },
    addAccountBtn: { width: '100%', padding: 16, borderRadius: 16, borderWidth: 2, borderStyle: 'dashed', borderColor: THEME.colors.border, alignItems: 'center', marginTop: 4, flexDirection: 'row', justifyContent: 'center', gap: 8 },
    addAccountBtnText: { fontSize: 14, fontWeight: 'bold', color: THEME.colors.text_secondary },
});

const MOCK_USER_GRAPH = [
    "You are deeply attracted to quiet focus and ambition.",
    "You often struggle with imposter syndrome in social settings.",
    "You require a partner who enjoys outdoor activities like cycling."
];

export const ProfileSettingsScreen = () => {
    const { signOutFirebase } = useFirebaseAuthContext();
    const { profile: userProfile, graphTags, socialLinks, isPremium } = useRegInfoContext();
    const navigation = useNavigation();

    const credits = useMemo(() => {
      return userProfile?.intro_credits ?? 0;
    }, [userProfile,]);

    const userLinks = useMemo(() => {
        // return [
        //     { id: 'init1', platform: 'WhatsApp', handle: '+1 (555) 000-0000', icon: MessageSquare, color: THEME.colors.whatsapp, bg: THEME.colors.whatsapp_bg }
        // ];
        return socialLinks.map((item) => ({
          ...item, ...LINK_PLATFORM_THEME[item.platform]
        }));
    }, [socialLinks,]);

    const onOpenStore = useCallback(() => {
      navigation.navigate('Store');
    }, [navigation]);

    const onBack = useCallback(() => {
        navigation.goBack();
    }, [navigation]);

    const onLogout = useCallback(() => {
      signOutFirebase();
    }, [signOutFirebase,]);

    const onAddAccount = useCallback(() => {
        navigation.navigate('AddAccount');
    }, [navigation]);

    const onOpenPremium = useCallback(() => {
      if (!isPremium) {
        navigation.navigate('Subscription');
      }
    }, [navigation, isPremium]);
    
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
      
          <ScrollView style={styles.screenContainer} contentContainerStyle={styles.screenContent}>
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

            {!isPremium ? (
              <TouchableOpacity onPress={onOpenPremium} style={styles.premiumBanner} activeOpacity={0.9}>
                <View style={styles.premiumBannerOrb} />
                <View style={{flexDirection: 'row', alignItems: 'flex-start', gap: 16}}>
                  <View style={styles.premiumBannerIcon}>
                    <Crown size={24} color={THEME.colors.bg_contrast} />
                  </View>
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
                  <View style={styles.activePremiumIcon}>
                    <Crown size={20} color="#fff" strokeWidth={2} />
                  </View>
                  <View>
                    <Text style={styles.activePremiumTitle}>Echo Plus Active</Text>
                    <Text style={styles.activePremiumSubtitle}>You have unlimited access.</Text>
                  </View>
                </View>
                <TouchableOpacity onPress={() => Alert.alert("Manage Subscription", "Redirecting to App Store Subscriptions...")} style={styles.managePremiumBtn}>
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

            <View style={styles.section}>
                <View style={[styles.labelRow, { marginBottom: 16 }]}>
                    <LinkIcon size={18} color={THEME.colors.accent} />
                    <Text style={styles.labelText}>Connected Accounts</Text>
                </View>
                
                {
                    userLinks.map((link) => {
                        const Icon = link.icon;
                        return (
                            <View key={link.id} style={styles.accountItemBtn}>
                                <View style={[styles.accountPlatformIcon, { backgroundColor: link.bg }]}>
                                    <Icon size={22} color={link.color} />
                                </View>
                                <View style={{flex: 1}}>
                                    <Text style={styles.accountPlatformText}>{link.platform}</Text>
                                    <Text style={styles.accountHandleText}>{link.handle}</Text>
                                </View>
                            </View>
                        )
                    })
                }

                <TouchableOpacity onPress={onAddAccount} style={styles.addAccountBtn}>
                    <Plus size={18} color={THEME.colors.text_secondary} />
                    <Text style={styles.addAccountBtnText}>Add New Account</Text>
                </TouchableOpacity>
            </View>
      
            <View style={styles.section}>
              <View style={[styles.labelRow, { marginBottom: 16 }]}>
                <BrainCircuit size={18} color={THEME.colors.accent} />
                <Text style={styles.labelText}>How Echo Sees You</Text>
              </View>
              {[ ...(graphTags || [])].map((tag, idx) => (
                <View key={idx} style={styles.graphItemCard}>
                  <Text style={styles.graphItemText}>{tag.description}</Text>
                </View>
              ))}
            </View>
      
            <View style={{ marginTop: 24 }}>
              <TouchableOpacity onPress={onLogout} style={styles.logoutBtn}>
                <LogOut size={18} color={THEME.colors.text_secondary} />
                <Text style={styles.logoutBtnText}>Log Out</Text>
              </TouchableOpacity>
              <Text style={styles.versionText}>v2.0.0 • Graph Architecture</Text>
            </View>
          </ScrollView>
        </View>
    )
};