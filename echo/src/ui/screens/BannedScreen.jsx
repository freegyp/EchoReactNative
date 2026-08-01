import React, { useState, useEffect, useCallback, useMemo, } from 'react';
import { 
  View, 
  Text, 
  TouchableOpacity, 
  StyleSheet, 
  Dimensions,
  Alert
} from 'react-native';
import { Ban, AlertOctagon, LogOut } from 'lucide-react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';

import { useRegInfoContext } from '@/wrappers/RegInfoContext';
import { useFirebaseAuthContext } from '@/wrappers/FirebaseAuthContext';

const { width } = Dimensions.get('window');

export function BannedScreen() {
  const { profile } = useRegInfoContext();
  const { signOutFirebase } = useFirebaseAuthContext();

  const reason = useMemo(() => {
    return profile?.ban_reason || 'Unspecified violation.';
  }, [profile,]);

  const onLogout = useCallback(() => {
    signOutFirebase();
  }, [signOutFirebase,]);

  const handleContactSupport = useCallback(() => {
    Alert.alert("Contact Support", "Redirecting to support portal...");
  }, []);

  return (
    <View style={styles.container}>
      {/* 背景氛围色块 (替代 Web 的 blur blob) */}
      <View style={styles.bgBlobTop} />
      <View style={styles.bgBlobBottom} />

      <Animated.View 
        entering={FadeIn.duration(600)} 
        style={styles.contentContainer}
      >
        {/* 顶部图标 */}
        <Animated.View entering={FadeInDown.delay(200).springify()} style={styles.iconWrapper}>
          <Ban size={48} color="#ef4444" strokeWidth={1.5} />
        </Animated.View>
        
        {/* 标题与副标题 */}
        <Animated.Text entering={FadeInDown.delay(300).springify()} style={styles.title}>
          Account Suspended
        </Animated.Text>
        <Animated.Text entering={FadeInDown.delay(400).springify()} style={styles.subtitle}>
          Your access to the Echo network has been revoked due to a violation of our core sanctuary principles.
        </Animated.Text>

        {/* 封禁原因卡片 */}
        <Animated.View entering={FadeInDown.delay(500).springify()} style={styles.reasonCard}>
          <View style={styles.reasonHeader}>
            <AlertOctagon size={16} color="#ef4444" />
            <Text style={styles.reasonLabel}>Reason for Ban</Text>
          </View>
          <Text style={styles.reasonText}>
            "{reason || 'Unspecified violation.'}"
          </Text>
        </Animated.View>

        {/* 按钮组 */}
        <Animated.View entering={FadeInDown.delay(600).springify()} style={styles.buttonGroup}>
          <TouchableOpacity 
            style={styles.primaryButton} 
            activeOpacity={0.8}
            onPress={handleContactSupport}
          >
            <Text style={styles.primaryButtonText}>Contact Support</Text>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={styles.secondaryButton} 
            activeOpacity={0.8}
            onPress={onLogout}
          >
            <LogOut size={18} color="#9c8980" />
            <Text style={styles.secondaryButtonText}>Back to Start</Text>
          </TouchableOpacity>
        </Animated.View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff5f5',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  // --- 背景装饰块 ---
  bgBlobTop: {
    position: 'absolute',
    top: '-10%',
    left: '-20%',
    width: 300,
    height: 300,
    borderRadius: 150,
    backgroundColor: '#fca5a5',
    opacity: 0.2,
  },
  bgBlobBottom: {
    position: 'absolute',
    bottom: '-10%',
    right: '-10%',
    width: 250,
    height: 250,
    borderRadius: 125,
    backgroundColor: '#f43f5e',
    opacity: 0.1,
  },
  // --- 内容布局 ---
  contentContainer: {
    width: '100%',
    maxWidth: 400,
    paddingHorizontal: 32,
    alignItems: 'center',
    zIndex: 10,
  },
  iconWrapper: {
    width: 96,
    height: 96,
    borderRadius: 32,
    backgroundColor: '#fef2f2',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#fee2e2',
    transform: [{ rotate: '3deg' }],
    marginBottom: 32,
    shadowColor: '#fca5a5',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 8,
  },
  title: {
    fontSize: 28,
    fontWeight: '900',
    color: '#5c4033',
    marginBottom: 12,
    letterSpacing: -0.5,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 15,
    fontWeight: '500',
    color: '#9c8980',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 32,
    paddingHorizontal: 8,
  },
  reasonCard: {
    width: '100%',
    backgroundColor: '#ffffff',
    padding: 24,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: '#fee2e2',
    marginBottom: 40,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 8,
    elevation: 2,
  },
  reasonHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  reasonLabel: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#ef4444',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  reasonText: {
    fontSize: 14,
    color: '#5c4033',
    fontStyle: 'italic',
    lineHeight: 22,
    fontWeight: '500',
  },
  buttonGroup: {
    width: '100%',
    gap: 16,
  },
  primaryButton: {
    width: '100%',
    height: 56,
    borderRadius: 28,
    backgroundColor: '#fef2f2',
    borderWidth: 1,
    borderColor: '#fecaca',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  primaryButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#dc2626',
  },
  secondaryButton: {
    width: '100%',
    height: 56,
    borderRadius: 28,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e5e5e5',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  secondaryButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#9c8980',
  },
});
