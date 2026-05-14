import React, { useEffect } from 'react';
import { 
  StyleSheet, Text, View, ScrollView, TouchableOpacity 
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { 
  ArrowLeft, Clock, XOctagon, ShieldAlert, AlertTriangle, 
  Scale, Unlock, Fingerprint
} from 'lucide-react-native';
import Animated, { 
  FadeInDown, useSharedValue, useAnimatedStyle, 
  withRepeat, withTiming, withSequence 
} from 'react-native-reanimated';

import { useNavigation, useRoute } from '@react-navigation/native';
import { THEME } from '@/constants';

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: THEME.colors.bg_paper },
  headerSafeArea: { backgroundColor: 'rgba(250, 249, 246, 0.95)', borderBottomWidth: 1, borderBottomColor: THEME.colors.border, zIndex: 10 },
  headerContainer: { height: 64, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 24 },
  headerTitle: { fontSize: 18, fontWeight: 'bold', color: THEME.colors.text_primary },
  iconBtn: { padding: 8, borderRadius: 20, backgroundColor: THEME.colors.bg_card, borderWidth: 1, borderColor: THEME.colors.border },
  headerPlaceholder: { width: 38 },

  content: { paddingHorizontal: 24, paddingBottom: 100, paddingTop: 24 },
  
  listHeader: { marginBottom: 24 },
  listTitle: { fontSize: 24, fontWeight: '900', color: THEME.colors.text_primary, marginBottom: 8 },
  listSubtitle: { fontSize: 14, color: THEME.colors.text_secondary, lineHeight: 20 },

  // --- 神谕记录卡片 ---
  probeCard: { borderRadius: 24, padding: 20, marginBottom: 16, borderWidth: 2 },
  probeHeader: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 12 },
  probeTitleGroup: { flex: 1, paddingRight: 16 },
  probeTopic: { fontSize: 12, fontWeight: 'bold', color: THEME.colors.text_secondary, textTransform: 'uppercase', letterSpacing: 1, marginBottom: 4 },
  probeStatusRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  probeStatusTitle: { fontSize: 15, fontWeight: 'bold' },
  probeText: { fontSize: 14, lineHeight: 22, fontWeight: '500', marginBottom: 16 },
  // --- 新增：情况简介 (Context Box) 的样式 ---
  probeContextBox: {
    backgroundColor: 'rgba(0,0,0,0.03)', // 极淡的底色，与背景区分
    borderLeftWidth: 3,                  // 左侧加一个引用的边框线
    borderLeftColor: THEME.colors.border,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 8,
    marginBottom: 12,
  },
  probeContextText: {
    fontSize: 13,
    color: THEME.colors.text_secondary,
    fontStyle: 'italic',                 // 纯正的引用感
    lineHeight: 20,
  },
  
  // 揭盲操作区
  revealActionBox: { borderTopWidth: 1, paddingTop: 16, marginTop: 8, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  revealPrompt: { fontSize: 12, color: THEME.colors.text_secondary, fontWeight: '600', flex: 1 },
  revealBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 16, paddingVertical: 10, borderRadius: 20, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4, elevation: 2 },
  revealBtnText: { fontSize: 13, fontWeight: 'bold', color: '#fff' },
});

// 🎨 状态字典
const PROBE_STATES = {
  processing: { color: '#8b5cf6', bg: '#f5f3ff', border: '#ddd6fe', icon: Clock, title: 'ANALYZING', canReveal: false },
  rejected: { color: '#64748b', bg: '#f1f5f9', border: '#cbd5e1', icon: XOctagon, title: 'REJECTED', canReveal: false },
  red: { color: '#ef4444', bg: '#fef2f2', border: '#fecaca', icon: ShieldAlert, title: 'SYSTEM DENIED', canReveal: false },
  orange: { color: '#f59e0b', bg: '#fffbeb', border: '#fde68a', icon: AlertTriangle, title: 'PROCEED WITH CAUTION', canReveal: true },
  yellow: { color: '#64748b', bg: '#f8fafc', border: '#e2e8f0', icon: Scale, title: 'NEUTRAL STANCE', canReveal: true },
  green: { color: '#10b981', bg: '#ecfdf5', border: '#a7f3d0', icon: Unlock, title: 'RESONANCE CONFIRMED', canReveal: true }
};

// 👑 假数据：扩充到 6 条试探记录
const ALL_MOCK_PROBES = [
        { 
            id: '1', 
            topic: 'Knot: Hidden Romantic Interest', 
            context: '昨晚看电影时她靠在了我肩膀上，这是意外还是她在释放好感？我想确认她是否对我有超越朋友的期待。', // 👈 新增情况简介
            status: 'green', 
            text: '频率高度契合！对方的潜台词显示出极强的互补性。推荐揭盲！' 
        },
        { 
            id: '2', 
            topic: 'Knot: Co-founding a Startup', 
            context: '他提议我们一起开公司，但我担心他在股权分配上会有私心，不想因为钱伤了感情。',
            status: 'processing', 
            text: 'Echo 正在深潜解析双方的图谱数据，评估商业维度的共鸣度，请稍候...' 
        },
        { 
            id: '3', 
            topic: 'Knot: Borrowing Money', 
            context: '他突然开口借 10 万应急，我担心这笔钱可能打水漂，不知道他是否真的急需。',
            status: 'rejected', 
            text: '不予立案。该试探属于敏感/危险的财务领域，Echo 拒绝介入，请在现实中谨慎处理。' 
        },
        { 
            id: '4', 
            topic: 'Knot: Long-distance Relocation', 
            context: '她计划搬去另一个城市发展，我担心这意味着我们关系的结束，但又不想成为她前进的绊脚石。',
            status: 'orange', 
            text: '情况不利。没有触发绝对红线，但对方目前专注于本地发展，不推荐此时揭盲。' 
        },
        { 
            id: '5', 
            topic: 'Knot: Fundamental Value Clash', 
            context: '我们对于创业方向有根本分歧，她认为区块链技术有颠覆性潜力，但我担心泡沫风险。',
            status: 'red', 
            text: '揭盲请求被否决。强行触碰此心结将导致严重的频率排斥。系统已强制阻断。' 
        },
        { 
            id: '6', 
            topic: 'Knot: Inviting to Family Event', 
            context: '她邀请我去她家过中秋，但我不确定是否合适，怕打扰她的家人。',
            status: 'yellow', 
            text: '状态中立。对方在此类社交边界上持保留态度：“我觉得顺其自然就好”。决定权在你。' 
        },
];

export const OracleLogsScreen = () => {
  const navigation = useNavigation();
  const route = useRoute();
  const user = route.params?.user || { name: 'Serena' };

  // 呼吸动画
  const pulseOpacity = useSharedValue(1);
  useEffect(() => {
    pulseOpacity.value = withRepeat(withSequence(withTiming(0.4, {duration: 1000}), withTiming(1, {duration: 1000})), -1, true);
  }, [pulseOpacity]);
  const animatedPulse = useAnimatedStyle(() => ({ opacity: pulseOpacity.value }));

  return (
    <View style={styles.container}>
      <SafeAreaView style={styles.headerSafeArea} edges={['top']}>
        <View style={styles.headerContainer}>
          <TouchableOpacity style={styles.iconBtn} onPress={() => navigation.goBack()} activeOpacity={0.7}>
            <ArrowLeft size={20} color={THEME.colors.text_primary} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Probe Logs</Text>
          <View style={styles.headerPlaceholder} />
        </View>
      </SafeAreaView>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.listHeader}>
          <Text style={styles.listTitle}>Deep Probes History</Text>
          <Text style={styles.listSubtitle}>Your complete record of unspoken frequencies and AI interventions with {user.name}.</Text>
        </View>

        {ALL_MOCK_PROBES.map((probe, index) => {
          const config = PROBE_STATES[probe.status];
          if (!config) return null;

          return (
            <Animated.View key={probe.id} entering={FadeInDown.delay(index * 100)}>
              <View style={[styles.probeCard, { backgroundColor: config.bg, borderColor: config.border }]}>
                {/* 原来的 Header */}
                <View style={styles.probeHeader}>
                <View style={styles.probeTitleGroup}>
                    <Text style={styles.probeTopic}>{probe.topic}</Text>
                    <View style={styles.probeStatusRow}>
                    <config.icon size={16} color={config.color} />
                    <Text style={[styles.probeStatusTitle, { color: config.color }]}>{config.title}</Text>
                    </View>
                </View>
                {probe.status === 'processing' && (
                    <Animated.View style={animatedPulse}><Clock size={20} color={config.color} /></Animated.View>
                )}
                </View>

                {/* 👑 新增：案情回顾 (Context) */}
                {probe.context && (
                <View style={styles.probeContextBox}>
                    <Text style={styles.probeContextText}>"{probe.context}"</Text>
                </View>
                )}

                {/* 原来的神谕判决文本 */}
                <Text style={[styles.probeText, { color: '#334155' }]}>{probe.text}</Text>
                
                {config.canReveal && (
                  <View style={[styles.revealActionBox, { borderTopColor: config.border }]}>
                    <Text style={styles.revealPrompt}>The choice is yours.</Text>
                    <TouchableOpacity style={[styles.revealBtn, { backgroundColor: config.color }]} activeOpacity={0.8}>
                      <Fingerprint size={16} color="#fff" />
                      <Text style={styles.revealBtnText}>Initiate Reveal</Text>
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            </Animated.View>
          );
        })}
      </ScrollView>
    </View>
  );
};