import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { 
  StyleSheet, Text, View, ScrollView, TextInput, 
  TouchableOpacity, KeyboardAvoidingView, 
  Platform, ActivityIndicator, Alert, Modal
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { 
  MessageSquare, Users, UserCircle, Send, Lock, Unlock,
  Copy, Zap, Camera, Clock, ArrowLeft, Phone, Mail, 
  CheckCircle, PenTool, Heart, Sun, ArrowRight, X, Link as LinkIcon, 
  Search, Sparkles, LogOut, Compass, BrainCircuit, Activity, BookOpen, Cpu, Wand2
} from 'lucide-react-native';
import Svg, { Path } from 'react-native-svg';

// --- React Navigation Imports ---
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';

import { useContactsContext } from '@/wrappers/ContactsContext';
// 👑 引入 RegInfoContext
import { useRegInfoContext } from '@/wrappers/RegInfoContext';

// --- Reanimated & BlurView Imports ---
// 👑 确保引入 ZoomIn 动画
import Animated, { FadeIn, FadeOut, FadeInDown, FadeOutDown, FadeInRight, FadeOutLeft, Layout, ZoomIn } from 'react-native-reanimated';
import { BlurView } from 'expo-blur';

import { THEME } from '@/constants';

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: THEME.colors.bg_paper },
    fullScreenOverlay: { flex: 1, backgroundColor: THEME.colors.bg_paper, position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, zIndex: 100 },
    screenContainer: { flex: 1 },
    screenContent: { padding: 24, paddingBottom: 100 }, 
    section: { marginBottom: 32 },
    flexBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',  },
    // Shared Typography & Layout
    labelRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
    labelText: { fontSize: 12, fontWeight: 'bold', color: THEME.colors.text_secondary, textTransform: 'uppercase', letterSpacing: 1 },
    dateText: { fontSize: 10, color: THEME.colors.text_secondary, fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace' },
    monoText: { fontSize: 12, fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace', color: THEME.colors.text_secondary },
    
    // --- Connections (Links) Screen Specifics ---
    connectionCard: { backgroundColor: '#fff', borderWidth: 1, borderColor: THEME.colors.border, borderRadius: 24, padding: 20, marginBottom: 16 },
    linkIconWrapper: { width: 40, height: 40, borderRadius: 20, backgroundColor: THEME.colors.bg_warm, alignItems: 'center', justifyContent: 'center' },
    pendingBadgeRow: { marginTop: 16, paddingTop: 16, borderTopWidth: 1, borderTopColor: '#f5f5f4', flexDirection: 'row', alignItems: 'center', gap: 8 },
    pendingDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#fdba74' },
    pendingBadgeText: { fontSize: 10, fontWeight: 'bold', color: THEME.colors.text_disabled, textTransform: 'uppercase', letterSpacing: 1 },
    modalBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
    modalContent: { backgroundColor: '#fff', borderTopLeftRadius: 40, borderTopRightRadius: 40, padding: 24, paddingBottom: Platform.OS === 'ios' ? 40 : 24, maxHeight: '90%' },
    modalHandle: { width: 48, height: 6, backgroundColor: '#e7e5e4', borderRadius: 3, alignSelf: 'center', marginBottom: 24 },
    modalProfileHeader: { alignItems: 'center', marginBottom: 32 },
    modalAvatar: { width: 96, height: 96, borderRadius: 48, alignItems: 'center', justifyContent: 'center', marginBottom: 16, borderWidth: 8, borderColor: '#fafaf9' },
    modalAvatarText: { fontSize: 36, fontWeight: 'bold' },
    modalTitle: { fontSize: 24, fontWeight: 'bold', color: THEME.colors.text_primary, textAlign: 'center' },
    modalSubtitle: { fontSize: 14, fontWeight: '500', color: THEME.colors.text_secondary, marginTop: 4 },
    icebreakerBox: { backgroundColor: '#fff7ed', borderRadius: 24, padding: 20, borderWidth: 1, borderColor: '#ffedd5', marginBottom: 32 },
    icebreakerTitle: { fontSize: 12, fontWeight: 'bold', color: '#7c2d12', textTransform: 'uppercase', letterSpacing: 1 },
    icebreakerText: { fontSize: 14, fontWeight: '500', color: THEME.colors.text_primary, lineHeight: 22 },
    linkItemBtn: { flexDirection: 'row', alignItems: 'center', padding: 16, borderRadius: 24, borderWidth: 1, borderColor: THEME.colors.border, backgroundColor: '#fff', marginBottom: 12 },
    linkPlatformIcon: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', marginRight: 16 },
    linkPlatformText: { fontSize: 16, fontWeight: 'bold', color: THEME.colors.text_primary },
    linkHandleText: { fontSize: 12, color: THEME.colors.text_secondary },
    copyIconWrapper: { width: 32, height: 32, borderRadius: 16, backgroundColor: '#fafaf9', alignItems: 'center', justifyContent: 'center' },
    pendingModalBox: { backgroundColor: '#fff7ed', borderRadius: 32, padding: 32, borderWidth: 2, borderColor: '#ffedd5', borderStyle: 'dashed', alignItems: 'center' },
    pendingModalTitle: { fontSize: 18, fontWeight: 'bold', color: THEME.colors.text_primary, marginBottom: 8 },
    pendingModalDesc: { fontSize: 14, color: THEME.colors.text_secondary, textAlign: 'center', lineHeight: 22, marginBottom: 24, paddingHorizontal: 16 },
    confirmResonanceBtn: { width: '100%', height: 56, borderRadius: 28, backgroundColor: THEME.colors.bg_contrast, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, shadowColor: THEME.colors.accent, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8, elevation: 4 },
    confirmResonanceBtnText: { fontSize: 16, fontWeight: 'bold', color: '#fff' },
    closeBtn: { width: '100%', height: 56, borderRadius: 28, borderWidth: 2, borderColor: '#e7e5e4', alignItems: 'center', justifyContent: 'center', marginTop: 16, marginBottom: 32 },
    closeBtnText: { fontSize: 16, fontWeight: 'bold', color: '#78716c' },

    // 👑 新增：毛玻璃结界样式
    blockOverlay: { 
      ...StyleSheet.absoluteFillObject, 
      zIndex: 50, 
      alignItems: 'center', 
      justifyContent: 'center',
      backgroundColor: 'rgba(250, 249, 246, 0.4)' 
    },
    blockCard: {
      width: '80%',
      backgroundColor: '#fff',
      padding: 32,
      borderRadius: 32,
      alignItems: 'center',
      borderWidth: 1,
      borderColor: THEME.colors.border,
      shadowColor: THEME.colors.accent,
      shadowOffset: { width: 0, height: 12 },
      shadowOpacity: 0.1,
      shadowRadius: 24,
      elevation: 10,
    },
    blockTitle: { fontSize: 20, fontWeight: 'bold', color: THEME.colors.text_primary, marginTop: 16, marginBottom: 8 },
    blockSubtitle: { fontSize: 13, color: THEME.colors.text_secondary, textAlign: 'center', lineHeight: 20, marginBottom: 24 },
    blockBtn: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: THEME.colors.bg_contrast, paddingHorizontal: 24, paddingVertical: 14, borderRadius: 24 },
    blockBtnText: { color: '#fff', fontSize: 14, fontWeight: 'bold' },
});

export const ConnectionsScreen = () => {
  const [selectedUser, setSelectedUser] = useState(null);
  
  const { contacts, listContacts, acceptContact, } = useContactsContext();
  // 👑 引入用户信息状态
  const { isCompletenessLoaded, isPersonalInfoComplete, openGlobalMendModal } = useRegInfoContext();

  const connections = useMemo(() => {
    if (!contacts || (!contacts.pending_received && !contacts.pending_sent && !contacts.matched)) return [];
    
    // 1. 先把三个数组合并
    const allContacts = [
      ...contacts.pending_received, 
      ...contacts.matched, 
      ...contacts.pending_sent
    ];

    // 2. 遍历合并后的数组，处理 role 字段
    return allContacts.map(contact => {
      // 检查 role 是否存在且是一个数组
      if (Array.isArray(contact.role)) {
        return {
          ...contact,
          role: contact.role.join(' . ') // 用 " . " 连接
        };
      }
      return contact;
    });
  }, [contacts]);

  return (
    <View style={styles.container}>
      
      {/* 👑 拦截逻辑：加载中 */}
      {!isCompletenessLoaded && (
        <View style={[styles.blockOverlay, { backgroundColor: THEME.colors.bg_paper }]}>
          <ActivityIndicator size="large" color={THEME.colors.accent} />
        </View>
      )}

      {/* 👑 拦截逻辑：资料不完整结界 */}
      {isCompletenessLoaded && !isPersonalInfoComplete && (
        <Animated.View entering={FadeIn} style={styles.blockOverlay}>
          <BlurView intensity={30} tint="light" style={StyleSheet.absoluteFillObject} />
          <Animated.View entering={ZoomIn.springify().damping(20)} style={styles.blockCard}>
            <View style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: '#fff7ed', alignItems: 'center', justifyContent: 'center', marginBottom: 8 }}>
              <Lock size={28} color={THEME.colors.accent} />
            </View>
            <Text style={styles.blockTitle}>Echoes Silenced</Text>
            <Text style={styles.blockSubtitle}>To hear the whispers of your connections, you must first mend your own archive.</Text>
            
            <TouchableOpacity 
              style={styles.blockBtn} 
              onPress={openGlobalMendModal} 
              activeOpacity={0.8}
            >
              <Wand2 size={16} color="#fff" />
              <Text style={styles.blockBtnText}>Mend the Archive</Text>
            </TouchableOpacity>
          </Animated.View>
        </Animated.View>
      )}

      {/* 👑 控制 ScrollView 在结界下不可滚动 */}
      <ScrollView 
        style={styles.screenContainer} 
        contentContainerStyle={styles.screenContent}
        scrollEnabled={isPersonalInfoComplete}
      >
        <View style={styles.labelRow}>
          <Users size={14} color={THEME.colors.text_secondary} />
          <Text style={styles.monoText}>{connections.length} Active Links</Text>
        </View>

        <View style={{marginTop: 16}}>
          {connections.map((c) => (
            <TouchableOpacity key={c.id} onPress={() => setSelectedUser(c)} style={[styles.connectionCard, !c.isConfirmed && { opacity: 0.8 }]} activeOpacity={0.7}>
              <View style={styles.flexBetween}>
                <View style={styles.cardHeader}>
                  <View style={[styles.avatar, { backgroundColor: c.bgColor }]}>
                    {c.isConfirmed ? (
                      <Text style={[styles.avatarText, { color: c.textColor }]}>{c.name.substring(0,1)}</Text>
                    ) : (
                      <Lock size={20} color={c.textColor} />
                    )}
                  </View>
                  <View style={styles.cardHeaderText}>
                    <Text style={styles.cardTitle}>{c.name}</Text>
                    <Text style={styles.cardSubtitle}>{c.role}</Text>
                  </View>
                </View>
                <View style={[styles.linkIconWrapper, !c.isConfirmed && { backgroundColor: '#f5f5f4' }]}>
                  {c.isConfirmed ? <LinkIcon size={18} color={THEME.colors.accent} /> : <Clock size={18} color={THEME.colors.text_disabled} />}
                </View>
              </View>
              {!c.isConfirmed && (
                <View style={styles.pendingBadgeRow}>
                  <View style={styles.pendingDot} />
                  <Text style={styles.pendingBadgeText}>
                    {c.isSender ? 'Awaiting Reply' : 'Pending Resonance'}
                  </Text>
                </View>
              )}
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>

      {/* Detail Modal */}
      <Modal visible={!!selectedUser} transparent animationType="slide" onRequestClose={() => setSelectedUser(null)}>
        <View style={styles.modalBackdrop}>
          <TouchableOpacity style={{flex: 1}} onPress={() => setSelectedUser(null)} />
          {selectedUser && (
            <ScrollView style={styles.modalContent}>
              <View style={styles.modalHandle} />
              <View style={styles.modalProfileHeader}>
                <View style={[styles.modalAvatar, { backgroundColor: selectedUser.bgColor }]}>
                  {selectedUser.isConfirmed ? (
                    <Text style={[styles.modalAvatarText, { color: selectedUser.textColor }]}>{selectedUser.name.substring(0,1)}</Text>
                  ) : (
                    <Lock size={32} color={selectedUser.textColor} />
                  )}
                </View>
                <Text style={styles.modalTitle}>{selectedUser.name}</Text>
                <Text style={styles.modalSubtitle}>{selectedUser.role}</Text>
              </View>

              <View style={styles.icebreakerBox}>
                <View style={styles.labelRow}>
                  <Zap size={16} color="#f97316" />
                  <Text style={styles.icebreakerTitle}>Coach's Icebreaker</Text>
                </View>
                <Text style={styles.icebreakerText}>"{selectedUser.icebreaker}"</Text>
              </View>

              <View style={{ marginBottom: 32 }}>
                {selectedUser.isConfirmed ? (
                  <>
                    <View style={styles.labelRow}>
                      <LinkIcon size={16} color={THEME.colors.accent} />
                      <Text style={styles.labelText}>Connect via</Text>
                    </View>
                    {selectedUser.links && selectedUser.links.length > 0 ? (
                      selectedUser.links.map((link) => {
                        const Icon = link.icon;
                        return (
                          <TouchableOpacity key={link.id} style={styles.linkItemBtn} activeOpacity={0.7}>
                            <View style={[styles.linkPlatformIcon, { backgroundColor: link.iconBg }]}>
                              <Icon size={22} color={link.iconColor} />
                            </View>
                            <View style={{flex: 1}}>
                              <Text style={styles.linkPlatformText}>{link.platform}</Text>
                              <Text style={styles.linkHandleText}>{link.handle}</Text>
                            </View>
                            <View style={styles.copyIconWrapper}>
                              <Copy size={16} color={THEME.colors.text_disabled} />
                            </View>
                          </TouchableOpacity>
                        )
                      })
                    ) : (
                      <Text style={styles.noLinksText}>No contact links shared yet.</Text>
                    )}
                  </>
                ) : (
                  <View style={styles.pendingModalBox}>
                    <Lock size={32} color="#fdba74" style={{ marginBottom: 16 }} />
                    <Text style={styles.pendingModalTitle}>
                      {selectedUser.isSender ? 'Awaiting Reply' : 'Pending Resonance'}
                    </Text>
                    <Text style={styles.pendingModalDesc}>
                      {selectedUser.isSender
                        ? `You have sparked with ${selectedUser.name}. Contact details will be securely revealed once they confirm resonance.`
                        : `Contact details will be securely revealed once you confirm resonance with ${selectedUser.name}.`
                      }
                    </Text>
                    {!selectedUser.isSender && (
                      <TouchableOpacity onPress={() => handleConfirm(selectedUser.id)} style={styles.confirmResonanceBtn} activeOpacity={0.8}>
                        <Zap size={18} color="#fff" />
                        <Text style={styles.confirmResonanceBtnText}>Confirm Resonance</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                )}
              </View>
              <TouchableOpacity onPress={() => setSelectedUser(null)} style={styles.closeBtn}>
                <Text style={styles.closeBtnText}>Close</Text>
              </TouchableOpacity>
            </ScrollView>
          )}
        </View>
      </Modal>
    </View>
  );
};