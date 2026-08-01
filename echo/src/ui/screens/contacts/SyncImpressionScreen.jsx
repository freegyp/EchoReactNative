import React, { useState, useEffect, useCallback } from 'react';
import { 
  StyleSheet, Text, View, TextInput, TouchableOpacity, 
  KeyboardAvoidingView, Platform, ScrollView, Keyboard, Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { 
    ArrowLeft, BrainCircuit, Mic, Send, AlertTriangle, 
    Eye, EyeOff, Activity, X, Globe, Target
} from 'lucide-react-native';
import Animated, { 
  FadeIn, FadeInDown, FadeOut, useSharedValue, 
  useAnimatedStyle, withRepeat, withTiming, withSequence 
} from 'react-native-reanimated';
import { useNavigation, useRoute } from '@react-navigation/native';

import { useFirebaseAuthContext } from '@/wrappers/FirebaseAuthContext';
import { useSignalsContext } from '@/wrappers/SignalsContext';
import { useVoiceContext } from '@/wrappers/VoiceContext'; // 👑 新增：引入全局语音钩子
import { ContactsAPI } from '@/api/Contacts';
import { THEME } from '@/constants';

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: THEME.colors.bg_paper },
  header: { height: 56, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 24 },
  iconBtn: { padding: 8, borderRadius: 20, backgroundColor: THEME.colors.bg_card, borderWidth: 1, borderColor: THEME.colors.border },
  headerTitle: { fontSize: 16, fontWeight: 'bold', color: THEME.colors.text_primary, letterSpacing: 1, textTransform: 'uppercase' },
  
  content: { flex: 1, paddingTop: 16 }, 

  inputPrompt: { fontSize: 24, fontWeight: '900', color: THEME.colors.text_primary, marginBottom: 12, lineHeight: 32, paddingHorizontal: 24 }, 
  inputSub: { fontSize: 14, color: THEME.colors.text_secondary, marginBottom: 24, paddingHorizontal: 24 }, 
  inputArea: { flex: 1, backgroundColor: '#fff', borderRadius: 24, padding: 20, borderWidth: 1, borderColor: THEME.colors.border, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.03, shadowRadius: 8, elevation: 2, marginBottom: 24, marginHorizontal: 24 }, 
  textInput: { flex: 1, fontSize: 16, color: THEME.colors.text_primary, lineHeight: 24, textAlignVertical: 'top' },
  
  inputToolbar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingTop: 16, borderTopWidth: 1, borderTopColor: '#f5f5f4' },
  micBtn: { width: 48, height: 48, borderRadius: 24, backgroundColor: '#f3f4f6', alignItems: 'center', justifyContent: 'center' },
  submitBtn: { width: 48, height: 48, borderRadius: 24, backgroundColor: THEME.colors.bg_contrast, alignItems: 'center', justifyContent: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.2, shadowRadius: 6, elevation: 4 },
  submitBtnDisabled: { backgroundColor: '#e7e5e4', shadowOpacity: 0 },

  processingContainer: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  processingText: { marginTop: 24, fontSize: 16, fontWeight: '600', color: THEME.colors.text_secondary, letterSpacing: 2, textTransform: 'uppercase' },

  confirmContainer: { flex: 1 }, 
  
  echoBox: { backgroundColor: '#f8fafc', borderRadius: 24, padding: 24, borderWidth: 1, borderColor: '#e2e8f0', marginBottom: 24 },
  echoHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 16 },
  echoTitle: { fontSize: 14, fontWeight: 'bold', color: '#475569', textTransform: 'uppercase', letterSpacing: 1 },
  echoText: { fontSize: 16, color: THEME.colors.text_primary, lineHeight: 26, fontWeight: '500' },
  
  dataSection: { marginBottom: 24 },
  dataTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 12 },
  dataTitle: { fontSize: 12, fontWeight: 'bold', color: THEME.colors.text_disabled, textTransform: 'uppercase', letterSpacing: 1 },
  
  dimRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8, paddingHorizontal: 12, paddingVertical: 8, backgroundColor: '#fff', borderRadius: 12, borderWidth: 1, borderColor: '#f1f5f9' },
  dimLabel: { fontSize: 14, fontWeight: '600', color: THEME.colors.text_secondary },
  dimScore: { fontSize: 16, fontWeight: 'bold', color: THEME.colors.accent },

  tagContainer: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tagBase: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingLeft: 12, paddingRight: 8, paddingVertical: 6, borderRadius: 16, borderWidth: 1 },
  tagPublic: { backgroundColor: '#ecfdf5', borderColor: '#a7f3d0' },
  tagPublicText: { fontSize: 12, fontWeight: 'bold', color: '#059669' },
  tagPrivate: { backgroundColor: '#fdf4ff', borderColor: '#fbcfe8', borderStyle: 'dashed' },
  tagPrivateText: { fontSize: 12, fontWeight: 'bold', color: '#db2777' },

  tagLike: { backgroundColor: '#eff6ff', borderColor: '#bfdbfe' },
  tagLikeText: { fontSize: 12, fontWeight: 'bold', color: '#2563eb' },
  tagDislike: { backgroundColor: '#fff1f2', borderColor: '#fecdd3' },
  tagDislikeText: { fontSize: 12, fontWeight: 'bold', color: '#e11d48' },

  actionRow: { flexDirection: 'row', gap: 12, marginBottom: Platform.OS === 'ios' ? 0 : 24 },
  btnSecondary: { flex: 1, height: 56, borderRadius: 28, borderWidth: 2, borderColor: '#e2e8f0', alignItems: 'center', justifyContent: 'center' },
  btnSecondaryText: { fontSize: 16, fontWeight: 'bold', color: '#64748b' },
  btnPrimary: { flex: 2, height: 56, borderRadius: 28, backgroundColor: THEME.colors.bg_contrast, alignItems: 'center', justifyContent: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.2, shadowRadius: 8, elevation: 4 },
  btnPrimaryText: { fontSize: 16, fontWeight: 'bold', color: '#fff' },

  warningBox: { backgroundColor: '#fef2f2', padding: 24, borderRadius: 24, borderWidth: 1, borderColor: '#fecaca', alignItems: 'center', marginTop: 40, marginHorizontal: 24 }, 
  warningTitle: { fontSize: 18, fontWeight: 'bold', color: '#ef4444', marginTop: 16, marginBottom: 8 },
  warningText: { fontSize: 15, color: '#991b1b', textAlign: 'center', lineHeight: 22 },
});

export const SyncImpressionScreen = () => {
  const navigation = useNavigation();
  const route = useRoute();
  const { firebaseUser } = useFirebaseAuthContext();
  const { waitForSignal } = useSignalsContext();
  
  // 👑 获取全局语音引擎
  const { requestVoiceInput } = useVoiceContext();

  const user = route.params?.user || { name: 'Target', id: null };

  const [step, setStep] = useState('input');
  const [inputText, setInputText] = useState('');
  const [parsedData, setParsedData] = useState(null);

  const pulseOpacity = useSharedValue(1);
  useEffect(() => {
    if (step === 'processing') {
      pulseOpacity.value = withRepeat(withSequence(withTiming(0.3, {duration: 800}), withTiming(1, {duration: 800})), -1, true);
    }
  }, [step, pulseOpacity]);
  const animatedPulse = useAnimatedStyle(() => ({ opacity: pulseOpacity.value }));

  const handleSubmit = useCallback(async () => {
    if (!inputText.trim() || !firebaseUser || !user.id) return;
    
    Keyboard.dismiss();
    setStep('processing');

    try {
      const contactId = user.id;

      // 1. 发送文本，获取 Task ID
      const syncRes = await ContactsAPI.syncImpression(contactId, inputText);
      const taskId = syncRes.task_id;

      // 2. 挂起监听，等待 RTDB 风铃
      waitForSignal(taskId, async (payload, eventType) => {
        console.log('payload', payload);
        console.log('eventType', eventType);
        if (eventType === "impression_ready") {
          try {
            // 3. 提取阅后即焚数据
            const claimRes = await ContactsAPI.claimImpression(contactId, taskId);
            
            // ⚠️ 临时 Mock：等接了前端 KMS 再改成真实的解密逻辑
            const rawPayload = claimRes.data.encrypted_payload;

            console.log('rawPayload', rawPayload);
            
            const finalData = typeof rawPayload === 'string' ? JSON.parse(rawPayload) : rawPayload;

            if (finalData.is_garbage) {
              setParsedData(finalData);
              setStep('rejected');
            } else {
              setParsedData(finalData);
              setStep('echo');
            }

          } catch (claimError) {
            console.error("提取失败:", claimError);
            Alert.alert("Void Error", "Failed to retrieve the echo. It may have faded.");
            setStep('input');
          }
        } 
        else if (eventType === "impression_error") {
          setParsedData({
            is_garbage: true,
            warning_level: "system_error",
            warning_message: payload.message || "The deep sea is too noisy right now."
          });
          setStep('rejected');
        }
      });

    } catch (error) {
      console.error("提交印象失败:", error);
      Alert.alert("Sync Failed", error.message);
      setStep('input');
    }
  }, [firebaseUser, user, waitForSignal, inputText]);

  const removeTrait = (category, indexToRemove) => {
    setParsedData((prev) => ({
      ...prev,
      traits_added: {
        ...prev.traits_added,
        [category]: prev.traits_added[category].filter((_, index) => index !== indexToRemove)
      }
    }));
  };

  const removePreference = (type, indexToRemove) => {
    setParsedData((prev) => ({
      ...prev,
      sender_preferences: {
        ...prev.sender_preferences,
        [type]: prev.sender_preferences[type].filter((_, index) => index !== indexToRemove)
      }
    }));
  };

  const commitToVoid = async () => {
    try {
      const contactId = user.id;
      
      const payload = {
        raw_impression_payload: {
           raw_text: inputText,
           updated_dimensions: parsedData.updated_dimensions,
           traits_added: { 
             public: parsedData.traits_added?.public || [], 
             private: parsedData.traits_added?.private || [] 
           },
           sender_preferences: parsedData.sender_preferences
        },
        raw_perspective_snapshot: {
           dimensions: parsedData.updated_dimensions,
           public_traits: parsedData.traits_added?.public || [],
           private_traits: parsedData.traits_added?.private || [] 
        },
        attitudes_to_embed: [
          ...(parsedData.sender_preferences?.likes || []).map(item => ({...item, type: 'like'})),
          ...(parsedData.sender_preferences?.dislikes || []).map(item => ({...item, type: 'dislike'}))
        ]
      };
      
      await ContactsAPI.commitImpression(contactId, payload);
      
      navigation.goBack();
    } catch (error) {
      Alert.alert("Commit Failed", "Could not commit to void.");
    }
  };

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <SafeAreaView edges={['top']} style={{ backgroundColor: 'transparent' }} />
      
      <View style={styles.header}>
        <TouchableOpacity style={styles.iconBtn} onPress={() => navigation.goBack()} disabled={step === 'processing'}>
          <ArrowLeft size={20} color={step === 'processing' ? THEME.colors.border : THEME.colors.text_primary} />
        </TouchableOpacity>
        {step !== 'input' && <Text style={styles.headerTitle}>Impression Sync</Text>}
        <View style={{ width: 38 }} />
      </View>

      <View style={styles.content}>
        
        {step === 'input' && (
          <Animated.View style={{ flex: 1 }} entering={FadeInDown} exiting={FadeOut}>
            <Text style={styles.inputPrompt}>What's on your mind regarding {user.name}?</Text>
            <Text style={styles.inputSub}>Log interactions, unfiltered thoughts, or subtle shifts in frequency. Echo will refine the map securely.</Text>
            
            <View style={styles.inputArea}>
              <TextInput
                style={styles.textInput}
                placeholder="Today at the gym, I noticed..."
                placeholderTextColor={THEME.colors.text_disabled}
                multiline autoFocus value={inputText} onChangeText={setInputText}
              />
              <View style={styles.inputToolbar}>
                
                {/* 👑 修改点：调用全局语音工作站，并将结果智能追加到文本框 */}
                <TouchableOpacity 
                  style={styles.micBtn} 
                  onPress={() => {
                    Keyboard.dismiss(); // 1. 先强制收起软键盘
                    
                    // 2. 稍微等 100 毫秒，让键盘收起的动画走完，再弹 Modal 会极其丝滑
                    setTimeout(() => {
                      requestVoiceInput((text) => {
                        setInputText(prev => prev ? `${prev} ${text}` : text);
                      });
                    }, 100);
                  }}
                >
                  <Mic size={20} color={THEME.colors.text_secondary} />
                </TouchableOpacity>
                
                <TouchableOpacity style={[styles.submitBtn, !inputText.trim() && styles.submitBtnDisabled]} onPress={handleSubmit} disabled={!inputText.trim()}>
                  <Send size={18} color="#fff" style={{ marginLeft: -2 }} />
                </TouchableOpacity>
              </View>
            </View>
          </Animated.View>
        )}

        {step === 'processing' && (
          <Animated.View style={styles.processingContainer} entering={FadeIn} exiting={FadeOut}>
            <Animated.View style={animatedPulse}><BrainCircuit size={64} color={THEME.colors.accent} /></Animated.View>
            <Text style={styles.processingText}>Parsing Frequency...</Text>
          </Animated.View>
        )}

        {step === 'echo' && parsedData && (
          <Animated.ScrollView 
            style={styles.confirmContainer} 
            contentContainerStyle={{ paddingHorizontal: 24, paddingTop: 64, paddingBottom: Platform.OS === 'ios' ? 40 : 24 }} 
            entering={FadeInDown} showsVerticalScrollIndicator={false}
          >
            <View style={styles.echoBox}>
              <View style={styles.echoHeader}>
                <BrainCircuit size={18} color="#475569" />
                <Text style={styles.echoTitle}>Echo's Understanding</Text>
              </View>
              <Text style={styles.echoText}>"{parsedData.confirmation_prompt}"</Text>
            </View>

            <View style={styles.dataSection}>
              <View style={styles.dataTitleRow}><Activity size={14} color={THEME.colors.text_disabled}/><Text style={styles.dataTitle}>Objective Reality Anchor</Text></View>
              {Object.entries(parsedData.updated_dimensions || {}).map(([key, val]) => (
                <View key={key} style={styles.dimRow}>
                  <Text style={styles.dimLabel}>{key}</Text>
                  <Text style={[styles.dimScore, val === 0 && { color: THEME.colors.text_disabled }]}>{val}/10</Text>
                </View>
              ))}
            </View>

            {(parsedData.traits_added?.public ?? []).length > 0 && (
              <View style={styles.dataSection}>
                <View style={styles.dataTitleRow}><Eye size={14} color={THEME.colors.text_disabled}/><Text style={styles.dataTitle}>Public Surface Traits</Text></View>
                <View style={styles.tagContainer}>
                  {parsedData.traits_added.public.map((t, i) => (
                    <View key={`pub-${i}`} style={[styles.tagBase, styles.tagPublic]}>
                      <Text style={styles.tagPublicText}>{t}</Text>
                      <TouchableOpacity onPress={() => removeTrait('public', i)}>
                        <X size={14} color="#059669" />
                      </TouchableOpacity>
                    </View>
                  ))}
                </View>
              </View>
            )}

            {(parsedData.traits_added?.private ?? []).length > 0 && (
              <View style={styles.dataSection}>
                <View style={styles.dataTitleRow}><EyeOff size={14} color={THEME.colors.text_disabled}/><Text style={styles.dataTitle}>Confidential Deep Traits</Text></View>
                <View style={styles.tagContainer}>
                  {parsedData.traits_added.private.map((t, i) => (
                    <View key={`priv-${i}`} style={[styles.tagBase, styles.tagPrivate]}>
                      <Text style={styles.tagPrivateText}>{t}</Text>
                      <TouchableOpacity onPress={() => removeTrait('private', i)}>
                        <X size={14} color="#db2777" />
                      </TouchableOpacity>
                    </View>
                  ))}
                </View>
              </View>
            )}

            {((parsedData.sender_preferences?.likes ?? []).length > 0 || (parsedData.sender_preferences?.dislikes ?? []).length > 0) && (
              <View style={styles.dataSection}>
                <View style={styles.dataTitleRow}>
                  <BrainCircuit size={14} color={THEME.colors.text_disabled}/>
                  <Text style={styles.dataTitle}>Your Extracted Preferences</Text>
                </View>
                <View style={styles.tagContainer}>
                  
                  {(parsedData.sender_preferences?.likes ?? []).map((item, i) => (
                    <View key={`like-${i}`} style={[styles.tagBase, styles.tagLike]}>
                      {item.scope === 'global' ? <Globe size={12} color="#2563eb" /> : <Target size={12} color="#2563eb" />}
                      <Text style={styles.tagLikeText}>{item.text}</Text>
                      <TouchableOpacity onPress={() => removePreference('likes', i)}>
                        <X size={14} color="#2563eb" />
                      </TouchableOpacity>
                    </View>
                  ))}

                  {(parsedData.sender_preferences?.dislikes ?? []).map((item, i) => (
                    <View key={`dislike-${i}`} style={[styles.tagBase, styles.tagDislike]}>
                      {item.scope === 'global' ? <Globe size={12} color="#e11d48" /> : <Target size={12} color="#e11d48" />}
                      <Text style={styles.tagDislikeText}>{item.text}</Text>
                      <TouchableOpacity onPress={() => removePreference('dislikes', i)}>
                        <X size={14} color="#e11d48" />
                      </TouchableOpacity>
                    </View>
                  ))}

                </View>
              </View>
            )}

            <View style={styles.actionRow}>
              <TouchableOpacity style={styles.btnSecondary} onPress={() => setStep('input')}>
                <Text style={styles.btnSecondaryText}>Recalibrate</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.btnPrimary} onPress={commitToVoid}>
                <Text style={styles.btnPrimaryText}>Commit to Void</Text>
              </TouchableOpacity>
            </View>

          </Animated.ScrollView>
        )}

        {step === 'rejected' && parsedData && (
          <Animated.View entering={FadeInDown} style={styles.warningBox}>
            <AlertTriangle size={48} color="#ef4444" />
            <Text style={styles.warningTitle}>Signal Rejected</Text>
            <Text style={styles.warningText}>{parsedData.warning_message}</Text>
            
            <TouchableOpacity 
              style={[styles.btnSecondary, { marginTop: 32, width: '100%', borderColor: '#fecaca' }]} 
              onPress={() => setStep('input')}
            >
              <Text style={[styles.btnSecondaryText, { color: '#ef4444' }]}>Try Again</Text>
            </TouchableOpacity>
          </Animated.View>
        )}

      </View>
    </KeyboardAvoidingView>
  );
};