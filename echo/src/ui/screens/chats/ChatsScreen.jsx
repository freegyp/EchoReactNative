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

import { useChatContext } from '@/wrappers/ChatContext';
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
      
      // Header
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
    
      // Cards
      sessionCard: {
        backgroundColor: THEME.colors.bg_card,
        borderRadius: 24,
        padding: 16,
        marginBottom: 16,
        borderWidth: 1,
        borderColor: THEME.colors.border,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 2,
        elevation: 1,
      },
      unreadDot: {
        position: 'absolute',
        top: 20,
        right: 20,
        width: 10,
        height: 10,
        borderRadius: 5,
        backgroundColor: THEME.colors.accent,
      },
      sessionHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 8,
      },
      tagContainer: {
        backgroundColor: THEME.colors.bg_warm,
        paddingHorizontal: 12,
        paddingVertical: 4,
        borderRadius: 12,
      },
      tagText: {
        fontSize: 10,
        fontWeight: 'bold',
        color: THEME.colors.text_primary,
        textTransform: 'uppercase',
      },
      timeText: {
        fontSize: 11,
        color: THEME.colors.text_secondary,
        marginRight: 16, // space for dot
      },
      sessionTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: THEME.colors.text_primary,
        marginBottom: 4,
      },
      sessionPreview: {
        fontSize: 14,
        color: THEME.colors.text_secondary,
        lineHeight: 20,
      },
});

export const ChatsScreen = ({ navigation }) => {
  const { 
    sessions,
    setSelectedSessionId,
  } = useChatContext();

  const insets = useSafeAreaInsets();

  const [selectedSession, setSelectedSession] = useState(null);

  useEffect(() => {
    if (selectedSession) {
      setSelectedSessionId(selectedSession.id);
      navigation.navigate('ChatDetail', { session:selectedSession, stackedMessage:null });
    }
  }, [selectedSession, ])

  return (
      <View style={[styles.container, { paddingTop: insets.top }]}>
          <View style={styles.header}>
              <View>
              <Text style={styles.headerTitle}>Messages</Text>
              <View style={styles.headerSubtitleRow}>
                  <Sun size={14} color="#fbbf24" />
                  <Text style={styles.headerSubtitle}> Good Vibes Only • {sessions.length} New</Text>
              </View>
              </View>
              <TouchableOpacity
                style={styles.addButton}
                onPress={() => {
                  navigation.navigate('ChatDetail', { session:null, stackedMessage:null });
                }}
              >
              <Plus size={24} color="#fff" strokeWidth={3} />
              </TouchableOpacity>
          </View>

          <ScrollView contentContainerStyle={styles.scrollContent}>
              {sessions.map((session) => (
                  <TouchableOpacity 
                      key={session.id} 
                      style={styles.sessionCard}
                      onPress={() => setSelectedSession(session)}
                  >
                      {session.unread && <View style={styles.unreadDot} />}
                      <View style={styles.sessionHeader}>
                      <View style={styles.tagContainer}>
                          <Text style={styles.tagText}>{session.agent}</Text>
                      </View>
                      <Text style={styles.timeText}>{session.time}</Text>
                      </View>
                      <Text style={styles.sessionTitle}>{session.title}</Text>
                      <Text style={styles.sessionPreview} numberOfLines={2}></Text>
                  </TouchableOpacity>
              ))}
          </ScrollView>
      </View>
  );
};