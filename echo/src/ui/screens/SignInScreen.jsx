import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { 
  StyleSheet, Text, View, ScrollView, TextInput, 
  TouchableOpacity, KeyboardAvoidingView, Linking,
  Platform, ActivityIndicator, Alert, Modal
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { 
  MessageSquare, MessageCircle, Users, UserCircle, Send, Lock, Unlock,
  Copy, Zap, Camera, Clock, ArrowLeft, Phone, Mail, Plus,
  CheckCircle, PenTool, Heart, Sun, ArrowRight as ArrowRightIcon, X, Link as LinkIcon, 
  Search, Sparkles, LogOut, Compass, BrainCircuit, Activity, BookOpen, Cpu, Wand2
} from 'lucide-react-native';
import Svg, { Path } from 'react-native-svg';

// --- React Navigation Imports ---
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';

// --- Reanimated & BlurView Imports ---
import Animated, { FadeIn, FadeOut, FadeInDown, FadeOutDown, FadeInRight, FadeOutLeft, Layout, useSharedValue, useAnimatedStyle, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import { BlurView } from 'expo-blur';

import * as WebBrowser from 'expo-web-browser';

import { useFirebaseAuthContext } from '@/wrappers/FirebaseAuthContext';

import { THEME } from '@/constants';

const styles = StyleSheet.create({
  // --- Login Screen Styles ---
  loginContainer: { flex: 1, backgroundColor: THEME.colors.bg_paper, justifyContent: 'center', alignItems: 'center', padding: 24 },
  loginOrb: { position: 'absolute', borderRadius: 150 },
  loginOrbTop: { top: '-10%', left: '-20%', width: 300, height: 300, backgroundColor: THEME.colors.bg_contrast, opacity: 0.25 },
  loginOrbBottom: { bottom: '-10%', right: '-10%', width: 250, height: 250, backgroundColor: THEME.colors.accent, opacity: 0.2 },
  loginOrbCenter: { top: '50%', left: '50%', transform: [{translateX: -125}, {translateY: -125}], width: 250, height: 250, backgroundColor: THEME.colors.bg_contrast, opacity: 0.15 },
  loginContent: { width: '100%', maxWidth: 360, alignItems: 'center', zIndex: 10 },
  loginLogoBox: { width: 80, height: 80, borderRadius: 24, backgroundColor: THEME.colors.bg_card, alignItems: 'center', justifyContent: 'center', marginBottom: 32, borderWidth: 1, borderColor: '#ffedd5', elevation: 8, shadowColor: THEME.colors.bg_contrast, shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.25, shadowRadius: 16 },
  loginTitle: { fontSize: 36, fontWeight: '900', color: THEME.colors.text_primary, marginBottom: 8, letterSpacing: -0.5 },
  loginSubtitle: { fontSize: 16, fontWeight: '500', color: THEME.colors.text_secondary, marginBottom: 40, textAlign: 'center' },
  loginBtnContainer: { width: '100%', flexDirection: 'column' },
  loginInput: { backgroundColor: '#fff', borderWidth: 2, borderColor: THEME.colors.border, borderRadius: 16, padding: 16, fontSize: 16, color: THEME.colors.text_primary, marginBottom: 12, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 4, elevation: 2 },
  loginInputError: { borderColor: '#fca5a5' },
  authToggleContainer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginVertical: 24 },
  authToggleText: { fontSize: 14, fontWeight: '500', color: THEME.colors.text_secondary },
  authToggleLink: { marginLeft: 8, fontSize: 14, fontWeight: 'bold', color: THEME.colors.accent },
  loginDividerContainer: { flexDirection: 'row', alignItems: 'center', width: '100%', marginBottom: 24, opacity: 0.6 },
  loginDividerLine: { flex: 1, height: 1, backgroundColor: THEME.colors.text_secondary, opacity: 0.3 },
  loginDividerText: { fontSize: 12, fontWeight: 'bold', color: THEME.colors.text_secondary, textTransform: 'uppercase', letterSpacing: 1, paddingHorizontal: 16 },
  googleBtn: { width: '100%', height: 56, borderRadius: 28, backgroundColor: THEME.colors.bg_card, borderWidth: 1, borderColor: '#e5e5e5', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12, elevation: 2, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 4 },
  googleBtnText: { color: '#333', fontSize: 16, fontWeight: '600' },
  loginFooterText: { marginTop: 48, fontSize: 12, color: THEME.colors.text_disabled, textAlign: 'center', lineHeight: 20, paddingHorizontal: 16 },

  // --- Journal Screen Specifics ---
  journalInput: { backgroundColor: THEME.colors.bg_card, borderWidth: 2, borderColor: THEME.colors.border, borderRadius: 24, padding: 24, fontSize: 18, color: THEME.colors.text_primary, minHeight: 200, textAlignVertical: 'top', marginBottom: 16 },
  journalInputEditing: { borderColor: THEME.colors.accent },
  primaryBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', height: 56, borderRadius: 28, backgroundColor: THEME.colors.bg_contrast, gap: 8 },
  primaryBtnText: { color: THEME.colors.text_inverse, fontSize: 18, fontWeight: 'bold' },
  magicDraftBtn: { width: 56, height: 56, borderRadius: 28, backgroundColor: THEME.colors.bg_card, borderWidth: 2, borderColor: THEME.colors.border, alignItems: 'center', justifyContent: 'center' },
  cancelBtn: { alignItems: 'center', padding: 8, marginTop: -4 },
  cancelBtnText: { fontSize: 12, fontWeight: 'bold', color: THEME.colors.text_secondary },
  entryCard: { backgroundColor: 'rgba(255,255,255,0.6)', borderRadius: 24, borderWidth: 1, borderColor: THEME.colors.border, padding: 20, marginBottom: 16, position: 'relative', overflow: 'hidden' },
  entryCardEditing: { borderColor: THEME.colors.accent },
  entryIndicator: { position: 'absolute', top: 0, bottom: 0, left: 0, width: 4 },
  entryHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, paddingLeft: 8 },
  entryTime: { fontSize: 10, fontWeight: 'bold', color: THEME.colors.text_secondary, textTransform: 'uppercase', letterSpacing: 1 },
  entryActions: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  editBtn: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff7ed', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 12, gap: 4 },
  editBtnText: { fontSize: 10, fontWeight: 'bold', color: THEME.colors.accent },
  entryText: { fontSize: 14, color: THEME.colors.text_primary, paddingLeft: 8, fontStyle: 'italic', lineHeight: 20 },
});

const GoogleIcon = () => (
    <Svg viewBox="0 0 24 24" width="20" height="20">
      <Path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
      <Path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
      <Path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
      <Path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
    </Svg>
);

export const SignInScreen = ({}) => {
    const { 
      signInWithGoogle,
      createUserWithEmailAndPasswordFirebase,
      signInWithEmailAndPasswordFirebase,
    } = useFirebaseAuthContext();

    const [loadingProvider, setLoadingProvider] = useState(null);
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [isSignUp, setIsSignUp] = useState(false);
  
    const handleSocialLogin = useCallback(async (provider) => {
        setLoadingProvider(provider);
  
        if (provider === 'google') {
            try {
                await signInWithGoogle();
            } catch (error) {
                setLoadingProvider(null);
                Alert.alert('Error', error.message);
            }
        }
        
    }, [signInWithGoogle, setLoadingProvider]);

    const handleSubmit = useCallback(async () => {
      try {
        if (loadingProvider !== null) {
          return;
        }
        setLoadingProvider('email');
        
        if (isSignUp) {
          await createUserWithEmailAndPasswordFirebase(email, password);
        } else {
          await signInWithEmailAndPasswordFirebase(email, password);
        }
      } catch (error) {
        Alert.alert('Error', error.message);
      } finally {
        setLoadingProvider(null);
      }
    }, [email, password, confirmPassword, isSignUp, createUserWithEmailAndPasswordFirebase, 
      signInWithEmailAndPasswordFirebase, setLoadingProvider, loadingProvider]);
  
    const isSubmitDisabled = useMemo(() => (isSignUp
      ? loadingProvider !== null || !email || !password || !confirmPassword || password !== confirmPassword
      : loadingProvider !== null || !email || !password), 
      [email, password, confirmPassword, isSignUp, loadingProvider]);

    const openLegalDocument = async (url) => {
      try {
        await WebBrowser.openBrowserAsync(url, {
          // iOS 专属：让内置浏览器的顶部导航栏颜色契合你的暗黑画风
          controlsColor: '#FFCC99',
          presentationStyle: 'pageSheet' 
        });
      } catch (error) {
        console.error("Browser failed to open:", error);
      }
    };
  
    return (
      <Animated.View entering={FadeIn} exiting={FadeOut} style={styles.loginContainer}>
        <View style={[styles.loginOrb, styles.loginOrbTop]} />
        <View style={[styles.loginOrb, styles.loginOrbBottom]} />
  
        <Animated.View layout={Layout.springify().damping(15)} style={styles.loginContent}>
          <View style={styles.loginLogoBox}>
            <BrainCircuit size={40} color={THEME.colors.accent} strokeWidth={1.5} />
          </View>
          <Text style={styles.loginTitle}>Echo</Text>
          <Text style={styles.loginSubtitle}>
            {isSignUp ? "Join the resonance." : "Discover your true signal in the noise."}
          </Text>
  
          {/* Email Form */}
          <Animated.View layout={Layout.springify().damping(15)} style={styles.loginBtnContainer}>
            <TextInput
              style={styles.loginInput}
              placeholder="Email address"
              placeholderTextColor={THEME.colors.text_disabled}
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
            />
            <TextInput
              style={styles.loginInput}
              placeholder="Password"
              placeholderTextColor={THEME.colors.text_disabled}
              value={password}
              onChangeText={setPassword}
              secureTextEntry
            />
            
            {isSignUp && (
              <Animated.View entering={FadeInDown.duration(300)} exiting={FadeOutDown.duration(300)}>
                <TextInput
                  style={[
                    styles.loginInput,
                    confirmPassword && password !== confirmPassword ? styles.loginInputError : {}
                  ]}
                  placeholder="Confirm Password"
                  placeholderTextColor={THEME.colors.text_disabled}
                  value={confirmPassword}
                  onChangeText={setConfirmPassword}
                  secureTextEntry
                />
              </Animated.View>
            )}
  
            <TouchableOpacity
              onPress={handleSubmit}
              disabled={isSubmitDisabled}
              style={[styles.primaryBtn, { marginTop: 8 }, isSubmitDisabled && styles.disabledBtn]}
              activeOpacity={0.8}
            >
              {loadingProvider === 'email' ? <ActivityIndicator color="#fff" /> : (
                <Text style={[styles.primaryBtnText, isSubmitDisabled && styles.disabledBtnText]}>
                  {isSignUp ? 'Create Account' : 'Log In'}
                </Text>
              )}
            </TouchableOpacity>
          </Animated.View>
  
          {/* Auth Mode Toggle */}
          <View style={styles.authToggleContainer}>
            <Text style={styles.authToggleText}>
              {isSignUp ? "Already have an account?" : "Don't have an account?"}
            </Text>
            <TouchableOpacity onPress={() => { setIsSignUp(!isSignUp); setConfirmPassword(''); }}>
              <Text style={styles.authToggleLink}>
                {isSignUp ? "Log In" : "Sign Up"}
              </Text>
            </TouchableOpacity>
          </View>
  
          {/* Divider */}
          <View style={styles.loginDividerContainer}>
            <View style={styles.loginDividerLine} />
            <Text style={styles.loginDividerText}>Or</Text>
            <View style={styles.loginDividerLine} />
          </View>
  
          {/* Google Button */}
          <TouchableOpacity onPress={() => handleSocialLogin('google')} disabled={loadingProvider !== null} style={styles.googleBtn} activeOpacity={0.8}>
            {loadingProvider === 'google' ? <ActivityIndicator color="#333" /> : <><GoogleIcon /><Text style={styles.googleBtnText}>Continue with Google</Text></>}
          </TouchableOpacity>
          
          <Text style={styles.loginFooterText}>
            By continuing, you agree to Echo's{' '}
            <Text 
              onPress={() => openLegalDocument('https://followecho.com/beta-terms')} 
              style={{ textDecorationLine: 'underline', color: '#FFCC99' }}
            >
              Terms of Service
            </Text>
            {' '}and{' '}
            <Text 
              onPress={() => openLegalDocument('https://followecho.com/beta-privacy-policy')} 
              style={{ textDecorationLine: 'underline', color: '#FFCC99' }}
            >
              Privacy Policy
            </Text>.
          </Text>
        </Animated.View>
      </Animated.View>
    );
};