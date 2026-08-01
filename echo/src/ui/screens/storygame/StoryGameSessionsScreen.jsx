import React, { useState, useEffect, useCallback } from 'react';
import { 
  StyleSheet, Text, View, ScrollView, TouchableOpacity, 
  TextInput, ActivityIndicator, Keyboard, Dimensions, Alert, Platform, KeyboardAvoidingView
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { 
    ChevronRight, X, Plus, MapPin, Layers, User, 
    Sparkles, Eye, ShieldAlert, Zap, Mic
} from 'lucide-react-native';
import Animated, { 
  FadeIn, FadeOut, FadeInDown, FadeOutUp, FadeInUp, FadeOutDown, Layout
} from 'react-native-reanimated';
import { useNavigation } from '@react-navigation/native';

// 👑 引入 V2 的全局上下文、语音中枢与 API 核心
import { useSignalsContext } from '@/wrappers/SignalsContext';
import { useFirebaseAuthContext } from '@/wrappers/FirebaseAuthContext'; 
import { useVoiceContext } from '@/wrappers/VoiceContext';
import { StoryGameAPI } from '@/api';
import { THEME } from '@/constants'; 

const { width: SCREEN_WIDTH } = Dimensions.get('window');

const GENDER_ENUMS = [
    { id: 'male', label: '🙋‍♂️ Male' },
    { id: 'female', label: '🙋‍♀️ Female' },
    { id: 'non-binary', label: '✨ Non-binary' }
];

// =====================================================================
// 🎭 子组件：Session 卡片 (支持 AI Seed Agent 视觉高亮)
// =====================================================================
const SessionCard = ({ data, isActive, onPress }) => {
  const isSeedAgent = !!data.is_seed_agent; // 👑 判断是否为 AI Seed Agent
  const archetype = data.agent_archetype || 'Echo Resonance';

  const targetGenderStr = Array.isArray(data.matchCriteria?.targetGender) 
    ? data.matchCriteria.targetGender.join(', ') 
    : 'Anyone';
    
  const creatorFeatures = [
      ...(data.creatorPersona?.anatomy?.slice(0, 2) || []),
      ...(data.creatorPersona?.attire?.slice(0, 1) || []),
      ...(data.creatorPersona?.assets?.slice(0, 1) || [])
  ];

  return (
    <Animated.View entering={FadeInDown} exiting={FadeOutUp} layout={Layout.springify()} style={[styles.bubbleCard, isSeedAgent && styles.seedAgentCardBorder]}>
      <TouchableOpacity activeOpacity={0.7} onPress={() => onPress(data)} style={styles.bubbleContent}>
        <View style={styles.bubbleLeft}>
          {/* 👑 1. 图标差异化：AI 专属紫色微光背景 */}
          <View style={[
            styles.iconWrapper, 
            { backgroundColor: isActive ? THEME.colors.accent + '15' : (isSeedAgent ? '#8b5cf625' : '#64748b15') }
          ]}>
            {isActive ? (
              <Layers size={18} color={THEME.colors.accent} />
            ) : isSeedAgent ? (
              <Sparkles size={18} color="#8b5cf6" /> // AI Seed 使用 Sparkles 发光星号
            ) : (
              <User size={18} color="#64748b" />    
            )}
          </View>

          <View style={{ flex: 1, marginLeft: 12 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Text style={styles.bubbleTitle} numberOfLines={1}>
                {data.scenarioSetting || 'Unknown Location'}
              </Text>
              
              {/* 👑 2. Title 旁边的 AI 专属微光 Badge */}
              {isSeedAgent && (
                <View style={styles.seedBadge}>
                  <Zap size={10} color="#8b5cf6" />
                  <Text style={styles.seedBadgeText}>AI Seed</Text>
                </View>
              )}
            </View>
            
            {isActive ? (
              <View style={styles.personaPreview}>
                 <Text style={styles.compactContextText} numberOfLines={1}>
                   <Text style={{ fontWeight: 'bold', color: THEME.colors.text_primary }}>Simulation Active</Text>
                 </Text>
              </View>
            ) : (
              <Text style={styles.compactContextText}>
                {isSeedAgent ? `Archetype: ${archetype}` : `Looking for: ${targetGenderStr}`}
              </Text>
            )}
          </View>
        </View>

        <View style={styles.bubbleRight}>
          {isActive ? (
            <View style={{ alignItems: 'flex-end', marginRight: 4 }}>
               <Text style={[styles.compactContextText, { color: THEME.colors.accent, fontWeight: '700' }]}>Enter</Text>
            </View>
          ) : (
             <View style={[styles.joinBadge, isSeedAgent && { backgroundColor: '#7c3aed' }]}>
               <Text style={styles.joinBadgeText}>Join</Text>
             </View>
          )}
          <ChevronRight size={18} color={THEME.colors.text_disabled} />
        </View>
      </TouchableOpacity>

      {/* 👑 3. 底部 Tags 差异化 */}
      <View style={[styles.tagsContainer, isSeedAgent && { backgroundColor: '#f5f3ff' }]}>
        {isActive ? (
          <>
            <MapPin size={12} color={THEME.colors.text_secondary} style={{ marginRight: 4 }} />
            <Text style={styles.tagText}>Turn {data.sceneState?.turnIndex || 0}</Text>
          </>
        ) : (
          <>
            <Eye size={12} color={isSeedAgent ? "#8b5cf6" : "#64748b"} style={{ marginRight: 4 }} />
            <Text style={[styles.tagText, { color: isSeedAgent ? "#8b5cf6" : "#64748b" }]}>
              {isSeedAgent ? "Seed Archetype: " : "Ego Snapshot: "}
            </Text>
            {creatorFeatures.map((tag, idx) => (
              <View key={idx} style={[styles.miniPill, isSeedAgent && { backgroundColor: '#ddd6fe' }]}>
                <Text style={[styles.miniPillText, isSeedAgent && { color: '#5b21b6' }]}>{tag}</Text>
              </View>
            ))}
          </>
        )}
      </View>
    </Animated.View>
  );
};

// =====================================================================
// 🎲 子组件：全新法医级三维解剖确认面板 (The Oracle's Verdict)
// =====================================================================
const CharacterConfirmationModal = ({ isOpen, isJoinMode, loading, oracleData, onCancel, onConfirm }) => {
    if (!isOpen) return null;
  
    return (
      <>
        <Animated.View entering={FadeIn.duration(200)} exiting={FadeOut.duration(200)} style={styles.modalBackdrop}>
          <TouchableOpacity style={{ flex: 1 }} onPress={loading ? null : onCancel} disabled={loading} />
        </Animated.View>
  
        <Animated.View entering={FadeInUp.springify().damping(20).stiffness(180)} exiting={FadeOutDown.duration(200)} style={[styles.modalContainer, { maxHeight: '90%' }]}>
          <View style={styles.modalHeader}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Sparkles size={18} color={loading ? THEME.colors.text_disabled : (oracleData?.isValid ? '#8b5cf6' : '#ef4444')} />
              <Text style={styles.modalTitle}>The Oracle's Alignment</Text>
            </View>
            {!loading && (
              <TouchableOpacity style={styles.closeBtn} onPress={onCancel}>
                <X size={20} color={THEME.colors.text_secondary} />
              </TouchableOpacity>
            )}
          </View>
  
          <ScrollView contentContainerStyle={styles.modalContent} keyboardShouldPersistTaps="handled">
            {loading ? (
              <View style={styles.loadingCenter}>
                <ActivityIndicator size="large" color="#8b5cf6" />
                <Text style={styles.oracleLoadingText}>Oracle is parsing your ideal self...</Text>
                <Text style={styles.oracleSubLoadingText}>Aligning social physics and world boundaries</Text>
              </View>
            ) : !oracleData?.isValid ? (
              <Animated.View entering={FadeInDown.duration(300)} style={styles.violationWrapper}>
                <View style={styles.errorIconCircle}>
                  <ShieldAlert size={32} color="#ef4444" />
                </View>
                <Text style={styles.violationTitle}>Casting Rejected</Text>
                <Text style={styles.violationBody}>{oracleData?.violationReason}</Text>
                <TouchableOpacity style={[styles.submitBtn, { backgroundColor: '#ef4444', marginTop: 24, alignSelf: 'stretch' }]} onPress={onCancel}>
                  <Text style={styles.submitBtnText}>Return to Scripting</Text>
                </TouchableOpacity>
              </Animated.View>
            ) : (
              <Animated.View entering={FadeInDown.duration(400)}>
                <Text style={styles.inputLabel}>Scene Context {isJoinMode && "(Locked)"}</Text>
                <View style={[styles.contextBlurb, isJoinMode && { backgroundColor: THEME.colors.bg_disabled, borderColor: THEME.colors.border }]}>
                  <Text style={[styles.contextBlurbText, isJoinMode && { color: THEME.colors.text_secondary }]}>
                    {oracleData.sceneUnderstanding}
                  </Text>
                </View>
  
                <Text style={[styles.inputLabel, { marginTop: 20 }]}>Extracted Factual Laws</Text>
                <Text style={styles.characterSubtitle}>How the system projects your properties</Text>
                
                <View style={styles.traitsSection}>
                  <Text style={styles.traitCategoryTitle}>Biological Anatomy</Text>
                  <View style={styles.traitsGrid}>
                    {oracleData.parsedCharacter?.anatomy?.map((p, i) => (
                      <View key={`ana-${i}`} style={styles.traitBadge}><Text style={styles.traitBadgeText}>{p}</Text></View>
                    ))}
                  </View>

                  {oracleData.parsedCharacter?.attire?.length > 0 && (
                    <>
                      <Text style={[styles.traitCategoryTitle, { marginTop: 14 }]}>Wardrobe & Style</Text>
                      <View style={styles.traitsGrid}>
                        {oracleData.parsedCharacter?.attire?.map((a, i) => (
                          <View key={`att-${i}`} style={[styles.traitBadge, { backgroundColor: '#f8fafc', borderColor: '#cbd5e1' }]}><Text style={[styles.traitBadgeText, { color: '#334155' }]}>{a}</Text></View>
                        ))}
                      </View>
                    </>
                  )}
  
                  {oracleData.parsedCharacter?.assets?.length > 0 && (
                    <>
                      <Text style={[styles.traitCategoryTitle, { marginTop: 14 }]}>Vested Assets</Text>
                      <View style={styles.traitsGrid}>
                        {oracleData.parsedCharacter?.assets?.map((a, i) => (
                          <View key={`ass-${i}`} style={[styles.traitBadge, { backgroundColor: '#ede9fe', borderColor: '#c4b5fd' }]}><Text style={[styles.traitBadgeText, { color: '#6d28d9' }]}>{a}</Text></View>
                        ))}
                      </View>
                    </>
                  )}
                </View>
  
                <Text style={styles.confessionHint}>* By locking this alignment, these traits become absolute laws for calculating your risk and dominance multipliers inside the theater.</Text>
  
                <TouchableOpacity style={[styles.submitBtn, { backgroundColor: '#8b5cf6', marginTop: 16 }]} onPress={() => onConfirm()}>
                  <Text style={styles.submitBtnText}>{isJoinMode ? "Enter the Stage" : "Publish Casting"}</Text>
                  <ChevronRight size={18} color="#fff" style={{ marginLeft: 4 }} />
                </TouchableOpacity>
              </Animated.View>
            )}
          </ScrollView>
        </Animated.View>
      </>
    );
};

// =====================================================================
// 👑 主屏幕组件
// =====================================================================
export const StoryGameSessionsScreen = () => {
  const navigation = useNavigation(); 
  const { waitForSignal } = useSignalsContext(); 
  const { firebaseUser } = useFirebaseAuthContext();
  const { requestVoiceInput } = useVoiceContext(); 
  const safeUid = firebaseUser?.uid;

  const [activeTab, setActiveTab] = useState('active'); 
  
  const [mySessions, setMySessions] = useState([]);
  const [openSessions, setOpenSessions] = useState([]);
  const [isListLoading, setIsListLoading] = useState(true);

  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [selectedJoinSession, setSelectedJoinSession] = useState(null);
  const [targetJoinSessionId, setTargetJoinSessionId] = useState(null); 
  
  const [formScenario, setFormScenario] = useState('');
  const [formTargetGender, setFormTargetGender] = useState([]);
  const [formCharacterDescription, setFormCharacterDescription] = useState('');

  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
  const [isJoinMode, setIsJoinMode] = useState(false);
  const [confirmLoading, setConfirmLoading] = useState(true);
  const [oracleData, setOracleData] = useState(null);

  const fetchOpenCastings = useCallback(async () => {
    setIsListLoading(true);
    try {
      const res = await StoryGameAPI.getOpenCastings();
      setOpenSessions(res.sessions || []);
    } catch (error) {
      console.log("Failed to fetch open castings", error);
    } finally {
      setIsListLoading(false);
    }
  }, []);

  useEffect(() => {
    if (activeTab === 'available') {
      fetchOpenCastings();
    }
  }, [activeTab, fetchOpenCastings]);

  // 👑 自动 Tab 路由重定向：如果我的剧场为空，自动切到 Open Castings
  useEffect(() => {
    if (!safeUid) return;

    const fetchDecryptedMySessions = async () => {
      try {
        const decryptedListRes = await StoryGameAPI.getMyActiveSessions(20);
        if (decryptedListRes?.status === "success") {
          const list = decryptedListRes.sessions || [];
          setMySessions(list);
          
          // 💡 关键逻辑：如果活跃列表为空，瞬间自动跳转到 Open Castings Tab
          if (list.length === 0) {
            setActiveTab('available');
          }
        }
      } catch (err) {
        console.error("❌ 拉取解密对局列表失败", err);
      } finally {
        if (activeTab === 'active') {
          setIsListLoading(false);
        }
      }
    };

    const unsubscribe = StoryGameAPI.subscribeToMySessions(safeUid, () => {
      fetchDecryptedMySessions();
    });

    return () => unsubscribe();
  }, [safeUid]);

  const initiateAlignment = async (isJoin) => {
    Keyboard.dismiss();
    const targetScenario = isJoin ? selectedJoinSession.scenarioSetting : formScenario;
    
    if (isJoin) setSelectedJoinSession(null);
    else setIsCreateModalOpen(false);
    
    setIsJoinMode(isJoin);
    setIsConfirmModalOpen(true);
    setConfirmLoading(true);

    try {
      const res = await StoryGameAPI.initiateAlignment(formCharacterDescription, isJoin, targetScenario);
      const reqId = res.request_id;

      waitForSignal(reqId, async (payload, eventType) => {
        if (eventType === "stage_alignment_ready") {
          setTimeout(async () => {
            try {
              const data = await StoryGameAPI.fetchAlignmentResult(reqId);
              setOracleData(data);
              setConfirmLoading(false);
            } catch (err) {
              Alert.alert("Oracle Error", "Failed to claim verified assets. It may have expired.");
              setIsConfirmModalOpen(false);
            }
          }, 150);
        } else if (eventType === "stage_alignment_error") {
          Alert.alert("Interference", payload.message || "Ego boundaries collapsed under audit.");
          setIsConfirmModalOpen(false);
        }
      });
    } catch (error) {
      Alert.alert("Sync Failed", error.message);
      setIsConfirmModalOpen(false);
    }
  };

  const handleFinalLockIn = async () => {
    setIsConfirmModalOpen(false); 

    try {
      if (isJoinMode) {
        await StoryGameAPI.joinSession(targetJoinSessionId, oracleData.parsedCharacter);
        const savedSessionId = targetJoinSessionId;
        setTargetJoinSessionId(null);
        
        navigation.navigate('StoryGameDetailScreen', { sessionId: savedSessionId });
      } else {
        await StoryGameAPI.createSession({
            scenario_setting: formScenario,
            target_gender: formTargetGender,
            parsed_character: oracleData.parsedCharacter,
            scene_understanding: oracleData.sceneUnderstanding
        });
        Alert.alert("Success", "Your casting has been pinned to the global void.");
      }
      
      setFormScenario('');
      setFormTargetGender([]);
      setFormCharacterDescription('');

    } catch (error) {
      Alert.alert("Lock-in Failed", error.message);
    }
  };

  return (
    <View style={styles.container}>
      <SafeAreaView edges={['top']} style={{ backgroundColor: THEME.colors.bg_paper }} />
      
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Echo Theaters</Text>
        <TouchableOpacity style={styles.headerBtn} onPress={() => setIsCreateModalOpen(true)}>
          <Plus size={20} color={THEME.colors.text_primary} />
        </TouchableOpacity>
      </View>

      <View style={styles.tabContainer}>
        <TouchableOpacity style={[styles.tabBtn, activeTab === 'active' && styles.tabBtnActive]} onPress={() => setActiveTab('active')}>
          <Text style={[styles.tabText, activeTab === 'active' && styles.tabTextActive]}>My Theaters</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.tabBtn, activeTab === 'available' && styles.tabBtnActive]} onPress={() => setActiveTab('available')}>
          <Text style={[styles.tabText, activeTab === 'available' && styles.tabTextActive]}>Open Castings</Text>
        </TouchableOpacity>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        
        {/* ===================================================================== */}
        {/* 👑 最终核熔级 Hero Banner：用大字直接统治不爱看字的用户 */}
        {/* ===================================================================== */}
        <Animated.View entering={FadeInDown.duration(400)} style={styles.heroBannerManifesto}>
          <Text style={styles.manifestoTitleLink}>
            PLAY CRAZY STORIES WITH SOMEONE.
          </Text>
          <Text style={[styles.manifestoTitleLink, { color: '#8b5cf6', marginTop: 2 }]}>
            NO ONE KNOWS IT'S YOU.
          </Text>
        </Animated.View>

        {isListLoading ? (
           <ActivityIndicator size="large" color="#8b5cf6" style={{ marginTop: 40 }} />
        ) : activeTab === 'active' ? (
          mySessions.map(session => (
            <SessionCard 
              key={session.id} 
              data={session} 
              isActive={true} 
              onPress={(d) => navigation.navigate('StoryGameDetailScreen', { sessionId: d.id })} 
            />
          ))
        ) : (
            openSessions.map(session => (
                <SessionCard 
                  key={session.id} 
                  data={session} 
                  isActive={false} 
                  onPress={(d) => {
                    setSelectedJoinSession(d);      
                    setTargetJoinSessionId(d.id);   
                  }} />
            ))
        )}
        <View style={{ height: 60 }} />
      </ScrollView>

      {/* ===================================================================== */}
      {/* 🎬 弹窗防线一：建立新剧场 (已挂载 Voice 模块) */}
      {/* ===================================================================== */}
      {isCreateModalOpen && (
        <>
          <Animated.View entering={FadeIn.duration(200)} exiting={FadeOut.duration(200)} style={styles.modalBackdrop}>
            <TouchableOpacity style={{ flex: 1 }} onPress={() => setIsCreateModalOpen(false)} />
          </Animated.View>
          
          <KeyboardAvoidingView 
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            style={styles.modalContainer}
          >
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Establish a Scene</Text>
              <TouchableOpacity style={styles.closeBtn} onPress={() => setIsCreateModalOpen(false)}>
                <X size={20} color={THEME.colors.text_secondary} />
              </TouchableOpacity>
            </View>
            <ScrollView contentContainerStyle={styles.modalContent} keyboardShouldPersistTaps="handled">
                <Text style={styles.inputLabel}>Match Criteria (Public)</Text>
                
                {/* 👑 1. 场景名称单行录音 */}
                <View style={styles.inputRow}>
                    <TextInput style={styles.singleLineInput} placeholder="Scenario (e.g. High-end Lounge)" placeholderTextColor={THEME.colors.text_disabled} value={formScenario} onChangeText={setFormScenario} />
                    <TouchableOpacity
                      style={styles.inlineMicBtn}
                      onPress={() => {
                        Keyboard.dismiss();
                        setTimeout(() => {
                          requestVoiceInput((text) => setFormScenario(prev => prev ? `${prev} ${text}` : text));
                        }, 100);
                      }}
                    >
                      <Mic size={16} color="#8b5cf6" />
                    </TouchableOpacity>
                </View>
                
                <Text style={styles.inputLabel}>Target Gender (Select Multiple)</Text>
                <View style={styles.enumRow}>
                    {GENDER_ENUMS.map((gender) => {
                    const isSelected = formTargetGender.includes(gender.id);
                    const toggleGender = () => {
                        if (isSelected) { setFormTargetGender(prev => prev.filter(g => g !== gender.id)); } 
                        else { setFormTargetGender(prev => [...prev, gender.id]); }
                    };
                    return (
                        <TouchableOpacity key={gender.id} activeOpacity={0.7} onPress={toggleGender} style={[styles.enumChip, isSelected && styles.enumChipActive]}>
                        <Text style={[styles.enumChipText, isSelected && styles.enumChipTextActive]}>{gender.label}</Text>
                        </TouchableOpacity>
                    );
                    })}
                </View>

                <Text style={[styles.inputLabel, { marginTop: 12, color: '#8b5cf6' }]}>About your character</Text>
                <Text style={styles.characterSubtitle}>Your ideal unmasked self</Text>
                
                {/* 👑 2. 房主人设大文本录音 */}
                <View style={[styles.openEndedInputRow, { marginTop: 8 }]}>
                    <TextInput 
                      style={styles.multiLineInput} 
                      placeholder="Describe your ultimate version... (e.g., A 185cm muscular athletic founder with a black sports car, sharp styled hair.)" 
                      placeholderTextColor="#c4b5fd" 
                      multiline
                      numberOfLines={4}
                      value={formCharacterDescription} 
                      onChangeText={setFormCharacterDescription} 
                    />
                </View>
                <View style={styles.voiceToolbarWrapper}>
                  <TouchableOpacity
                    style={styles.dictateBtn}
                    onPress={() => {
                      Keyboard.dismiss();
                      setTimeout(() => {
                        requestVoiceInput((text) => setFormCharacterDescription(prev => prev ? `${prev} ${text}` : text));
                      }, 100);
                    }}
                  >
                    <Mic size={14} color="#8b5cf6" style={{ marginRight: 4 }} />
                    <Text style={styles.dictateBtnText}>Dictate Persona</Text>
                  </TouchableOpacity>
                </View>

                <TouchableOpacity 
                    style={[styles.submitBtn, (!formScenario.trim() || formTargetGender.length === 0 || !formCharacterDescription.trim()) && styles.submitBtnDisabled]} 
                    disabled={!formScenario.trim() || formTargetGender.length === 0 || !formCharacterDescription.trim()}
                    onPress={() => initiateAlignment(false)} 
                >
                    <Text style={styles.submitBtnText}>Open Casting</Text>
                    <Sparkles size={16} color="#fff" style={{ marginLeft: 8 }} />
                </TouchableOpacity>
            </ScrollView>
          </KeyboardAvoidingView>
        </>
      )}

      {/* ===================================================================== */}
      {/* 🎭 弹窗防线二：撞门抢位 (已挂载 Voice 模块) */}
      {/* ===================================================================== */}
      {selectedJoinSession && (
        <>
          <Animated.View entering={FadeIn.duration(200)} exiting={FadeOut.duration(200)} style={styles.modalBackdrop}>
            <TouchableOpacity style={{ flex: 1 }} onPress={() => setSelectedJoinSession(null)} />
          </Animated.View>
          
          <KeyboardAvoidingView 
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            style={styles.modalContainer}
          >
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Enter the Stage</Text>
              <TouchableOpacity style={styles.closeBtn} onPress={() => setSelectedJoinSession(null)}>
                <X size={20} color={THEME.colors.text_secondary} />
              </TouchableOpacity>
            </View>
            <ScrollView contentContainerStyle={styles.modalContent} keyboardShouldPersistTaps="handled">
                <View style={{ backgroundColor: THEME.colors.bg_disabled, padding: 16, borderRadius: 16, marginBottom: 20 }}>
                    <Text style={{ fontSize: 16, fontWeight: '800', color: THEME.colors.text_primary, marginBottom: 4 }}>
                    {selectedJoinSession.scenarioSetting}
                    </Text>
                    <Text style={{ fontSize: 13, color: THEME.colors.text_secondary }}>
                    Creator attributes: {selectedJoinSession.creatorPersona?.anatomy?.join(', ') || 'Unknown'}
                    </Text>
                </View>

                <Text style={[styles.inputLabel, { color: '#8b5cf6' }]}>About your character</Text>
                <Text style={styles.characterSubtitle}>Your ideal unmasked self</Text>
                
                {/* 👑 3. 参与者人设大文本录音 */}
                <View style={[styles.openEndedInputRow, { marginTop: 8 }]}>
                    <TextInput 
                      style={styles.multiLineInput} 
                      placeholder="Describe your ultimate version for this scene to match criteria..." 
                      placeholderTextColor="#c4b5fd" 
                      multiline
                      numberOfLines={4}
                      value={formCharacterDescription} 
                      onChangeText={setFormCharacterDescription} 
                    />
                </View>
                <View style={styles.voiceToolbarWrapper}>
                  <TouchableOpacity
                    style={styles.dictateBtn}
                    onPress={() => {
                      Keyboard.dismiss();
                      setTimeout(() => {
                        requestVoiceInput((text) => setFormCharacterDescription(prev => prev ? `${prev} ${text}` : text));
                      }, 100);
                    }}
                  >
                    <Mic size={14} color="#8b5cf6" style={{ marginRight: 4 }} />
                    <Text style={styles.dictateBtnText}>Dictate Persona</Text>
                  </TouchableOpacity>
                </View>

                <TouchableOpacity 
                    style={[styles.submitBtn, !formCharacterDescription.trim() && styles.submitBtnDisabled]} 
                    disabled={!formCharacterDescription.trim()} 
                    onPress={() => initiateAlignment(true)} 
                >
                    <Text style={styles.submitBtnText}>Confirm Character & Enter</Text>
                    <Zap size={16} color="#fff" style={{ marginLeft: 8 }} />
                </TouchableOpacity>
            </ScrollView>
          </KeyboardAvoidingView>
        </>
      )}

      {/* 🎬 最终确认判词看板保持接收配置 */}
      <CharacterConfirmationModal 
        isOpen={isConfirmModalOpen}
        isJoinMode={isJoinMode}
        loading={confirmLoading}
        oracleData={oracleData}
        onCancel={() => {
            setIsConfirmModalOpen(false);
            setOracleData(null);
        }}
        onConfirm={handleFinalLockIn} 
      />

    </View>
  );
};

// =====================================================================
// 💅 全量硬朗、高隔离度高反差样式表
// =====================================================================
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: THEME.colors.bg_paper },
  header: { height: 60, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 24, borderBottomWidth: 1, borderBottomColor: THEME.colors.border, backgroundColor: THEME.colors.bg_paper },
  headerTitle: { fontSize: 24, fontWeight: '900', color: THEME.colors.text_primary, letterSpacing: -0.5 },
  headerBtn: { padding: 8, backgroundColor: THEME.colors.bg_disabled, borderRadius: 20 },
  
  tabContainer: { flexDirection: 'row', paddingHorizontal: 20, paddingTop: 16, borderBottomWidth: 1, borderBottomColor: THEME.colors.border },
  tabBtn: { paddingVertical: 10, marginRight: 24, borderBottomWidth: 2, borderBottomColor: 'transparent' },
  tabBtnActive: { borderBottomColor: THEME.colors.text_primary },
  tabText: { fontSize: 16, fontWeight: '600', color: THEME.colors.text_disabled },
  tabTextActive: { color: THEME.colors.text_primary, fontWeight: '800' },
  
  content: { paddingHorizontal: 20, paddingTop: 20 },
  
  // 👑 追加的巨幕宣示样式表，高反差、拒绝任何精致 fluff
  heroBannerManifesto: {
    backgroundColor: '#0f172a', // 深邃的暗夜底色
    borderRadius: 20,
    padding: 24,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#1e293b',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 4,
  },
  manifestoTitleLink: {
    fontSize: 20, 
    fontWeight: '900', // 极致硬朗粗体
    color: '#fff', 
    lineHeight: 26,
    letterSpacing: -0.5,
    textTransform: 'uppercase', // 强制全大写，视觉压迫感拉满
  },

  bubbleCard: { backgroundColor: '#fff', borderRadius: 16, borderWidth: 1, borderColor: THEME.colors.border, marginBottom: 12, overflow: 'hidden' },
  bubbleContent: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16, paddingBottom: 12 },
  bubbleLeft: { flexDirection: 'row', alignItems: 'center', flex: 1, paddingRight: 10 },
  iconWrapper: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  bubbleTitle: { fontSize: 16, fontWeight: '800', color: THEME.colors.text_primary },
  personaPreview: { marginTop: 4 },
  compactContextText: { fontSize: 13, color: THEME.colors.text_secondary, marginTop: 4 },
  bubbleRight: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  joinBadge: { backgroundColor: '#8b5cf6', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 12 },
  joinBadgeText: { color: '#fff', fontSize: 12, fontWeight: 'bold' },
  
  tagsContainer: { flexDirection: 'row', alignItems: 'center', backgroundColor: THEME.colors.bg_warm, paddingHorizontal: 16, paddingVertical: 10, borderTopWidth: 1, borderTopColor: THEME.colors.border },
  tagText: { fontSize: 12, fontWeight: '600', color: THEME.colors.text_secondary },
  tagDivider: { width: 1, height: 12, backgroundColor: THEME.colors.border, marginHorizontal: 8 },
  miniPill: { backgroundColor: '#ede9fe', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8, marginLeft: 6 },
  miniPillText: { fontSize: 11, color: '#6d28d9', fontWeight: 'bold' },

  modalBackdrop: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 999 },
  modalContainer: { position: 'absolute', bottom: 0, left: 0, right: 0, top: 'auto', backgroundColor: '#fff', borderTopLeftRadius: 32, borderTopRightRadius: 32, zIndex: 1000, paddingBottom: 40, maxHeight: '85%' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 24, paddingVertical: 20, borderBottomWidth: 1, borderBottomColor: THEME.colors.border },
  modalTitle: { fontSize: 16, fontWeight: '900', textTransform: 'uppercase', letterSpacing: 1, color: THEME.colors.text_primary },
  closeBtn: { padding: 8, backgroundColor: THEME.colors.bg_disabled, borderRadius: 20 },
  modalContent: { padding: 24 },
  
  inputLabel: { fontSize: 13, fontWeight: '800', color: THEME.colors.text_secondary, textTransform: 'uppercase', marginBottom: 8, letterSpacing: 0.5 },
  inputRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: THEME.colors.bg_warm, borderRadius: 16, borderWidth: 1, borderColor: THEME.colors.border, paddingHorizontal: 16, height: 50, marginBottom: 12 },
  singleLineInput: { flex: 1, fontSize: 15, color: THEME.colors.text_primary },
  confessionHint: { fontSize: 12, color: THEME.colors.text_disabled, fontStyle: 'italic', marginBottom: 16, lineHeight: 18 },

  enumRow: { flexDirection: 'row', gap: 10, marginBottom: 16, marginTop: 4 },
  enumChip: { flex: 1, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', height: 46, backgroundColor: THEME.colors.bg_warm, borderRadius: 14, borderWidth: 1, borderColor: THEME.colors.border },
  enumChipActive: { backgroundColor: THEME.colors.text_primary, borderColor: THEME.colors.text_primary },
  enumChipText: { fontSize: 13, fontWeight: '700', color: THEME.colors.text_secondary },
  enumChipTextActive: { color: '#fff' },

  openEndedInputRow: { flexDirection: 'row', alignItems: 'flex-start', backgroundColor: '#f5f3ff', borderColor: '#ddd6fe', borderRadius: 20, borderWidth: 1, padding: 16, minHeight: 110 },
  multiLineInput: { flex: 1, fontSize: 15, color: '#6d28d9', paddingTop: 0, textAlignVertical: 'top', lineHeight: 22 },
  characterSubtitle: { fontSize: 12, color: THEME.colors.text_disabled, fontStyle: 'italic', marginTop: -4, marginBottom: 4 },
  
  submitBtn: { backgroundColor: THEME.colors.text_primary, borderRadius: 24, paddingVertical: 16, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', marginTop: 16 },
  submitBtnDisabled: { backgroundColor: THEME.colors.bg_disabled },
  submitBtnText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },

  loadingCenter: { alignItems: 'center', justifyContent: 'center', paddingVertical: 40 },
  oracleLoadingText: { fontSize: 16, fontWeight: '800', color: THEME.colors.text_primary, marginTop: 16 },
  oracleSubLoadingText: { fontSize: 13, color: THEME.colors.text_disabled, fontStyle: 'italic', marginTop: 4 },
  
  violationWrapper: { alignItems: 'center', paddingVertical: 10 },
  errorIconCircle: { width: 64, height: 64, borderRadius: 32, backgroundColor: '#fef2f2', alignItems: 'center', justifyContent: 'center', marginBottom: 16, borderWidth: 1, borderColor: '#fee2e2' },
  violationTitle: { fontSize: 20, fontWeight: '900', color: '#ef4444', marginBottom: 10 },
  violationBody: { fontSize: 14, fontWeight: '700', color: THEME.colors.text_primary, textAlign: 'center', lineHeight: 22, paddingHorizontal: 10, backgroundColor: '#fef2f2', padding: 12, borderRadius: 12, borderWidth: 1, borderColor: '#fee2e2' },
  violationHint: { fontSize: 12, color: THEME.colors.text_disabled, textAlign: 'center', marginTop: 14, lineHeight: 18, fontStyle: 'italic' },
  
  contextBlurb: { backgroundColor: '#fff', borderWidth: 1, borderColor: THEME.colors.border, borderRadius: 16, padding: 16, marginTop: 4 },
  contextBlurbText: { fontSize: 14, color: THEME.colors.text_primary, lineHeight: 22, fontWeight: '600' },
  
  traitsSection: { backgroundColor: THEME.colors.bg_warm, borderRadius: 18, padding: 16, borderWidth: 1, borderColor: THEME.colors.border, marginTop: 8 },
  traitCategoryTitle: { fontSize: 12, fontWeight: '800', color: THEME.colors.text_disabled, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 8 },
  traitsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  traitBadge: { backgroundColor: '#fff', borderWidth: 1, borderColor: THEME.colors.border, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 10 },
  traitBadgeText: { fontSize: 13, fontWeight: '700', color: THEME.colors.text_secondary },

  // 👑 新增语音工具样式
  inlineMicBtn: { padding: 4, marginLeft: 8 },
  voiceToolbarWrapper: { alignItems: 'flex-end', marginTop: 6, marginBottom: 12 },
  dictateBtn: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#f5f3ff', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 12, borderWidth: 1, borderColor: '#ddd6fe' },
  dictateBtnText: { fontSize: 11, fontWeight: 'bold', color: '#8b5cf6' },

  // 👑 AI Seed 卡片专属微光边框与 Badge 样式
  seedAgentCardBorder: {
    borderColor: '#c4b5fd', // 浅紫微光边框
    borderWidth: 1.5,
  },
  seedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    backgroundColor: '#f5f3ff',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#ddd6fe',
  },
  seedBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#8b5cf6',
    textTransform: 'uppercase',
  },
});