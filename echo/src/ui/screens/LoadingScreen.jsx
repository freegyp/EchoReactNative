import React, { useState, useEffect, useRef, useCallback, } from 'react';
import { 
    StyleSheet, View, Text, TouchableOpacity, TextInput, ScrollView, 
    StatusBar, Platform, KeyboardAvoidingView, Modal, Dimensions,
    ActivityIndicator, Animated, Easing
  } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { 
    MessageCircle, Heart, UserCircle, Plus, Send, ArrowLeft, ArrowRight,
    MoreHorizontal, Lock, ChevronRight, Camera, Coffee, Sun, Calendar, X, Check,
    Mail, Phone, CheckCircle, MessageSquare, Link, Copy, Globe, Search, Bookmark, Sparkles, LogOut, Loader2
  } from 'lucide-react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';

import { THEME } from '@/constants';

const styles = StyleSheet.create({
    loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: THEME.colors.bg_paper },
    loadingContent: { alignItems: 'center' },
    loadingLogoContainer: { width: 96, height: 96, borderRadius: 48, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: THEME.colors.border, marginBottom: 24, shadowColor: '#fed7aa', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.2, shadowRadius: 16, elevation: 8, position: 'relative' },
    loadingLogoGlow: { position: 'absolute', top: -10, left: -10, right: -10, bottom: -10, borderRadius: 60, backgroundColor: '#ff9f89', opacity: 0.1 },
    loadingLogoCircle: { alignItems: 'center', justifyContent: 'center' },
    loadingTitle: { fontSize: 32, fontWeight: '900', color: THEME.colors.text_primary, marginBottom: 12, letterSpacing: -0.5 },
    loadingPill: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: 'rgba(255,255,255,0.6)', paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, borderWidth: 1, borderColor: 'rgba(255,255,255,0.8)' },
    loadingPillText: { fontSize: 13, fontWeight: 'bold', color: THEME.colors.text_secondary },
});

export function LoadingScreen() {
    const spinValue = useRef(new Animated.Value(0)).current;
    const loaderSpinValue = useRef(new Animated.Value(0)).current;
  
    useEffect(() => {
      // Sun Spin Animation (Slow)
      Animated.loop(
        Animated.timing(spinValue, {
          toValue: 1,
          duration: 8000,
          easing: Easing.linear,
          useNativeDriver: true,
        })
      ).start();
  
      // Loader Spin Animation (Fast)
      Animated.loop(
        Animated.timing(loaderSpinValue, {
          toValue: 1,
          duration: 1000,
          easing: Easing.linear,
          useNativeDriver: true,
        })
      ).start();
    }, []);
  
    const spin = spinValue.interpolate({
      inputRange: [0, 1],
      outputRange: ['0deg', '360deg']
    });
  
    const loaderSpin = loaderSpinValue.interpolate({
      inputRange: [0, 1],
      outputRange: ['0deg', '360deg']
    });
  
    return (
      <View style={styles.loadingContainer}>
        <View style={styles.loadingContent}>
          {/* Animated Logo Container */}
          <View style={styles.loadingLogoContainer}>
            <View style={styles.loadingLogoGlow} />
            <Animated.View style={[styles.loadingLogoCircle, { transform: [{ rotate: spin }] }]}>
               <Sun size={48} color={THEME.colors.accent} />
            </Animated.View>
          </View>
  
          {/* Text Content */}
          <Text style={styles.loadingTitle}>Apricot</Text>
          
          <View style={styles.loadingPill}>
            <Animated.View style={{ transform: [{ rotate: loaderSpin }] }}>
              <Loader2 size={16} color={THEME.colors.accent} />
            </Animated.View>
            <Text style={styles.loadingPillText}>Verifying vibes...</Text>
          </View>
        </View>
      </View>
    );
  }