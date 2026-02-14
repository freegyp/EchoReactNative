import React, { useState, useEffect, useRef, useCallback, } from 'react';
import { 
  StyleSheet, View, Text, TouchableOpacity, TextInput, ScrollView, 
  Alert, StatusBar, Platform, KeyboardAvoidingView, Image 
} from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { 
  MessageCircle, Heart, UserCircle, Plus, Send, ArrowLeft, X, 
  MoreHorizontal, Lock, ChevronRight, Camera, Coffee, Sun 
} from 'lucide-react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';

import { useChatContext } from '@/wrappers/ChatContext';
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
        backgroundColor: '#ffffff00'//THEME.colors.bg_paper,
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

    attachmentWrapper: { 
      borderRadius: 16, 
      overflow: 'hidden',
      marginBottom: 2 
    },
    singleImageContainer: { 
      width: 220, 
      height: 250, 
      backgroundColor: '#f5f5f4' 
    },
    imageFill: { 
      width: '100%', 
      height: '100%' 
    },
    previewContainer: { 
      marginBottom: 12, 
      alignSelf: 'flex-start' 
    },
    previewImage: { 
      width: 80, 
      height: 80, 
      borderRadius: 12, 
      borderWidth: 2, 
      borderColor: 'white' },
    removeButton: { 
      position: 'absolute', 
      top: -6, 
      right: -6, 
      width: 20, 
      height: 20, 
      borderRadius: 10, 
      backgroundColor: 'white', 
      borderWidth: 1, 
      borderColor: THEME.colors.border, 
      justifyContent: 'center', 
      alignItems: 'center' 
    },
});

// --- Single Photo Grid ---
const PhotoGrid = ({ photos }) => {
  if (!photos || photos.length === 0) return null;
  // Always render just the first one as a hero image
  return (
      <View style={styles.singleImageContainer}>
        <Image source={{ uri: photos[0] }} style={styles.imageFill} resizeMode="cover" />
      </View>
  );
};



export function ChatDetailScreen({ route, navigation }) {
    const { session, stackedMessage } = route.params;
    const [input, setInput] = useState(stackedMessage ?? '');
    const { 
      messages,
      sendMessage,
      sendMsgLock,
      setSelectedSessionId,
      attachMessageImage,
      notifiedFileUpload,
    } = useChatContext();
    const scrollViewRef = useRef();
    const insets = useSafeAreaInsets();

    const [pendingAttachment, setPendingAttachment] = useState(null);
    const [pendingAttachmentFileKey, setPendingAttachmentFileKey] = useState(null);

    useEffect(() => {
      console.log("Pending attachment: " + pendingAttachment);
    }, [pendingAttachment]);

    useEffect(() => {
      (async () => {
        if (notifiedFileUpload.file_key && notifiedFileUpload.file_key === pendingAttachmentFileKey) {
          setPendingAttachmentFileKey(null);
          setPendingAttachment(null);
  
          if (!input.trim()) return;
  
          sendMessage(input, notifiedFileUpload.url);
  
          setInput('');
        }
      })();
    }, [pendingAttachmentFileKey, notifiedFileUpload, setPendingAttachmentFileKey, setPendingAttachment,
      sendMessage, input, setInput,
    ]);
  
    const handleSend = useCallback(async () => {
      if (pendingAttachment) {
        const fileKey = await attachMessageImage(pendingAttachment);
        console.log("File URL: " + fileKey);
        // setPendingAttachment(null);
        setPendingAttachmentFileKey(fileKey);
        return;
      }
      console.log("Sending input: " + input);

      if (!input.trim()) return;
      
      await sendMessage(input);

      setInput('');
    }, [sendMessage, input, setInput, attachMessageImage, pendingAttachment]);

    const pickImageFromLibrary = useCallback(async () => {
      const permissionRes = await ImagePicker.getMediaLibraryPermissionsAsync();
      
      if (!permissionRes.granted){
        const reqPermRes = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if(!reqPermRes.granted){
          return;
        }
      }

      let result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: false,
        quality: 1,
      });

      if(result.assets.length > 0 && result.assets[0].type === "image"){
        setPendingAttachment(result.assets[0].uri);
      }
    }, [setPendingAttachment]);

    const takePhoto = useCallback(async () => {
      const permissionRes = await ImagePicker.getCameraPermissionsAsync();
      
      if (!permissionRes.granted){
        const reqPermRes = await ImagePicker.requestCameraPermissionsAsync();
        if(!reqPermRes.granted){
          return;
        }
      }

      let result = await ImagePicker.launchCameraAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: false,
        quality: 1,
      });

      if(result.assets.length > 0 && result.assets[0].type === "image"){
        setPendingAttachment(result.assets[0].uri);
      }
    }, [setPendingAttachment]);

    const createImageAttachmentAlert = () => {
      Alert.alert(
        'Select Image',
        'Select an image from your library or take a new photo',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Select from Library', onPress: () => {pickImageFromLibrary()} },
          { text: 'Take Photo', onPress: () => {takePhoto()} },
        ],
      );
    };
  
    useEffect(() => {
      // Scroll to bottom when messages change
      setTimeout(() => scrollViewRef.current?.scrollToEnd({ animated: true }), 100);
    }, [messages]);

    useEffect(() => {
      return () => {
        setSelectedSessionId(null);
      };
    }, []);
  
    return (
      <View style={[styles.container, { paddingTop: insets.top }]}>
        {/* Custom Header */}
        <View style={styles.chatHeader}>
          <View style={styles.chatHeaderLeft}>
            <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
              <ArrowLeft size={20} color={THEME.colors.text_secondary} />
            </TouchableOpacity>
            <View>
              <Text style={styles.chatTitle}>{session?.title ?? "New Chat"}</Text>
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
                  isUser ? { justifyContent: 'flex-end' } : { justifyContent: 'flex-start' }, 
                  // { maxWidth: '85%' } 
                ]}>
                  <View style={[
                    styles.messageBubble,
                    isUser ? styles.bubbleUser : styles.bubbleAi,
                    msg.attachments ? { padding: 0 } : { padding: 12 }
                  ]}>
                    {/* <Text style={[
                      styles.messageText,
                      isUser ? styles.textInverse : styles.textPrimary
                    ]}>{msg.content}</Text> */}
                    {msg.image_url && <View style={styles.attachmentWrapper}><PhotoGrid photos={[msg.image_url]} /></View>}
                    {msg.content && (
                      <View style={msg.attachments ? { padding: 12, paddingTop: 6 } : {}}>
                          <Text style={[styles.msgText, isUser ? styles.msgTextUser : styles.msgTextAi]}>{msg.content}</Text>
                      </View>
                    )}
                  </View>
                  <Text style={styles.timestamp}>{msg.timestamp}</Text>
                </View>
              );
            })}
          </ScrollView>
  
          {/* Input Area */}
          <View style={styles.inputContainer}>
            {pendingAttachment && (
              <View style={styles.previewContainer}>
                  <Image source={{ uri: pendingAttachment }} style={styles.previewImage} />
                  <TouchableOpacity onPress={() => setPendingAttachment(null)} style={styles.removeButton}>
                      <X size={10} color={THEME.colors.text_secondary} />
                  </TouchableOpacity>
              </View>
            )}

            <View style={styles.inputWrapper}>
              <TouchableOpacity style={styles.iconButton} onPress={createImageAttachmentAlert}>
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
                style={[styles.sendButton, (!sendMsgLock && input) ? styles.sendButtonActive : styles.sendButtonInactive]}
                disabled={!(!sendMsgLock && input)}
                onPress={handleSend}
              >
                <Send size={18} color={(!sendMsgLock && input) ? "#fff" : "#d6d3d1"} />
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </View>
    );
  }