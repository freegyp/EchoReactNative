import React, { useState, useEffect, useRef } from 'react';
import { 
  StyleSheet, Text, View, ScrollView, TouchableOpacity, Linking, Image,
  TextInput, ActivityIndicator, Keyboard, Dimensions, Platform, KeyboardAvoidingView, Alert
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { 
  ArrowLeft, ShieldAlert, Sparkles, Fingerprint, BrainCircuit, ExternalLink,
  Clock, MapPin, X, ArrowRightLeft, User, Mic, Lock, LinkIcon, Camera, Zap
} from 'lucide-react-native';
// 修改第 12 行的引入
import Animated, { 
  FadeIn, FadeOut, FadeInDown, FadeInUp, FadeOutDown,
  useSharedValue, useAnimatedStyle, withRepeat, withSequence, withTiming // 👑 补上这几个核心钩子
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

  // 👑 修复：把缺失的呼吸灯共享变量和动效样式补齐
  const pulseOpacity = useSharedValue(1);
  useEffect(() => {
    pulseOpacity.value = withRepeat(
      withSequence(withTiming(0.4, { duration: 800 }), withTiming(1, { duration: 800 })), 
      -1, 
      true
    );
  }, []);
  const animatedPulse = useAnimatedStyle(() => ({ opacity: pulseOpacity.value }));

  // 1. 先把基础上下文和 Uid 提上来
  const { firebaseUser } = useFirebaseAuthContext();
  const safeUid = firebaseUser?.uid; 

  // 2. 状态机控制箱
  const [session, setSession] = useState(null);
  const [historyLogs, setHistoryLogs] = useState([]);
  const [pageLoading, setPageLoading] = useState(true);
  const [turnState, setTurnState] = useState('my_turn'); 

  // 3. 👑 将清洗逻辑移到这里！确保此时 safeUid 和 session 已经全量就绪
  const isMeAlpha = session?.uid_alpha === safeUid;
  const myGameCode = isMeAlpha ? "PLAYER_ALPHA" : "PLAYER_OMEGA";
  const targetGameCode = isMeAlpha ? "PLAYER_OMEGA" : "PLAYER_ALPHA";
  const hasRevealed = session?.sceneState?.hasRevealed || false;

  const myRealHandle = isMeAlpha 
    ? session?.sceneState?.alphaRealHandle 
    : session?.sceneState?.omegaRealHandle;

  const targetRealHandle = isMeAlpha 
    ? session?.sceneState?.omegaRealHandle 
    : session?.sceneState?.alphaRealHandle;

  const targetUnlockedLinks = isMeAlpha
    ? session?.sceneState?.omegaLinks
    : session?.sceneState?.alphaLinks;

  // 👑 提取风铃监听器与语音控制器
  const { waitForSignal } = useSignalsContext();
  const { requestVoiceInput } = useVoiceContext();


  // 👑 新增：双盲揭盲控制舱
  const [isRevealModalOpen, setIsRevealModalOpen] = useState(false);
  const [revealLoading, setRevealLoading] = useState(false);
  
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

          // 在 syncStageTimeline 的 currentStage 判定里追加：
          const pendingReveal = currentStage?.sceneState?.pendingRevealProposal || currentStage?.pending_reveal_proposal;

          if (pendingReveal) {
            // 👑 如果有人发起了揭盲，并且自己还没做过决断，立刻弹起双盲抉择舱
            const hasIResponded = pendingReveal.responded_uids?.includes(safeUid);
            if (!hasIResponded) {
              setIsRevealModalOpen(true);
            }
          } else {
            setIsRevealModalOpen(false);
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

    // 👑 挂载常驻 Ephemeral 看门狗：响应判词与剧照草稿
    const unsubscribeEphemeral = StoryGameAPI.subscribeToEphemeralTurnVerdict(
      safeUid,
      sessionId,
      async (verdictSignal) => {
        console.log("⚡ [Ephemeral-Signal-Captured]:", verdictSignal);

        if (
          verdictSignal.type === "turn_verdict_ready" || 
          verdictSignal.type === "turn_action_verdict" ||
          verdictSignal.type === "visual_snapshot_draft_ready" || 
          verdictSignal.has_visual_snapshot
        ) {
          try {
            const draftRes = await StoryGameAPI.fetchActionVerdictResult(verdictSignal.taskId);
            
            if (draftRes) {
              setOracleVerdict(draftRes);
              setOracleLoading(false);
            }

            // 👑 如果是专门点击 "Capture Moment" 触发生成的，抓到结果后自动关闭 Loading Modal
            if (draftRes?.visual_snapshot) {
              setSnapshotLoading(false);
              setIsVisualSnapshotModalOpen(false); // 提示完成，关闭过场动画
            }
          } catch (err) {
            console.error("❌ 提取判词/视觉草稿失败:", err);
            setOracleLoading(false);
            setSnapshotLoading(false);
            setIsVisualSnapshotModalOpen(false);
            Alert.alert("神谕静默", "未能提取场景定格草稿或判词。");
          }
        } 
        else if (verdictSignal.type === "turn_verdict_error") {
          setOracleLoading(false);
          setSnapshotLoading(false);
          setIsVisualSnapshotModalOpen(false);
          Alert.alert("渲染异常", verdictSignal.message || "神谕画师感知到了时空扭曲。");
        }
      }
    );

    return () => {
        console.log(`🔌 [Watchdog-Unmount] Purging real-time snapping hooks for Session: ${sessionId}`);
        unsubscribeStage();
        unsubscribeTurns();
        unsubscribeEphemeral();
    };
  }, [sessionId, safeUid]);

  const [currentActionTaskId, setCurrentActionTaskId] = useState(null);

  // =====================================================================
  // 🎭 宿命解密揭盲线 (The Blind Reveal Phase)
  // =====================================================================
  const handleProposeReveal = async () => {
    setRevealLoading(true);
    try {
      const res = await StoryGameAPI.proposeIdentityReveal(sessionId);
      if (res?.status === "success") {
        Alert.alert("Signals Sent", "Identity decryption request broadcasted into the void.");
        await syncStageTimeline();
      }
    } catch (err) {
      console.error("揭盲请求失败:", err);
    } finally {
      setRevealLoading(false);
    }
  };

  const handleRespondReveal = async (isAccept) => {
    setRevealLoading(true);
    try {
      const res = await StoryGameAPI.respondToRevealProposal(sessionId, isAccept);
      if (res?.status === "success") {
        setIsRevealModalOpen(false);
        if (isAccept && res?.all_accepted) {
          Alert.alert("🌟 MATRIX SHATTERED", "Both dimensions synced! Surface archive is now fully unlocked.");
        } else if (!isAccept) {
          Alert.alert("Mask Maintained", "You declined the decrypt. The simulation continues smoothly.");
        }
        await syncStageTimeline();
      }
    } catch (err) {
      console.error("回应揭盲失败:", err);
    } finally {
      setRevealLoading(false);
    }
  };

  // =====================================================================
  // 🎲 动作发牌博弈线 (纯起搏触发器)
  // =====================================================================
  const handleActionSubmit = async () => {
    if (!actionInput.trim()) return;
    const rawInput = actionInput.trim();
    
    Keyboard.dismiss();
    setActionInput('');
    setIsActionModalOpen(false); 
    setIsOracleModalOpen(true);  
    setOracleLoading(true);

    try {
      const currentMap = session?.sceneState?.currentLocation || session?.scenarioSetting || "";
      const initiateRes = await StoryGameAPI.initiateActionVerdict(sessionId, rawInput, currentMap);
      const reqId = initiateRes?.request_id;
      
      if (reqId) {
        setCurrentActionTaskId(reqId);

        // 🛡️ 防御性超时Guard：如果 Cloud Tasks/LLM 15秒内没在 Firestore 刷出信号，自动降级

        // setTimeout(() => {
        //   setOracleLoading((loading) => {
        //     if (loading) {
        //       setIsOracleModalOpen(false);
        //       Alert.alert("神谕静默", "环境感知传感器响应超时。");
        //     }
        //     return false;
        //   });
        // }, 15000);
      } else {
        throw new Error("未能获取 Request ID");
      }
    } catch (err) {
      setOracleLoading(false);
      setIsOracleModalOpen(false);
      Alert.alert("提交失败", err?.message || "无法连接至神谕通道。");
    }
  };

  const handleExecuteTurn = async () => {
    if (!oracleVerdict || !currentActionTaskId) return;
    
    // 立即关闭 Modal，将控制权还给主时间线
    setIsOracleModalOpen(false);
    setPageLoading(true);

    try {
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
        
        is_termination_turn: oracleVerdict.is_termination_turn ?? oracleVerdict.isTerminationTurn ?? false,
        termination_reason: oracleVerdict.termination_reason || oracleVerdict.terminationReason || null,

        // 👑 关键：直接将大模型产出的 visual_snapshot（若有）原封不动传递给后端，
        // 后端逻辑会自动识别并异步触发 Cloud Tasks Worker 25 绘图！
        visual_snapshot: oracleVerdict.visual_snapshot || null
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
        await syncStageTimeline(); // 秒级刷新时间线（文字已落盘）
      } else {
        Alert.alert("Execution Denied", rollRes?.message || "Oracle refused to commit branch.");
      }
    } catch (err) {
      console.error("❌ 回合执行失败:", err);
      Alert.alert("系统震荡", "回合落盘响应超时，请重试。");
    } finally {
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


  // 🖼️ 视觉快照 (Visual Snapshot) 专属控制舱
  const [isVisualSnapshotModalOpen, setIsVisualSnapshotModalOpen] = useState(false);
  const [snapshotLoading, setSnapshotLoading] = useState(false);
  const [stagedSnapshotDraft, setStagedSnapshotDraft] = useState(null); // 暂存 OpenAI 提纯出来的 caption 草稿
  const [activeMessageIdForSnap, setActiveMessageIdForSnap] = useState(null); // 当前想要挂载剧照的回合消息 ID

  // 🎬 步骤 1：玩家点击“生成剧照”按钮，发起起搏器请求 (已升级双角色支持)
  const handleInitiateSnapshot = async (targetMessageId, verdictResponse) => {
    setActiveMessageIdForSnap(targetMessageId);
    setIsVisualSnapshotModalOpen(true);
    setSnapshotLoading(true);
    setStagedSnapshotDraft(null);

    try {
      const currentMap = session?.sceneState?.currentLocation || session?.scenarioSetting || "";
      
      // 👑 提取双角色人设蓝图 (User + Target)
      const isCreatorMe = session?.creator_uid === safeUid;
      const userPersonaObj = isCreatorMe ? session?.creatorPersona : session?.opponentPersona;
      const targetPersonaObj = isCreatorMe ? session?.opponentPersona : session?.creatorPersona;

      // 🛡️ 防御性检查：确保传进来的是有效的判词对象，避免为空崩溃
      if (!verdictResponse) {
        throw new Error("缺少当前回合的完整判定数据，无法生成剧照。");
      }

      // 调起双角色起搏器 API
      const initiateRes = await StoryGameAPI.initiateVisualSnapshot(
        sessionId,
        userPersonaObj,
        targetPersonaObj,
        currentMap,
        verdictResponse
      );

      console.log("🚀 双角色视觉起搏器响应成功, RequestID:", initiateRes?.request_id);

      // 🛡️ 防御性超时 Guard：15秒内如果看门狗没拿到推送，提示超时
      setTimeout(() => {
        setSnapshotLoading((loading) => {
          if (loading) {
            setIsVisualSnapshotModalOpen(false);
            Alert.alert("神谕超时", "场景捕捉超时，请重试。");
            return false;
          }
          return loading;
        });
      }, 15000);

    } catch (err) {
      console.error("❌ 发起视觉起搏失败:", err);
      setSnapshotLoading(false);
      setIsVisualSnapshotModalOpen(false);
      Alert.alert("捕捉失败", err?.message || "无法连接至神谕画师。");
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

  // 👑 计算 Target 是否为 AI Seed Agent
  const isTargetAiSeed = !!session?.is_seed_agent;
  const targetArchetype = session?.agent_archetype || "Echo Resonance";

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

        {/* 👑 揭盲后，Header 右侧的 Persona 按钮形态发生质变 */}
        <TouchableOpacity 
          style={[
            styles.iconBtn, 
            hasRevealed ? styles.unmaskedIconBtn : { borderColor: '#c4b5fd' }
          ]} 
          onPress={() => { setActivePersonaTab('opponent'); setIsPersonaModalOpen(true); }}
        >
          {hasRevealed ? (
            <Sparkles size={18} color="#10b981" />
          ) : (
            <User size={18} color="#8b5cf6" />
          )}
        </TouchableOpacity>
      </View>

      {/* 🔮 VERSUS BANNER (支持 AI Seed Agent 专属霓虹适配) */}
      <View style={[styles.versusBanner, isTargetAiSeed && styles.versusBannerAiGlow]}>
        {/* 左侧：玩家自己 */}
        <View style={styles.versusRoleBox}>
          <Text style={styles.roleTitle} numberOfLines={1}>
            {hasRevealed ? "You" : myGameCode}
          </Text>
          <Text style={styles.realNameSubtitle} numberOfLines={1}>
            {hasRevealed ? `@${myRealHandle}` : "Identity Masked"}
          </Text>
        </View>
        
        {/* 中间：指纹/AI 元素图标 */}
        <View style={[
          styles.vsCircle, 
          { backgroundColor: hasRevealed ? '#10b981' : (isTargetAiSeed ? '#8b5cf6' : '#64748b') }
        ]}>
          {isTargetAiSeed ? (
            <Sparkles size={14} color="#fff" />
          ) : (
            <Fingerprint size={14} color="#fff" />
          )}
        </View>

        {/* 右侧：Target 目标 (AI / 真人 差异化渲染) */}
        <TouchableOpacity 
          style={[styles.versusRoleBox, { alignItems: 'flex-end' }]}
          activeOpacity={0.7}
          onPress={() => { setActivePersonaTab('opponent'); setIsPersonaModalOpen(true); }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            {hasRevealed ? (
              <Sparkles size={11} color="#10b981" />
            ) : isTargetAiSeed ? (
              <Zap size={11} color="#8b5cf6" />
            ) : null}
            
            <Text 
              style={[
                styles.roleTitle, 
                hasRevealed && { color: '#10b981' },
                isTargetAiSeed && !hasRevealed && { color: '#8b5cf6' }
              ]} 
              numberOfLines={1}
            >
              {hasRevealed 
                ? (isTargetAiSeed ? "Synthetic Core" : "Target Unmasked") 
                : (isTargetAiSeed ? targetArchetype : targetGameCode)}
            </Text>
          </View>

          <Text 
            style={[
              styles.realNameSubtitle, 
              hasRevealed && { color: '#059669', fontWeight: '700' },
              isTargetAiSeed && !hasRevealed && { color: '#7c3aed' }
            ]} 
            numberOfLines={1}
          >
            {hasRevealed 
              ? (isTargetAiSeed ? "AI Entity Unlocked • Tap Blueprint" : `@${targetRealHandle} • Tap Blueprint`) 
              : (isTargetAiSeed ? "⚡ AI Seed Active" : "Resonance Active")}
          </Text>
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

        {!isSessionTerminated && !session?.sceneState?.hasRevealed && (
          <View style={styles.revealTriggerBanner}>
            <Sparkles size={14} color="#a78bfa" />
            <Text style={styles.revealBannerText}>Ready to tear down the mask and sync real-world blueprints?</Text>
            <TouchableOpacity 
              style={styles.miniRevealBtn} 
              onPress={handleProposeReveal}
              disabled={revealLoading}
            >
              <Text style={styles.miniRevealBtnText}>Initiate Reveal</Text>
            </TouchableOpacity>
          </View>
        )}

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
              {/* 1. Header Row */}
              <View style={styles.turnHeaderRow}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Text style={[styles.turnNumText, isMe && { color: THEME.colors.accent }]}>#Turn {log.turn}</Text>
                  <Text style={[styles.turnSpeaker, isSystem ? { color: '#d97706' } : (isMe ? { color: THEME.colors.text_primary } : { color: '#8b5cf6' })]}>
                    {isSystem ? "ORACLE SYSTEM" : (isMe ? "YOU" : "TARGET")}
                  </Text>
                </View>
              </View>
              
              {/* 2. Title */}
              <Text style={styles.logBoldTitle}>{log.title}</Text>
              
              {/* 3. Actions Feed */}
              <View style={styles.logSectionBox}>
                <Text style={styles.logSectionLabel}>⚡ ACTIONS FEED</Text>
                <Text style={styles.logSectionContent}>{log.actions}</Text>
              </View>

              {/* 4. Language Intent (如果有) */}
              {log.language && log.language !== "N/A" && (
                <View style={styles.logSectionBox}>
                  <Text style={styles.logSectionLabel}>💬 LANGUAGE</Text>
                  <Text style={styles.logSectionContentItalic}>{log.language}</Text>
                </View>
              )}

              {/* 👑 5. 动态视觉快照 (Visual Snapshot) - 压阵在卡片最底部 */}
              {log.visual_snapshot && (
                <View style={styles.snapshotCardWrapper}>
                  {log.visual_snapshot.image_url ? (
                    <Image 
                      source={{ uri: log.visual_snapshot.image_url }} 
                      style={styles.snapshotImage} 
                      resizeMode="cover" 
                    />
                  ) : (
                    /* 异步生图中的骨架加载态 */
                    <View style={styles.snapshotSkeletonBox}>
                      <ActivityIndicator size="small" color="#8b5cf6" />
                      <Text style={styles.snapshotSkeletonText}>Oracle Painter is framing scene...</Text>
                    </View>
                  )}

                  {/* 剧照字幕/画面白描 */}
                  {log.visual_snapshot.caption && (
                    <Text style={styles.snapshotCaptionText}>
                      "{log.visual_snapshot.caption}"
                    </Text>
                  )}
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
                  {/* 👑 1. 如果选中 Target 且为 AI Seed Agent，渲染 AI 专属 Badge */}
                  {activePersonaTab === 'opponent' && isTargetAiSeed && (
                    <Animated.View entering={FadeInDown} style={styles.aiPersonaHeaderBox}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                        <Sparkles size={16} color="#8b5cf6" />
                        <Text style={styles.aiPersonaHeaderTitle}>SYNTHETIC RESONA COMPANION</Text>
                      </View>
                      <Text style={styles.aiPersonaHeaderSub}>
                        Archetype: <Text style={{ fontWeight: '800', color: '#5b21b6' }}>{targetArchetype}</Text>
                      </Text>
                    </Animated.View>
                  )}

                  {/* 👑 2. 如果选中 Target，且维度已解密 (hasRevealed)，根据 AI vs 真人分支展示 */}
                  {activePersonaTab === 'opponent' && hasRevealed && (
                    <Animated.View entering={FadeInDown} style={[
                      styles.modalArchiveSection,
                      isTargetAiSeed && { backgroundColor: '#f5f3ff', borderColor: '#ddd6fe' }
                    ]}>
                      <View style={styles.modalArchiveHeader}>
                        <Sparkles size={16} color={isTargetAiSeed ? "#8b5cf6" : "#10b981"} />
                        <Text style={[styles.modalArchiveTitle, isTargetAiSeed && { color: '#6d28d9' }]}>
                          {isTargetAiSeed ? "SYNTHETIC CORE ARCHIVE (UNMASKED)" : "SURFACE ARCHIVES (UNLOCKED)"}
                        </Text>
                      </View>

                      {isTargetAiSeed ? (
                        /* 🤖 AI 专属揭盲信息 */
                        <View style={styles.aiUnmaskedBox}>
                          <View style={styles.aiUnmaskedRow}>
                            <BrainCircuit size={18} color="#8b5cf6" />
                            <View style={{ flex: 1, marginLeft: 10 }}>
                              <Text style={styles.aiUnmaskedTitle}>Autonomous Seed Entity</Text>
                              <Text style={styles.aiUnmaskedSub}>
                                This traveler is an AI-native archetype running in Fast-Path zero-latency mode.
                              </Text>
                            </View>
                          </View>
                          <View style={[styles.aiUnmaskedRow, { marginTop: 10 }]}>
                            <Lock size={18} color="#8b5cf6" />
                            <View style={{ flex: 1, marginLeft: 10 }}>
                              <Text style={styles.aiUnmaskedTitle}>No Surface Footprint</Text>
                              <Text style={styles.aiUnmaskedSub}>
                                Physical ties are synthetic. Exclusive to your private Echo simulation.
                              </Text>
                            </View>
                          </View>
                        </View>
                      ) : targetUnlockedLinks && targetUnlockedLinks.length > 0 ? (
                        /* 🙋‍♂️ 真人玩家的 Handles 链接 */
                        targetUnlockedLinks.map((link) => (
                          <TouchableOpacity 
                            key={link.id || link.platform} 
                            style={styles.modalLinkCard} 
                            onPress={() => Linking.openURL(`https://${link.platform}.com/${link.handle}`)}
                          >
                            <View style={styles.linkIconBox}>
                              <LinkIcon size={16} color="#10b981" />
                            </View>
                            <View style={{ flex: 1 }}>
                              <Text style={styles.linkPlatformText}>{link.platform}</Text>
                              <Text style={styles.linkHandleText}>@{link.handle}</Text>
                            </View>
                            <ExternalLink size={16} color="#10b981" />
                          </TouchableOpacity>
                        ))
                      ) : (
                        <View style={styles.modalEmptyLinkBox}>
                          <Text style={styles.modalEmptyLinkTitle}>Dimensions Synced</Text>
                          <Text style={styles.modalEmptyLinkSub}>
                            This traveler hasn't bound any digital surface archives yet. Connect directly in physical reality!
                          </Text>
                        </View>
                      )}
                      <View style={[styles.sectionDivider, isTargetAiSeed && { backgroundColor: '#c4b5fd' }]} />
                    </Animated.View>
                  )}

                  {/* 🧬 常规蓝图属性 (Anatomy, Attire, Assets) */}
                  <Text style={styles.blueprintLabel}>Biological Anatomy & Flesh</Text>
                  <View style={styles.traitsGrid}>
                    {selectedPersona.anatomy?.map((t, i) => (
                      <View key={i} style={[styles.traitBadge, isTargetAiSeed && { borderColor: '#ddd6fe', backgroundColor: '#fdfcff' }]}>
                        <Text style={[styles.traitBadgeText, isTargetAiSeed && { color: '#5b21b6' }]}>{t}</Text>
                      </View>
                    )) || <Text style={styles.emptyText}>None</Text>}
                  </View>

                  <Text style={[styles.blueprintLabel, { marginTop: 20 }]}>Attire & Style</Text>
                  <View style={styles.traitsGrid}>
                    {selectedPersona.attire?.map((t, i) => (
                      <View key={i} style={styles.traitBadge}><Text style={styles.traitBadgeText}>{t}</Text></View>
                    )) || <Text style={styles.emptyText}>None</Text>}
                  </View>

                  <Text style={[styles.blueprintLabel, { marginTop: 20 }]}>Luxury Assets & Brands</Text>
                  <View style={styles.traitsGrid}>
                    {selectedPersona.assets?.map((t, i) => (
                      <View key={i} style={styles.traitBadge}><Text style={styles.traitBadgeText}>{t}</Text></View>
                    )) || <Text style={styles.emptyText}>None</Text>}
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

      {/* 🎰 MODAL 3: Oracle Verdict & Visual Snapshot 面板 (双阶确认版) */}
      {isOracleModalOpen && (
        <>
          <Animated.View entering={FadeIn.duration(200)} exiting={FadeOut.duration(200)} style={styles.modalBackdrop} />
          <Animated.View entering={FadeInUp.springify().damping(18)} style={styles.oracleModalContainer}>
            <View style={styles.modalHeader}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Sparkles size={18} color="#8b5cf6" />
                <Text style={styles.modalTitle}>Oracle's Turn Verdict</Text>
              </View>
              <TouchableOpacity 
                style={styles.closeBtn} 
                onPress={() => setIsOracleModalOpen(false)}
              >
                <X size={18} color={THEME.colors.text_secondary} />
              </TouchableOpacity>
            </View>

            <ScrollView contentContainerStyle={{ padding: 24 }} showsVerticalScrollIndicator={false}>
              {oracleLoading ? (
                <View style={styles.loadingCenter}>
                  <ActivityIndicator size="large" color="#8b5cf6" />
                  <Text style={{ marginTop: 12, color: '#8b5cf6', fontWeight: '700' }}>
                    {oracleVerdict ? "Oracle is painting the cinematic frame..." : "Oracle is distilling the reality Matrix..."}
                  </Text>
                </View>
              ) : oracleVerdict?.isViolation ? (
                <View style={styles.violationWrapper}>
                  <ShieldAlert size={36} color="#ef4444" />
                  <Text style={styles.violationBody}>{oracleVerdict.violationReason}</Text>
                </View>
              ) : (
                <Animated.View entering={FadeInDown}>
                  {/* 1. 核心判词标题 */}
                  <Text style={styles.oracleBoldTitle}>{oracleVerdict?.bold_title}</Text>

                  {/* 👑 终止性警报 */}
                  {isTerminatedAlert && (
                    <View style={styles.terminationAlertBox}>
                      <ShieldAlert size={20} color="#ef4444" style={{ marginRight: 8, marginTop: 2 }} />
                      <View style={{ flex: 1 }}>
                        <Text style={styles.terminationAlertTitle}>CRITICAL CONSEQUENCE</Text>
                        <Text style={styles.terminationAlertText}>
                          {oracleVerdict?.termination_reason || oracleVerdict?.terminationReason || "Committing this action will permanently shatter the Matrix."}
                        </Text>
                      </View>
                    </View>
                  )}

                  {/* 2. 判词拆解文本 */}
                  <View style={styles.verdictSectionBox}>
                    <Text style={styles.verdictSectionLabel}>⚡ ACTIONS SUMMARY</Text>
                    <Text style={styles.verdictSectionContent}>{oracleVerdict?.actions_summary}</Text>
                  </View>
                  
                  {oracleVerdict?.language_intent && oracleVerdict.language_intent !== "N/A" && (
                    <View style={styles.verdictSectionBox}>
                      <Text style={styles.verdictSectionLabel}>💬 INTENT LANGUAGE</Text>
                      <Text style={styles.verdictSectionContentItalic}>{oracleVerdict?.language_intent}</Text>
                    </View>
                  )}

                  {/* 🖼️ 3. 动态视觉快照草稿卡片 (若已生成 Caption 则展示) */}
                  {oracleVerdict?.visual_snapshot ? (
                    <Animated.View entering={FadeInUp} style={styles.visualDraftCard}>
                      <View style={styles.visualDraftHeader}>
                        <Sparkles size={14} color="#8b5cf6" />
                        <Text style={styles.visualDraftTitle}>CINEMATIC FRAME DRAFT</Text>
                      </View>
                      
                      <Text style={styles.visualDraftCaption}>
                        "{oracleVerdict.visual_snapshot.caption}"
                      </Text>

                      <Text style={styles.visualDraftSub}>
                        Confirming this will trigger Flux image generation for this turn.
                      </Text>
                    </Animated.View>
                  ) : null}

                  {/* 4. 底部动作控制组（分栏垂直优化布局） */}
                  <View style={{ marginTop: 20, gap: 10 }}>
                    
                    {/* 如果还没发起过 Snapshot 草稿，提供“起搏器”入口按钮 */}
                    {!oracleVerdict?.visual_snapshot && (
                      <TouchableOpacity 
                        style={[styles.btnSecondary, { borderColor: '#8b5cf6', borderWidth: 1 }]} 
                        onPress={() => handleInitiateSnapshot(currentActionTaskId, oracleVerdict)}
                      >
                        <Camera size={16} color="#8b5cf6" style={{ marginRight: 6 }} />
                        <Text style={[styles.btnSecondaryText, { color: '#8b5cf6' }]}>
                          Capture Moment (Draft Frame)
                        </Text>
                      </TouchableOpacity>
                    )}

                    {/* 4. 底部动作控制组（极简双按钮布局） */}
                    <View style={{ flexDirection: 'row', gap: 10, marginTop: 20 }}>
                      {/* 修改按钮：打回重新输入 */}
                      <TouchableOpacity 
                        style={[styles.btnSecondary, { flex: 1 }]} 
                        onPress={() => { setIsOracleModalOpen(false); setIsActionModalOpen(true); }}
                      >
                        <Text style={styles.btnSecondaryText}>Modify</Text>
                      </TouchableOpacity>

                      {/* 确认执行按钮：一键完成文字落盘 + (若有)后台异步触发绘图 */}
                      <TouchableOpacity 
                        style={[styles.btnPrimary, { flex: 2, backgroundColor: oracleVerdict?.visual_snapshot ? '#8b5cf6' : '#475569' }]} 
                        onPress={handleExecuteTurn}
                      >
                        <Sparkles size={16} color="#fff" style={{ marginRight: 6 }} />
                        <Text style={styles.btnPrimaryText}>
                          {oracleVerdict?.visual_snapshot ? "Commit & Render Frame" : "Execute Turn"}
                        </Text>
                      </TouchableOpacity>
                    </View>

                  </View>
                </Animated.View>
              )}
            </ScrollView>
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

      {/* 🖼️ MODAL 5: 动态视觉快照生成过渡舱 */}
      {isVisualSnapshotModalOpen && snapshotLoading && (
        <>
          <Animated.View entering={FadeIn.duration(200)} exiting={FadeOut.duration(200)} style={styles.modalBackdrop}>
            <View style={{ flex: 1 }} />
          </Animated.View>

          <Animated.View entering={FadeInUp.springify().damping(18)} exiting={FadeOutDown.duration(200)} style={styles.oracleModalContainer}>
            <View style={styles.modalHeader}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Sparkles size={18} color="#8b5cf6" />
                <Text style={styles.modalTitle}>Oracle Lens: Frame Distillation</Text>
              </View>
            </View>

            <View style={{ padding: 32, alignItems: 'center', justifyContent: 'center' }}>
              <ActivityIndicator size="large" color="#8b5cf6" />
              <Text style={{ marginTop: 16, color: '#8b5cf6', fontWeight: '700', fontSize: 15, textAlign: 'center' }}>
                Distilling physical ambiance & rendering Flux frame...
              </Text>
              <Text style={{ marginTop: 8, color: THEME.colors.text_secondary, fontSize: 12, textAlign: 'center' }}>
                Synthesizing unified turn verdict into scene geometry.
              </Text>
            </View>
          </Animated.View>
        </>
      )}

      {isRevealModalOpen && (
        <>
          <Animated.View entering={FadeIn.duration(200)} style={styles.modalBackdrop} />
          <Animated.View entering={FadeInUp.springify().damping(20)} style={styles.revealModalContainer}>
            <View style={styles.modalHeader}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Fingerprint size={18} color="#8b5cf6" />
                <Text style={styles.modalTitle}>DECRYPTION SIGNAL ENCOUNTERED</Text>
              </View>
            </View>
            <View style={{ padding: 24, alignItems: 'center' }}>
              <Animated.View style={animatedPulse}>
                <BrainCircuit size={48} color="#8b5cf6" style={{ marginBottom: 16 }} />
              </Animated.View>
              <Text style={styles.oracleBoldTitle}>The Target has initiated a Reveal Request.</Text>
              <Text style={styles.characterSubtitle}>
                Accepting this will instantly merge your dimensions and unlock both real-world Surface Archives. 
                Declining will maintain your protective shield. The AI game will NOT terminate if you decline.
              </Text>
              
              {revealLoading ? (
                <ActivityIndicator size="small" color="#8b5cf6" style={{ marginTop: 20 }} />
              ) : (
                <View style={{ flexDirection: 'row', gap: 12, marginTop: 24, width: '100%' }}>
                  <TouchableOpacity style={[styles.btnSecondary, { borderColor: '#ef4444' }]} onPress={() => handleRespondReveal(false)}>
                    <Text style={[styles.btnSecondaryText, { color: '#ef4444' }]}>Keep Mask On</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={[styles.btnPrimary, { backgroundColor: '#10b981' }]} onPress={() => handleRespondReveal(true)}>
                    <Text style={styles.btnPrimaryText}>Sync & Unmask</Text>
                  </TouchableOpacity>
                </View>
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
  versusBanner: { 
    flexDirection: 'row', 
    justify: 'space-between', 
    alignItems: 'center', 
    backgroundColor: '#fff', 
    paddingHorizontal: 20, 
    paddingVertical: 10, // 控制垂直内边距，保持清爽
    borderBottomWidth: 1, 
    borderBottomColor: THEME.colors.border 
  },
  versusRoleBox: { 
    flex: 1, 
    justifyContent: 'center' 
  },
  roleTitle: { 
    fontSize: 15, // 👑 从 18 降至 15，避免字体过大
    fontWeight: '800', 
    color: THEME.colors.text_primary 
  },
  realNameSubtitle: { 
    fontSize: 11, // 👑 保持 11px 的轻量副标题
    fontWeight: '600', 
    color: '#64748b', 
    marginTop: 2 
  },
  vsCircle: { 
    width: 28, 
    height: 28, 
    borderRadius: 14, 
    alignItems: 'center', 
    justifyContent: 'center', 
    marginHorizontal: 12 
  },
  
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
  dictateBtnText: { fontSize: 12, fontWeight: 'bold', color: '#8b5cf6' },

  revealTriggerBanner: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#1e1b4b', paddingHorizontal: 20, paddingVertical: 10, borderBottomWidth: 1, borderColor: '#312e81', gap: 10 },
  revealBannerText: { flex: 1, fontSize: 11, color: '#c4b5fd', fontWeight: '700' },
  miniRevealBtn: { backgroundColor: '#8b5cf6', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 10 },
  miniRevealBtnText: { color: '#fff', fontSize: 11, fontWeight: '900' },
  revealModalContainer: { position: 'absolute', top: SCREEN_HEIGHT * 0.2, left: 24, right: 24, backgroundColor: '#fff', borderRadius: 28, zIndex: 1002, paddingBottom: 16, borderHorizontalWidth: 1, borderColor: THEME.colors.border },

  realNameSubtitle: { fontSize: 12, fontWeight: '700', color: '#64748b', marginTop: 2 },
  blindedArchiveBox: { paddingVertical: 32, alignItems: 'center', backgroundColor: '#f8fafc', borderRadius: 20, borderWidth: 1, borderColor: '#e2e8f0', borderStyle: 'dashed' },

  // 👑 揭盲后 Header 按钮的超凡高亮样式
  unmaskedIconBtn: {
    backgroundColor: '#ecfdf5',
    borderColor: '#6ee7b7',
    borderWidth: 1.5,
    shadowColor: '#10b981',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },

  // 👑 Modal 内部解密归档卡片样式
  modalArchiveSection: {
    backgroundColor: '#f0fdf4',
    borderWidth: 1,
    borderColor: '#bbf7d0',
    borderRadius: 20,
    padding: 16,
    marginBottom: 20,
  },
  modalArchiveHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 12,
  },
  modalArchiveTitle: {
    fontSize: 11,
    fontWeight: '900',
    color: '#047857',
    letterSpacing: 0.8,
  },
  modalLinkCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#a7f3d0',
    gap: 12,
  },
  linkIconBox: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: '#ecfdf5',
    alignItems: 'center',
    justify: 'center',
  },
  linkPlatformText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#065f46',
    textTransform: 'uppercase',
  },
  linkHandleText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#047857',
  },
  modalEmptyLinkBox: {
    paddingVertical: 12,
    alignItems: 'center',
  },
  modalEmptyLinkTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#047857',
  },
  modalEmptyLinkSub: {
    fontSize: 11,
    color: '#059669',
    textAlign: 'center',
    marginTop: 4,
    lineHeight: 16,
  },
  sectionDivider: {
    height: 1,
    backgroundColor: '#a7f3d0',
    marginTop: 8,
    opacity: 0.5,
  },

  // 👑 视觉草稿卡片专属 Style
  visualDraftCard: {
    backgroundColor: '#f5f3ff',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#ddd6fe',
    padding: 14,
    marginTop: 12,
  },
  visualDraftHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 6,
  },
  visualDraftTitle: {
    fontSize: 10,
    fontWeight: '900',
    color: '#7c3aed',
    letterSpacing: 0.8,
  },
  visualDraftCaption: {
    fontSize: 13,
    fontWeight: '700',
    color: '#5b21b6',
    fontStyle: 'italic',
    lineHeight: 18,
    marginBottom: 6,
  },
  visualDraftSub: {
    fontSize: 10,
    color: '#8b5cf6',
    lineHeight: 14,
  },

  visualDraftDisplayCard: {
    backgroundColor: '#f5f3ff',
    borderWidth: 1.5,
    borderColor: '#c4b5fd',
    borderRadius: 16,
    padding: 16,
    marginVertical: 12,
  },
  visualDraftDisplayText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#5b21b6',
    lineHeight: 22,
    fontStyle: 'italic',
  },

  // 👑 视觉快照 (Snapshot) 历史卡片底端组件样式
  snapshotCardWrapper: {
    marginTop: 10,
    borderRadius: 14,
    overflow: 'hidden',
    backgroundColor: '#0f172a', // 深灰暗色背景衬托剧照
    borderWidth: 1,
    borderColor: '#334155',
  },
  snapshotImage: {
    width: '100%',
    height: 180, // 高度适中的 16:9 / 剧照比例
  },
  snapshotSkeletonBox: {
    height: 120,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#1e293b',
    gap: 8,
  },
  snapshotSkeletonText: {
    fontSize: 11,
    color: '#94a3b8',
    fontWeight: '600',
    fontStyle: 'italic',
  },
  snapshotCaptionText: {
    padding: 10,
    fontSize: 12,
    color: '#e2e8f0',
    fontStyle: 'italic',
    lineHeight: 16,
    textAlign: 'center',
    backgroundColor: 'rgba(15, 23, 42, 0.9)',
  },

  // 👑 AI Versus Banner 专用的紫光边框与调性
  versusBannerAiGlow: {
    backgroundColor: '#faf5ff',
    borderBottomColor: '#e9d5ff',
  },

  // 👑 Modal 内 AI Header Box 样式
  aiPersonaHeaderBox: {
    backgroundColor: '#f5f3ff',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: '#ddd6fe',
    marginBottom: 16,
  },
  aiPersonaHeaderTitle: {
    fontSize: 10,
    fontWeight: '900',
    color: '#7c3aed',
    letterSpacing: 0.8,
  },
  aiPersonaHeaderSub: {
    fontSize: 12,
    color: '#6d28d9',
    marginTop: 4,
  },

  // 👑 AI Unmasked 揭盲档案框
  aiUnmaskedBox: {
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: '#ddd6fe',
  },
  aiUnmaskedRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  aiUnmaskedTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#5b21b6',
  },
  aiUnmaskedSub: {
    fontSize: 11,
    color: '#7c3aed',
    lineHeight: 15,
    marginTop: 2,
  },
});