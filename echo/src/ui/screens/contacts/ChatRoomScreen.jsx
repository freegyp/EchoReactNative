import React, { useState, useEffect, useCallback, useRef } from 'react';
import { 
  StyleSheet, Text, View, TextInput, TouchableOpacity, 
  KeyboardAvoidingView, Platform, FlatList, Keyboard, ActivityIndicator, Alert
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { 
  ArrowLeft, Send, ShieldAlert, Sparkles, Compass, 
  AlertTriangle, X, CheckCircle2, Eye, EyeOff
} from 'lucide-react-native';
import Animated, { FadeIn, FadeInDown, FadeOut, SlideInDown, SlideOutDown } from 'react-native-reanimated';
import { useNavigation, useRoute } from '@react-navigation/native';

// 👑 引入核心基建
import { useFirebaseAuthContext } from '@/wrappers/FirebaseAuthContext';
import { useSignalsContext } from '@/wrappers/SignalsContext';
import { ContactsAPI } from '@/api';
import { THEME } from '@/constants';

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: THEME.colors.bg_paper },
  header: { 
    height: 56, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', 
    paddingHorizontal: 20, backgroundColor: 'rgba(255,255,255,0.9)', zIndex: 10,
    borderBottomWidth: 1, borderBottomColor: THEME.colors.border
  },
  headerTitle: { fontSize: 16, fontWeight: '900', color: THEME.colors.text_primary },
  headerSubtitle: { fontSize: 11, color: THEME.colors.text_secondary, fontWeight: '600' },
  iconBtn: { padding: 8 },
  
  // --- 聊天列表 (FlatList) ---
  listContent: { paddingHorizontal: 16, paddingBottom: 24, paddingTop: 16 },
  
  // 1. 普通 DM 气泡
  dmWrapper: { marginBottom: 12, maxWidth: '80%' },
  dmBubble: { padding: 14, borderRadius: 20 },
  dmText: { fontSize: 15, lineHeight: 22 },
  dmTime: { fontSize: 10, color: THEME.colors.text_disabled, marginTop: 4, marginHorizontal: 4 },
  
  // 2. 匿名试探气泡 (Probe Question)
  probeWrapper: { width: '100%', alignItems: 'center', marginVertical: 16 },
  probeCard: { width: '90%', backgroundColor: '#fdf4ff', borderRadius: 20, padding: 16, borderWidth: 1, borderColor: '#fbcfe8', borderStyle: 'dashed' },
  probeTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 8 },
  probeTitle: { fontSize: 12, fontWeight: '900', color: '#d946ef', textTransform: 'uppercase', letterSpacing: 1 },
  probeText: { fontSize: 14, color: '#86198f', fontStyle: 'italic', lineHeight: 20, textAlign: 'center' },
  
  // 3. 神谕解剖卡片 (Oracle Dissection)
  oracleWrapper: { width: '100%', alignItems: 'center', marginVertical: 16 },
  oracleCard: { width: '95%', backgroundColor: '#fffbeb', borderRadius: 24, padding: 20, borderWidth: 1, borderColor: '#fde68a', shadowColor: '#f59e0b', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.1, shadowRadius: 12, elevation: 4 },
  oracleHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginBottom: 16 },
  oracleTitle: { fontSize: 14, fontWeight: '900', color: '#b45309', textTransform: 'uppercase', letterSpacing: 1.5 },
  
  dissectBox: { backgroundColor: '#fff', borderRadius: 16, padding: 16, marginBottom: 16 },
  dissectLabelRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 },
  dissectLabel: { fontSize: 11, fontWeight: '900', color: '#94a3b8', textTransform: 'uppercase' },
  surfaceText: { fontSize: 14, color: '#334155', lineHeight: 22, marginBottom: 12 },
  subtextText: { fontSize: 14, color: '#b45309', lineHeight: 22, fontWeight: '600' },
  
  verdictBox: { backgroundColor: '#fef3c7', borderRadius: 12, padding: 12 },
  verdictText: { fontSize: 13, color: '#92400e', fontWeight: 'bold', lineHeight: 20, textAlign: 'center' },

  // --- 底部输入区 ---
  inputToolbar: { flexDirection: 'row', alignItems: 'flex-end', paddingHorizontal: 16, paddingVertical: 12, backgroundColor: '#fff', borderTopWidth: 1, borderTopColor: THEME.colors.border },
  textInput: { flex: 1, backgroundColor: '#f1f5f9', borderRadius: 20, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 12, fontSize: 15, color: THEME.colors.text_primary, maxHeight: 120 },
  sendBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: THEME.colors.accent, alignItems: 'center', justifyContent: 'center', marginLeft: 12, marginBottom: 2 },
  sendBtnDisabled: { backgroundColor: '#cbd5e1' },

  // --- 神谕安检拦截器 (Interceptor Modal) ---
  interceptorOverlay: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(15,23,42,0.6)', zIndex: 999, justifyContent: 'flex-end' },
  interceptorSheet: { backgroundColor: '#fff', borderTopLeftRadius: 32, borderTopRightRadius: 32, padding: 24, paddingBottom: Platform.OS === 'ios' ? 40 : 24 },
  warningHeader: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 16 },
  warningTitle: { fontSize: 20, fontWeight: '900', color: '#ef4444' },
  warningBody: { backgroundColor: '#fef2f2', borderRadius: 16, padding: 16, borderWidth: 1, borderColor: '#fecaca', marginBottom: 24 },
  warningText: { fontSize: 15, color: '#991b1b', lineHeight: 24, fontWeight: '500' },
  btnRow: { flexDirection: 'row', gap: 12 },
  btnCancel: { flex: 1, height: 52, borderRadius: 26, backgroundColor: '#f1f5f9', alignItems: 'center', justifyContent: 'center' },
  btnCancelText: { fontSize: 15, fontWeight: 'bold', color: '#64748b' },
  btnProceed: { flex: 1, height: 52, borderRadius: 26, backgroundColor: '#ef4444', alignItems: 'center', justifyContent: 'center' },
  btnProceedText: { fontSize: 15, fontWeight: 'bold', color: '#fff' }
});

export const ChatRoomScreen = () => {
  const navigation = useNavigation();
  const route = useRoute();
  
  const { firebaseUser } = useFirebaseAuthContext();
  const { waitForSignal } = useSignalsContext();
  
  // 接收路由参数
  const user = route.params?.user || { id: null, name: 'Unknown' };
  const autoFocus = route.params?.autoFocus || false; // 支持从 Direct 按钮跳过来自动弹键盘

  // --- 状态管理 ---
  const [timeline, setTimeline] = useState([]);
  const [cursor, setCursor] = useState(null);
  const [hasMore, setHasMore] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  
  const [inputText, setInputText] = useState('');
  const [isSending, setIsSending] = useState(false);
  
  // 神谕拦截器状态
  const [interceptor, setInterceptor] = useState({ 
    visible: false, dmRequestId: null, status: '', reason: '' 
  });

  // ==========================================
  // 👑 1. 数据获取与实时监听 (The Live Stream)
  // ==========================================

  const loadTimeline = useCallback(async (isLoadMore = false) => {
    if (!user.id || (isLoadMore && (!hasMore || isLoadingMore))) return;
    
    if (isLoadMore) setIsLoadingMore(true);
    
    try {
      const cursorToPass = isLoadMore ? cursor : null;
      const res = await ContactsAPI.getTimeline(user.id, 20, cursorToPass);
      
      const newItems = res.items || [];
      
      setTimeline(prev => {
        // 如果是刷新第一页，直接覆盖
        if (!isLoadMore) return newItems;
        
        // 👑 终极防线：基于 item_id 去重！防止 FlatList 抽风重复拉取
        const existingIds = new Set(prev.map(item => item.item_id));
        const uniqueNewItems = newItems.filter(item => !existingIds.has(item.item_id));
        
        return [...prev, ...uniqueNewItems];
      });
      
      setCursor(res.next_cursor);
      setHasMore(res.has_more);
    } catch (error) {
      console.error("Timeline fetch error:", error);
    } finally {
      if (isLoadMore) setIsLoadingMore(false); // ⚠️ 注意这里之前笔误写成了 true，必须改成 false！
    }
  }, [user.id, cursor, hasMore, isLoadingMore]);

  // 初次加载与信箱红点清除
  useEffect(() => {
    if (user.id) {
      loadTimeline(false);
      ContactsAPI.markInboxAsRead(user.id);
    }
  }, [user.id]);

  // 👑 核心：实时监听当前联系人的 Inbox 信号
  useEffect(() => {
    if (!firebaseUser?.uid || !user.id) return;

    const unsub = ContactsAPI.subscribeToContactInbox(firebaseUser.uid, user.id, {
      onData: (data) => {
        if (!data) return;
        // 发现别人发了新消息过来，或者有神谕卡片生成
        if (data.latest_event_update_time > (data.latest_check_time || 0)) {
          // 静默拉取第一页最新数据
          loadTimeline(false);
          // 顺手擦除红点
          ContactsAPI.markInboxAsRead(user.id);
        }
      }
    });

    return () => unsub();
  }, [firebaseUser, user.id, loadTimeline]);


  // ==========================================
  // 👑 2. 发送直球与神谕安检 (DM & Interceptor)
  // ==========================================

  const handleSendDM = async () => {
    if (!inputText.trim() || isSending) return;
    
    Keyboard.dismiss();
    setIsSending(true);
    
    try {
      // 1. 发起安检
      const res = await ContactsAPI.initiateDirectMessage(user.id, inputText.trim());
      const reqId = res.dm_request_id;
      
      // 先清空输入框，给人一种“已发出”的错觉
      setInputText('');

      // 2. 等待安检风铃 (👑 严格对齐后端 Worker 的事件名)
      waitForSignal(reqId, async (payload, type) => {
        setIsSending(false);
        
        if (type === 'dm_needs_check') {
          // 🚨 触发拦截：不论是 warning 还是 blocked，后端都叫 dm_needs_check
          // 前端去拉取详情时，才会知道具体的 status
          try {
            const evalRes = await ContactsAPI.fetchDMEvaluation(user.id, reqId);
            setInterceptor({
              visible: true,
              dmRequestId: reqId,
              status: evalRes.status, // 这里才会解包出 "warning" 或 "blocked"
              reason: evalRes.oracle_reason
            });
          } catch (e) {
             Alert.alert("Error", "Failed to load Oracle's warning.");
          }
        } 
        else if (type === 'dm_safe_sent') {
          // ✅ 绿灯放行：匹配后端的 dm_safe_sent
          // 此时 inbox 监听器会自动感知到 contact_id 下有新事件，自动静默拉取 loadTimeline()
        }
        else if (type === 'dm_error') {
          // ❌ 后端崩溃或网络异常
          Alert.alert("Interference", payload.message || "Failed to send message.");
        }
      });
      
    } catch (error) {
      setIsSending(false);
      Alert.alert("Error", "Failed to initiate sending sequence.");
    }
  };

  // 处理拦截器决策
  const handleConfirmDM = async (decision) => {
    const { dmRequestId } = interceptor;
    setInterceptor({ ...interceptor, visible: false }); // 关弹窗
    
    if (decision === 'cancel') return; // 认怂，啥也不干
    
    if (decision === 'proceed') {
      try {
        // 强行突破安检，要求后端解密临时缓存并正式发送
        await ContactsAPI.confirmDM(user.id, dmRequestId, 'proceed');
        // 后端写入后，依然会靠 Inbox 监听器自动刷出最新消息
      } catch (e) {
        Alert.alert("Error", "Failed to force send.");
      }
    }
  };


  // ==========================================
  // 👑 3. 混合渲染器 (Timeline Renderer)
  // ==========================================

  const renderTimelineItem = ({ item }) => {
    const { type, is_from_me, body, created_at } = item;
    const timeStr = new Date(created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    // 💬 A. 常规直球聊天 (DM)
    if (type === 'dm') {
      return (
        <Animated.View entering={FadeInDown} style={[styles.dmWrapper, { alignSelf: is_from_me ? 'flex-end' : 'flex-start' }]}>
          <View style={[styles.dmBubble, { 
            backgroundColor: is_from_me ? THEME.colors.accent : '#f1f5f9',
            borderBottomRightRadius: is_from_me ? 4 : 20,
            borderBottomLeftRadius: is_from_me ? 20 : 4,
          }]}>
            <Text style={[styles.dmText, { color: is_from_me ? '#fff' : THEME.colors.text_primary }]}>{body}</Text>
          </View>
          <Text style={[styles.dmTime, { textAlign: is_from_me ? 'right' : 'left' }]}>{timeStr}</Text>
        </Animated.View>
      );
    }

    // 👻 B. 匿名试探气泡 (Probe Question) - 仅显示动作记录，不可点击
    if (type === 'probe_question') {
      // 解析 payload body (后端传过来的是 tactic_text)
      return (
        <Animated.View entering={FadeIn} style={styles.probeWrapper}>
          <View style={styles.probeCard}>
            <View style={styles.probeTitleRow}>
              <Compass size={14} color="#d946ef" />
              <Text style={styles.probeTitle}>Phantom Probe Deployed</Text>
            </View>
            <Text style={styles.probeText}>"{body}"</Text>
            <Text style={[styles.dmTime, { textAlign: 'center', marginTop: 8 }]}>{timeStr}</Text>
          </View>
        </Animated.View>
      );
    }

    // ✨ C. 神谕解剖卡片 (Oracle Dissection) - 视觉核弹！
    if (type === 'probe_reply') {
      // 这里的 body 其实在后端被截断了，需要从 payload 解析。
      // 为方便，我们假设后端 timeline 接口把这三个字段都平铺放在了 item 里
      const surface_meaning = item.surface_meaning || "Waiting for signal...";
      const unspoken_thoughts = item.unspoken_thoughts || "Scanning subtext...";
      const oracle_verdict = item.oracle_verdict || body;
      const target_raw = item.target_raw_reply; 

      return (
        <Animated.View entering={SlideInDown} style={styles.oracleWrapper}>
          <View style={styles.oracleCard}>
            <View style={styles.oracleHeader}>
              <Sparkles size={20} color="#d97706" />
              <Text style={styles.oracleTitle}>Oracle Dissection</Text>
            </View>

            {/* Target 原话 (可选展示，满足偷窥欲) */}
            {target_raw && (
               <View style={{ marginBottom: 16, alignItems: 'center' }}>
                 <Text style={{ fontSize: 13, color: '#d97706', fontWeight: 'bold', marginBottom: 4 }}>They Replied:</Text>
                 <Text style={{ fontSize: 15, color: '#78350f', fontStyle: 'italic', textAlign: 'center' }}>"{target_raw}"</Text>
               </View>
            )}

            <View style={styles.dissectBox}>
              <View style={styles.dissectLabelRow}>
                <Eye size={14} color="#94a3b8" />
                <Text style={styles.dissectLabel}>Surface Meaning</Text>
              </View>
              <Text style={styles.surfaceText}>{surface_meaning}</Text>

              <View style={styles.dissectLabelRow}>
                <EyeOff size={14} color="#b45309" />
                <Text style={[styles.dissectLabel, { color: '#b45309' }]}>Unspoken Subtext</Text>
              </View>
              <Text style={styles.subtextText}>{unspoken_thoughts}</Text>
            </View>

            <View style={styles.verdictBox}>
              <Text style={styles.verdictText}>{oracle_verdict}</Text>
            </View>
            <Text style={[styles.dmTime, { textAlign: 'center', marginTop: 12 }]}>{timeStr}</Text>
          </View>
        </Animated.View>
      );
    }

    return null;
  };


  return (
    <View style={styles.container}>
      <SafeAreaView edges={['top']} style={{ backgroundColor: 'transparent' }} />
      
      {/* --- 头部 --- */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.iconBtn} onPress={() => navigation.goBack()}>
          <ArrowLeft size={24} color={THEME.colors.text_primary} />
        </TouchableOpacity>
        <View style={{ alignItems: 'center' }}>
          <Text style={styles.headerTitle}>{user.name}</Text>
          <Text style={styles.headerSubtitle}>End-to-End Encrypted Stream</Text>
        </View>
        <View style={{ width: 40 }} />
      </View>

      {/* --- 时间线列表 (Inverted) --- */}
      <FlatList
        data={timeline}
        inverted={true}
        keyExtractor={item => item.item_id}
        renderItem={renderTimelineItem}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        // 👑 游标守卫：只有存在 cursor 时，才允许触发加载下一页
        onEndReached={() => {
          if (cursor && hasMore && !isLoadingMore) {
            loadTimeline(true);
          }
        }}
        onEndReachedThreshold={0.5}
        keyboardDismissMode="on-drag"
      />

      {/* --- 底部输入框 --- */}
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.inputToolbar}>
          <TextInput
            style={styles.textInput}
            placeholder="Send a direct message..."
            placeholderTextColor={THEME.colors.text_disabled}
            multiline
            autoFocus={autoFocus}
            value={inputText}
            onChangeText={setInputText}
          />
          <TouchableOpacity 
            style={[styles.sendBtn, (!inputText.trim() || isSending) && styles.sendBtnDisabled]} 
            onPress={handleSendDM}
            disabled={!inputText.trim() || isSending}
          >
            {isSending ? <ActivityIndicator size="small" color="#fff" /> : <Send size={20} color="#fff" style={{ marginLeft: -2 }} />}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>

      {/* ==========================================
          🛑 拦截器弹窗 (Oracle Interceptor Modal)
          ========================================== */}
      {interceptor.visible && (
        <Animated.View entering={FadeIn} exiting={FadeOut} style={styles.interceptorOverlay}>
          <Animated.View entering={SlideInDown} exiting={SlideOutDown} style={styles.interceptorSheet}>
            
            <View style={styles.warningHeader}>
              <ShieldAlert size={32} color="#ef4444" />
              <View>
                <Text style={styles.warningTitle}>Oracle Intercepted</Text>
                <Text style={{ fontSize: 13, color: '#64748b', fontWeight: '600' }}>Direct Message Halting Sequence</Text>
              </View>
            </View>

            <View style={styles.warningBody}>
              <Text style={styles.warningText}>{interceptor.reason}</Text>
            </View>

            <View style={styles.btnRow}>
              <TouchableOpacity style={styles.btnCancel} onPress={() => handleConfirmDM('cancel')}>
                <Text style={styles.btnCancelText}>Cancel Message</Text>
              </TouchableOpacity>
              
              {/* 如果是 blocked，则不允许强发 */}
              {interceptor.status !== 'blocked' && (
                <TouchableOpacity style={styles.btnProceed} onPress={() => handleConfirmDM('proceed')}>
                  <AlertTriangle size={18} color="#fff" style={{ marginRight: 6 }} />
                  <Text style={styles.btnProceedText}>Proceed Anyway</Text>
                </TouchableOpacity>
              )}
            </View>

          </Animated.View>
        </Animated.View>
      )}

    </View>
  );
};