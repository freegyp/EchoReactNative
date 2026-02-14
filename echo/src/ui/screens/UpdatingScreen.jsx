import React, { useState, useEffect, useRef } from 'react';
import { 
  StyleSheet, View, Text, TouchableOpacity, TextInput, ScrollView, 
  SafeAreaView, StatusBar, Platform, KeyboardAvoidingView, Modal, Dimensions,
  ActivityIndicator, Animated, Easing
} from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { 
  MessageCircle, Heart, UserCircle, Plus, Send, ArrowLeft, ArrowRight,
  MoreHorizontal, Lock, ChevronRight, Camera, Coffee, Sun, Calendar, X, Check,
  Mail, Phone, CheckCircle, MessageSquare, Link, Copy, Globe, Search, Bookmark, 
  Sparkles, LogOut, Loader2, Cloud, ArrowDown
} from 'lucide-react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';

import { THEME } from '@/constants';

const styles = StyleSheet.create({
    loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: THEME.colors.bg_paper },
    updatingContent: { alignItems: 'center', width: '80%' },
    updateIconContainer: { width: 112, height: 112, borderRadius: 56, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: THEME.colors.border, marginBottom: 40, shadowColor: '#000', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.1, shadowRadius: 12, elevation: 6 },
    updateTitle: { fontSize: 24, fontWeight: '900', color: THEME.colors.text_primary, marginBottom: 8 },
    versionPillContainer: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 32 },
    versionBadgeOld: { backgroundColor: '#f5e6e0', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
    versionTextOld: { fontSize: 12, color: '#9c8980', fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace' },
    versionBadgeNew: { backgroundColor: '#ffefe9', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
    versionTextNew: { fontSize: 12, color: THEME.colors.accent, fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace', fontWeight: 'bold' },
    progressBarContainer: { width: '100%', height: 12, backgroundColor: '#f5e6e0', borderRadius: 6, overflow: 'hidden', marginBottom: 16 },
    progressBarFill: { height: '100%', backgroundColor: THEME.colors.accent, borderRadius: 6 },
    updateStatusText: { fontSize: 13, fontWeight: '600', color: THEME.colors.text_secondary },
});

export function UpdatingScreen({ progress }) {
    // const [progress, setProgress] = useState(0);
    const [statusText, setStatusText] = useState("Checking for updates...");
    const arrowAnim = useRef(new Animated.Value(0)).current;
  
    // Arrow Bounce Animation
    useEffect(() => {
      Animated.loop(
        Animated.sequence([
          Animated.timing(arrowAnim, { toValue: 5, duration: 500, useNativeDriver: true }),
          Animated.timing(arrowAnim, { toValue: 0, duration: 500, useNativeDriver: true })
        ])
      ).start();
    }, []);
  
    // Simulate Download Progress
    useEffect(() => {
    //   const interval = setInterval(() => {
    //     setProgress((prev) => {
    //       if (prev >= 100) {
    //         clearInterval(interval);
    //         setTimeout(onFinish, 800);
    //         return 100;
    //       }
    //       return prev + Math.floor(Math.random() * 10) + 1;
    //     });
    //   }, 200);
  
      if (progress > 20 && progress < 50) setStatusText("Downloading fresh pixels...");
      if (progress >= 50 && progress < 80) setStatusText("Polishing the interface...");
      if (progress >= 80) setStatusText("Almost ready...");
    }, [progress]);
  
    return (
      <View style={styles.loadingContainer}>
        <View style={styles.updatingContent}>
          {/* Cloud Icon */}
          <View style={styles.updateIconContainer}>
            <Cloud size={48} color={THEME.colors.bg_contrast} fill={THEME.colors.bg_paper} />
            <Animated.View style={{ position: 'absolute', transform: [{ translateY: arrowAnim }] }}>
              <ArrowDown size={20} color={THEME.colors.text_primary} strokeWidth={3} />
            </Animated.View>
          </View>
  
          <Text style={styles.updateTitle}>New Version Available</Text>
          
          {/* Version Pill */}
          <View style={styles.versionPillContainer}>
            <View style={styles.versionBadgeOld}><Text style={styles.versionTextOld}>v1.0.2</Text></View>
            <ArrowRight size={14} color={THEME.colors.bg_contrast} />
            <View style={styles.versionBadgeNew}><Text style={styles.versionTextNew}>v1.0.3</Text></View>
          </View>
  
          {/* Progress Bar */}
          <View style={styles.progressBarContainer}>
            <View style={[styles.progressBarFill, { width: `${Math.min(progress, 100)}%` }]} />
          </View>
  
          <Text style={styles.updateStatusText}>{statusText}</Text>
        </View>
      </View>
    );
  }