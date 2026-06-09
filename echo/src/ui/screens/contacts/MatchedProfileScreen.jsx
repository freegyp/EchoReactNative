import React, { useState, useEffect, useCallback } from 'react';
import { 
  StyleSheet, Text, View, ScrollView, TouchableOpacity, Image, ActivityIndicator, Alert, Linking
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { 
  ArrowLeft, BrainCircuit, Compass, Link as LinkIcon, ExternalLink, Activity, MessageCircle, 
  ShieldAlert, Sparkles, CheckCircle2, Clock, BellRing // 👑 引入了一个小铃铛图标
} from 'lucide-react-native';
import Animated, { FadeInDown, useSharedValue, useAnimatedStyle, withRepeat, withTiming, withSequence, Layout } from 'react-native-reanimated';

import { useNavigation, useRoute, useIsFocused } from '@react-navigation/native';
import { THEME } from '@/constants';
import { ContactsAPI } from '@/api';

// 👑 引入上下文以获取实时红点状态
import { useContactsContext } from '@/wrappers/ContactsContext';

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: THEME.colors.bg_paper },
  header: { height: 56, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 24 },
  iconBtn: { padding: 8, borderRadius: 20, backgroundColor: THEME.colors.bg_card, borderWidth: 1, borderColor: THEME.colors.border },
  content: { paddingHorizontal: 24, paddingBottom: 100, paddingTop: 16 },

  identityHeader: { alignItems: 'center', marginBottom: 40 },
  avatar: { width: 88, height: 88, borderRadius: 44, marginBottom: 16, backgroundColor: '#e7e5e4' },
  fallbackAvatar: { backgroundColor: '#e2e8f0', alignItems: 'center', justifyContent: 'center' },
  fallbackAvatarText: { fontSize: 32, fontWeight: 'bold', color: '#64748b' },
  name: { fontSize: 24, fontWeight: '900', color: THEME.colors.text_primary, letterSpacing: -0.5 },
  roleBadge: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#f5f5f4', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16, marginTop: 12 },
  roleText: { fontSize: 12, fontWeight: 'bold', color: THEME.colors.text_secondary },

  sectionHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, marginTop: 8 },
  sectionTitle: { fontSize: 12, fontWeight: 'bold', color: THEME.colors.text_disabled, textTransform: 'uppercase', letterSpacing: 1.5 },
  viewAllText: { fontSize: 12, fontWeight: 'bold', color: THEME.colors.accent },

  engineContainer: { flexDirection: 'row', gap: 8, marginBottom: 40 },
  engineCard: { 
    flex: 1, backgroundColor: '#fff', borderRadius: 20, padding: 16, 
    borderWidth: 1, borderColor: THEME.colors.border, alignItems: 'center',
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.03, shadowRadius: 8, elevation: 2 
  },
  engineIconBox: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  engineTitle: { fontSize: 13, fontWeight: '800', color: THEME.colors.text_primary, textAlign: 'center' },
  
  // 👑 引擎按钮右上角的绝对定位小红点
  engineRedDot: { position: 'absolute', top: 12, right: 12, width: 12, height: 12, borderRadius: 6, backgroundColor: '#ef4444', borderWidth: 2, borderColor: '#fff' },

  timelineContainer: { marginBottom: 40 },
  
  // 👑 新增：未读横幅样式
  unreadAlertBanner: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff1f2', padding: 14, borderRadius: 16, marginBottom: 16, borderWidth: 1, borderColor: '#fecdd3', gap: 10 },
  unreadAlertText: { flex: 1, fontSize: 13, color: '#e11d48', fontWeight: '700' },
  
  streamCard: { 
    flexDirection: 'row', gap: 12, padding: 16, backgroundColor: '#fff', 
    borderRadius: 20, marginBottom: 12, borderWidth: 1, borderColor: THEME.colors.border 
  },
  streamIconContainer: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  streamContent: { flex: 1, justifyContent: 'center' },
  streamHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  streamTypeTitle: { fontSize: 13, fontWeight: 'bold', color: THEME.colors.text_secondary, textTransform: 'uppercase', letterSpacing: 0.5 },
  streamTime: { fontSize: 11, color: THEME.colors.text_disabled, fontWeight: '600' },
  streamBodyText: { fontSize: 14, color: THEME.colors.text_primary, lineHeight: 20, fontWeight: '500' },
  streamStatusRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 8 },
  streamStatusText: { fontSize: 12, fontWeight: '700' },

  archiveContainer: { backgroundColor: 'transparent' },
  linkItem: { flexDirection: 'row', alignItems: 'center', paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: '#f5f5f4' },
  linkIconBox: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#f8fafc', alignItems: 'center', justifyContent: 'center', marginRight: 16 },
  linkText: { flex: 1, fontSize: 15, fontWeight: '600', color: THEME.colors.text_primary },
});

export const MatchedProfileScreen = () => {
  const navigation = useNavigation();
  const route = useRoute();
  const isFocused = useIsFocused(); 
  
  const user = route.params?.user || { id: null, name: 'Unknown' };

  // 👑 引入未读状态字典
  const { unreadContactsMap } = useContactsContext();
  const hasUnread = unreadContactsMap?.[user.id] || false;

  const [timelineItems, setTimelineItems] = useState([]);
  const [isLoadingTimeline, setIsLoadingTimeline] = useState(true);

  const fetchTimelinePreview = useCallback(async () => {
    if (!user.id) return;
    try {
      setIsLoadingTimeline(true);
      const res = await ContactsAPI.getTimeline(user.id, 3); 
      setTimelineItems(res.items || []);
    } catch (error) {
      console.error("Failed to fetch timeline:", error);
    } finally {
      setIsLoadingTimeline(false);
    }
  }, [user.id]);

  useEffect(() => {
    if (isFocused) {
      fetchTimelinePreview();
    }
  }, [isFocused, fetchTimelinePreview]);

  // 👑 新增：如果用户停留在当前页，并且收到了新消息（hasUnread 变为 true），自动刷新时间线
  useEffect(() => {
    if (isFocused && hasUnread) {
        fetchTimelinePreview();
    }
  }, [isFocused, hasUnread, fetchTimelinePreview]);

  const pulseOpacity = useSharedValue(1);
  useEffect(() => {
    pulseOpacity.value = withRepeat(withSequence(withTiming(0.4, {duration: 800}), withTiming(1, {duration: 800})), -1, true);
  }, []);
  const animatedPulse = useAnimatedStyle(() => ({ opacity: pulseOpacity.value }));

  const formatTime = (ts) => {
    if (!ts) return '';
    const date = new Date(ts);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <View style={styles.container}>
      <SafeAreaView edges={['top']} style={{ backgroundColor: 'transparent' }} />
      <View style={styles.header}>
        <TouchableOpacity style={styles.iconBtn} onPress={() => navigation.goBack()}>
            <ArrowLeft size={20} color={THEME.colors.text_primary} />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        
        {/* 1. 身份锚点 */}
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

        {/* 2. 操作台 */}
        <Animated.View entering={FadeInDown.delay(200)}>
          <View style={styles.sectionHeaderRow}>
             <Text style={styles.sectionTitle}>Engagement Core</Text>
          </View>
          <View style={styles.engineContainer}>
            
            <TouchableOpacity style={styles.engineCard} activeOpacity={0.7} onPress={() => navigation.navigate('SyncImpressionScreen', { user })}>
              <View style={[styles.engineIconBox, { backgroundColor: '#eff6ff' }]}>
                  <BrainCircuit size={20} color="#3b82f6" />
              </View>
              <Text style={styles.engineTitle}>Impressions</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.engineCard} activeOpacity={0.7} onPress={() => navigation.navigate('DeepProbeScreen', { user })}>
              <View style={[styles.engineIconBox, { backgroundColor: '#fdf4ff' }]}>
                  <Compass size={20} color="#d946ef" />
              </View>
              <Text style={styles.engineTitle}>Anonymous</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.engineCard} activeOpacity={0.7} onPress={() => navigation.navigate('ChatRoomScreen', { user })}>
              <View style={[styles.engineIconBox, { backgroundColor: '#f0fdf4' }]}>
                  <MessageCircle size={20} color="#10b981" />
              </View>
              <Text style={styles.engineTitle}>Direct</Text>
              
              {/* 👑 神来之笔：如果有未读消息，给入口打上小红点 */}
              {hasUnread && <View style={styles.engineRedDot} />}
            </TouchableOpacity>

          </View>
        </Animated.View>

        {/* 3. 混合时间线 */}
        <Animated.View entering={FadeInDown.delay(300)} style={styles.timelineContainer}>
          <View style={styles.sectionHeaderRow}>
             <Text style={styles.sectionTitle}>Recent Stream</Text>
             {timelineItems.length > 0 && (
              <TouchableOpacity onPress={() => navigation.navigate('ChatRoomScreen', { user })}>
                <Text style={styles.viewAllText}>Open Chat</Text>
              </TouchableOpacity>
             )}
          </View>

          {/* 👑 强烈暗示的横幅：有未读消息时出现 */}
          {hasUnread && (
              <Animated.View entering={FadeInDown} layout={Layout.springify()} style={styles.unreadAlertBanner}>
                  <Animated.View style={animatedPulse}>
                      <BellRing size={20} color="#e11d48" />
                  </Animated.View>
                  <Text style={styles.unreadAlertText}>Encrypted signals detected. Open Chat to decrypt and view.</Text>
                  <TouchableOpacity 
                      style={{ backgroundColor: '#e11d48', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 12 }}
                      onPress={() => navigation.navigate('ChatRoomScreen', { user })}
                  >
                      <Text style={{ color: '#fff', fontSize: 12, fontWeight: 'bold' }}>View</Text>
                  </TouchableOpacity>
              </Animated.View>
          )}
          
          {isLoadingTimeline ? (
            <View style={{ padding: 40, alignItems: 'center' }}>
               <ActivityIndicator size="small" color={THEME.colors.accent} />
            </View>
          ) : timelineItems.length === 0 ? (
            <View style={{ padding: 32, alignItems: 'center', backgroundColor: '#f8fafc', borderRadius: 24, borderWidth: 1, borderColor: '#e2e8f0' }}>
               <Activity size={32} color="#cbd5e1" style={{ marginBottom: 12 }} />
               <Text style={{ fontSize: 14, color: THEME.colors.text_secondary, fontWeight: '500' }}>The stream is quiet.</Text>
            </View>
          ) : (
            timelineItems.map((item) => {
              const isDM = item.type === 'dm';
              const isProbeQuestion = item.type === 'probe_question';
              const isProbeReply = item.type === 'probe_reply'; 
              
              let iconBg = '#f8fafc';
              let iconColor = '#64748b';
              let IconComp = MessageCircle;
              let titleText = user.name;

              if (isDM) {
                iconBg = item.is_from_me ? '#eff6ff' : '#f8fafc';
                iconColor = item.is_from_me ? '#3b82f6' : '#64748b';
                titleText = item.is_from_me ? 'You' : user.name;
              } else if (isProbeQuestion) {
                iconBg = '#fdf4ff';
                iconColor = '#d946ef';
                IconComp = Compass;
                titleText = 'Phantom Probe';
              } else if (isProbeReply) {
                iconBg = '#fffbeb'; 
                iconColor = '#f59e0b';
                IconComp = Sparkles;
                titleText = 'Oracle Dissection';
              }

              return (
                <View key={item.item_id} style={styles.streamCard}>
                  <View style={[styles.streamIconContainer, { backgroundColor: iconBg }]}>
                     <IconComp size={16} color={iconColor} />
                  </View>
                  
                  <View style={styles.streamContent}>
                    <View style={styles.streamHeader}>
                       <Text style={[styles.streamTypeTitle, isProbeReply && { color: '#b45309' }]}>
                         {titleText}
                       </Text>
                       <Text style={styles.streamTime}>{formatTime(item.created_at)}</Text>
                    </View>
                    
                    <Text style={styles.streamBodyText} numberOfLines={2}>
                      {(isProbeQuestion && item.is_from_me) ? `"${item.body}"` : item.body}
                    </Text>

                    {(isProbeQuestion || isProbeReply) && item.probe_status && (
                      <View style={styles.streamStatusRow}>
                        {item.probe_status === 'deployed' && (
                          <>
                            <Animated.View style={animatedPulse}><Clock size={12} color="#d946ef" /></Animated.View>
                            <Text style={[styles.streamStatusText, { color: '#d946ef' }]}>Deployed in the void...</Text>
                          </>
                        )}
                        {item.probe_status === 'resolved' && (
                          <>
                            <CheckCircle2 size={12} color="#10b981" />
                            <Text style={[styles.streamStatusText, { color: '#10b981' }]}>
                              {isProbeReply ? 'Verdict Ready' : 'Oracle Intervened'}
                            </Text>
                          </>
                        )}
                        {item.probe_status === 'dismissed' && (
                          <>
                            <ShieldAlert size={12} color="#ef4444" />
                            <Text style={[styles.streamStatusText, { color: '#ef4444' }]}>Dismissed by Oracle</Text>
                          </>
                        )}
                      </View>
                    )}
                  </View>
                </View>
              );
            })
          )}
        </Animated.View>

        {/* 4. 底层现实档案 */}
        <Animated.View entering={FadeInDown.delay(400)}>
          <View style={styles.sectionHeaderRow}><Text style={styles.sectionTitle}>Surface Archive</Text></View>
          <View style={styles.archiveContainer}>
            {user.links && user.links.length > 0 ? (
              user.links.map((link) => {
                const platformName = link.platform.charAt(0).toUpperCase() + link.platform.slice(1);
                return (
                  <TouchableOpacity 
                    key={link.id} 
                    style={styles.linkItem} 
                    activeOpacity={0.6}
                    onPress={() => {
                      let url = '';
                      const plat = link.platform.toLowerCase();
                      if (plat === 'instagram' || plat === 'ig') url = `https://instagram.com/${link.handle}`;
                      else if (plat === 'twitter' || plat === 'x') url = `https://twitter.com/${link.handle}`;
                      else if (plat === 'linkedin') url = `https://linkedin.com/in/${link.handle}`;
                      else url = `https://${link.handle}`;
                      Linking.openURL(url).catch(() => Alert.alert("Error", "Unable to open this link."));
                    }}
                  >
                    <View style={styles.linkIconBox}><LinkIcon size={18} color="#64748b" /></View>
                    <Text style={styles.linkText}>{platformName} (@{link.handle})</Text>
                    <ExternalLink size={16} color="#cbd5e1" />
                  </TouchableOpacity>
                );
              })
            ) : (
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