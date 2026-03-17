import React, { useState, useEffect, useRef, useCallback, } from 'react';
import { 
    StyleSheet, View, Text, TouchableOpacity, TextInput, ScrollView, 
    StatusBar, Platform, KeyboardAvoidingView, Modal, Dimensions,
    ActivityIndicator, Easing, Alert,
  } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { 
    MessageSquare, Users, UserCircle, Send, Lock, Unlock,
    Copy, Zap, Camera, Clock, ArrowLeft, Phone, Mail, 
    CheckCircle, PenTool, Heart, Sun, ArrowRight, X, Link as LinkIcon, 
    Search, Sparkles, LogOut, Compass, BrainCircuit, Activity, BookOpen, Cpu, Wand2
} from 'lucide-react-native';
import Svg, { Path } from 'react-native-svg';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';

import { useFirebaseAuthContext } from '@/wrappers/FirebaseAuthContext';

import { THEME } from '@/constants';

const styles = StyleSheet.create({
  // --- Login Screen Specific Styles ---
  loginContainer: { flex: 1, backgroundColor: THEME.colors.bg_paper, justifyContent: 'center', alignItems: 'center', padding: 24 },
  loginOrb: { position: 'absolute', borderRadius: 150 },
  loginOrbTop: { top: '-10%', left: '-20%', width: 300, height: 300, backgroundColor: '#ff9f89', opacity: 0.25 },
  loginOrbBottom: { bottom: '-10%', right: '-10%', width: 250, height: 250, backgroundColor: '#ff7e67', opacity: 0.2 },
  loginContent: { width: '100%', maxWidth: 360, alignItems: 'center', zIndex: 10 },
  loginLogoBox: { width: 80, height: 80, borderRadius: 24, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', marginBottom: 32, borderWidth: 1, borderColor: '#ffedd5', elevation: 8, shadowColor: '#ff9f89', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.2, shadowRadius: 12 },
  loginTitle: { fontSize: 36, fontWeight: '900', color: THEME.colors.text_primary, marginBottom: 8, letterSpacing: -0.5 },
  loginSubtitle: { fontSize: 16, fontWeight: '500', color: THEME.colors.text_secondary, marginBottom: 48, textAlign: 'center' },
  loginBtnContainer: { width: '100%', gap: 16 },
  appleBtn: { width: '100%', height: 56, borderRadius: 28, backgroundColor: '#1A1A1A', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12 },
  appleBtnText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  googleBtn: { width: '100%', height: 56, borderRadius: 28, backgroundColor: '#fff', borderWidth: 1, borderColor: '#e5e5e5', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12, elevation: 2, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 3 },
  googleBtnText: { color: '#333', fontSize: 16, fontWeight: '600' },
  loginFooterText: { marginTop: 48, fontSize: 12, color: '#a8a29e', textAlign: 'center', lineHeight: 20, paddingHorizontal: 16 },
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
    const { signInWithGoogle } = useFirebaseAuthContext();

    const [loadingProvider, setLoadingProvider] = useState(null);
  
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
  
    return (
      <Animated.View 
        entering={FadeIn} 
        exiting={FadeOut}
        style={styles.loginContainer}
      >
        {/* Decorative background orbs */}
        <View style={[styles.loginOrb, styles.loginOrbTop]} />
        <View style={[styles.loginOrb, styles.loginOrbBottom]} />
  
        <View style={styles.loginContent}>
          {/* Brand Header */}
          <View style={styles.loginLogoBox}>
            <BrainCircuit size={40} color={THEME.colors.accent} strokeWidth={1.5} />
          </View>
          
          <Text style={styles.loginTitle}>Echo</Text>
          <Text style={styles.loginSubtitle}>
            Discover your true signal in the noise.
          </Text>
  
          {/* Social Login Buttons */}
          <View style={styles.loginBtnContainer}>
            {/* <TouchableOpacity 
              onPress={() => handleSocialLogin('apple')}
              disabled={loadingProvider !== null}
              style={styles.appleBtn}
              activeOpacity={0.8}
            >
              {loadingProvider === 'apple' ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <>
                  <AppleIcon />
                  <Text style={styles.appleBtnText}>Continue with Apple</Text>
                </>
              )}
            </TouchableOpacity> */}
  
            <TouchableOpacity 
              onPress={() => handleSocialLogin('google')}
              disabled={loadingProvider !== null}
              style={styles.googleBtn}
              activeOpacity={0.8}
            >
              {loadingProvider === 'google' ? (
                <ActivityIndicator color="#333" />
              ) : (
                <>
                  <GoogleIcon />
                  <Text style={styles.googleBtnText}>Continue with Google</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
          
          <Text style={styles.loginFooterText}>
            By continuing, you agree to Echo's <Text onPress={() => Alert.alert("Terms of Service", "You have pressed the Terms of Service link.")} style={{textDecorationLine: 'underline'}}>Terms of Service</Text> and <Text onPress={() => Alert.alert("Privacy Policy", "You have pressed the Privacy Policy link.")} style={{textDecorationLine: 'underline'}}>Privacy Policy</Text>.
          </Text>
        </View>
      </Animated.View>
    );
};