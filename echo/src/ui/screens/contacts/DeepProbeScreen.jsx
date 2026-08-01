import React, { useState, useEffect, useCallback } from 'react';
import { 
  StyleSheet, Text, View, TextInput, TouchableOpacity, 
  KeyboardAvoidingView, Platform, ScrollView, Keyboard, ActivityIndicator, Alert
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { 
  ArrowLeft, Mic, Compass, Send, AlertTriangle, Fingerprint, 
  CheckCircle2, Crown, Zap, RefreshCw, MessageCircle
} from 'lucide-react-native';
import Animated, { 
  FadeIn, FadeInDown, FadeOut, useSharedValue, 
  useAnimatedStyle, withRepeat, withTiming, withSequence 
} from 'react-native-reanimated';
import { useNavigation, useRoute } from '@react-navigation/native';

// 👑 引入 V2 的 API 和 Context
import { useFirebaseAuthContext } from '@/wrappers/FirebaseAuthContext';
import { useSignalsContext } from '@/wrappers/SignalsContext';
import { useVoiceContext } from '@/wrappers/VoiceContext';
import { ContactsAPI } from '@/api';
import { THEME } from '@/constants';

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: THEME.colors.bg_paper },
  header: { 
    height: 56, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', 
    paddingHorizontal: 24, zIndex: 100, elevation: 10, backgroundColor: THEME.colors.bg_paper, 
  },
  iconBtn: { padding: 8, borderRadius: 20, backgroundColor: THEME.colors.bg_card, borderWidth: 1, borderColor: THEME.colors.border },
  headerTitle: { fontSize: 16, fontWeight: 'bold', color: THEME.colors.text_primary, letterSpacing: 1, textTransform: 'uppercase' },
  
  scrollContent: { paddingHorizontal: 24, paddingTop: 40, paddingBottom: Platform.OS === 'ios' ? 40 : 24 },

  title: { fontSize: 28, fontWeight: '900', color: THEME.colors.text_primary, marginBottom: 12, lineHeight: 34 },
  subtitle: { fontSize: 15, color: THEME.colors.text_secondary, marginBottom: 32, lineHeight: 22 },

  inputArea: { backgroundColor: '#fff', borderRadius: 24, padding: 20, borderWidth: 1, borderColor: THEME.colors.border, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.03, shadowRadius: 8, elevation: 2, marginBottom: 24, minHeight: 220 },
  textInput: { flex: 1, fontSize: 16, color: THEME.colors.text_primary, lineHeight: 24, textAlignVertical: 'top' },
  inputToolbar: { flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center', paddingTop: 16, borderTopWidth: 1, borderTopColor: '#f5f5f4' },
  submitBtn: { width: 48, height: 48, borderRadius: 24, backgroundColor: THEME.colors.bg_contrast, alignItems: 'center', justifyContent: 'center' },
  submitBtnDisabled: { backgroundColor: '#e7e5e4' },

  centerContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingTop: 80 },
  processingText: { marginTop: 24, fontSize: 16, fontWeight: '600', color: THEME.colors.text_secondary, letterSpacing: 2, textTransform: 'uppercase', textAlign: 'center' },

  cardBox: { backgroundColor: '#f8fafc', borderRadius: 24, padding: 24, borderWidth: 1, borderColor: '#e2e8f0', marginBottom: 24 },
  cardHeaderRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 16 },
  cardTitle: { fontSize: 14, fontWeight: 'bold', color: '#475569', textTransform: 'uppercase', letterSpacing: 1 },
  cardText: { fontSize: 15, color: THEME.colors.text_primary, lineHeight: 24, fontWeight: '500' },

  tacticCard: { backgroundColor: '#fff', padding: 16, borderRadius: 16, borderWidth: 2, borderColor: '#f1f5f9', marginBottom: 12 },
  tacticCardActive: { borderColor: THEME.colors.accent, backgroundColor: '#f5f3ff' },
  tacticHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  tacticLabel: { fontSize: 12, fontWeight: '900', textTransform: 'uppercase', letterSpacing: 1 },
  tacticText: { fontSize: 15, color: THEME.colors.text_primary, lineHeight: 22, fontWeight: '500' },

  directiveContainer: { marginTop: 12, marginBottom: 24, padding: 16, backgroundColor: '#fefce8', borderRadius: 16, borderWidth: 1, borderColor: '#fef08a' },
  directiveHeader: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 8 },
  directiveTitle: { fontSize: 12, fontWeight: 'bold', color: '#b45309', textTransform: 'uppercase', letterSpacing: 1 },
  directiveFakeInput: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#fff', borderRadius: 12, paddingHorizontal: 16, height: 48, borderWidth: 1, borderColor: '#fef08a' },
  directivePlaceholder: { fontSize: 14, color: '#ca8a04', opacity: 0.8 },
  directiveInputWrapper: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderRadius: 12, borderWidth: 1, borderColor: '#fef08a', paddingRight: 8 },
  directiveTextInput: { flex: 1, height: 48, paddingHorizontal: 16, fontSize: 14, color: THEME.colors.text_primary },
  regenerateBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#ca8a04', alignItems: 'center', justifyContent: 'center' },

  actionRow: { flexDirection: 'row', gap: 12, marginTop: 12 },
  btnSecondary: { flex: 1, height: 56, borderRadius: 28, borderWidth: 2, borderColor: '#e2e8f0', alignItems: 'center', justifyContent: 'center' },
  btnSecondaryText: { fontSize: 16, fontWeight: 'bold', color: '#64748b' },
  btnPrimary: { flex: 2, height: 56, borderRadius: 28, backgroundColor: THEME.colors.bg_contrast, alignItems: 'center', justifyContent: 'center' },
  btnPrimaryDisabled: { backgroundColor: '#cbd5e1' },
  btnPrimaryText: { fontSize: 16, fontWeight: 'bold', color: '#fff' },

  finalTitle: { fontSize: 24, fontWeight: '900', color: THEME.colors.text_primary, marginTop: 24, marginBottom: 12 },
  finalText: { fontSize: 16, color: THEME.colors.text_secondary, textAlign: 'center', lineHeight: 24, paddingHorizontal: 24 },

  upsellOverlay: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(255,255,255,0.95)', zIndex: 999, justifyContent: 'center', padding: 32 },
  upsellContent: { alignItems: 'center' },
  upsellTitle: { fontSize: 24, fontWeight: '900', color: '#ca8a04', marginTop: 16, marginBottom: 12 },
  upsellText: { fontSize: 15, color: THEME.colors.text_secondary, textAlign: 'center', lineHeight: 24, marginBottom: 32 },
});

export const DeepProbeScreen = () => {
  const navigation = useNavigation();
  const route = useRoute();
  
  const { firebaseUser } = useFirebaseAuthContext();
  const { waitForSignal } = useSignalsContext();
  const { requestVoiceInput } = useVoiceContext();
  
  const user = route.params?.user || { name: 'Target', id: null };

  const [isPremium, setIsPremium] = useState(true);
  const [showUpsell, setShowUpsell] = useState(false);

  // 👑 V2 极简状态流: 'input' | 'processing' | 'mismatch' | 'audit' | 'submitted'
  const [step, setStep] = useState('input');
  
  const [inputText, setInputText] = useState('');
  const [draftTaskId, setDraftTaskId] = useState(null); // 存储供 deploy 使用的提货码
  const [parsedData, setParsedData] = useState(null);
  const [selectedTactic, setSelectedTactic] = useState(null);

  const [directiveText, setDirectiveText] = useState('');
  const [isRegenerating, setIsRegenerating] = useState(false);

  // 呼吸灯动画
  const pulseOpacity = useSharedValue(1);
  useEffect(() => {
    if (step === 'processing' || isRegenerating) {
      pulseOpacity.value = withRepeat(withSequence(withTiming(0.3, {duration: 800}), withTiming(1, {duration: 800})), -1, true);
    } else {
      pulseOpacity.value = 1;
    }
  }, [step, isRegenerating]);
  const animatedPulse = useAnimatedStyle(() => ({ opacity: pulseOpacity.value }));

  const handleBack = useCallback(() => {
    Keyboard.dismiss();
    if (showUpsell) { setShowUpsell(false); return; }
    if (step === 'input') { navigation.goBack(); }
    else if (step === 'audit' || step === 'mismatch') { setStep('input'); setSelectedTactic(null); setDirectiveText(''); }
    else navigation.goBack(); // submitted 状态下直接返回
  }, [step, navigation, showUpsell]);


  // 👑 V2: 提交倾诉，生成神谕草案
  const submitProbe = useCallback(async () => {
    if (!inputText.trim() || !firebaseUser || !user.id) return;
    Keyboard.dismiss();
    setStep('processing');

    try {
      const contactId = user.id;
      // V2 payload 极简，AI 自动判定一切
      const payload = { raw_tension: inputText };

      // 1. 发送异步请求
      const draftRes = await ContactsAPI.draftProbeV2(contactId, payload);
      const taskId = draftRes.task_id;
      setDraftTaskId(taskId); // 保存 ID 用于最终发牌

      // 2. 挂起监听 V2 风铃
      waitForSignal(taskId, async (signalPayload, eventType) => {
        if (eventType === "v2_probe_draft_ready") {
          // 👑 引入 150ms 优雅缓冲，给后端的分布式 Firestore 写入多一丁点扩散时间，防止 404 Race Condition
          setTimeout(async () => {
            try {
              // 3. 去保险箱安全提货（只读不删）
              const claimRes = await ContactsAPI.claimProbeDraftV2(contactId, taskId);
              
              if (claimRes.status === 'reject') {
                setParsedData(claimRes);
                setStep('mismatch');
              } else {
                setParsedData(claimRes);
                setStep('audit');
              }
            } catch (error) {
              Alert.alert("Oracle Error", "Failed to retrieve the draft. It may have faded.");
              setStep('input');
            }
          }, 150);
        } 
        else if (eventType === "v2_probe_draft_error") {
          Alert.alert("Interference", signalPayload.message || "Oracle interference detected. Please try adjusting your knot.");
          setStep('input');
        }
      });

    } catch (error) {
      Alert.alert("Sync Failed", error.message);
      setStep('input');
    }
  }, [firebaseUser, user, inputText, waitForSignal]);

  // 👑 V2: 携带过往上下文重新生成
  const handleRegenerate = useCallback(async () => {
    if (!directiveText.trim() || !firebaseUser || !user.id) return;
    Keyboard.dismiss();
    setIsRegenerating(true);
    setSelectedTactic(null); 

    try {
      const contactId = user.id;
      const payload = {
        raw_tension: inputText,
        directive: directiveText,
        previous_tactics: parsedData?.tactics || [],
        previous_analysis: parsedData?.analysis
      };

      const draftRes = await ContactsAPI.draftProbeV2(contactId, payload);
      const taskId = draftRes.task_id;
      setDraftTaskId(taskId); // 更新提货码

      waitForSignal(taskId, async (signalPayload, eventType) => {
        if (eventType === "v2_probe_draft_ready") {
          // 👑 重新生成同样引入 150ms 优雅防抖缓冲，彻底降服延迟竞态
          setTimeout(async () => {
            try {
              const claimRes = await ContactsAPI.claimProbeDraftV2(contactId, taskId);
              setIsRegenerating(false);
              setDirectiveText(''); 
              
              if (claimRes.status === 'reject') {
                Alert.alert("Oracle Refusal", claimRes.reject_reason || "Invalid tactical directive.");
              } else {
                setParsedData(claimRes);
              }
            } catch (error) {
              setIsRegenerating(false);
              Alert.alert("Oracle Error", "Failed to retrieve the regenerated tactics.");
            }
          }, 150);
        } else if (eventType === "v2_probe_draft_error") {
          setIsRegenerating(false);
          setDirectiveText(''); 
          Alert.alert("Interference", signalPayload.message || "Oracle interference detected.");
        }
      });

    } catch (error) {
      setIsRegenerating(false);
      Alert.alert("Regeneration Failed", error.message);
    }
  }, [firebaseUser, user, inputText, directiveText, parsedData, waitForSignal]);

  // 👑 V2: 拍板！正式部署雷达到非对称时间线
  const confirmFinalSubmit = async () => {
    if (!selectedTactic || !draftTaskId || !firebaseUser || !user.id) return;
    setStep('processing');
    
    try {
      // API 请求：只需要联系人 ID、提货码 和 选中的 Tactic ID 
      await ContactsAPI.deployProbeV2(user.id, draftTaskId, selectedTactic);
      
      // 不阻塞等待结果，发牌动作瞬间返回并提示成功
      setStep('submitted');
    } catch (error) {
      Alert.alert("Deployment Failed", error.message);
      setStep('audit');
    }
  };


  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <SafeAreaView edges={['top']} style={{ backgroundColor: 'transparent' }} />
      
      <View style={styles.header}>
        <TouchableOpacity style={styles.iconBtn} onPress={handleBack} disabled={step === 'processing' || isRegenerating}>
          <ArrowLeft size={20} color={THEME.colors.text_primary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Anonymous Probe</Text>
        <View style={{ width: 38 }} />
      </View>

      <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        
        {/* ================= 1. INPUT (完全接管起点) ================= */}
        {step === 'input' && (
          <Animated.View entering={FadeInDown} exiting={FadeOut}>
            <Text style={styles.title}>What's the tension?</Text>
            <Text style={styles.subtitle}>Describe the exact uncertainty you want Echo to decode. The Oracle will generate a completely anonymous hypothetical scenario for {user.name} to answer.</Text>

            <View style={styles.inputArea}>
              <TextInput
                style={styles.textInput} 
                placeholder="E.g., They didn't reply to my message yesterday, did I say something wrong?" 
                placeholderTextColor={THEME.colors.text_disabled}
                multiline 
                autoFocus 
                value={inputText} 
                onChangeText={setInputText}
              />
              
              <View style={{ marginTop: 12, paddingHorizontal: 4, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <Text style={{ flex: 1, fontSize: 11, color: THEME.colors.text_disabled, lineHeight: 16 }}>
                      * Identifiers will be cryptographically stripped.
                  </Text>
                  <View style={{ marginLeft: 16, alignItems: 'flex-end' }}>
                      <Text style={{ fontSize: 11, fontWeight: 'bold', color: THEME.colors.accent, textTransform: 'uppercase' }}>
                          Calibrations
                      </Text>
                      <Text style={{ fontSize: 12, color: THEME.colors.text_secondary, fontVariant: ['tabular-nums'] }}>2 / 3</Text>
                  </View>
              </View>
                
              <View style={[styles.inputToolbar, { justifyContent: 'space-between' }]}>
                <TouchableOpacity 
                  style={{ padding: 12, backgroundColor: '#f3f4f6', borderRadius: 24 }}
                  onPress={() => {
                    Keyboard.dismiss(); 
                    setTimeout(() => {
                      requestVoiceInput((text) => setInputText(prev => prev ? `${prev} ${text}` : text));
                    }, 100);
                  }}
                >
                  <Mic size={20} color={THEME.colors.text_secondary} />
                </TouchableOpacity>

                <TouchableOpacity style={[styles.submitBtn, !inputText.trim() && styles.submitBtnDisabled]} onPress={submitProbe} disabled={!inputText.trim()}>
                  <Send size={18} color="#fff" style={{ marginLeft: -2 }} />
                </TouchableOpacity>
              </View>
            </View>
          </Animated.View>
        )}

        {/* ================= 2. PROCESSING ================= */}
        {step === 'processing' && (
          <Animated.View style={styles.centerContainer} entering={FadeIn} exiting={FadeOut}>
            <Animated.View style={animatedPulse}><Compass size={64} color={THEME.colors.accent} /></Animated.View>
            <Text style={styles.processingText}>Calibrating Oracle...</Text>
          </Animated.View>
        )}

        {/* ================= 3. MISMATCH WARNING ================= */}
        {step === 'mismatch' && parsedData && (
          <Animated.View entering={FadeInDown} exiting={FadeOut}>
            <View style={[styles.cardBox, { borderColor: '#fde68a', backgroundColor: '#fffbeb' }]}>
              <View style={styles.cardHeaderRow}>
                <AlertTriangle size={24} color="#f59e0b" />
                <Text style={[styles.cardTitle, { color: '#b45309' }]}>Signal Intercepted</Text>
              </View>
              <Text style={[styles.cardText, { color: '#92400e' }]}>{parsedData.reject_reason || "Unable to extract a valid knot."}</Text>
            </View>
            <Text style={styles.subtitle}>To proceed safely, please modify your input.</Text>
            
            <View style={styles.actionRow}>
              <TouchableOpacity style={styles.btnPrimary} onPress={() => setStep('input')}>
                <Text style={styles.btnPrimaryText}>Edit Text</Text>
              </TouchableOpacity>
            </View>
          </Animated.View>
        )}

        {/* ================= 4. ECHO AUDIT & TACTICAL OPTIONS ================= */}
        {step === 'audit' && parsedData && (
          <Animated.View entering={FadeInDown} exiting={FadeOut} style={isRegenerating ? { opacity: 0.5 } : {}}>
            <View style={styles.cardBox}>
              <View style={styles.cardHeaderRow}>
                <Compass size={20} color="#475569" />
                <Text style={styles.cardTitle}>Oracle's Pre-Audit</Text>
              </View>
              
              {/* 👑 显示自动推断出的核心话题 */}
              {(parsedData.probe_title || parsedData.inferred_category) && (
                <View style={{ backgroundColor: '#e2e8f0', alignSelf: 'flex-start', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 12, marginBottom: 12 }}>
                  <Text style={{ fontSize: 12, fontWeight: 'bold', color: '#475569', textTransform: 'uppercase', letterSpacing: 0.5 }}>
                    File: {parsedData.probe_title || parsedData.inferred_category}
                  </Text>
                </View>
              )}

              <Text style={styles.cardText}>{parsedData.analysis}</Text>
            </View>

            <View style={{ marginBottom: 12 }}><Text style={{ fontSize: 12, fontWeight: 'bold', color: THEME.colors.text_disabled, textTransform: 'uppercase', letterSpacing: 1.5 }}>Select Camouflaged Question</Text></View>
            
            {/* 👑 V2 极简：只有无痕伪装的纯文本 */}
            {parsedData.tactics?.map((tactic) => (
              <TouchableOpacity 
                key={tactic.id} style={[styles.tacticCard, selectedTactic === tactic.id && styles.tacticCardActive]} 
                activeOpacity={0.7} onPress={() => !isRegenerating && setSelectedTactic(tactic.id)}
              >
                <View style={styles.tacticHeader}>
                  <Text style={[styles.tacticLabel, { color: THEME.colors.accent }]}>Option {tactic.id}</Text>
                  {selectedTactic === tactic.id && <CheckCircle2 size={18} color={THEME.colors.accent} />}
                </View>
                <Text style={styles.tacticText}>"{tactic.text}"</Text>
              </TouchableOpacity>
            ))}

            <View style={styles.directiveContainer}>
              <View style={styles.directiveHeader}>
                <Crown size={14} color="#ca8a04" />
                <Text style={styles.directiveTitle}>Fine-Tune Oracle (Premium)</Text>
              </View>
              
              {!isPremium ? (
                <TouchableOpacity activeOpacity={0.8} onPress={() => setShowUpsell(true)} style={styles.directiveFakeInput}>
                  <Text style={styles.directivePlaceholder}>E.g., "Make the scenario more abstract..."</Text>
                  <Zap size={18} color="#ca8a04" />
                </TouchableOpacity>
              ) : (
                <View style={styles.directiveInputWrapper}>
                  <TextInput 
                    style={styles.directiveTextInput} placeholder="E.g., Make it sound more casual..."
                    placeholderTextColor="#ca8a04" value={directiveText} onChangeText={setDirectiveText}
                  />
                  <TouchableOpacity style={[styles.regenerateBtn, !directiveText.trim() && { opacity: 0.5 }]} disabled={!directiveText.trim() || isRegenerating} onPress={handleRegenerate}>
                    {isRegenerating ? <ActivityIndicator size="small" color="#fff" /> : <RefreshCw size={16} color="#fff" />}
                  </TouchableOpacity>
                </View>
              )}
            </View>

            <View style={[styles.actionRow, { marginTop: 12 }]}>
              <TouchableOpacity style={styles.btnSecondary} onPress={() => setStep('input')}><Text style={styles.btnSecondaryText}>Recalibrate</Text></TouchableOpacity>
              <TouchableOpacity style={[styles.btnPrimary, !selectedTactic && styles.btnPrimaryDisabled]} onPress={confirmFinalSubmit} disabled={!selectedTactic || isRegenerating}>
                <Fingerprint size={18} color="#fff" style={{marginRight: 8}}/>
                <Text style={styles.btnPrimaryText}>Execute Probe</Text>
              </TouchableOpacity>
            </View>
          </Animated.View>
        )}

        {/* ================= 5. SUBMITTED ================= */}
        {step === 'submitted' && (
          <Animated.View style={styles.centerContainer} entering={FadeIn}>
            <CheckCircle2 size={72} color="#10b981" />
            <Text style={styles.finalTitle}>Probe Deployed</Text>
            
            <Text style={styles.finalText}>
              The probe has been placed into your Session Stream. Echo will notify you once a resonance is detected.
            </Text>

            {/* 👑 V2 文案适配：结合 Timeline 和 DM 解释接下来的流程 */}
            <View style={{ marginTop: 24, padding: 16, backgroundColor: '#eff6ff', borderRadius: 16, borderWidth: 1, borderColor: '#bfdbfe', width: '85%' }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                <MessageCircle size={16} color="#3b82f6" />
                <Text style={{ fontSize: 13, fontWeight: 'bold', color: '#2563eb', textTransform: 'uppercase' }}>What happens next?</Text>
              </View>
              <Text style={{ fontSize: 13, color: '#1e40af', lineHeight: 20 }}>
                If {user.name || 'they'} answer this anonymous question, the Oracle's Verdict will appear directly in your Chat Room stream. If you feel comfortable with the result, you can instantly break the mask and follow up with a Direct Message.
              </Text>
            </View>
            
            <TouchableOpacity style={[styles.btnSecondary, { marginTop: 40, width: '85%' }]} onPress={() => navigation.goBack()}>
              <Text style={styles.btnSecondaryText}>Return to Console</Text>
            </TouchableOpacity>
          </Animated.View>
        )}

      </ScrollView>

      {/* 👑 Upsell Overlay */}
      {showUpsell && (
        <Animated.View entering={FadeIn} style={styles.upsellOverlay}>
          <View style={styles.upsellContent}>
            <Crown size={64} color="#eab308" />
            <Text style={styles.upsellTitle}>Direct the Oracle</Text>
            <Text style={styles.upsellText}>
              Standard probes use default stealth scripts. Upgrade to Premium to give the Oracle specific directives and infinitely regenerate tactical responses.
            </Text>
            <TouchableOpacity style={[styles.btnPrimary, { width: '100%' }]} onPress={() => { setIsPremium(true); setShowUpsell(false); }}>
              <Text style={styles.btnPrimaryText}>Unlock Premium</Text>
            </TouchableOpacity>
            <TouchableOpacity style={{ marginTop: 24 }} onPress={() => setShowUpsell(false)}>
              <Text style={{ color: THEME.colors.text_secondary, fontWeight: 'bold' }}>Maybe Later</Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
      )}
    </KeyboardAvoidingView>
  );
};