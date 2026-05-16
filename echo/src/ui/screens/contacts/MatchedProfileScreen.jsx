import React, { useState, useEffect, useCallback } from 'react';
import { 
  StyleSheet, Text, View, ScrollView, TouchableOpacity, Image, Dimensions, ActivityIndicator, Alert
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { 
  ArrowLeft, BrainCircuit, Compass, ShieldAlert, AlertTriangle, 
  Scale, Unlock, Link as LinkIcon, ExternalLink, Activity,
  Clock, XOctagon, ChevronRight, Fingerprint, MessageCircle, 
  Sparkles,
} from 'lucide-react-native';
import Animated, { FadeInDown, FadeIn, useSharedValue, useAnimatedStyle, withRepeat, withTiming, withSequence } from 'react-native-reanimated';

// 👑 引入 API 与路由
import { useNavigation, useRoute, useIsFocused } from '@react-navigation/native';
import { THEME } from '@/constants';
import { ContactsAPI } from '@/api';

const { width } = Dimensions.get('window');

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: THEME.colors.bg_paper },
  header: { height: 56, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 24 },
  iconBtn: { padding: 8, borderRadius: 20, backgroundColor: THEME.colors.bg_card, borderWidth: 1, borderColor: THEME.colors.border },
  content: { paddingHorizontal: 24, paddingBottom: 100, paddingTop: 16 },

  // --- 身份锚点 ---
  identityHeader: { alignItems: 'center', marginBottom: 40 },
  avatar: { width: 88, height: 88, borderRadius: 44, marginBottom: 16, backgroundColor: '#e7e5e4' },
  fallbackAvatar: { backgroundColor: '#e2e8f0', alignItems: 'center', justifyContent: 'center' },
  fallbackAvatarText: { fontSize: 32, fontWeight: 'bold', color: '#64748b' },
  name: { fontSize: 24, fontWeight: '900', color: THEME.colors.text_primary, letterSpacing: -0.5 },
  roleBadge: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#f5f5f4', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16, marginTop: 12 },
  roleText: { fontSize: 12, fontWeight: 'bold', color: THEME.colors.text_secondary },

  // --- 区域标题排版 ---
  sectionHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, marginTop: 8 },
  sectionTitle: { fontSize: 12, fontWeight: 'bold', color: THEME.colors.text_disabled, textTransform: 'uppercase', letterSpacing: 1.5 },
  viewAllText: { fontSize: 12, fontWeight: 'bold', color: THEME.colors.accent },

  // --- 核心：双引擎操作台 ---
  engineContainer: { flexDirection: 'row', gap: 12, marginBottom: 40 },
  engineCard: { flex: 1, backgroundColor: '#fff', borderRadius: 24, padding: 20, borderWidth: 1, borderColor: THEME.colors.border, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.05, shadowRadius: 12, elevation: 3 },
  engineIconBox: { width: 48, height: 48, borderRadius: 24, backgroundColor: '#f3f4f6', alignItems: 'center', justifyContent: 'center', marginBottom: 16 },
  engineTitle: { fontSize: 16, fontWeight: 'bold', color: THEME.colors.text_primary, marginBottom: 4 },
  engineDesc: { fontSize: 12, color: THEME.colors.text_secondary, lineHeight: 18 },

  // --- 动态：神谕记录列表 (Oracle Logs) ---
  logsContainer: { marginBottom: 40 },
  probeCard: { borderRadius: 24, padding: 20, marginBottom: 16, borderWidth: 2 },
  probeHeader: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 12 },
  probeTitleGroup: { flex: 1, paddingRight: 16 },
  probeTopic: { fontSize: 12, fontWeight: 'bold', color: THEME.colors.text_secondary, textTransform: 'uppercase', letterSpacing: 1, marginBottom: 4 },
  probeStatusRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  probeStatusTitle: { fontSize: 15, fontWeight: 'bold' },
  probeText: { fontSize: 14, lineHeight: 22, fontWeight: '500', marginBottom: 16 },
  probeContextText: { fontSize: 13, color: THEME.colors.text_secondary, fontStyle: 'italic', lineHeight: 20 },
  
  // 揭盲操作区
  revealBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 16, paddingVertical: 12, borderRadius: 20, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4, elevation: 2 },
  revealBtnText: { fontSize: 14, fontWeight: 'bold', color: '#fff' },

  // --- 底层：表层档案 ---
  archiveContainer: { backgroundColor: 'transparent' },
  linkItem: { flexDirection: 'row', alignItems: 'center', paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: '#f5f5f4' },
  linkIconBox: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#f8fafc', alignItems: 'center', justifyContent: 'center', marginRight: 16 },
  linkText: { flex: 1, fontSize: 15, fontWeight: '600', color: THEME.colors.text_primary },
});

// 🎨 动态生成判决面板配置
const getProbeConfig = (probe) => {
  switch (probe.status) {
    case 'active': 
    case 'awaiting_target_consent': 
      return { color: '#8b5cf6', bg: '#f5f3ff', border: '#ddd6fe', icon: Activity, title: 'SIGNAL DEPLOYED', canProceed: false, text: "Echo is listening for resonances in the void..." };
    
    case 'dismissed': 
      return { color: '#64748b', bg: '#f1f5f9', border: '#cbd5e1', icon: XOctagon, title: 'SYSTEM DISMISSED', canProceed: false, text: probe.dismissal_reason || "Oracle refused to process this knot." };
    
    case 'auto_resolved': 
      if (probe.recommendation_level === 'no_go') return { color: '#ef4444', bg: '#fef2f2', border: '#fecaca', icon: ShieldAlert, title: 'ORACLE INTERVENED: ABORT', canProceed: false };
      if (probe.recommendation_level === 'unfavorable') return { color: '#f59e0b', bg: '#fffbeb', border: '#fde68a', icon: AlertTriangle, title: 'ORACLE INTERVENED: HIGH RISK', canProceed: true };
      if (probe.recommendation_level === 'neutral') return { color: '#0ea5e9', bg: '#f0f9ff', border: '#bae6fd', icon: Sparkles, title: 'ORACLE INTERVENED', canProceed: true };
      if (probe.recommendation_level === 'recommend') return { color: '#10b981', bg: '#ecfdf5', border: '#a7f3d0', icon: Sparkles, title: 'ORACLE INTERVENED: PROCEED', canProceed: true };
      return { color: '#0ea5e9', bg: '#f0f9ff', border: '#bae6fd', icon: Sparkles, title: 'ORACLE INTERVENED', canProceed: true };

    case 'resolved_answered': 
      if (probe.recommendation_level === 'no_go') return { color: '#ef4444', bg: '#fef2f2', border: '#fecaca', icon: ShieldAlert, title: 'ORACLE: ABORT', canProceed: false };
      if (probe.recommendation_level === 'unfavorable') return { color: '#f59e0b', bg: '#fffbeb', border: '#fde68a', icon: AlertTriangle, title: 'HIGH RISK', canProceed: true };
      if (probe.recommendation_level === 'neutral') return { color: '#64748b', bg: '#f8fafc', border: '#e2e8f0', icon: Scale, title: 'NEUTRAL GROUND', canProceed: true };
      if (probe.recommendation_level === 'recommend') return { color: '#10b981', bg: '#ecfdf5', border: '#a7f3d0', icon: Unlock, title: 'RESONANCE CONFIRMED', canProceed: true };
      return { color: '#10b981', bg: '#ecfdf5', border: '#a7f3d0', icon: Unlock, title: 'RESULT READY', canProceed: true };
    
    case 'direct_shot_deployed': 
      return { color: '#e11d48', bg: '#fff1f2', border: '#ffe4e6', icon: Clock, title: 'DIRECT SHOT DEPLOYED', canProceed: false, text: "You have dropped your camouflage. Waiting for the target's direct response..." };
    
    case 'direct_shot_accepted': 
    case 'resolved_accepted': // 兼容不同的命名习惯
      return { color: '#ec4899', bg: '#fdf2f8', border: '#fbcfe8', icon: MessageCircle, title: 'DIRECT RESPONSE RECEIVED', canProceed: false };

    case 'archived_by_initiator': 
      return { color: '#94a3b8', bg: '#f8fafc', border: '#e2e8f0', icon: XOctagon, title: 'ARCHIVED BY YOU', canProceed: false, text: "You decided to keep the mask on and archive this probe." };
    
    default: 
      return { color: '#94a3b8', bg: '#f8fafc', border: '#e2e8f0', icon: Activity, title: 'UNKNOWN STATE', canProceed: false };
  }
};

export const MatchedProfileScreen = () => {
  const navigation = useNavigation();
  const route = useRoute();
  const isFocused = useIsFocused(); 
  
  const user = route.params?.user || { id: null, name: 'Unknown' };

  const [probes, setProbes] = useState([]);
  const [isLoadingProbes, setIsLoadingProbes] = useState(true);

  const fetchProbes = useCallback(async () => {
    if (!user.id) return;
    try {
      setIsLoadingProbes(true);
      // user.id 在这里通常就是 contact_id (或者前端根据双向规则拼接)
      const res = await ContactsAPI.listProbes(user.id, 5); 
      console.log('probes response', JSON.stringify(res, null, 2));
      setProbes(res.probes || []);
    } catch (error) {
      console.error("Failed to fetch probes:", error);
    } finally {
      setIsLoadingProbes(false);
    }
  }, [user.id]);

  useEffect(() => {
    if (isFocused) {
      fetchProbes();
    }
  }, [isFocused, fetchProbes]);

  // 👑 新增：处理发起人的最终决策
  const handleInitiatorDecision = async (probeId, decision) => {
    try {
      // 1. 乐观更新 UI：立刻让卡片变成 "Deployed" 或 "Archived"
      setProbes(prev => prev.map(p => {
        const idMatches = p.probe_id === probeId || p.id === probeId;
        if (idMatches) {
          return { 
            ...p, 
            status: decision === 'proceed' ? 'direct_shot_deployed' : 'archived_by_initiator' 
          };
        }
        return p;
      }));

      // 2. 发送请求给后端
      await ContactsAPI.submitInitiatorDecision(user.id, probeId, decision);
      
    } catch (error) {
      console.error("Decision failed:", error);
      Alert.alert("Interference Detected", "Failed to submit your decision. Please try again.");
      // 如果失败，回滚状态
      fetchProbes(); 
    }
  };

  // 呼吸灯动画 Hook
  const pulseOpacity = useSharedValue(1);
  useEffect(() => {
    pulseOpacity.value = withRepeat(withSequence(withTiming(0.5, {duration: 1000}), withTiming(1, {duration: 1000})), -1, true);
  }, []);
  const animatedPulse = useAnimatedStyle(() => ({ opacity: pulseOpacity.value }));

  return (
    <View style={styles.container}>
      <SafeAreaView edges={['top']} style={{ backgroundColor: 'transparent' }} />
      <View style={styles.header}>
        <TouchableOpacity style={styles.iconBtn} onPress={() => navigation.goBack()}><ArrowLeft size={20} color={THEME.colors.text_primary} /></TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        
        {/* 1. 身份锚点 (保持不变) */}
        <Animated.View entering={FadeInDown.delay(100)} style={styles.identityHeader}>
          {user.avatar_url ? (
            <Image source={{ uri: user.avatar_url }} style={styles.avatar} />
          ) : (
            <View style={[styles.avatar, styles.fallbackAvatar]}>
              <Text style={styles.fallbackAvatarText}>
                {user.name ? user.name.charAt(0).toUpperCase() : '?'}
              </Text>
            </View>
          )}
          <Text style={styles.name}>{user.name}</Text>
          <View style={styles.roleBadge}>
            <Activity size={12} color={THEME.colors.accent} />
            <Text style={styles.roleText}>{user.role || 'Connection'}</Text>
          </View>
        </Animated.View>

        {/* 2. 双引擎操作台 (保持不变) */}
        <Animated.View entering={FadeInDown.delay(200)}>
          <View style={styles.sectionHeaderRow}>
             <Text style={styles.sectionTitle}>Echo Console</Text>
          </View>
          <View style={styles.engineContainer}>
            <TouchableOpacity style={styles.engineCard} activeOpacity={0.7} onPress={() => navigation.navigate('SyncImpressionScreen', { user })}>
              <View style={[styles.engineIconBox, { backgroundColor: '#eff6ff' }]}><BrainCircuit size={24} color="#3b82f6" /></View>
              <Text style={styles.engineTitle}>Sync Impression</Text>
              <Text style={styles.engineDesc}>Log your thoughts. Let Echo refine the map.</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.engineCard} activeOpacity={0.7} onPress={() => navigation.navigate('DeepProbeScreen', { user })}>
              <View style={[styles.engineIconBox, { backgroundColor: '#fdf4ff' }]}><Compass size={24} color="#d946ef" /></View>
              <Text style={styles.engineTitle}>Deep Probe</Text>
              <Text style={styles.engineDesc}>Safely test a knot or unspoken frequency.</Text>
            </TouchableOpacity>
          </View>
        </Animated.View>

        {/* 3. 神谕记录列表 (Oracle Logs) */}
        <Animated.View entering={FadeInDown.delay(300)} style={styles.logsContainer}>
          <View style={styles.sectionHeaderRow}>
             <Text style={styles.sectionTitle}>Oracle Logs</Text>
             {probes.length > 3 && (
              // <TouchableOpacity onPress={() => navigation.navigate('OracleLogsScreen', { user })}>
              //   <Text style={styles.viewAllText}>View All</Text>
              // </TouchableOpacity>
              <TouchableOpacity onPress={() => {}}>
                <Text style={styles.viewAllText}>View All</Text>
              </TouchableOpacity>
             )}
          </View>
          
          {isLoadingProbes ? (
            <View style={{ padding: 40, alignItems: 'center' }}>
               <ActivityIndicator size="small" color={THEME.colors.accent} />
            </View>
          ) : probes.length === 0 ? (
            <View style={{ padding: 32, alignItems: 'center', backgroundColor: '#f8fafc', borderRadius: 24, borderWidth: 1, borderColor: '#e2e8f0' }}>
               <Compass size={32} color="#cbd5e1" style={{ marginBottom: 12 }} />
               <Text style={{ fontSize: 14, color: THEME.colors.text_secondary, fontWeight: '500' }}>No active probes for this connection.</Text>
            </View>
          ) : (
            probes.slice(0, 3).map((probe) => {
              const config = getProbeConfig(probe);
              const probeId = probe.probe_id || probe.id;
              
              const btnText = probe.recommendation_level === 'recommend' 
                  ? "Drop Mask & Proceed" 
                  : "Proceed Anyway (High Risk)";

              return (
                <View key={probeId} style={[styles.probeCard, { backgroundColor: config.bg, borderColor: config.border }]}>
                  {/* --- 顶部：标题、原始纠结与状态徽章 --- */}
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.probeTopic}>
                        {probe.probe_title ? probe.probe_title : `Knot: ${probe.category || 'Unknown'}`}
                      </Text>
                      
                      <Text style={[styles.probeContextText, { marginBottom: 12 }]} numberOfLines={2}>
                        "{probe.raw_tension || probe.decrypted_tension || 'Encrypted record.'}"
                      </Text>
                      
                      <View style={styles.probeStatusRow}>
                          {(probe.status === 'active' || probe.status === 'awaiting_target_consent') ? (
                            <Animated.View style={animatedPulse}><config.icon size={14} color={config.color} /></Animated.View>
                          ) : (
                            <config.icon size={14} color={config.color} />
                          )}
                          <Text style={[styles.probeStatusTitle, { color: config.color, fontSize: 13 }]}>
                            {config.title}
                          </Text>
                      </View>
                    </View>
                  </View>
                  
                  {/* --- 中部：动态结果展示区 --- */}
                  <View style={{ marginTop: 12 }}>
                    
                    {/* 1. 正常走完流程的神谕结案陈词 */}
                    {probe.status === 'resolved_answered' && probe.oracle_verdict && (
                      <View style={{ marginTop: 4, padding: 12, backgroundColor: 'rgba(255,255,255,0.6)', borderRadius: 12 }}>
                         <Text style={{ fontSize: 11, fontWeight: '800', color: config.color, textTransform: 'uppercase', marginBottom: 6, letterSpacing: 0.5 }}>
                            Echo's Verdict
                         </Text>
                         <Text style={{ fontSize: 13, color: '#334155', lineHeight: 20, fontWeight: '500' }}>
                           {probe.oracle_verdict}
                         </Text>
                      </View>
                    )}

                    {/* 👑 2. 新增：神谕直接破案的截胡展示 (Oracle Intervened) */}
                    {probe.status === 'auto_resolved' && probe.oracle_answer && (
                      <View style={{ marginTop: 4, padding: 12, backgroundColor: 'rgba(255,255,255,0.6)', borderRadius: 12 }}>
                         <Text style={{ fontSize: 11, fontWeight: '800', color: config.color, textTransform: 'uppercase', marginBottom: 6, letterSpacing: 0.5 }}>
                            The Void Speaks
                         </Text>
                         <Text style={{ fontSize: 13, color: '#334155', lineHeight: 20, fontWeight: '500' }}>
                           {probe.oracle_answer}
                         </Text>
                      </View>
                    )}
                    
                    {/* 3. 其他常规状态提示文案 (如部署中、被驳回等) */}
                    {config.text && (
                      <Text style={{ fontSize: 13, color: config.color, lineHeight: 20, fontWeight: '500', marginTop: 8 }}>{config.text}</Text>
                    )}

                    {/* 4. 直球出击后，目标人物同意的明文回复展示 */}
                    {(probe.status === 'direct_shot_accepted' || probe.status === 'resolved_accepted') && probe.target_raw_reply && (
                      <View style={{ marginTop: 8, padding: 12, backgroundColor: '#fff', borderRadius: 12, borderWidth: 1, borderColor: '#fbcfe8' }}>
                        <Text style={{ fontSize: 11, fontWeight: 'bold', color: '#ec4899', textTransform: 'uppercase', marginBottom: 4 }}>Target's Direct Reply:</Text>
                        <Text style={{ fontSize: 15, color: '#111827', fontWeight: '500', lineHeight: 22 }}>"{probe.target_raw_reply}"</Text>
                      </View>
                    )}
                  </View>

                  {/* --- 底部：操作按钮区 --- */}
                  
                  {/* 👑 绿/黄/蓝灯：双选操作区 (兼容普通答复与自动破案) */}
                  {config.canProceed && (probe.status === 'resolved_answered' || probe.status === 'auto_resolved') && (
                    <View style={{ marginTop: 20, gap: 12 }}>
                      <TouchableOpacity 
                        style={[styles.revealBtn, { backgroundColor: config.color, justifyContent: 'center' }]}
                        onPress={() => handleInitiatorDecision(probeId, 'proceed')}
                      >
                        <Unlock size={16} color="#fff" />
                        <Text style={styles.revealBtnText}>{btnText}</Text>
                      </TouchableOpacity>

                      <TouchableOpacity 
                        style={[styles.revealBtn, { backgroundColor: '#f8fafc', borderWidth: 1, borderColor: '#cbd5e1', justifyContent: 'center', elevation: 0, shadowOpacity: 0 }]}
                        onPress={() => handleInitiatorDecision(probeId, 'cancel')}
                      >
                        <Text style={[styles.revealBtnText, { color: '#64748b' }]}>Keep Mask & Archive</Text>
                      </TouchableOpacity>
                    </View>
                  )}
                  
                  {/* 👑 红灯 (no_go) 的强制销案按钮 (兼容普通答复与自动破案) */}
                  {(probe.status === 'resolved_answered' || probe.status === 'auto_resolved') && probe.recommendation_level === 'no_go' && (
                    <TouchableOpacity 
                      style={[styles.revealBtn, { marginTop: 20, backgroundColor: '#fca5a5', justifyContent: 'center' }]}
                      onPress={() => handleInitiatorDecision(probeId, 'cancel')}
                    >
                      <Text style={[styles.revealBtnText, { color: '#991b1b' }]}>Acknowledge & Archive</Text>
                    </TouchableOpacity>
                  )}
                </View>
              );
            })
          )}
        </Animated.View>

        {/* 4. 底层现实档案 (Surface Archive) */}
        <Animated.View entering={FadeInDown.delay(400)}>
          <View style={styles.sectionHeaderRow}><Text style={styles.sectionTitle}>Surface Archive</Text></View>
          <View style={styles.archiveContainer}>
            
            {/* 👑 动态渲染用户的真实社交账号 */}
            {user.links && user.links.length > 0 ? (
              user.links.map((link) => {
                // 简单的平台名字首字母大写处理
                const platformName = link.platform.charAt(0).toUpperCase() + link.platform.slice(1);
                
                return (
                  <TouchableOpacity 
                    key={link.id} 
                    style={styles.linkItem} 
                    activeOpacity={0.6}
                    onPress={() => {
                      // 💡 这里可以根据不同平台拼接对应的 URL 方案
                      let url = '';
                      const plat = link.platform.toLowerCase();
                      if (plat === 'instagram' || plat === 'ig') url = `https://instagram.com/${link.handle}`;
                      else if (plat === 'twitter' || plat === 'x') url = `https://twitter.com/${link.handle}`;
                      else if (plat === 'linkedin') url = `https://linkedin.com/in/${link.handle}`;
                      else url = `https://${link.handle}`; // 兜底
                      
                      Linking.openURL(url).catch(() => Alert.alert("Error", "Unable to open this link."));
                    }}
                  >
                    <View style={styles.linkIconBox}>
                      <LinkIcon size={18} color="#64748b" />
                    </View>
                    <Text style={styles.linkText}>{platformName} (@{link.handle})</Text>
                    <ExternalLink size={16} color="#cbd5e1" />
                  </TouchableOpacity>
                );
              })
            ) : (
              // 兜底状态：如果对方还没绑定任何社交账号
              <View style={{ paddingVertical: 24, alignItems: 'center', backgroundColor: '#f8fafc', borderRadius: 16, borderWidth: 1, borderColor: '#e2e8f0', marginTop: 8 }}>
                 <LinkIcon size={24} color="#cbd5e1" style={{ marginBottom: 8 }} />
                 <Text style={{ fontSize: 13, color: THEME.colors.text_disabled, fontWeight: '500' }}>No surface archives unlocked yet.</Text>
              </View>
            )}

          </View>
        </Animated.View>

      </ScrollView>
    </View>
  );
};