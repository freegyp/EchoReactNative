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

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: THEME.colors.bg_paper,
    },
    chatHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingBottom: 16,
        borderBottomWidth: 1,
        borderBottomColor: THEME.colors.border,
        backgroundColor: 'rgba(255, 255, 255, 0.8)',
    },
    chatHeaderLeft: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    backButton: {
        padding: 8,
        marginRight: 8,
        backgroundColor: '#fff',
        borderRadius: 20,
        borderWidth: 1,
        borderColor: THEME.colors.border,
    },
    chatTitle: {
        fontSize: 16,
        fontWeight: 'bold',
        color: THEME.colors.text_primary,
    },
    statusRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 2,
    },
    statusDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
        backgroundColor: THEME.colors.bg_contrast,
        marginRight: 6,
    },
    statusText: {
        fontSize: 12,
        color: THEME.colors.text_secondary,
    },
    moreButton: {
        padding: 8,
    },
    messageList: {
        padding: 16,
        paddingBottom: 24,
    },
    dateDivider: {
        alignSelf: 'center',
        backgroundColor: '#fff',
        paddingHorizontal: 12,
        paddingVertical: 4,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: THEME.colors.border,
        marginBottom: 20,
    },
    dateText: {
        fontSize: 10,
        fontWeight: 'bold',
        color: '#a8a29e',
    },
    messageBubbleWrapper: {
        flexDirection: 'row',
        marginBottom: 16,
    },
    messageBubble: {
        maxWidth: '80%',
        padding: 16,
        borderRadius: 20,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 2,
        elevation: 1,
    },
    bubbleUser: {
        backgroundColor: THEME.colors.bg_contrast,
        borderTopRightRadius: 2,
    },
    bubbleAi: {
        backgroundColor: '#fff',
        borderTopLeftRadius: 2,
        borderWidth: 1,
        borderColor: THEME.colors.border,
    },
    messageText: {
        fontSize: 15,
        lineHeight: 22,
    },
    textPrimary: {
        color: THEME.colors.text_primary,
    },
    textInverse: {
        color: THEME.colors.text_inverse,
    },
    inputContainer: {
        padding: 16,
        backgroundColor: THEME.colors.bg_paper,
    },
    inputWrapper: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#fff',
        borderRadius: 30,
        borderWidth: 1,
        borderColor: THEME.colors.border,
        padding: 6,
    },
    iconButton: {
        padding: 10,
        backgroundColor: '#fff7ed',
        borderRadius: 20,
    },
    textInput: {
        flex: 1,
        height: 40,
        paddingHorizontal: 12,
        color: THEME.colors.text_primary,
    },
    sendButton: {
        padding: 10,
        borderRadius: 20,
    },
    sendButtonActive: {
        backgroundColor: THEME.colors.bg_contrast,
    },
    sendButtonInactive: {
        backgroundColor: '#f5f5f4',
    },
});

const MOCK_CHAT_HISTORY = [
    { role: 'user', content: "Vibe check: Why is she acting so cold?" },
    { role: 'ai', content: "It's a defense mechanism. She's building a wall to see if you care enough to climb it." },
    { role: 'user', content: "So what's the move?" },
    { role: 'ai', content: "Kill her with kindness. But keep your own boundaries. Be the warm sun. ✨" }
  ];

export function ChatDetailScreen({ route, navigation }) {
    const { session } = route.params;
    const [input, setInput] = useState('');
    const [messages, setMessages] = useState(MOCK_CHAT_HISTORY);
    const scrollViewRef = useRef();
    const insets = useSafeAreaInsets();
  
    const handleSend = () => {
      if (!input.trim()) return;
      setMessages(prev => [...prev, { role: 'user', content: input }]);
      setInput('');
      // Simulate AI reply
      setTimeout(() => {
        setMessages(prev => [...prev, { role: 'ai', content: "That's exactly right. Trust your gut! ✨" }]);
      }, 1000);
    };
  
    useEffect(() => {
      // Scroll to bottom when messages change
      setTimeout(() => scrollViewRef.current?.scrollToEnd({ animated: true }), 100);
    }, [messages]);
  
    return (
      <View style={[styles.container, { paddingTop: insets.top }]}>
        {/* Custom Header */}
        <View style={styles.chatHeader}>
          <View style={styles.chatHeaderLeft}>
            <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
              <ArrowLeft size={20} color={THEME.colors.text_secondary} />
            </TouchableOpacity>
            <View>
              <Text style={styles.chatTitle}>{session.title}</Text>
              <View style={styles.statusRow}>
                <View style={styles.statusDot} />
                <Text style={styles.statusText}>Online</Text>
              </View>
            </View>
          </View>
          <TouchableOpacity style={styles.moreButton}>
            <MoreHorizontal size={24} color={THEME.colors.text_primary} />
          </TouchableOpacity>
        </View>
  
        {/* Messages */}
        <KeyboardAvoidingView 
          behavior={Platform.OS === "ios" ? "padding" : "height"} 
          style={{ flex: 1 }}
          keyboardVerticalOffset={Platform.OS === "ios" ? 0 : 20}
        >
          <ScrollView 
            ref={scrollViewRef}
            contentContainerStyle={styles.messageList}
          >
            <View style={styles.dateDivider}>
              <Text style={styles.dateText}>Today</Text>
            </View>
            
            {messages.map((msg, i) => {
              const isUser = msg.role === 'user';
              return (
                <View key={i} style={[
                  styles.messageBubbleWrapper, 
                  isUser ? { justifyContent: 'flex-end' } : { justifyContent: 'flex-start' }
                ]}>
                  <View style={[
                    styles.messageBubble,
                    isUser ? styles.bubbleUser : styles.bubbleAi
                  ]}>
                    <Text style={[
                      styles.messageText,
                      isUser ? styles.textInverse : styles.textPrimary
                    ]}>{msg.content}</Text>
                  </View>
                </View>
              );
            })}
          </ScrollView>
  
          {/* Input Area */}
          <View style={styles.inputContainer}>
            <View style={styles.inputWrapper}>
              <TouchableOpacity style={styles.iconButton}>
                <Plus size={20} color={THEME.colors.accent} strokeWidth={3} />
              </TouchableOpacity>
              <TextInput 
                style={styles.textInput}
                value={input}
                onChangeText={setInput}
                placeholder="Type a message..."
                placeholderTextColor="#9c8980"
                returnKeyType="send"
                onSubmitEditing={handleSend}
              />
              <TouchableOpacity 
                style={[styles.sendButton, input ? styles.sendButtonActive : styles.sendButtonInactive]}
                onPress={handleSend}
              >
                <Send size={18} color={input ? "#fff" : "#d6d3d1"} />
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </View>
    );
  }