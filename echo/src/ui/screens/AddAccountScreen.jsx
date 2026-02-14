import React, { useState, useEffect, useRef, useCallback } from 'react';
import { 
  StyleSheet, View, Text, TouchableOpacity, TextInput, ScrollView, 
  SafeAreaView, StatusBar, Platform, KeyboardAvoidingView, Image 
} from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { 
    MessageCircle, Heart, UserCircle, Plus, Send, ArrowLeft, ArrowRight,
    MoreHorizontal, Lock, ChevronRight, Camera, Coffee, Sun, Calendar, X, Check,
    Mail, Phone, CheckCircle, MessageSquare
  } from 'lucide-react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';

import { useRegInfoContext } from '@/wrappers/RegInfoContext';
import { useContactsContext } from '@/wrappers/ContactsContext';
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

    headerSimple: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingBottom: 16, marginTop: 10 },
    backButtonSimple: { padding: 8, marginRight: 8, marginLeft: -8, borderRadius: 20 },
    headerTitleSimple: { fontSize: 24, fontWeight: 'bold', color: THEME.colors.text_primary },

    platformGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 12 },
    platformCard: { width: '48%', backgroundColor: '#fff', borderRadius: 24, padding: 24, alignItems: 'center', borderWidth: 1, borderColor: THEME.colors.border, marginBottom: 12, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.03, shadowRadius: 8, elevation: 2 },
    platformIconWrapper: { width: 60, height: 60, borderRadius: 30, alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
    platformName: { fontSize: 16, fontWeight: 'bold', color: THEME.colors.text_primary },

    stepTwoContainer: { flex: 1, padding: 24 },
    selectedPlatformHeader: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', padding: 16, borderRadius: 24, borderWidth: 1, borderColor: THEME.colors.border, marginBottom: 32 },
    platformIconWrapperSmall: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', marginRight: 16 },
    labelSmall: { fontSize: 10, fontWeight: 'bold', color: THEME.colors.text_secondary, letterSpacing: 1, marginBottom: 4 },
    platformNameLarge: { fontSize: 18, fontWeight: 'bold', color: THEME.colors.text_primary },
    hintText: { fontSize: 12, color: THEME.colors.text_disabled, marginTop: 8, marginLeft: 4 },
    bottomButtonContainer: { flex: 1, justifyContent: 'flex-end', paddingBottom: 24 },
    saveButton: { width: '100%', height: 56, borderRadius: 28, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
    saveButtonActive: { backgroundColor: THEME.colors.bg_contrast, shadowColor: '#fed7aa', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.5, shadowRadius: 8, elevation: 4 },
    saveButtonDisabled: { backgroundColor: THEME.colors.bg_disabled },
    saveButtonText: { color: '#fff', fontSize: 18, fontWeight: 'bold' },
});

export function AddAccountScreen({ navigation }) {
    const insets = useSafeAreaInsets();
    const [step, setStep] = useState(1);
    const [selectedPlatform, setSelectedPlatform] = useState(null);
    const [handle, setHandle] = useState('');
    const { addUserLink } = useContactsContext();

    const platforms = [
      { id: 'whatsapp', name: 'WhatsApp', icon: MessageCircle, color: THEME.colors.whatsapp, bg: THEME.colors.whatsapp_bg },
      // { id: 'wechat', name: 'WeChat', icon: MessageSquare, color: THEME.colors.wechat, bg: THEME.colors.wechat_bg },
      { id: 'instagram', name: 'Instagram', icon: Camera, color: THEME.colors.instagram, bg: THEME.colors.instagram_bg },
      { id: 'phone', name: 'Phone', icon: Phone, color: THEME.colors.phone, bg: THEME.colors.phone_bg },
      // { id: 'email', name: 'Email', icon: Mail, color: THEME.colors.email, bg: THEME.colors.email_bg }
    ];
  
    const [isLoading, setIsLoading] = useState(false);
    const handleNext = useCallback(async () => {
      if (handle && selectedPlatform && !isLoading) {
        // Navigate back to Me screen with params
        setIsLoading(true);
        await addUserLink({
          platform: selectedPlatform.name,
          handle: handle,
        });
        navigation.goBack();
        setIsLoading(false);
      }
    }, [handle, selectedPlatform, isLoading, setIsLoading, addUserLink, navigation]);
  
    return (
      <View style={[styles.container, { paddingTop: insets.top }]}>
        {/* Header */}
        <View style={styles.headerSimple}>
          <TouchableOpacity onPress={() => step === 1 ? navigation.goBack() : setStep(1)} style={styles.backButtonSimple}>
            <ArrowLeft size={24} color={THEME.colors.text_secondary} />
          </TouchableOpacity>
          <Text style={styles.headerTitleSimple}>{step === 1 ? 'Add Account' : 'Connect'}</Text>
        </View>
  
        {step === 1 ? (
          <ScrollView contentContainerStyle={styles.scrollContent}>
            <View style={styles.platformGrid}>
              {platforms.map(p => {
                const Icon = p.icon;
                return (
                  <TouchableOpacity
                    key={p.id}
                    style={styles.platformCard}
                    onPress={() => { setSelectedPlatform(p); setStep(2); }}
                    activeOpacity={0.8}
                  >
                    <View style={[styles.platformIconWrapper, { backgroundColor: p.bg }]}>
                      <Icon size={28} color={p.color} />
                    </View>
                    <Text style={styles.platformName}>{p.name}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </ScrollView>
        ) : (
          <View style={styles.stepTwoContainer}>
             <View style={styles.selectedPlatformHeader}>
                <View style={[styles.platformIconWrapperSmall, { backgroundColor: selectedPlatform.bg }]}>
                  <selectedPlatform.icon size={24} color={selectedPlatform.color} />
                </View>
                <View>
                  <Text style={styles.labelSmall}>LINKING</Text>
                  <Text style={styles.platformNameLarge}>{selectedPlatform.name}</Text>
                </View>
             </View>
  
             <View style={styles.formGroup}>
               <Text style={styles.label}>
                 {selectedPlatform.id === 'email' ? 'EMAIL ADDRESS' : selectedPlatform.id === 'phone' ? 'PHONE NUMBER' : 'USERNAME / HANDLE'}
               </Text>
               <TextInput
                 style={styles.authInput}
                 autoFocus={true}
                 value={handle}
                 onChangeText={setHandle}
                 placeholder={selectedPlatform.id === 'email' ? 'hello@example.com' : '@username'}
                 placeholderTextColor={THEME.colors.text_disabled}
               />
               <Text style={styles.hintText}>This will be visible to your connected friends.</Text>
             </View>
  
             <View style={styles.bottomButtonContainer}>
               <TouchableOpacity
                  onPress={handleNext}
                  disabled={(!handle) || isLoading}
                  style={[styles.saveButton, handle ? styles.saveButtonActive : styles.saveButtonDisabled]}
               >
                 <Text style={styles.saveButtonText}>Save Account</Text>
                 <CheckCircle size={20} color="#fff" />
               </TouchableOpacity>
             </View>
          </View>
        )}
      </View>
    );
  }