import React, { useState, useEffect, useRef } from 'react';
import { 
  StyleSheet, View, Text, TouchableOpacity, TextInput, ScrollView, 
  SafeAreaView, StatusBar, Platform, KeyboardAvoidingView, Image 
} from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { 
  MessageCircle, Heart, UserCircle, Plus, Send, ArrowLeft, 
  MoreHorizontal, Lock, ChevronRight, Camera, Coffee, Sun, Calendar
} from 'lucide-react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';

import { THEME } from '@/constants';

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: THEME.colors.bg_paper,
    },
    scrollContent: {
        padding: 24,
        paddingBottom: 100,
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
    },
    inputText: {
        fontSize: 16,
        fontWeight: 'bold',
        color: THEME.colors.text_primary,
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
});

export function ProfileScreen() {
    const insets = useSafeAreaInsets();
    return (
      <View style={[styles.container, { paddingTop: insets.top }]}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>My Profile</Text>
          <Text style={styles.headerSubtitle}>Update your vibe ✨</Text>
        </View>
  
        <ScrollView contentContainerStyle={styles.scrollContent}>
          <View style={styles.avatarSection}>
            <View style={styles.profileAvatarWrapper}>
              <View style={styles.profileAvatar}>
                <UserCircle size={48} color="#fb923c" />
              </View>
              <View style={styles.cameraIconBadge}>
                <Camera size={16} color="#fff" />
              </View>
            </View>
          </View>
  
          <View style={styles.formGroup}>
            <Text style={styles.label}>DISPLAY NAME</Text>
            <View style={styles.inputField}>
              <Text style={styles.inputText}>Yupeng</Text>
            </View>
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
                <Text style={[styles.inputText, { color: THEME.colors.text_disabled }]}>1991-08-18</Text>
              </View>
            </View>
          </View>
  
          <View style={styles.formGroup}>
            <Text style={styles.label}>STATUS</Text>
            <View style={[styles.inputField, { height: 100 }]}>
              <Text style={styles.inputText}>Building empires & drinking coffee. ☕️</Text>
            </View>
          </View>
  
          <Text style={styles.sectionTitle}>Linked Accounts</Text>
          
          <TouchableOpacity style={styles.linkCard}>
            <View style={styles.linkInfo}>
              <View style={styles.linkIcon}>
                <MessageCircle size={20} color={THEME.colors.accent} />
              </View>
              <View>
                <Text style={styles.linkPlatform}>WhatsApp</Text>
                <Text style={styles.linkHandle}>+1 (757) 123-4567</Text>
              </View>
            </View>
            <ChevronRight size={18} color="#d6d3d1" />
          </TouchableOpacity>
  
          <TouchableOpacity style={styles.linkCard}>
            <View style={styles.linkInfo}>
              <View style={styles.linkIcon}>
                <MessageCircle size={20} color={THEME.colors.accent} />
              </View>
              <View>
                <Text style={styles.linkPlatform}>WeChat</Text>
                <Text style={styles.linkHandle}>yupeng_dev</Text>
              </View>
            </View>
            <ChevronRight size={18} color="#d6d3d1" />
          </TouchableOpacity>
        </ScrollView>
      </View>
    );
  }