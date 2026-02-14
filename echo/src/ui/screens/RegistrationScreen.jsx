import React, { useState, useEffect, useRef, useCallback } from 'react';
import { 
  StyleSheet, View, Text, TouchableOpacity, TextInput, ScrollView, 
  SafeAreaView, StatusBar, Platform, KeyboardAvoidingView, Image 
} from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { 
  MessageCircle, Heart, UserCircle, Plus, Send, ArrowLeft, 
  MoreHorizontal, Lock, ChevronRight, Camera, Coffee, Sun, Calendar,
  ArrowRight
} from 'lucide-react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';

import { useRegInfoContext } from '@/wrappers/RegInfoContext';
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

    authContainer: {
        padding: 32,
        minHeight: '100%',
        justifyContent: 'center',
    },
    authHeader: {
        alignItems: 'center',
        marginBottom: 40,
    },
    logoCircle: {
        width: 80,
        height: 80,
        borderRadius: 40,
        backgroundColor: '#fff',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 20,
        shadowColor: '#fed7aa',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.5,
        shadowRadius: 16,
        elevation: 8,
        borderWidth: 1,
        borderColor: THEME.colors.border,
    },
    authTitle: {
        fontSize: 28,
        fontWeight: 'bold',
        color: THEME.colors.text_primary,
        marginBottom: 8,
    },
    authSubtitle: {
        fontSize: 16,
        color: THEME.colors.text_secondary,
        fontWeight: '500',
    },
    formSection: {
        marginBottom: 32,
    },
    authInput: {
        backgroundColor: '#fff',
        padding: 18,
        borderRadius: 20,
        borderWidth: 1,
        borderColor: 'transparent',
        fontSize: 16,
        fontWeight: 'bold',
        color: THEME.colors.text_primary,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.02,
        shadowRadius: 4,
        elevation: 1,
    },
    authInputWithIcon: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#fff',
        paddingHorizontal: 18,
        paddingVertical: 14, // slightly less padding for wrapper
        borderRadius: 20,
        borderWidth: 1,
        borderColor: 'transparent',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.02,
        shadowRadius: 4,
        elevation: 1,
    },
    authInputFlex: {
        flex: 1,
        fontSize: 16,
        fontWeight: 'bold',
        color: THEME.colors.text_primary,
        paddingVertical: 4,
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

    genderRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        gap: 10,
    },
    genderButton: {
        flex: 1,
        paddingVertical: 14,
        borderRadius: 16,
        alignItems: 'center',
        borderWidth: 1,
        borderColor: 'transparent',
    },
    genderButtonInactive: {
        backgroundColor: '#fff',
        borderColor: THEME.colors.border,
    },
    genderButtonActive: {
        backgroundColor: THEME.colors.bg_contrast,
        borderColor: THEME.colors.bg_contrast,
        shadowColor: '#fed7aa',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.5,
        shadowRadius: 8,
        elevation: 4,
    },
    genderText: {
        fontSize: 13,
        fontWeight: 'bold',
    },
    genderTextInactive: {
        color: THEME.colors.text_secondary,
    },
    genderTextActive: {
        color: '#fff',
    },
    // Auth Footer
    authFooter: {
        alignItems: 'center',
    },
    registerButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        width: '100%',
        paddingVertical: 18,
        borderRadius: 24,
        gap: 8,
    },
    registerButtonActive: {
        backgroundColor: THEME.colors.text_primary, // Dark brown button for contrast
        shadowColor: '#5c4033',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 4,
    },
    registerButtonDisabled: {
        backgroundColor: '#e7e5e4',
    },
    registerButtonText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: 'bold',
        letterSpacing: 0.5,
    },
});

export function RegistrationScreen({ navigation }) {
    const [name, setName] = useState('');
    const [dob, setDob] = useState('');
    const [gender, setGender] = useState('');
    const insets = useSafeAreaInsets();

    const { registerProfile }  = useRegInfoContext();
  
    const handleRegister = useCallback(async () => {
      if (name && dob && gender) {
        await registerProfile({
          basic_info: {
            name, dob, gender
          }
        });
      }
    }, [name, dob, gender]);
  
    return (
      <View style={[styles.container, { paddingTop: insets.top }]}>
        <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={{ flex: 1 }}>
          <ScrollView contentContainerStyle={styles.authContainer}>
            
            {/* Header */}
            <View style={styles.authHeader}>
              <View style={styles.logoCircle}>
                <Sun size={40} color={THEME.colors.accent} />
              </View>
              <Text style={styles.authTitle}>Create Account</Text>
              <Text style={styles.authSubtitle}>Start your journey ✨</Text>
            </View>
  
            {/* Form */}
            <View style={styles.formSection}>
              
              {/* Name Input */}
              <View style={styles.formGroup}>
                <Text style={styles.label}>FULL NAME</Text>
                <TextInput 
                  style={styles.authInput}
                  placeholder="e.g. Alex Chen"
                  placeholderTextColor={THEME.colors.text_disabled}
                  value={name}
                  onChangeText={setName}
                />
              </View>
  
              {/* DOB Input */}
              <View style={styles.formGroup}>
                <Text style={styles.label}>DATE OF BIRTH</Text>
                <View style={styles.authInputWithIcon}>
                  <Calendar size={20} color={THEME.colors.text_secondary} style={{ marginRight: 12 }} />
                  <TextInput 
                    style={styles.authInputFlex}
                    placeholder="YYYY-MM-DD"
                    placeholderTextColor={THEME.colors.text_disabled}
                    value={dob}
                    onChangeText={setDob}
                    keyboardType="numbers-and-punctuation"
                  />
                </View>
              </View>
  
              {/* Gender Selection */}
              <View style={styles.formGroup}>
                <Text style={styles.label}>GENDER</Text>
                <View style={styles.genderRow}>
                  {['Male', 'Female', 'Non-binary'].map((option) => {
                    const isActive = gender === option;
                    return (
                      <TouchableOpacity 
                        key={option}
                        style={[
                          styles.genderButton,
                          isActive ? styles.genderButtonActive : styles.genderButtonInactive
                        ]}
                        onPress={() => setGender(option)}
                      >
                        <Text style={[
                          styles.genderText,
                          isActive ? styles.genderTextActive : styles.genderTextInactive
                        ]}>{option}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
  
            </View>
  
            {/* Submit Button */}
            <View style={styles.authFooter}>
              <TouchableOpacity 
                style={[
                  styles.registerButton,
                  (name && dob && gender) ? styles.registerButtonActive : styles.registerButtonDisabled
                ]}
                onPress={handleRegister}
                disabled={!name || !dob || !gender}
              >
                <Text style={styles.registerButtonText}>Join Now</Text>
                <ArrowRight size={20} color="#fff" />
              </TouchableOpacity>
            </View>
  
          </ScrollView>
        </KeyboardAvoidingView>
      </View>
    );
  }