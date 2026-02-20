import React, { useState, useEffect, useRef, useCallback } from 'react';
import { 
  StyleSheet, View, Text, TouchableOpacity, TextInput, ScrollView, 
  SafeAreaView, StatusBar, Platform, KeyboardAvoidingView, Image 
} from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useNavigation } from '@react-navigation/native';
import { 
  MessageCircle, Heart, UserCircle, Plus, Send, ArrowLeft, ArrowRight,
  MoreHorizontal, Lock, ChevronRight, Camera, Coffee, Sun, Calendar, X, Check,
  Mail, Phone, CheckCircle, MessageSquare, Link, Copy, Globe, LogOut, Coins, Crown
} from 'lucide-react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';

import { useRegInfoContext } from '@/wrappers/RegInfoContext';
import { useContactsContext } from '@/wrappers/ContactsContext';
import { THEME } from '@/constants';

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: THEME.colors.bg_paper,
    },
    scrollContent: {
        padding: 24,
        paddingBottom: 100,
        flexDirection: 'column',
        flexGrow: 1,
        justifyContent: 'flex-start',
    },

    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-end',
        paddingHorizontal: 24,
        paddingBottom: 24,
        paddingTop: 12,
    },
    headerTitle: {
        fontSize: 30,
        fontWeight: 'bold',
        color: THEME.colors.text_primary,
    },
    headerSubtitleRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 4,
    },
    headerSubtitle: {
        fontSize: 13,
        color: THEME.colors.text_secondary,
        fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    },
    addButton: {
        width: 48,
        height: 48,
        borderRadius: 16,
        backgroundColor: THEME.colors.bg_contrast,
        alignItems: 'center',
        justifyContent: 'center',
        shadowColor: '#fed7aa',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.5,
        shadowRadius: 8,
        elevation: 4,
    },

    avatarSection: {
        alignItems: 'center',
        marginBottom: 32,
    },
    profileAvatarWrapper: {
        position: 'relative',
    },
    profileAvatar: {
        width: 120,
        height: 120,
        borderRadius: 60,
        backgroundColor: '#ffedd5',
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 4,
        borderColor: '#fff',
    },
    cameraIconBadge: {
        position: 'absolute',
        bottom: 0,
        right: 0,
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: THEME.colors.bg_contrast,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 4,
        borderColor: '#fff',
    },
    formGroup: {
        marginBottom: 24,
    },
    label: {
        fontSize: 12,
        fontWeight: 'bold',
        color: THEME.colors.text_secondary,
        marginBottom: 8,
        marginLeft: 4,
        letterSpacing: 1,
    },
    labelRow: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: 8,
    },
    inputField: {
        backgroundColor: '#fff',
        padding: 16,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: 'transparent',
        textAlignVertical: 'top',
    },
    inputText: {
        fontSize: 16,
        fontWeight: 'bold',
        color: THEME.colors.text_primary,
    },
    sectionHeaderRow: { 
      flexDirection: 'row', 
      justifyContent: 'space-between', 
      alignItems: 'center', 
      marginTop: 24, 
      marginBottom: 16 
    },
    smallAddButton: { 
      width: 40, 
      height: 40, 
      borderRadius: 20, 
      backgroundColor: THEME.colors.bg_contrast, 
      alignItems: 'center', 
      justifyContent: 'center', 
      shadowColor: '#fed7aa', 
      shadowOffset: { width: 0, height: 4 }, 
      shadowOpacity: 0.5, 
      shadowRadius: 8, 
      elevation: 4 
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: THEME.colors.text_primary,
        marginBottom: 16,
        marginTop: 8,
    },
    linkCard: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: '#fff',
        padding: 16,
        borderRadius: 16,
        marginBottom: 12,
        borderWidth: 1,
        borderColor: THEME.colors.border,
    },
    linkInfo: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    linkIcon: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: THEME.colors.bg_warm,
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 12,
    },
    linkPlatform: {
        fontSize: 14,
        fontWeight: 'bold',
        color: THEME.colors.text_primary,
    },
    linkHandle: {
        fontSize: 12,
        color: THEME.colors.text_secondary,
    },
    deleteButton: { 
      padding: 4 
    },
    linksContainer: {
      flexGrow: 1,
      flexDirection: 'column',
    },
    logoutContainer: { 
      marginTop: 40, 
      alignItems: 'center' 
    },
    logoutButton: { 
      width: '100%', 
      height: 56, 
      borderRadius: 28, 
      borderWidth: 2, 
      borderColor: '#f0dcd3', 
      flexDirection: 'row', 
      alignItems: 'center', 
      justifyContent: 'center', 
      gap: 8 
    },
    logoutButtonText: { 
      color: '#9c8980', 
      fontSize: 16, 
      fontWeight: 'bold' 
    },
    versionText: { 
      marginTop: 16, 
      color: '#d6d3d1', 
      fontSize: 12, 
      fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace' 
    },
    buyCreditsContainer: { 
      marginTop: 16
    },
    buyCreditsButton: { 
      flexDirection: 'row', 
      alignItems: 'center', 
      justifyContent: 'center', 
      backgroundColor: '#fff', 
      height: 56, 
      borderRadius: 28, 
      borderWidth: 2, 
      borderColor: THEME.colors.accent, 
      gap: 8 
    },
    buyCreditsText: { 
      color: THEME.colors.accent, 
      fontSize: 16, 
      fontWeight: 'bold' 
    },

    assetCardsRow: { 
      flexDirection: 'row', 
      gap: 16, 
      marginBottom: 40 
    },
    assetCard: { 
      flex: 1, 
      backgroundColor: '#fff', 
      padding: 20, 
      borderRadius: 24, 
      borderWidth: 1, 
      borderColor: THEME.colors.border, 
      alignItems: 'center', 
      justifyContent: 'center', 
      shadowColor: '#000', 
      shadowOffset: { width: 0, height: 2 }, 
      shadowOpacity: 0.03, 
      shadowRadius: 8, 
      elevation: 2 
    },
    assetIconBoxSub: { 
      width: 48, 
      height: 48, 
      borderRadius: 24, 
      backgroundColor: '#f5e6e0', 
      alignItems: 'center', 
      justifyContent: 'center', 
      marginBottom: 12 
    },
    assetIconBoxCred: { 
      width: 48, 
      height: 48, 
      borderRadius: 24, 
      backgroundColor: '#fff0e6', 
      alignItems: 'center', 
      justifyContent: 'center', 
      marginBottom: 12, 
      borderWidth: 1, 
      borderColor: '#ffedd5' 
    },
    assetLabel: { 
      fontSize: 10, 
      fontWeight: 'bold', 
      color: THEME.colors.text_secondary, 
      textTransform: 'uppercase', 
      letterSpacing: 1, 
      marginBottom: 4 
    },
    assetValue: { 
      fontSize: 18, 
      fontWeight: '900', 
      color: THEME.colors.text_primary 
    },
    subscriptionButtonContainer: { 
      marginTop: 16, 
      marginBottom: 16 
    },
    subscriptionButton: { 
      flexDirection: 'row', 
      alignItems: 'center', 
      justifyContent: 'center', 
      backgroundColor: THEME.colors.accent, 
      height: 56, 
      borderRadius: 28, 
      shadowColor: '#fed7aa', 
      shadowOffset: { width: 0, height: 4 }, 
      shadowOpacity: 0.3, 
      shadowRadius: 8, 
      elevation: 4, 
      gap: 8 
    },
    subscriptionButtonText: { 
      color: '#fff', 
      fontSize: 16, 
    },
});

const getPlatformIcon = (id) => {
  switch(id) {
    case 'whatsapp': return { icon: MessageCircle, color: THEME.colors.whatsapp, bg: THEME.colors.whatsapp_bg };
    case 'wechat': return { icon: MessageSquare, color: THEME.colors.wechat, bg: THEME.colors.wechat_bg };
    case 'instagram': return { icon: Camera, color: THEME.colors.instagram, bg: THEME.colors.instagram_bg };
    case 'phone': return { icon: Phone, color: THEME.colors.phone, bg: THEME.colors.phone_bg };
    case 'email': return { icon: Mail, color: THEME.colors.email, bg: THEME.colors.email_bg };
    default: return { icon: Globe, color: THEME.colors.text_primary, bg: THEME.colors.bg_warm };
  }
};

export function ProfileScreen() {
    const insets = useSafeAreaInsets();

    const navigation = useNavigation();

    const { profile, updateProfile, signOutAndClearProfile } = useRegInfoContext();
    const { curUserLinks, removeUserLink } = useContactsContext();

    const [name, setName] = useState("");
    const [bio, setBio] = useState("");

    useEffect(() => {
      if (profile) {
        setName(profile.profile.basic_info.name);
        setBio(profile.profile.basic_info.bio);
      }
    }, [profile, setName, setBio]);

    const bioOnBlur = useCallback(async () => {
      console.log("Should be sending bio: "+ bio);
      await updateProfile({
        basic_info: {
          bio,
        }
      });
    }, [bio]);

    const handleDelete = useCallback(async (i) => {
      await removeUserLink(curUserLinks[i]);
    }, [curUserLinks, removeUserLink]);

    const handleLogout = useCallback(async () => {
      await signOutAndClearProfile();
    }, [signOutAndClearProfile]);

    const goToStore = useCallback(() => {
      navigation.navigate('Store');
    }, [navigation,]);

    const goToSubscription = useCallback(() => {
      navigation.navigate('Subscription');
    }, [navigation,]);

    if (!profile) {
      return (
        <View style={styles.container}>
          <Text>Loading...</Text>
        </View>
      );
    }

    return (
      <View style={[styles.container, { paddingTop: insets.top }]}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>My Profile</Text>
          <Text style={styles.headerSubtitle}>Update your vibe ✨</Text>
        </View>
  
        <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={{ flex: 1 }}>
          <ScrollView contentContainerStyle={styles.scrollContent}>
            {/* <View style={styles.avatarSection}>
              <View style={styles.profileAvatarWrapper}>
                <View style={styles.profileAvatar}>
                  <UserCircle size={48} color="#fb923c" />
                </View>
                <View style={styles.cameraIconBadge}>
                  <Camera size={16} color="#fff" />
                </View>
              </View>
            </View> */}

            <View style={styles.assetCardsRow}>
              {/* Subscription Status */}
              <View style={styles.assetCard}>
                <View style={styles.assetIconBoxSub}>
                  <Crown size={24} color="#9c8980" />
                </View>
                <Text style={styles.assetLabel}>CURRENT PLAN</Text>
                <Text style={styles.assetValue}>{`${profile?.attributes?.subscription_tier ?? ""}`.toUpperCase()}</Text>
              </View>

              {/* Credits Balance */}
              <View style={styles.assetCard}>
                <View style={styles.assetIconBoxCred}>
                  <Coins size={24} color={THEME.colors.accent} />
                </View>
                <Text style={styles.assetLabel}>BALANCE</Text>
                <Text style={styles.assetValue}>{`${profile?.attributes?.intro_credits ?? 0} Credits`}</Text>
              </View>
            </View>
    
            <View style={styles.formGroup}>
              <Text style={styles.label}>DISPLAY NAME</Text>
              <TextInput style={{...styles.inputField, ...styles.inputText}}>{name}</TextInput>
            </View>

            <View style={styles.formGroup}>
              <View style={styles.labelRow}>
                <Text style={[styles.label, { marginBottom: 0, marginRight: 6 }]}>DATE OF BIRTH</Text>
                {/* 锁图标，提示不可修改 */}
                <Lock size={12} color={THEME.colors.text_secondary} />
              </View>
              {/* 使用 bg_disabled 背景色和 text_disabled 文字色 */}
              <View style={[styles.inputField, { backgroundColor: THEME.colors.bg_disabled }]}>
                <View style={{flexDirection: 'row', alignItems: 'center'}}>
                  <Calendar size={16} color={THEME.colors.text_disabled} style={{marginRight: 10}}/>
                  <Text style={[styles.inputText, { color: THEME.colors.text_disabled }]}>{profile.profile.basic_info.dob}</Text>
                </View>
              </View>
            </View>
    
            <View style={styles.formGroup}>
              <Text style={styles.label}>BIO</Text>
              <TextInput 
                style={[styles.inputField, { height: 100 }, styles.inputText]}
                multiline={true}
                onChangeText={setBio}
                onBlur={bioOnBlur}
              >
                {bio}
              </TextInput>
            </View>
    
            <View style={styles.sectionHeaderRow}>
              <Text style={styles.sectionTitle}>Linked Accounts</Text>
              <TouchableOpacity 
                style={styles.smallAddButton}
                onPress={() => navigation.navigate('AddAccount')}
              >
                <Plus size={20} color="#fff" />
              </TouchableOpacity>
            </View>

            <View style={styles.linksContainer}>
              {
                curUserLinks.map((link, i) => {
                  const { icon: Icon, color, bg } = getPlatformIcon(link.iconId);

                  return (
                    <View key={link.id} style={styles.linkCard}>
                      <View style={styles.linkInfo}>
                        <View style={[styles.linkIcon, { backgroundColor: bg }]}>
                          {/* <MessageCircle size={20} color={THEME.colors.accent} /> */}
                          <Icon size={20} color={color} />
                        </View>
                        <View>
                          <Text style={styles.linkPlatform}>{link.platform}</Text>
                          <Text style={styles.linkHandle}>{link.handle}</Text>
                        </View>
                      </View>
                      <TouchableOpacity onPress={() => handleDelete(i)} style={styles.deleteButton}>
                        <X size={18} color="#d6d3d1" />
                      </TouchableOpacity>
                    </View>
                  );
                })
              }
            </View>

            <View style={styles.buyCreditsContainer}>
              <TouchableOpacity onPress={goToStore} style={styles.buyCreditsButton} activeOpacity={0.8}>
                <Coins size={20} color={THEME.colors.accent} />
                <Text style={styles.buyCreditsText}>Buy Credits</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.subscriptionButtonContainer}>
              <TouchableOpacity onPress={goToSubscription} style={styles.subscriptionButton} activeOpacity={0.8}>
                <Crown size={20} color="#fff" />
                <Text style={styles.subscriptionButtonText}>Upgrade to Pro</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.formGroup}>
              <TouchableOpacity 
                onPress={handleLogout}
                style={styles.logoutButton}
              >
                <LogOut size={18} color="#9c8980" />
                <Text style={styles.logoutButtonText}>Log Out</Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </View>
    );
  }