import React, { useState, useEffect, useCallback } from 'react';
import { 
  StyleSheet, Text, View, TextInput, TouchableOpacity, 
  KeyboardAvoidingView, Platform, ScrollView, Keyboard, ActivityIndicator, Alert
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { 
  ArrowLeft, Flame, Briefcase, Users, ScanFace, Mic,
  Compass, Send, AlertTriangle, Fingerprint, CheckCircle2,
  Shield, UserCircle, Crown, Zap, RefreshCw, Unlock,
} from 'lucide-react-native';
import Animated, { 
  FadeIn, FadeInDown, FadeOut, useSharedValue, 
  useAnimatedStyle, withRepeat, withTiming, withSequence 
} from 'react-native-reanimated';
import { useNavigation, useRoute } from '@react-navigation/native';

// 👑 新增：引入必要的 API 和 Context
import { useFirebaseAuthContext } from '@/wrappers/FirebaseAuthContext';
import { useSignalsContext } from '@/wrappers/SignalsContext';
import { useVoiceContext } from '@/wrappers/VoiceContext';
import { ContactsAPI } from '@/api/Contacts';
import { THEME } from '@/constants';

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: THEME.colors.bg_paper },
  header: { 
    height: 56, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', 
    paddingHorizontal: 24, zIndex: 100, elevation: 10, backgroundColor: THEME.colors.bg_paper, 
  },
  iconBtn: { padding: 8, borderRadius: 20, backgroundColor: THEME.colors.bg_card, borderWidth: 1, borderColor: THEME.colors.border },
  headerTitle: { fontSize: 16, fontWeight: 'bold', color: THEME.colors.text_primary, letterSpacing: 1, textTransform: 'uppercase' },
  
  scrollContent: { paddingHorizontal: 24, paddingTop: 64, paddingBottom: Platform.OS === 'ios' ? 40 : 24 },

  title: { fontSize: 28, fontWeight: '900', color: THEME.colors.text_primary, marginBottom: 12, lineHeight: 34 },
  subtitle: { fontSize: 15, color: THEME.colors.text_secondary, marginBottom: 32, lineHeight: 22 },

  catTitleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  catSectionTitle: { fontSize: 12, fontWeight: 'bold', color: THEME.colors.text_disabled, textTransform: 'uppercase', letterSpacing: 1.5 },
  
  catCard: { flexDirection: 'row', alignItems: 'center', padding: 20, backgroundColor: '#fff', borderRadius: 24, borderWidth: 1, borderColor: THEME.colors.border, marginBottom: 16, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.02, shadowRadius: 8, elevation: 2 },
  catIconBox: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', marginRight: 16 },
  catTextContent: { flex: 1 },
  catName: { fontSize: 16, fontWeight: 'bold', color: THEME.colors.text_primary, marginBottom: 4 },
  catDesc: { fontSize: 13, color: THEME.colors.text_secondary, lineHeight: 18 },

  camouflageSection: { marginBottom: 24 },
  segmentedControl: { flexDirection: 'row', backgroundColor: '#f1f5f9', borderRadius: 16, padding: 4 },
  segmentBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 12, borderRadius: 12 },
  segmentBtnActive: { backgroundColor: '#fff', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 4, elevation: 2 },
  segmentText: { fontSize: 14, fontWeight: '600', color: THEME.colors.text_disabled },
  segmentTextActive: { color: THEME.colors.text_primary },
  camouflageHint: { fontSize: 12, color: THEME.colors.text_secondary, marginTop: 8, fontStyle: 'italic', paddingHorizontal: 4 },

  inputArea: { backgroundColor: '#fff', borderRadius: 24, padding: 20, borderWidth: 1, borderColor: THEME.colors.border, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.03, shadowRadius: 8, elevation: 2, marginBottom: 24, minHeight: 200 },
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
  tacticText: { fontSize: 14, color: THEME.colors.text_secondary, lineHeight: 22 },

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

const CATEGORIES = [
  { id: 'attraction', name: 'Hormones & Attraction', desc: 'Unspoken tension, romantic boundaries, or physical attraction.', icon: Flame, color: '#ec4899', bg: '#fdf2f8' },
  { id: 'professional', name: 'Professional & Academic', desc: 'Startup equity, credit sharing, or career alliances.', icon: Briefcase, color: '#3b82f6', bg: '#eff6ff' },
  { id: 'social', name: 'Social & Allegiance', desc: 'In-group dynamics, trust tests, or social currency.', icon: Users, color: '#10b981', bg: '#ecfdf5' },
];

const ALT_CATEGORY = { id: 'repair', name: 'Conflict & Truth Mirror', desc: 'Repairing a rift or addressing the elephant in the room.', icon: ScanFace, color: '#8b5cf6', bg: '#f5f3ff' };

export const DeepProbeScreen = () => {
  const navigation = useNavigation();
  const route = useRoute();
  
  // 👑 新增：提取 Context
  const { firebaseUser } = useFirebaseAuthContext();
  const { waitForSignal } = useSignalsContext();

  const { requestVoiceInput } = useVoiceContext();
  
  const user = route.params?.user || { name: 'Target', id: null };

  const [isPremium, setIsPremium] = useState(true);
  const [showUpsell, setShowUpsell] = useState(false);

  // 'category' | 'input' | 'processing' | 'mismatch' | 'audit' | 'submitted'
  const [step, setStep] = useState('category');
  const [selectedCat, setSelectedCat] = useState(null);
  const [camouflage, setCamouflage] = useState('suspects');
  const [inputText, setInputText] = useState('');
  
  const [parsedData, setParsedData] = useState(null);
  const [selectedTactic, setSelectedTactic] = useState(null);

  const [directiveText, setDirectiveText] = useState('');
  const [isRegenerating, setIsRegenerating] = useState(false);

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
    if (step === 'input') { setStep('category'); setSelectedCat(null); }
    else if (step === 'audit' || step === 'mismatch') { setStep('input'); setSelectedTactic(null); setDirectiveText(''); }
    else navigation.goBack();
  }, [step, navigation, showUpsell]);

  const handleSelectCategory = useCallback((cat) => {
    setSelectedCat(cat);
    if (cat.id === 'repair') {
      setCamouflage('phantom');
    } else {
      setCamouflage('suspects');
    }
    setStep('input');
  }, []);

  // 👑 真实接口联调：初次提交生成草图
  const submitProbe = useCallback(async () => {
    if (!inputText.trim() || !firebaseUser || !user.id) return;
    Keyboard.dismiss();
    setStep('processing');

    try {
      const contactId = user.id;
      const payload = {
        category: selectedCat.id,
        camouflage_mode: camouflage,
        raw_tension: inputText
      };

      // 1. 发送明文，获取 Task ID
      const draftRes = await ContactsAPI.draftProbe(contactId, payload);
      const taskId = draftRes.task_id;

      // 2. 挂起监听，等待 RTDB 风铃
      waitForSignal(taskId, async (signalPayload, eventType) => {
        if (eventType === "probe_draft_ready") {
          try {
            // 3. 提取阅后即焚数据
            const claimRes = await ContactsAPI.claimProbeDraft(contactId, taskId);
            
            if (claimRes.status === 'reject') {
              setParsedData(claimRes);
              setStep('mismatch');
            } else {
              setParsedData(claimRes);
              setStep('audit');
            }
          } catch (claimError) {
            console.error("提取草稿失败:", claimError);
            Alert.alert("Oracle Error", "Failed to retrieve the draft. It may have faded.");
            setStep('input');
          }
        } 
        else if (eventType === "probe_draft_error") {
          Alert.alert("Interference", signalPayload.message || "Oracle interference detected. Please try adjusting your knot.");
          setStep('input');
        }
      });

    } catch (error) {
      console.error("提交试探失败:", error);
      Alert.alert("Sync Failed", error.message);
      setStep('input');
    }
  }, [firebaseUser, user, inputText, selectedCat, camouflage, waitForSignal]);

  // 👑 真实接口联调：使用指令强制 Regenerate
  const handleRegenerate = useCallback(async () => {
    if (!directiveText.trim() || !firebaseUser || !user.id) return;
    Keyboard.dismiss();
    setIsRegenerating(true);
    setSelectedTactic(null); 

    try {
      const contactId = user.id;
      const payload = {
        category: selectedCat.id,
        camouflage_mode: camouflage,
        raw_tension: inputText,
        // Premium 专属参数
        directive: directiveText,
        previous_tactics: parsedData?.tactics || []
      };

      const draftRes = await ContactsAPI.draftProbe(contactId, payload);
      const taskId = draftRes.task_id;

      waitForSignal(taskId, async (signalPayload, eventType) => {
        setIsRegenerating(false);
        setDirectiveText(''); // 执行完清空输入框

        if (eventType === "probe_draft_ready") {
          try {
            const claimRes = await ContactsAPI.claimProbeDraft(contactId, taskId);
            
            if (claimRes.status === 'reject') {
              Alert.alert("Oracle Refusal", claimRes.reject_reason || "Invalid tactical directive.");
            } else {
              // 更新数据，UI 自动无缝渲染新的战术选项
              setParsedData(claimRes);
            }
          } catch (error) {
            Alert.alert("Oracle Error", "Failed to retrieve the regenerated tactics.");
          }
        } else if (eventType === "probe_draft_error") {
          Alert.alert("Interference", signalPayload.message || "Oracle interference detected.");
        }
      });

    } catch (error) {
      setIsRegenerating(false);
      Alert.alert("Regeneration Failed", error.message);
    }
  }, [firebaseUser, user, inputText, selectedCat, camouflage, directiveText, parsedData, waitForSignal]);

  // 👑 真实接口联调：最终入库部署雷达
  const confirmFinalSubmit = async () => {
    if (!selectedTactic || !firebaseUser || !user.id) return;
    setStep('processing');
    
    try {
      const contactId = user.id;
      // 找出用户选中的完整战术对象
      const tacticObj = parsedData.tactics.find(t => t.id === selectedTactic);
      
      const payload = {
        category: selectedCat.id,
        camouflage_mode: camouflage,
        raw_tension: inputText,
        // 👑 补上这个缺失的必填字段！
        probe_title: parsedData.probe_title || "Unknown Knot", 
        analysis: parsedData.analysis,
        tracking_signals: parsedData.tracking_signals,
        selected_tactic: tacticObj
      };
      
      await ContactsAPI.deployProbe(contactId, payload);
      
      // 部署成功进入最后环节
      setStep('submitted');
    } catch (error) {
      console.error("部署雷达失败:", error);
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
        {step !== 'category' && <Text style={styles.headerTitle}>Deep Probe</Text>}
        <View style={{ width: 38 }} />
      </View>

      <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        
        {/* ================= 1. CATEGORY SELECTION ================= */}
        {step === 'category' && (
          <Animated.View entering={FadeInDown} exiting={FadeOut}>
            <Text style={styles.title}>Define the Knot.</Text>
            <Text style={styles.subtitle}>Select the dimension of the unspoken frequency you want to probe with {user.name}.</Text>

            <View style={styles.catTitleRow}><Text style={styles.catSectionTitle}>Standard Vectors</Text></View>
            {CATEGORIES.map((cat) => (
              <TouchableOpacity key={cat.id} style={styles.catCard} activeOpacity={0.7} onPress={() => handleSelectCategory(cat)}>
                <View style={[styles.catIconBox, { backgroundColor: cat.bg }]}><cat.icon size={24} color={cat.color} /></View>
                <View style={styles.catTextContent}>
                  <Text style={styles.catName}>{cat.name}</Text>
                  <Text style={styles.catDesc}>{cat.desc}</Text>
                </View>
              </TouchableOpacity>
            ))}

            <View style={[styles.catTitleRow, { marginTop: 16 }]}><Text style={styles.catSectionTitle}>Alternative Vector</Text></View>
            <TouchableOpacity style={styles.catCard} activeOpacity={0.7} onPress={() => handleSelectCategory(ALT_CATEGORY)}>
              <View style={[styles.catIconBox, { backgroundColor: ALT_CATEGORY.bg }]}><ALT_CATEGORY.icon size={24} color={ALT_CATEGORY.color} /></View>
              <View style={styles.catTextContent}>
                <Text style={styles.catName}>{ALT_CATEGORY.name}</Text>
                <Text style={styles.catDesc}>{ALT_CATEGORY.desc}</Text>
              </View>
            </TouchableOpacity>
          </Animated.View>
        )}

        {/* ================= 2. INPUT ================= */}
        {step === 'input' && selectedCat && (
          <Animated.View entering={FadeInDown} exiting={FadeOut}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 24 }}>
               <selectedCat.icon size={20} color={selectedCat.color} />
               <Text style={[styles.catSectionTitle, { color: selectedCat.color }]}>{selectedCat.name}</Text>
            </View>

            {selectedCat.id !== 'repair' && (
              <View style={styles.camouflageSection}>
                <View style={styles.catTitleRow}><Shield size={14} color={THEME.colors.text_disabled}/><Text style={styles.catSectionTitle}>Camouflage Protocol</Text></View>
                <View style={styles.segmentedControl}>
                  <TouchableOpacity style={[styles.segmentBtn, camouflage === 'suspects' && styles.segmentBtnActive]} onPress={() => setCamouflage('suspects')}>
                    <Users size={16} color={camouflage === 'suspects' ? THEME.colors.text_primary : THEME.colors.text_disabled}/>
                    <Text style={[styles.segmentText, camouflage === 'suspects' && styles.segmentTextActive]}>Mutual Suspects</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={[styles.segmentBtn, camouflage === 'phantom' && styles.segmentBtnActive]} onPress={() => setCamouflage('phantom')}>
                    <UserCircle size={16} color={camouflage === 'phantom' ? THEME.colors.text_primary : THEME.colors.text_disabled}/>
                    <Text style={[styles.segmentText, camouflage === 'phantom' && styles.segmentTextActive]}>The Phantom</Text>
                  </TouchableOpacity>
                </View>
                <Text style={styles.camouflageHint}>
                  {camouflage === 'suspects' ? "Echo will mask your identity among 3-4 mutual connections." : "Echo will frame this as a general hypothetical scenario."}
                </Text>
              </View>
            )}

            <Text style={styles.title}>What's the tension?</Text>
            <Text style={styles.subtitle}>Describe the exact uncertainty or knot you want Echo to decode. Be as raw as needed.</Text>

            <View style={styles.inputArea}>
              <TextInput
                style={styles.textInput} 
                placeholder="E.g., I'm not sure if..." 
                placeholderTextColor={THEME.colors.text_disabled}
                multiline 
                autoFocus 
                value={inputText} 
                onChangeText={setInputText}
              />
              {/* 👑 免责声明与防刷额度 */}
                <View style={{ marginTop: 12, paddingHorizontal: 4, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <Text style={{ flex: 1, fontSize: 11, color: THEME.colors.text_disabled, lineHeight: 16 }}>
                        * Identifiers will be cryptographically stripped. The extracted topology may enter the public Resonance Pool.
                    </Text>
                    <View style={{ marginLeft: 16, alignItems: 'flex-end' }}>
                        <Text style={{ fontSize: 11, fontWeight: 'bold', color: THEME.colors.accent, textTransform: 'uppercase' }}>
                            Calibrations
                        </Text>
                        <Text style={{ fontSize: 12, color: THEME.colors.text_secondary, fontVariant: ['tabular-nums'] }}>2 / 3</Text>
                    </View>
                </View>
                
              <View style={[styles.inputToolbar, { justifyContent: 'space-between' }]}>
                {/* 👑 新增：语音唤起按钮，极度契合倾诉场景 */}
                <TouchableOpacity 
                  style={{ padding: 12, backgroundColor: '#f3f4f6', borderRadius: 24 }}
                  onPress={() => {
                    Keyboard.dismiss(); // 强制收起键盘
                    setTimeout(() => {
                      requestVoiceInput((text) => {
                        // 智能文本追加
                        setInputText(prev => prev ? `${prev} ${text}` : text);
                      });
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

        {/* ================= 3. PROCESSING ================= */}
        {step === 'processing' && (
          <Animated.View style={styles.centerContainer} entering={FadeIn} exiting={FadeOut}>
            <Animated.View style={animatedPulse}><Compass size={64} color={THEME.colors.accent} /></Animated.View>
            <Text style={styles.processingText}>Calibrating Oracle...</Text>
          </Animated.View>
        )}

        {/* ================= 4. MISMATCH WARNING ================= */}
        {step === 'mismatch' && parsedData && (
          <Animated.View entering={FadeInDown} exiting={FadeOut}>
            <View style={[styles.cardBox, { borderColor: '#fde68a', backgroundColor: '#fffbeb' }]}>
              <View style={styles.cardHeaderRow}>
                <AlertTriangle size={24} color="#f59e0b" />
                <Text style={[styles.cardTitle, { color: '#b45309' }]}>Signal Intercepted</Text>
              </View>
              {/* 👑 修正了这里的字段名，匹配后端的 reject_reason */}
              <Text style={[styles.cardText, { color: '#92400e' }]}>{parsedData.reject_reason || "Unable to extract a valid knot."}</Text>
            </View>
            <Text style={styles.subtitle}>To proceed safely, please modify your input or change the target vector category.</Text>
            
            <View style={styles.actionRow}>
              <TouchableOpacity style={styles.btnSecondary} onPress={() => setStep('input')}><Text style={styles.btnSecondaryText}>Edit Text</Text></TouchableOpacity>
              <TouchableOpacity style={styles.btnPrimary} onPress={() => { setStep('category'); setSelectedCat(null); }}><Text style={styles.btnPrimaryText}>Change Category</Text></TouchableOpacity>
            </View>
          </Animated.View>
        )}

        {/* ================= 5. ECHO AUDIT & TACTICAL OPTIONS ================= */}
        {step === 'audit' && parsedData && (
          <Animated.View entering={FadeInDown} exiting={FadeOut} style={isRegenerating ? { opacity: 0.5 } : {}}>
            <View style={styles.cardBox}>
              <View style={styles.cardHeaderRow}>
                <ScanFace size={20} color="#475569" />
                <Text style={styles.cardTitle}>Oracle's Pre-Audit</Text>
              </View>
              
              {/* 👑 新增：像档案袋标签一样展示大模型提炼的标题 */}
              {parsedData.probe_title && (
                <View style={{ backgroundColor: '#e2e8f0', alignSelf: 'flex-start', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 12, marginBottom: 12 }}>
                  <Text style={{ fontSize: 12, fontWeight: 'bold', color: '#475569', textTransform: 'uppercase', letterSpacing: 0.5 }}>
                    File: {parsedData.probe_title}
                  </Text>
                </View>
              )}

              <Text style={styles.cardText}>{parsedData.analysis}</Text>
            </View>

            <View style={styles.catTitleRow}><Text style={styles.catSectionTitle}>Select Tactical Approach</Text></View>
            
            {parsedData.tactics?.map((tactic) => (
              <TouchableOpacity 
                key={tactic.id} style={[styles.tacticCard, selectedTactic === tactic.id && styles.tacticCardActive]} 
                activeOpacity={0.7} onPress={() => !isRegenerating && setSelectedTactic(tactic.id)}
              >
                <View style={styles.tacticHeader}>
                  <Text style={[styles.tacticLabel, { color: THEME.colors.accent }]}>Option {tactic.id}: {tactic.label}</Text>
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
                  <Text style={styles.directivePlaceholder}>E.g., "Make it sound more casual..."</Text>
                  <Zap size={18} color="#ca8a04" />
                </TouchableOpacity>
              ) : (
                <View style={styles.directiveInputWrapper}>
                  <TextInput 
                    style={styles.directiveTextInput} placeholder="E.g., Focus specifically on the dinner..."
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

        {/* ================= 6. SUBMITTED ================= */}
        {step === 'submitted' && (
          <Animated.View style={styles.centerContainer} entering={FadeIn}>
            <CheckCircle2 size={72} color="#10b981" />
            <Text style={styles.finalTitle}>Probe Deployed</Text>
            
            <Text style={styles.finalText}>
              The meteorological balloon has been released into the void. Echo will notify you once a resonance is detected.
            </Text>

            {/* 👑 新增：揭盲预告，给用户极强的控制感预期 */}
            <View style={{ marginTop: 24, padding: 16, backgroundColor: '#fff1f2', borderRadius: 16, borderWidth: 1, borderColor: '#ffe4e6', width: '85%' }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                <Unlock size={16} color="#e11d48" />
                <Text style={{ fontSize: 13, fontWeight: 'bold', color: '#e11d48', textTransform: 'uppercase' }}>What happens next?</Text>
              </View>
              <Text style={{ fontSize: 13, color: '#be123c', lineHeight: 20 }}>
                When {user.name || 'the target'} answers the anonymous bubble, you will review their response. Only if you feel safe, you may choose to trigger a <Text style={{fontWeight: 'bold'}}>Direct Reveal</Text> to unmask yourself.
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