import React, { useState, useEffect, useRef } from 'react';
import { 
  StyleSheet, Text, View, ScrollView, TouchableOpacity, 
  TextInput, ActivityIndicator, Keyboard, Dimensions, Platform, KeyboardAvoidingView, Alert
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { 
  ArrowLeft, ShieldAlert, Sparkles, Fingerprint, 
  Clock, MapPin, X, ArrowRightLeft, User, Mic
} from 'lucide-react-native';
import Animated, { 
  FadeIn, FadeOut, FadeInDown, FadeInUp, FadeOutDown
} from 'react-native-reanimated';

import { StoryGameAPI } from '@/api'; 
import { useFirebaseAuthContext } from '@/wrappers/FirebaseAuthContext'; 

// 👑 引入分布式风铃与语音中枢
import { useSignalsContext } from '@/wrappers/SignalsContext';
import { useVoiceContext } from '@/wrappers/VoiceContext';

const THEME = {
  colors: {
    bg_paper: '#f8fafc',
    bg_disabled: '#f1f5f9',
    bg_warm: '#fffbeb',
    border: '#e2e8f0',
    text_primary: '#0f172a',
    text_secondary: '#475569',
    text_disabled: '#94a3b8',
    accent: '#8b5cf6'
  }
};

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

export function StoryGameDetailScreen({ route, navigation }) {
  const scrollViewRef = useRef(null); 
  
  const { sessionId } = route?.params || { sessionId: "session_001" };

  const { firebaseUser } = useFirebaseAuthContext();
  const safeUid = firebaseUser?.uid; 

  // 👑 提取风铃监听器与语音控制器
  const { waitForSignal } = useSignalsContext();
  const { requestVoiceInput } = useVoiceContext();

  // =====================================================================
  // ⚙️ 状态机
  // =====================================================================
  const [session, setSession] = useState(null);
  const [historyLogs, setHistoryLogs] = useState([]);
  const [pageLoading, setPageLoading] = useState(true);
  const [turnState, setTurnState] = useState('my_turn'); 
  
  // Modals 控制箱
  const [isPersonaModalOpen, setIsPersonaModalOpen] = useState(false);
  const [activePersonaTab, setActivePersonaTab] = useState('opponent'); 
  
  const [isActionModalOpen, setIsActionModalOpen] = useState(false);
  const [isOracleModalOpen, setIsOracleModalOpen] = useState(false);
  const [isLocationModalOpen, setIsLocationModalOpen] = useState(false); 
  const [isLocationCommitModalOpen, setIsLocationCommitModalOpen] = useState(false); 
  
  // 文本与暂存数据管道
  const [actionInput, setActionInput] = useState('');
  const [locationInput, setLocationInput] = useState(''); 
  const [oracleLoading, setOracleLoading] = useState(false);
  const [oracleVerdict, setOracleVerdict] = useState(null);
  const [stagedLocationVerdict, setStagedLocationVerdict] = useState(null);

  // 同步舞台历史时间线
  const syncStageTimeline = async () => {
    try {
      const timelineRes = await StoryGameAPI.getSessionTurnsTimeline(sessionId);
      if (timelineRes?.status === "success") {
        setHistoryLogs(timelineRes.turns || []);
      }
      
      const activeSessionsRes = await StoryGameAPI.getMyActiveSessions(20);
      if (activeSessionsRes?.status === "success") {
        const currentStage = activeSessionsRes.sessions.find(s => s.id === sessionId);
        if (currentStage) {
          setSession(currentStage);
          
          // 👑 状态机制加固：判定当前房间是否已经由于决裂彻底死透
          const isTerminated = currentStage?.sceneState?.isTerminated || currentStage?.status === 'terminated';
          
          if (isTerminated) {
            // 🚨 终极闭环：一旦对局熔断，直接锁死轮转，永久封印回合控制权
            setTurnState('terminated');
          } else if (timelineRes.turns && timelineRes.turns.length > 0) {
            const lastLog = timelineRes.turns[0]; 
            setTurnState(lastLog.speaker_uid === safeUid ? 'opponent' : 'my_turn');
          }
        }
      }
    } catch (err) {
      console.error("❌ 同步舞台失败:", err);
    } finally {
      setPageLoading(false);
    }
  };

  // =====================================================================
  // 🛰️ 绑定分布式无声看门狗单向数据流 (Real-Time Synchronizer)
  // =====================================================================
  useEffect(() => {
    if (!sessionId || !safeUid) return;

    // 先行执行初次全量提纯加载
    syncStageTimeline();

    console.log(`📡 [Watchdog-Mount] Active protective boundaries for Session: ${sessionId}`);

    // 👑 挂回无声看门狗 1：主文档属性变动监听（比如对方 Accept 了换场，或者房间被封印）
    const unsubscribeStage = StoryGameAPI.subscribeToSessionStage(sessionId, () => {
        syncStageTimeline();
    });

    // 👑 挂回无声看门狗 2：子集合回合追加监听（对方一旦落盘骰子，秒级拉取解密包）
    const unsubscribeTurns = StoryGameAPI.subscribeToSessionTurns(sessionId, () => {
        syncStageTimeline();
    });

    return () => {
        console.log(`🔌 [Watchdog-Unmount] Purging real-time snapping hooks for Session: ${sessionId}`);
        unsubscribeStage();
        unsubscribeTurns();
    };
  }, [sessionId, safeUid]);

  const [currentActionTaskId, setCurrentActionTaskId] = useState(null);

  // =====================================================================
  // 🎲 动作发牌博弈线
  // =====================================================================
  const handleActionSubmit = async () => {
    if (!actionInput.trim()) return;
    const rawInput = actionInput.trim();
    Keyboard.dismiss();
    setIsActionModalOpen(false); 
    setIsOracleModalOpen(true);  
    setOracleLoading(true);

    try {
      const currentMap = session?.sceneState?.currentLocation || session?.scenarioSetting || "";
      const initiateRes = await StoryGameAPI.initiateActionVerdict(sessionId, rawInput, currentMap);
      const reqId = initiateRes?.request_id;
      
      if (reqId) {
        setCurrentActionTaskId(reqId);

        waitForSignal(reqId, async (payload, eventType) => {
          if (eventType === "story_action_verdict_ready") {
            setTimeout(async () => {
              try {
                const verdictRes = await StoryGameAPI.fetchActionVerdictResult(reqId);
                setOracleVerdict(verdictRes);
                setOracleLoading(false);
              } catch (err) {
                setOracleLoading(false);
                setIsOracleModalOpen(false);
                Alert.alert("神谕错乱", "提取判词失败。");
              }
            }, 150);
          } else if (eventType === "story_action_verdict_error") {
            setOracleLoading(false);
            setIsOracleModalOpen(false);
            Alert.alert("神谕静默", payload.message || "环境感知传感器崩溃。");
          }
        });
      }
    } catch (err) {
      setOracleLoading(false);
      setIsOracleModalOpen(false);
    }
  };

  const handleExecuteTurn = async () => {
    if (!oracleVerdict || !currentActionTaskId) return;
    setIsOracleModalOpen(false);
    setPageLoading(true);

    try {
      // 内存平铺垫片（Polyfill），确保包含毁灭判定的核心元数据精准灌入后端
      const fullyAlignedVerdictPayload = {
        bold_title: oracleVerdict.bold_title || oracleVerdict.boldTitle || "Movement Clear",
        actions_summary: oracleVerdict.actions_summary || oracleVerdict.actionsSummary || "Behavior updated.",
        language_intent: oracleVerdict.language_intent || oracleVerdict.languageIntent || "N/A",
        rawProcessedText: oracleVerdict.rawProcessedText || oracleVerdict.raw_processed_text || "",
        win_probability: oracleVerdict.win_probability ?? oracleVerdict.winProbability ?? 50,
        lose_probability: oracleVerdict.lose_probability ?? oracleVerdict.loseProbability ?? 0,
        win_reward: oracleVerdict.win_reward ?? oracleVerdict.winReward ?? 10,
        lose_penalty: oracleVerdict.lose_penalty ?? oracleVerdict.losePenalty ?? 0,
        scenario_event: oracleVerdict.scenario_event || oracleVerdict.scenarioEvent || null,
        
        // 👑 强行对齐下划线与驼峰字段，将大模型的决裂判决大棒精准向下输送
        is_termination_turn: oracleVerdict.is_termination_turn ?? oracleVerdict.isTerminationTurn ?? false,
        termination_reason: oracleVerdict.termination_reason || oracleVerdict.terminationReason || null,
      };

      const rollRes = await StoryGameAPI.executeActionRoll(
        currentActionTaskId, 
        sessionId, 
        fullyAlignedVerdictPayload
      );
      
      if (rollRes?.status === "success") {
        setActionInput('');
        setOracleVerdict(null);
        setCurrentActionTaskId(null); 
        await syncStageTimeline();
      } else {
        setPageLoading(false);
        Alert.alert("Execution Denied", rollRes?.message || "Oracle refused to commit branch.");
      }
    } catch (err) {
      setPageLoading(false);
    }
  };

  // =====================================================================
  // 🗺️ 空间变迁线
  // =====================================================================
  const handleLocationInitiate = async () => {
    if (!locationInput.trim()) return;
    const rawLocation = locationInput.trim();
    Keyboard.dismiss();
    setIsLocationModalOpen(false);
    
    setOracleLoading(true);
    setIsLocationCommitModalOpen(true);

    try {
      const proposeRes = await StoryGameAPI.initiateLocationShiftProposal(sessionId, rawLocation);
      const reqId = proposeRes?.request_id;

      if (reqId) {
        waitForSignal(reqId, async (payload, eventType) => {
          if (eventType === "spatial_shift_proposal_ready") {
            setTimeout(async () => {
              try {
                const proposalRes = await StoryGameAPI.fetchLocationShiftProposalResult(reqId);
                setStagedLocationVerdict(proposalRes);
                setOracleLoading(false);
              } catch (e) {
                setOracleLoading(false);
                setIsLocationCommitModalOpen(false);
                Alert.alert("时空紊乱", "空间坐标提取失败。");
              }
            }, 150);
          } else if (eventType === "spatial_shift_proposal_rejected" || eventType === "spatial_shift_proposal_error") {
            setOracleLoading(false);
            setIsLocationCommitModalOpen(false);
            Alert.alert("神谕驳回", payload.message || "该空间违背了碳基现实。");
          }
        });
      }
    } catch (err) {
      setOracleLoading(false);
      setIsLocationCommitModalOpen(false);
      Alert.alert("跃迁延误", "网络坐标未成功发出。");
    }
  };

  const handleLocationCommitToServer = async () => {
    if (!stagedLocationVerdict) return;
    setIsLocationCommitModalOpen(false);
    setPageLoading(true);

    try {
      const commitRes = await StoryGameAPI.commitLocationShiftToStage(sessionId, stagedLocationVerdict);
      if (commitRes?.status === "success") {
        setStagedLocationVerdict(null);
        await syncStageTimeline();
      }
    } catch (err) {
      setPageLoading(false);
    }
  };

  const handleLocationConfirmAccept = async () => {
    if (!session?.pending_location_proposal) return;
    setPageLoading(true);
    try {
      const token = session.pending_location_proposal.action_token;
      const confirmRes = await StoryGameAPI.finalConfirmLocationShift(sessionId, token, true);
      if (confirmRes?.status === "collapsed") {
        await syncStageTimeline();
      }
    } catch (err) {
      setPageLoading(false);
    }
  };

  const handleLocationConfirmDecline = async () => {
    if (!session?.pending_location_proposal) return;
    setPageLoading(true);
    try {
      const token = session.pending_location_proposal.action_token;
      await StoryGameAPI.finalConfirmLocationShift(sessionId, token, false);
      await syncStageTimeline();
    } catch (err) {
      setPageLoading(false);
    }
  };

  if (pageLoading && !session) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color={THEME.colors.accent} />
        <Text style={{ marginTop: 12, color: THEME.colors.text_secondary, fontWeight: '600' }}>Entering Reality Stage...</Text>
      </View>
    );
  }

  const currentLocationName = session?.sceneState?.currentLocation || session?.scenarioSetting || "Unknown Matrix";
  const currentSceneVibe = session?.sceneUnderstanding || session?.scene_understanding || "Calibrating spatial matrix...";

  const isCreatorMe = session?.creator_uid === safeUid;
  const myPersona = isCreatorMe ? session?.creatorPersona : session?.opponentPersona;
  const opponentPersona = isCreatorMe ? session?.opponentPersona : session?.creatorPersona;
  
  const selectedPersona = activePersonaTab === 'me' ? myPersona : opponentPersona;

  // 👑 计算当前状态标志
  const isSessionTerminated = session?.sceneState?.isTerminated || session?.status === 'terminated';
  const isTerminatedAlert = oracleVerdict?.is_termination_turn || oracleVerdict?.isTerminationTurn;

  return (
    <KeyboardAvoidingView 
      style={styles.container} 
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <SafeAreaView edges={['top']} style={{ backgroundColor: THEME.colors.bg_paper }} />
      
      {/* 🔮 HEADER */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.iconBtn} onPress={() => navigation?.goBack()}>
          <ArrowLeft size={20} color={THEME.colors.text_primary} />
        </TouchableOpacity>
        <View style={styles.headerTitleCenter}>
          <Text style={styles.headerTitle}>THEATER #{session?.id?.slice(-4) || '001'}</Text>
          <Text style={[styles.headerSubtitle, isSessionTerminated && { color: '#ef4444' }]}>
            {isSessionTerminated ? "MATRIX COLLAPSED" : "Simulation Active"}
          </Text>
        </View>
        <TouchableOpacity style={[styles.iconBtn, { borderColor: '#c4b5fd' }]} onPress={() => { setActivePersonaTab('opponent'); setIsPersonaModalOpen(true); }}>
          <User size={18} color="#8b5cf6" />
        </TouchableOpacity>
      </View>

      {/* 🔮 VS BANNER */}
      <View style={styles.versusBanner}>
        <TouchableOpacity style={styles.versusRoleBox} onPress={() => { setActivePersonaTab('me'); setIsPersonaModalOpen(true); }}>
          <Text style={styles.roleTitle}>You</Text>
          <Text style={styles.miniIdentityLink}>View Blueprint</Text>
        </TouchableOpacity>
        <View style={[styles.vsCircle, { backgroundColor: isSessionTerminated ? '#ef4444' : '#8b5cf6' }]}>
          <Fingerprint size={16} color="#fff" />
        </View>
        <TouchableOpacity style={[styles.versusRoleBox, { alignItems: 'flex-end' }]} onPress={() => { setActivePersonaTab('opponent'); setIsPersonaModalOpen(true); }}>
          <Text style={[styles.roleTitle, { color: isSessionTerminated ? '#ef4444' : '#8b5cf6' }]}>{opponentPersona ? "Target" : "Casting..."}</Text>
          <Text style={[styles.miniIdentityLink, { color: isSessionTerminated ? '#fca5a5' : '#c4b5fd' }]}>View Blueprint</Text>
        </TouchableOpacity>
      </View>

      {/* 🔮 绝对固定的时空坐标卡 */}
      <Animated.View entering={FadeInUp} style={styles.spatialAnchorCardFixed}>
        <View style={styles.spatialHeader}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1 }}>
            <MapPin size={14} color="#c4b5fd" />
            <Text style={styles.spatialTitle} numberOfLines={1}>Matrix: {currentLocationName}</Text>
          </View>
          {turnState === 'my_turn' && !session?.pending_location_proposal && !isSessionTerminated && (
            <TouchableOpacity style={styles.shiftBtn} activeOpacity={0.8} onPress={() => setIsLocationModalOpen(true)}>
              <ArrowRightLeft size={12} color="#fff" />
              <Text style={styles.shiftBtnText}>Request Shift</Text>
            </TouchableOpacity>
          )}
        </View>
        <Text style={styles.spatialBody} numberOfLines={1}>{currentSceneVibe}</Text>

        {session?.pending_location_proposal && !isSessionTerminated && (
          <Animated.View entering={FadeIn.duration(300)} style={styles.embeddedProposalBox}>
            <View style={styles.embeddedPropHeader}>
              <ArrowRightLeft size={12} color="#d97706" />
              <Text style={styles.embeddedPropTitle}>
                {session.pending_location_proposal.proposer_uid === safeUid 
                  ? 'WAITING FOR TARGET CONSENT (STAGED)...' 
                  : 'TARGET PROPOSED REALITY SHIFT:'}
              </Text>
            </View>
            <Text style={styles.embeddedPropBody}>
              To: <Text style={{ fontWeight: '900', color: '#7c2d12' }}>{session.pending_location_proposal.proposed_location}</Text>
            </Text>
            <Text style={{ fontSize: 11, color: '#b45309', fontStyle: 'italic', marginTop: 2 }}>
              Vibe: {session.pending_location_proposal.scene_understanding}
            </Text>
            
            {session.pending_location_proposal.proposer_uid !== safeUid && (
              <View style={styles.embeddedActionRow}>
                <TouchableOpacity style={[styles.miniPropBtn, { backgroundColor: '#10b981' }]} onPress={handleLocationConfirmAccept}>
                  <Text style={styles.miniPropBtnText}>Accept & Shift</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.miniPropBtn, { backgroundColor: '#ef4444' }]} onPress={handleLocationConfirmDecline}>
                  <Text style={styles.miniPropBtnText}>Decline</Text>
                </TouchableOpacity>
              </View>
            )}
          </Animated.View>
        )}
      </Animated.View>

      {/* 🎬 MAIN LOGS */}
      <ScrollView 
        style={{ flex: 1 }} 
        contentContainerStyle={styles.logScrollContent} 
        showsVerticalScrollIndicator={false}
        ref={scrollViewRef} 
        onContentSizeChange={() => scrollViewRef.current?.scrollToEnd({ animated: true })} 
      >
        {historyLogs.slice().reverse().map((log, idx) => {
          const isMe = log.speaker_uid === safeUid;
          const isSystem = log.speaker_uid === "system_oracle";
          
          return (
            <Animated.View 
              entering={FadeInDown} 
              key={`act_${log.turn}_${idx}`} 
              style={[
                styles.turnCard, 
                isMe && styles.turnCardMe,
                isSystem && { alignSelf: 'center', width: '100%', backgroundColor: THEME.colors.bg_warm, borderColor: '#fde68a' }
              ]}
            >
              <View style={styles.turnHeaderRow}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Text style={[styles.turnNumText, isMe && { color: THEME.colors.accent }]}>#Turn {log.turn}</Text>
                  <Text style={[styles.turnSpeaker, isSystem ? { color: '#d97706' } : (isMe ? { color: THEME.colors.text_primary } : { color: '#8b5cf6' })]}>
                    {isSystem ? "ORACLE SYSTEM" : (isMe ? "YOU" : "TARGET")}
                  </Text>
                </View>
              </View>
              
              <Text style={styles.logBoldTitle}>{log.title}</Text>
              
              <View style={styles.logSectionBox}>
                <Text style={styles.logSectionLabel}>⚡ ACTIONS FEED</Text>
                <Text style={styles.logSectionContent}>{log.actions}</Text>
              </View>

              {log.language && log.language !== "N/A" && (
                <View style={styles.logSectionBox}>
                  <Text style={styles.logSectionLabel}>💬 LANGUAGE</Text>
                  <Text style={styles.logSectionContentItalic}>{log.language}</Text>
                </View>
              )}
            </Animated.View>
          );
        })}

        {/* 若对局已彻底死亡，在最底部挂一个红色的终结墓碑 */}
        {isSessionTerminated && (
          <Animated.View entering={FadeInUp} style={styles.terminationTombstone}>
             <ShieldAlert size={24} color="#ef4444" style={{ marginBottom: 8 }} />
             <Text style={styles.tombstoneTitle}>THEATER CLOSED</Text>
             <Text style={styles.tombstoneReason}>{session?.sceneState?.terminationReason || "Connection permanently severed."}</Text>
          </Animated.View>
        )}
      </ScrollView>

      {/* 🎲 ACTION GATE: 彻底对死去的房间锁死输入框 */}
      <View style={styles.bottomActionBar}>
        {isSessionTerminated ? (
          <View style={[styles.lockedBar, { backgroundColor: '#fef2f2', borderColor: '#fca5a5' }]}>
            <ShieldAlert size={16} color="#ef4444" style={{ marginRight: 8 }} />
            <Text style={[styles.lockedBarText, { color: '#ef4444' }]}>Matrix Collapsed. Interaction Sealed.</Text>
          </View>
        ) : turnState === 'opponent' ? (
          <View style={styles.lockedBar}>
            <ActivityIndicator size="small" color={THEME.colors.text_disabled} style={{ marginRight: 8 }} />
            <Text style={styles.lockedBarText}>Target is scripting their resonance...</Text>
          </View>
        ) : (
          <TouchableOpacity style={styles.declareBtn} activeOpacity={0.8} onPress={() => setIsActionModalOpen(true)}>
            <Sparkles size={18} color="#fff" style={{ marginRight: 8 }} />
            <Text style={styles.declareBtnText}>Declare My Action (Active)</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* 🛑 MODAL 1: 升级版双人身份蓝图展示舱 */}
      {isPersonaModalOpen && (
        <>
          <Animated.View entering={FadeIn.duration(200)} exiting={FadeOut.duration(200)} style={styles.modalBackdrop}>
            <TouchableOpacity style={{ flex: 1 }} onPress={() => setIsPersonaModalOpen(false)} />
          </Animated.View>
          <Animated.View entering={FadeInUp.springify().damping(22)} exiting={FadeOutDown} style={styles.opponentModalContainer}>
            <View style={styles.modalHeader}>
              <View style={styles.segmentedTabWrapper}>
                <TouchableOpacity style={[styles.segmentTab, activePersonaTab === 'me' && styles.segmentTabActive]} onPress={() => setActivePersonaTab('me')}>
                  <Text style={[styles.segmentTabText, activePersonaTab === 'me' && styles.segmentTabTextActive]}>My Blueprint</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.segmentTab, activePersonaTab === 'opponent' && styles.segmentTabActive]} onPress={() => setActivePersonaTab('opponent')}>
                  <Text style={[styles.segmentTabText, activePersonaTab === 'opponent' && styles.segmentTabTextActive]}>Target Blueprint</Text>
                </TouchableOpacity>
              </View>
              <TouchableOpacity style={styles.closeBtn} onPress={() => setIsPersonaModalOpen(false)}><X size={20} color={THEME.colors.text_secondary} /></TouchableOpacity>
            </View>
            
            <ScrollView contentContainerStyle={{ padding: 24 }} showsVerticalScrollIndicator={false}>
              {selectedPersona ? (
                <>
                  <Text style={styles.blueprintLabel}>Biological Anatomy & Flesh</Text>
                  <View style={styles.traitsGrid}>
                    {selectedPersona.anatomy?.map((t, i) => (<View key={i} style={styles.traitBadge}><Text style={styles.traitBadgeText}>{t}</Text></View>)) || <Text style={styles.emptyText}>None</Text>}
                  </View>
                  <Text style={[styles.blueprintLabel, { marginTop: 20 }]}>Attire & Style</Text>
                  <View style={styles.traitsGrid}>
                    {selectedPersona.attire?.map((t, i) => (<View key={i} style={styles.traitBadge}><Text style={styles.traitBadgeText}>{t}</Text></View>)) || <Text style={styles.emptyText}>None</Text>}
                  </View>
                  <Text style={[styles.blueprintLabel, { marginTop: 20 }]}>Luxury Assets & Brands</Text>
                  <View style={styles.traitsGrid}>
                    {selectedPersona.assets?.map((t, i) => (<View key={i} style={styles.traitBadge}><Text style={styles.traitBadgeText}>{t}</Text></View>)) || <Text style={styles.emptyText}>None</Text>}
                  </View>
                </>
              ) : (
                <Text style={styles.loadingCenter}>Casting participant profile pending alignment...</Text>
              )}
            </ScrollView>
          </Animated.View>
        </>
      )}

      {/* ✍️ MODAL 2: Action Script (已挂载 Voice 模块) */}
      {isActionModalOpen && (
        <>
          <Animated.View entering={FadeIn.duration(200)} exiting={FadeOut.duration(200)} style={styles.modalBackdrop}>
            <TouchableOpacity style={{ flex: 1 }} onPress={() => setIsActionModalOpen(false)} />
          </Animated.View>
          <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.actionModalContainer}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Script Your Reality</Text>
              <TouchableOpacity style={styles.closeBtn} onPress={() => setIsActionModalOpen(false)}><X size={20} color={THEME.colors.text_secondary} /></TouchableOpacity>
            </View>
            <View style={{ padding: 24 }}>
              <Text style={styles.characterSubtitle}>Declare exact raw physical interventions or responses.</Text>
              
              <View style={styles.openEndedInputRow}>
                <TextInput 
                  style={styles.multiLineInput} 
                  placeholder="Describe physical acts strictly within reality constraints..." 
                  placeholderTextColor="#c4b5fd" 
                  multiline 
                  autoFocus 
                  numberOfLines={5} 
                  value={actionInput} 
                  onChangeText={setActionInput} 
                />
              </View>

              {/* 👑 Voice Dictation Toolbar */}
              <View style={styles.voiceToolbarWrapper}>
                <TouchableOpacity
                  style={styles.dictateBtn}
                  onPress={() => {
                    Keyboard.dismiss();
                    setTimeout(() => {
                      requestVoiceInput((text) => setActionInput(prev => prev ? `${prev} ${text}` : text));
                    }, 100);
                  }}
                >
                  <Mic size={16} color="#8b5cf6" style={{ marginRight: 6 }} />
                  <Text style={styles.dictateBtnText}>Dictate</Text>
                </TouchableOpacity>
              </View>

              <TouchableOpacity style={[styles.submitBtn, !actionInput.trim() && styles.submitBtnDisabled]} disabled={!actionInput.trim()} onPress={handleActionSubmit}>
                <Text style={styles.submitBtnText}>Submit to Oracle</Text>
              </TouchableOpacity>
            </View>
          </KeyboardAvoidingView>
        </>
      )}

      {/* 🎰 MODAL 3: Oracle Verdict 面板 */}
      {isOracleModalOpen && (
        <>
          <Animated.View entering={FadeIn.duration(200)} exiting={FadeOut.duration(200)} style={styles.modalBackdrop} />
          <Animated.View entering={FadeInUp.springify().damping(18)} style={styles.oracleModalContainer}>
            <View style={styles.modalHeader}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Sparkles size={18} color="#8b5cf6" />
                <Text style={styles.modalTitle}>Oracle's Turn Verdict</Text>
              </View>
            </View>
            <View style={{ padding: 24 }}>
              {oracleLoading ? (
                <View style={styles.loadingCenter}><ActivityIndicator size="large" color="#8b5cf6" /></View>
              ) : oracleVerdict?.isViolation ? (
                <View style={styles.violationWrapper}>
                  <ShieldAlert size={36} color="#ef4444" />
                  <Text style={styles.violationBody}>{oracleVerdict.violationReason}</Text>
                </View>
              ) : (
                <Animated.View entering={FadeInDown}>
                  <Text style={styles.oracleBoldTitle}>{oracleVerdict?.bold_title}</Text>

                  {/* 👑 终止性视觉血红警报盒 */}
                  {isTerminatedAlert && (
                    <View style={styles.terminationAlertBox}>
                      <ShieldAlert size={20} color="#ef4444" style={{ marginRight: 8, marginTop: 2 }} />
                      <View style={{ flex: 1 }}>
                        <Text style={styles.terminationAlertTitle}>CRITICAL CONSEQUENCE</Text>
                        <Text style={styles.terminationAlertText}>
                          {oracleVerdict?.termination_reason || oracleVerdict?.terminationReason || "Committing this action will permanently shatter the Matrix and close this theater."}
                        </Text>
                      </View>
                    </View>
                  )}

                  <View style={styles.verdictSectionBox}><Text style={styles.verdictSectionLabel}>⚡ ACTIONS SUMMARY</Text><Text style={styles.verdictSectionContent}>{oracleVerdict?.actions_summary}</Text></View>
                  <View style={styles.verdictSectionBox}><Text style={styles.verdictSectionLabel}>💬 INTENT LANGUAGE</Text><Text style={styles.verdictSectionContentItalic}>{oracleVerdict?.language_intent}</Text></View>
                  
                  <View style={{ flexDirection: 'row', gap: 12, marginTop: 16 }}>
                    <TouchableOpacity style={styles.btnSecondary} onPress={() => { setIsOracleModalOpen(false); setIsActionModalOpen(true); }}><Text style={styles.btnSecondaryText}>Modify</Text></TouchableOpacity>
                    <TouchableOpacity style={[styles.btnPrimary, isTerminatedAlert && { backgroundColor: '#ef4444' }]} onPress={handleExecuteTurn}>
                      <Text style={styles.btnPrimaryText}>{isTerminatedAlert ? "End Matrix" : "Roll & Execute"}</Text>
                    </TouchableOpacity>
                  </View>
                </Animated.View>
              )}
            </View>
          </Animated.View>
        </>
      )}

      {/* 🗺️ MODAL 4: 发起场景切换邀约 (已挂载 Voice 模块) */}
      {isLocationModalOpen && (
        <>
          <Animated.View entering={FadeIn.duration(200)} exiting={FadeOut.duration(200)} style={styles.modalBackdrop}>
            <TouchableOpacity style={{ flex: 1 }} onPress={() => setIsLocationModalOpen(false)} />
          </Animated.View>
          <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.actionModalContainer}>
            <View style={styles.modalHeader}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><ArrowRightLeft size={18} color="#8b5cf6" /><Text style={styles.modalTitle}>Propose a Matrix Shift</Text></View>
              <TouchableOpacity style={styles.closeBtn} onPress={() => setIsLocationModalOpen(false)}><X size={20} color={THEME.colors.text_secondary} /></TouchableOpacity>
            </View>
            <View style={{ padding: 24 }}>
              <Text style={styles.characterSubtitle}>Suggest a new location. The Matrix shifts immediately upon target consent.</Text>
              
              <View style={[styles.openEndedInputRow, { minHeight: 60 }]}>
                <TextInput 
                  style={styles.multiLineInput} 
                  placeholder="E.g., The Underground Private Karaoke" 
                  placeholderTextColor="#c4b5fd" 
                  autoFocus 
                  value={locationInput} 
                  onChangeText={setLocationInput} 
                />
              </View>

              {/* 👑 Voice Dictation Toolbar */}
              <View style={styles.voiceToolbarWrapper}>
                <TouchableOpacity
                  style={styles.dictateBtn}
                  onPress={() => {
                    Keyboard.dismiss();
                    setTimeout(() => {
                      requestVoiceInput((text) => setLocationInput(prev => prev ? `${prev} ${text}` : text));
                    }, 100);
                  }}
                >
                  <Mic size={16} color="#8b5cf6" style={{ marginRight: 6 }} />
                  <Text style={styles.dictateBtnText}>Dictate</Text>
                </TouchableOpacity>
              </View>

              <TouchableOpacity style={[styles.submitBtn, !locationInput.trim() && styles.submitBtnDisabled]} disabled={!locationInput.trim()} onPress={handleLocationInitiate}>
                <Text style={styles.submitBtnText}>Send Proposal</Text>
              </TouchableOpacity>
            </View>
          </KeyboardAvoidingView>
        </>
      )}

      {/* 🗺️ MODAL 3.5: A端专属空间提纯定稿舱 */}
      {isLocationCommitModalOpen && (
        <>
          <Animated.View entering={FadeIn.duration(200)} exiting={FadeOut.duration(200)} style={styles.modalBackdrop} />
          <Animated.View entering={FadeInUp.springify().damping(18)} style={styles.oracleModalContainer}>
            <View style={styles.modalHeader}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Sparkles size={18} color="#8b5cf6" />
                <Text style={styles.modalTitle}>Oracle's Spatial Distillation</Text>
              </View>
            </View>
            <View style={{ padding: 24 }}>
              {oracleLoading ? (
                <View style={styles.loadingCenter}><ActivityIndicator size="large" color="#8b5cf6" /></View>
              ) : (
                <Animated.View entering={FadeInDown}>
                  <Text style={styles.oracleBoldTitle}>Proposed Matrix: {stagedLocationVerdict?.proposed_location}</Text>
                  
                  <View style={styles.verdictSectionBox}>
                    <Text style={styles.verdictSectionLabel}>📌 DISTILLED ATMOSPHERE (MAX 6 WORDS)</Text>
                    <Text style={styles.verdictSectionContent}>{stagedLocationVerdict?.scene_understanding}</Text>
                  </View>
                  
                  <Text style={styles.characterSubtitle}>
                    Review the Oracle's physical distillation. Once sent, your partner will be prompted to sync coordinates.
                  </Text>
                  
                  <View style={{ flexDirection: 'row', gap: 12, marginTop: 16 }}>
                    <TouchableOpacity style={styles.btnSecondary} onPress={() => { setIsLocationCommitModalOpen(false); setIsLocationModalOpen(true); }}><Text style={styles.btnSecondaryText}>Re-write</Text></TouchableOpacity>
                    <TouchableOpacity style={[styles.btnPrimary, { backgroundColor: '#8b5cf6' }]} onPress={handleLocationCommitToServer}>
                      <Text style={styles.btnPrimaryText}>Confirm & Send</Text>
                    </TouchableOpacity>
                  </View>
                </Animated.View>
              )}
            </View>
          </Animated.View>
        </>
      )}

    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: THEME.colors.bg_paper },
  header: { height: 60, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 24, borderBottomWidth: 1, borderBottomColor: THEME.colors.border, backgroundColor: '#fff' },
  headerTitleCenter: { alignItems: 'center' },
  headerTitle: { fontSize: 16, fontWeight: '900', color: THEME.colors.text_primary },
  headerSubtitle: { fontSize: 12, fontWeight: '700', color: THEME.colors.text_disabled, textTransform: 'uppercase', marginTop: 2 },
  iconBtn: { padding: 8, backgroundColor: THEME.colors.bg_disabled, borderRadius: 20, borderWidth: 1, borderColor: THEME.colors.border },
  versusBanner: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#fff', paddingHorizontal: 24, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: THEME.colors.border },
  versusRoleBox: { flex: 1, justifyContent: 'center' },
  roleTitle: { fontSize: 18, fontWeight: '900', color: THEME.colors.text_primary },
  miniIdentityLink: { fontSize: 11, fontWeight: '700', color: '#8b5cf6', marginTop: 2 },
  vsCircle: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', marginHorizontal: 16 },
  
  logScrollContent: { padding: 20, paddingTop: 10, paddingBottom: 40 },
  
  spatialAnchorCardFixed: { backgroundColor: '#1e1b4b', paddingHorizontal: 20, paddingVertical: 14, borderBottomWidth: 2, borderColor: '#4338ca', shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.1, shadowRadius: 6, elevation: 5, zIndex: 10 },
  spatialHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  spatialTitle: { fontSize: 13, fontWeight: '900', color: '#c4b5fd', textTransform: 'uppercase', letterSpacing: 0.5 },
  spatialBody: { fontSize: 12, color: '#93c5fd', marginTop: 4, fontWeight: '600' },
  shiftBtn: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#4338ca', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8, gap: 4 },
  shiftBtnText: { fontSize: 10, fontWeight: '800', color: '#fff', textTransform: 'uppercase' },

  embeddedProposalBox: { marginTop: 10, backgroundColor: '#fffbeb', borderRadius: 10, padding: 10, borderWidth: 1, borderColor: '#fde68a' },
  embeddedPropHeader: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 2 },
  embeddedPropTitle: { fontSize: 9, fontWeight: '900', color: '#d97706', letterSpacing: 0.5 },
  embeddedPropBody: { fontSize: 12, color: '#92400e', fontWeight: '700' },
  embeddedActionRow: { flexDirection: 'row', gap: 8, marginTop: 8 },
  miniPropBtn: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 6, gap: 4 },
  miniPropBtnText: { color: '#fff', fontSize: 10, fontWeight: 'bold' },

  turnCard: { backgroundColor: '#fff', borderRadius: 20, padding: 18, borderWidth: 1, borderColor: THEME.colors.border, marginBottom: 16, alignSelf: 'flex-start', width: '90%' },
  turnCardMe: { alignSelf: 'flex-end', borderColor: '#ddd6fe', backgroundColor: '#fdfcff' },
  turnHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  turnNumText: { fontSize: 11, fontWeight: '900', color: THEME.colors.text_disabled, textTransform: 'uppercase' },
  turnSpeaker: { fontSize: 12, fontWeight: '900', textTransform: 'uppercase', letterSpacing: 0.5 },
  
  logBoldTitle: { fontSize: 15, fontWeight: '900', color: THEME.colors.text_primary, lineHeight: 22, marginBottom: 12 },
  logSectionBox: { backgroundColor: '#f8fafc', padding: 10, borderRadius: 12, borderWidth: 1, borderColor: '#e2e8f0', marginBottom: 8 },
  logSectionLabel: { fontSize: 9, fontWeight: '800', color: '#64748b', marginBottom: 2, letterSpacing: 0.5 },
  logSectionContent: { fontSize: 13, color: '#334155', fontWeight: '600', lineHeight: 18 },
  logSectionContentItalic: { fontSize: 13, color: '#8b5cf6', fontWeight: '600', fontStyle: 'italic', lineHeight: 18 },

  bottomActionBar: { height: 84, backgroundColor: '#fff', borderTopWidth: 1, borderTopColor: THEME.colors.border, justifyContent: 'center', paddingHorizontal: 24, paddingBottom: Platform.OS === 'ios' ? 20 : 0 },
  lockedBar: { height: 50, borderRadius: 25, backgroundColor: THEME.colors.bg_disabled, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: THEME.colors.border },
  lockedBarText: { fontSize: 14, color: THEME.colors.text_disabled, fontWeight: '700' },
  declareBtn: { height: 52, borderRadius: 26, backgroundColor: '#8b5cf6', flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  declareBtnText: { color: '#fff', fontSize: 16, fontWeight: 'bold', letterSpacing: 0.5 },

  modalBackdrop: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.6)', zIndex: 999 },
  opponentModalContainer: { position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: '#fff', borderTopLeftRadius: 32, borderTopRightRadius: 32, zIndex: 1000, paddingBottom: 40, maxHeight: '80%' },
  actionModalContainer: { position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: '#fff', borderTopLeftRadius: 32, borderTopRightRadius: 32, zIndex: 1000, paddingBottom: 40 },
  oracleModalContainer: { position: 'absolute', top: SCREEN_HEIGHT * 0.12, left: 20, right: 20, backgroundColor: '#fff', borderRadius: 24, zIndex: 1001, paddingBottom: 16 },
  
  segmentedTabWrapper: { flexDirection: 'row', backgroundColor: '#f1f5f9', borderRadius: 14, padding: 4, width: '80%' },
  segmentTab: { flex: 1, paddingVertical: 8, alignItems: 'center', justifyContent: 'center', borderRadius: 10 },
  segmentTabActive: { backgroundColor: '#fff', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 3, elevation: 2 },
  segmentTabText: { fontSize: 13, fontWeight: '700', color: '#64748b' },
  segmentTabTextActive: { color: '#8b5cf6' },

  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 24, paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: THEME.colors.border },
  modalTitle: { fontSize: 14, fontWeight: '900', textTransform: 'uppercase', letterSpacing: 1, color: THEME.colors.text_primary },
  closeBtn: { padding: 8, backgroundColor: THEME.colors.bg_disabled, borderRadius: 20 },
  blueprintLabel: { fontSize: 11, fontWeight: '800', color: '#64748b', textTransform: 'uppercase', marginBottom: 8, letterSpacing: 0.5 },
  traitsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  traitBadge: { backgroundColor: '#fff', borderWidth: 1, borderColor: THEME.colors.border, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 10 },
  traitBadgeText: { fontSize: 13, fontWeight: '700', color: THEME.colors.text_secondary },
  characterSubtitle: { fontSize: 13, color: THEME.colors.text_secondary, marginBottom: 12 },
  openEndedInputRow: { flexDirection: 'row', alignItems: 'flex-start', backgroundColor: '#f5f3ff', borderColor: '#ddd6fe', borderRadius: 20, borderWidth: 1, padding: 16, marginBottom: 16 },
  multiLineInput: { flex: 1, fontSize: 15, color: '#6d28d9', paddingTop: 0, textAlignVertical: 'top', lineHeight: 22, fontWeight: '500' },
  submitBtn: { backgroundColor: THEME.colors.text_primary, borderRadius: 24, paddingVertical: 16, flexDirection: 'row', justifyContent: 'center', alignItems: 'center' },
  submitBtnDisabled: { backgroundColor: THEME.colors.bg_disabled },
  submitBtnText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
  loadingCenter: { alignItems: 'center', justifyContent: 'center', paddingVertical: 30, color: '#64748b', fontWeight: '600' },
  emptyText: { fontSize: 13, color: THEME.colors.text_disabled, fontStyle: 'italic' },
  violationWrapper: { alignItems: 'center', paddingVertical: 10 },
  violationBody: { fontSize: 14, fontWeight: '600', color: '#ef4444', textAlign: 'center', lineHeight: 22, backgroundColor: '#fef2f2', padding: 12, borderRadius: 12 },
  oracleBoldTitle: { fontSize: 16, fontWeight: '900', color: THEME.colors.text_primary, lineHeight: 22, marginBottom: 16 },
  verdictSectionBox: { backgroundColor: '#f8fafc', padding: 12, borderRadius: 12, borderWidth: 1, borderColor: '#e2e8f0', marginBottom: 10 },
  verdictSectionLabel: { fontSize: 10, fontWeight: '800', color: '#64748b', marginBottom: 4 },
  verdictSectionContent: { fontSize: 14, color: '#334155', fontWeight: '600', lineHeight: 20 },
  verdictSectionContentItalic: { fontSize: 14, color: '#8b5cf6', fontWeight: '600', fontStyle: 'italic', lineHeight: 20 },
  btnSecondary: { flex: 1, height: 50, borderRadius: 25, borderWidth: 2, borderColor: '#e2e8f0', alignItems: 'center', justifyContent: 'center' },
  btnSecondaryText: { fontSize: 15, fontWeight: 'bold', color: '#64748b' },
  btnPrimary: { flex: 2, height: 50, borderRadius: 25, backgroundColor: THEME.colors.text_primary, alignItems: 'center', justifyContent: 'center' },
  btnPrimaryText: { fontSize: 15, fontWeight: 'bold', color: '#fff' },
  
  terminationAlertBox: { flexDirection: 'row', backgroundColor: '#fef2f2', borderWidth: 1, borderColor: '#f87171', borderRadius: 12, padding: 12, marginBottom: 16, alignItems: 'flex-start' },
  terminationAlertTitle: { fontSize: 12, fontWeight: '900', color: '#b91c1c', letterSpacing: 0.5, marginBottom: 4 },
  terminationAlertText: { fontSize: 12, color: '#991b1b', fontWeight: '600', lineHeight: 18 },
  terminationTombstone: { backgroundColor: '#fef2f2', borderWidth: 1, borderColor: '#fca5a5', padding: 24, borderRadius: 16, alignItems: 'center', alignSelf: 'center', width: '90%', marginVertical: 20 },
  tombstoneTitle: { fontSize: 16, fontWeight: '900', color: '#ef4444', letterSpacing: 1, marginBottom: 6 },
  tombstoneReason: { fontSize: 13, color: '#991b1b', fontWeight: '600', textAlign: 'center', lineHeight: 20 },
  
  // 👑 新增录音按钮样式
  voiceToolbarWrapper: { alignItems: 'flex-end', marginTop: -8, marginBottom: 12 },
  dictateBtn: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#f5f3ff', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 16, borderWidth: 1, borderColor: '#ddd6fe' },
  dictateBtnText: { fontSize: 12, fontWeight: 'bold', color: '#8b5cf6' }
});