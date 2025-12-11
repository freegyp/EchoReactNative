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
  MoreHorizontal, Lock, ChevronRight, Camera, Coffee, Sun 
} from 'lucide-react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';

import { THEME } from '@/constants';

const MOCK_CONTACTS = [
    { id: 1, name: "Candidate_E ✨", role: "Biology · Research", status: "connected", color: "#10b981", bg: "#ecfdf5" },
    { id: 2, name: "Aaron (Roomie)", role: "Law · Year 2", status: "connected", color: "#3b82f6", bg: "#eff6ff" },
    { id: 3, name: "Crush ???", role: "Athletics", status: "pending", color: "#fb7185", bg: "#fff1f2" }
];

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

    contactCard: {
        backgroundColor: '#fff',
        borderRadius: 24,
        padding: 20,
        marginBottom: 16,
        borderWidth: 1,
        borderColor: THEME.colors.border,
    },
    contactHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 16,
    },
    contactInfo: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    avatarLarge: {
        width: 56,
        height: 56,
        borderRadius: 28,
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 16,
    },
    avatarText: {
        fontSize: 20,
        fontWeight: 'bold',
    },
    contactName: {
        fontSize: 18,
        fontWeight: 'bold',
        color: THEME.colors.text_primary,
    },
    contactRole: {
        fontSize: 12,
        color: THEME.colors.text_secondary,
        marginTop: 2,
    },
    actionButton: {
        backgroundColor: THEME.colors.bg_contrast,
        paddingVertical: 12,
        borderRadius: 12,
        alignItems: 'center',
    },
    actionButtonText: {
        color: '#fff',
        fontWeight: 'bold',
        fontSize: 14,
    },
    pendingButton: {
        backgroundColor: '#f5f5f4',
        paddingVertical: 12,
        borderRadius: 12,
        alignItems: 'center',
        flexDirection: 'row',
        justifyContent: 'center',
        borderWidth: 1,
        borderColor: '#e7e5e4',
    },
    pendingText: {
        color: '#a8a29e',
        fontSize: 12,
        fontWeight: 'bold',
        marginLeft: 8,
    },
});

export const FriendsScreen = () => {
    const insets = useSafeAreaInsets();
    return (
      <View style={[styles.container, { paddingTop: insets.top }]}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Friends</Text>
          <View style={styles.headerSubtitleRow}>
            <Coffee size={14} color="#a8a29e" />
            <Text style={styles.headerSubtitle}> {MOCK_CONTACTS.length} Connections</Text>
          </View>
        </View>
  
        <ScrollView contentContainerStyle={styles.scrollContent}>
          {MOCK_CONTACTS.map((c) => (
            <View key={c.id} style={styles.contactCard}>
              <View style={styles.contactHeader}>
                <View style={styles.contactInfo}>
                  <View style={[styles.avatarLarge, { backgroundColor: c.bg }]}>
                    <Text style={[styles.avatarText, { color: c.color }]}>{c.name.substring(0,1)}</Text>
                  </View>
                  <View>
                    <Text style={styles.contactName}>{c.name}</Text>
                    <Text style={styles.contactRole}>{c.role}</Text>
                  </View>
                </View>
              </View>
              
              {c.status === 'connected' ? (
                <TouchableOpacity style={styles.actionButton}>
                  <Text style={styles.actionButtonText}>Say Hi 👋</Text>
                </TouchableOpacity>
              ) : (
                <View style={styles.pendingButton}>
                  <Lock size={14} color="#a8a29e" />
                  <Text style={styles.pendingText}>Pending...</Text>
                </View>
              )}
            </View>
          ))}
        </ScrollView>
      </View>
    );
};