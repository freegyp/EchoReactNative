import React, { useState, useEffect, useCallback } from 'react';
import { 
  StyleSheet, Text, View, TextInput, TouchableOpacity, ScrollView,
  KeyboardAvoidingView, Platform, ActivityIndicator, Image, Alert 
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft, Camera, Check, CheckCircle, X, Loader2, } from 'lucide-react-native';
import * as ImagePicker from 'expo-image-picker';
import { useNavigation } from '@react-navigation/native';

import { ProfileAPI } from '@/api';
import { useRegInfoContext } from '@/wrappers/RegInfoContext';
import { THEME } from '@/constants';

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: THEME.colors.bg_paper },
  header: { height: 64, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 24, borderBottomWidth: 1, borderColor: THEME.colors.border, backgroundColor: 'rgba(255,255,255,0.9)' },
  iconBtn: { padding: 8, borderRadius: 20 },
  headerTitle: { fontSize: 18, fontWeight: 'bold', color: THEME.colors.text_primary },
  saveBtnText: { fontSize: 16, fontWeight: 'bold', color: THEME.colors.accent },
  
  content: { padding: 24 },
  
  avatarSection: { alignItems: 'center', marginBottom: 32 },
  avatarWrapper: { width: 100, height: 100, borderRadius: 50, backgroundColor: '#fff', borderWidth: 2, borderColor: THEME.colors.border, alignItems: 'center', justifyContent: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.1, shadowRadius: 16, elevation: 5 },
  avatarImage: { width: '100%', height: '100%', borderRadius: 50 },
  avatarPlaceholderText: { fontSize: 40, fontWeight: '900', color: THEME.colors.accent },
  cameraBadge: { position: 'absolute', bottom: -4, right: -4, width: 36, height: 36, borderRadius: 18, backgroundColor: THEME.colors.bg_contrast, alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: THEME.colors.bg_paper },

  label: { fontSize: 12, fontWeight: 'bold', color: THEME.colors.text_secondary, textTransform: 'uppercase', letterSpacing: 1, marginBottom: 8 },
  inputBox: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderWidth: 2, borderColor: 'transparent', borderRadius: 16, paddingHorizontal: 16, marginBottom: 20 },
  inputBoxActive: { borderColor: THEME.colors.accent, backgroundColor: '#fff9f2' },
  input: { flex: 1, paddingVertical: 16, fontSize: 16, color: THEME.colors.text_primary },
  inputPrefix: { fontSize: 16, color: THEME.colors.accent, fontWeight: 'bold', marginRight: 4 },
  
  genderRow: { flexDirection: 'row', gap: 12, marginBottom: 20 },
  genderBtn: { flex: 1, paddingVertical: 14, borderRadius: 16, borderWidth: 2, borderColor: 'transparent', backgroundColor: '#fff', alignItems: 'center' },
  genderBtnActive: { borderColor: THEME.colors.accent, backgroundColor: '#fff9f2' },
  genderBtnText: { fontSize: 14, fontWeight: 'bold', color: '#9c8980' },
  genderBtnTextActive: { color: THEME.colors.accent },
});

export const EditProfileScreen = () => {
  const navigation = useNavigation();
  const { profile, updateProfile, uploadAvatarImage } = useRegInfoContext();

  const [formData, setFormData] = useState({
    name: '',
    handle: '',
    gender: '',
    dob: '',
    avatarUri: null // 仅用于本地新选的图片预览
  });
  const [isSaving, setIsSaving] = useState(false);

  // 初始化数据
  useEffect(() => {
    if (profile) {
      setFormData({
        name: profile.nickname || '',
        handle: profile.handle || '',
        gender: profile.gender ? profile.gender.toLowerCase() : '',
        dob: profile.dob || '',
        avatarUri: null
      });
    }
  }, [profile]);

  const handlePickAvatar = async () => {
    let result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.5,
    });
    if (!result.canceled) {
      setFormData(prev => ({ ...prev, avatarUri: result.assets[0].uri }));
    }
  };

  const handleDobChange = (text) => {
    let cleaned = text.replace(/\D/g, '');
    if (cleaned.length > 8) cleaned = cleaned.substring(0, 8);
    let formatted = cleaned;
    if (cleaned.length > 6) formatted = `${cleaned.substring(0, 4)}-${cleaned.substring(4, 6)}-${cleaned.substring(6)}`;
    else if (cleaned.length > 4) formatted = `${cleaned.substring(0, 4)}-${cleaned.substring(4)}`;
    setFormData(prev => ({ ...prev, dob: formatted }));
  };

  // 1. 定义状态
  const [handleCheckLoading, setHandleCheckLoading] = useState(false);
  const [handleAvailable, setHandleAvailable] = useState(true); // 初始为 true，因为进入时是自己的 ID

  // 2. 实时监听 Handle 占用情况
  useEffect(() => {
    const currentInput = formData.handle.toLowerCase().trim();
    const originalHandle = profile?.handle?.toLowerCase().trim();

    // 情况 A：没填，重置状态
    if (!currentInput) {
      setHandleAvailable(null);
      setHandleCheckLoading(false);
      return;
    }

    // 情况 B：长度不足
    if (currentInput.length > 0 && currentInput.length < 3) {
      setHandleAvailable(false);
      setHandleCheckLoading(false);
      return;
    }

    // 情况 C：核心白名单 —— 如果输入的还是自己原来的 ID，直接亮绿灯
    if (currentInput === originalHandle) {
      setHandleAvailable(true);
      setHandleCheckLoading(false);
      return;
    }

    // 情况 D：开始查重
    setHandleCheckLoading(true);
    let unsubscribe = () => {};

    const timer = setTimeout(() => {
      // 调用你的 API 订阅
      unsubscribe = ProfileAPI.subscribeToHandle(currentInput, (exists) => {
        setHandleAvailable(!exists); // exists 为 true 说明被占用了，可用性设为 false
        setHandleCheckLoading(false);
      });
    }, 500);

    return () => {
      clearTimeout(timer);
      if (typeof unsubscribe === 'function') unsubscribe();
    };
  }, [formData.handle, profile?.handle]);

  const handleSave = useCallback(async () => {
    if (!formData.name.trim() || !formData.dob) {
      Alert.alert("Missing Info", "Name and Date of Birth are required.");
      return;
    }

    // 拦截不可用的 Handle
    if (handleAvailable === false) {
        Alert.alert("Invalid Echo ID", "Please choose an available handle before saving.");
        return;
    }
    
    setIsSaving(true);
    try {
      await updateProfile({
        nickname: formData.name,
        handle: formData.handle.toLowerCase().trim(),
        gender: formData.gender,
        dob: formData.dob,
      });

      if (formData.avatarUri) {
        await uploadAvatarImage(formData.avatarUri);
      }
      
      navigation.goBack();
    } catch (error) {
      // 处理 Handle 重名的 409 错误
      if (error.message.includes("409")) {
        Alert.alert("Echo ID Taken", `The handle @${formData.handle} is already in use.`);
      } else {
        Alert.alert("Error", "Failed to update profile.");
      }
    } finally {
      setIsSaving(false);
    }
  }, [formData, handleAvailable, setIsSaving, updateProfile,]);

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.iconBtn}>
          <ArrowLeft size={24} color={THEME.colors.text_secondary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Edit Profile</Text>
        <TouchableOpacity onPress={handleSave} disabled={isSaving}>
          {isSaving ? <ActivityIndicator size="small" color={THEME.colors.accent} /> : <Text style={styles.saveBtnText}>Save</Text>}
        </TouchableOpacity>
      </View>

      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={{flex: 1}}>
        <ScrollView contentContainerStyle={styles.content}>
          <View style={styles.avatarSection}>
            <TouchableOpacity onPress={handlePickAvatar} style={styles.avatarWrapper} activeOpacity={0.8}>
              {formData.avatarUri || profile?.avatar_url ? (
                <Image source={{ uri: formData.avatarUri || profile?.avatar_url }} style={styles.avatarImage} />
              ) : (
                <Text style={styles.avatarPlaceholderText}>{formData.name ? formData.name.charAt(0).toUpperCase() : 'Y'}</Text>
              )}
              <View style={styles.cameraBadge}><Camera size={14} color="#fff" /></View>
            </TouchableOpacity>
          </View>

          <Text style={styles.label}>Display Name</Text>
          <View style={[styles.inputBox, formData.name ? styles.inputBoxActive : {}]}>
            <TextInput value={formData.name} onChangeText={t => setFormData({...formData, name: t})} placeholder="Your name" style={styles.input} />
          </View>

          <Text style={styles.label}>Echo ID</Text>
          <View style={[
            styles.inputBox, 
            formData.handle ? styles.inputBoxActive : {},
            // 👑 如果校验失败，边框变红
            handleAvailable === false ? { borderColor: '#ef4444', backgroundColor: '#fef2f2' } : {}
          ]}>
            <Text style={styles.inputPrefix}>@</Text>
            <TextInput 
              value={formData.handle} 
              onChangeText={t => setFormData({...formData, handle: t.replace(/\s/g, '')})} 
              placeholder="Unique identifier" 
              autoCapitalize="none" 
              style={styles.input} 
            />
            
            {/* 👑 实时状态反馈区域 */}
            <View style={{ marginLeft: 8, justifyContent: 'center' }}>
              {handleCheckLoading && (
                <ActivityIndicator size="small" color={THEME.colors.accent} />
              )}
              {!handleCheckLoading && handleAvailable === true && (
                <CheckCircle size={20} color="#22c55e" />
              )}
              {!handleCheckLoading && handleAvailable === false && (
                <X size={20} color="#ef4444" />
              )}
            </View>
          </View>

          {/* 👑 错误提示文字 */}
          {!handleCheckLoading && handleAvailable === false && (
            <Text style={{ color: '#ef4444', fontSize: 12, marginTop: -12, marginBottom: 20, fontWeight: '500', marginLeft: 4 }}>
              {formData.handle.length < 3 
                ? "Handle must be at least 3 characters." 
                : "This Echo ID is already taken."}
            </Text>
          )}

          <Text style={styles.label}>Gender</Text>
          <View style={styles.genderRow}>
            {['male', 'female', 'other'].map(g => (
              <TouchableOpacity key={g} onPress={() => setFormData({...formData, gender: g})} style={[styles.genderBtn, formData.gender === g ? styles.genderBtnActive : {}]}>
                <Text style={[styles.genderBtnText, formData.gender === g ? styles.genderBtnTextActive : {}]}>{g.charAt(0).toUpperCase() + g.slice(1)}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={styles.label}>Date of Birth</Text>
          <View style={[styles.inputBox, formData.dob.length === 10 ? styles.inputBoxActive : {}]}>
            <TextInput value={formData.dob} onChangeText={handleDobChange} placeholder="YYYY-MM-DD" keyboardType="numeric" maxLength={10} style={styles.input} />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};