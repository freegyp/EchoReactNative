import React, { useState, useMemo } from 'react';
import { 
  StyleSheet, Text, View, ScrollView, TouchableOpacity, 
  Image, Platform, Modal
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { 
  ArrowLeft, Clock, Zap, Sparkles, QrCode, AtSign
} from 'lucide-react-native';
import { BlurView } from 'expo-blur';
import Animated, { FadeInDown, Layout } from 'react-native-reanimated';

import { useNavigation } from '@react-navigation/native';
import { useContactsContext } from '@/wrappers/ContactsContext';
import { THEME } from '@/constants';

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: THEME.colors.bg_paper },
  
  headerSafeArea: { backgroundColor: 'rgba(250, 249, 246, 0.95)', borderBottomWidth: 1, borderBottomColor: THEME.colors.border, zIndex: 10 },
  headerContainer: { height: 64, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 24 },
  headerTitle: { fontSize: 18, fontWeight: 'bold', color: THEME.colors.text_primary },
  iconBtn: { padding: 8, borderRadius: 20, backgroundColor: THEME.colors.bg_card, borderWidth: 1, borderColor: THEME.colors.border },
  headerPlaceholder: { width: 38 },

  tabContainer: { flexDirection: 'row', padding: 4, backgroundColor: '#f5f5f4', borderRadius: 16, marginHorizontal: 24, marginTop: 16, marginBottom: 24 },
  tabBtn: { flex: 1, paddingVertical: 10, alignItems: 'center', borderRadius: 12 },
  tabBtnActive: { backgroundColor: '#fff', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 4, elevation: 2 },
  tabText: { fontSize: 14, fontWeight: '600', color: THEME.colors.text_disabled },
  tabTextActive: { color: THEME.colors.text_primary },

  content: { paddingHorizontal: 24, paddingBottom: 100 },
  
  // 👑 基础卡片样式
  card: { borderRadius: 24, padding: 16, marginBottom: 12, borderWidth: 1, flexDirection: 'row', alignItems: 'center', gap: 16 },
  
  // 👑 质感区分：Direct (现实、清晰) vs Seek (神秘、发光)
  cardDirect: { backgroundColor: '#fff', borderColor: THEME.colors.border },
  cardSeek: { backgroundColor: '#faf5ff', borderColor: '#e0c3fc' }, 

  avatarBox: { width: 56, height: 56, borderRadius: 28, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  avatarDirectBg: { backgroundColor: '#e7e5e4' }, 
  avatarText: { fontSize: 24, fontWeight: 'bold', color: '#78716c' },
  
  cardInfo: { flex: 1 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  cardName: { fontSize: 16, fontWeight: 'bold', color: THEME.colors.text_primary },
  cardRole: { fontSize: 12, color: THEME.colors.text_secondary, marginTop: 2 },
  
  sourceBadge: { padding: 8, borderRadius: 16 },
  sourceBadgeDirect: { backgroundColor: '#f5f5f4' },
  sourceBadgeSeek: { backgroundColor: '#f3e8ff' },

  emptyContainer: { alignItems: 'center', justifyContent: 'center', marginTop: 80 },
  emptyText: { fontSize: 14, color: THEME.colors.text_disabled, marginTop: 16, fontWeight: '500' },

  // Modal 样式
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: '#fff', borderTopLeftRadius: 40, borderTopRightRadius: 40, padding: 24, paddingBottom: Platform.OS === 'ios' ? 40 : 24, maxHeight: '90%' },
  modalHandle: { width: 48, height: 6, backgroundColor: '#e7e5e4', borderRadius: 3, alignSelf: 'center', marginBottom: 24 },
  modalHeader: { alignItems: 'center', marginBottom: 32 },
  modalAvatar: { width: 96, height: 96, borderRadius: 48, marginBottom: 16, borderWidth: 6, borderColor: '#fafaf9', overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  modalAvatarText: { fontSize: 40, fontWeight: 'bold', color: '#78716c' },
  modalTitle: { fontSize: 24, fontWeight: 'bold', color: THEME.colors.text_primary },
  modalSubtitle: { fontSize: 14, color: THEME.colors.text_secondary, marginTop: 4 },
  
  introBox: { backgroundColor: '#f8fafc', borderRadius: 24, padding: 20, marginBottom: 32, borderWidth: 1, borderColor: '#e2e8f0' },
  introLabel: { fontSize: 11, fontWeight: 'bold', color: THEME.colors.text_disabled, textTransform: 'uppercase', letterSpacing: 1, marginBottom: 8 },
  introText: { fontSize: 15, color: THEME.colors.text_primary, lineHeight: 24, fontStyle: 'italic' },
  
  actionBtn: { width: '100%', height: 60, borderRadius: 30, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  actionBtnDirect: { backgroundColor: THEME.colors.bg_contrast },
  actionBtnSeek: { backgroundColor: '#a18cd1', shadowColor: '#a18cd1', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8, elevation: 4 },
  actionBtnText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
  closeBtn: { marginTop: 16, padding: 16, alignItems: 'center' },
});

// 👑 赛博光晕组件
const VIBE_PALETTES = [['#ff9a9e', '#fecfef'], ['#a18cd1', '#fbc2eb'], ['#84fab0', '#8fd3f4'], ['#e0c3fc', '#8ec5fc']];
const AuraSphere = ({ seedText, size }) => {
  let hash = 0;
  for (let i = 0; i < (seedText || 'aura').length; i++) hash = seedText.charCodeAt(i) + ((hash << 5) - hash);
  const palette = VIBE_PALETTES[Math.abs(hash) % VIBE_PALETTES.length];
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, overflow: 'hidden', backgroundColor: palette[0] }}>
      <View style={{ position: 'absolute', bottom: '-20%', right: '-20%', width: size * 1.5, height: size * 1.5, borderRadius: size, backgroundColor: palette[1], opacity: 0.8 }} />
      <BlurView intensity={80} tint="light" style={StyleSheet.absoluteFillObject} />
    </View>
  );
};

export const PendingSparksScreen = () => {
  const navigation = useNavigation();
  const { contacts, acceptContact } = useContactsContext();
  
  const [activeTab, setActiveTab] = useState('received'); // 'received' | 'sent'
  const [selectedItem, setSelectedItem] = useState(null);

  const displayList = useMemo(() => {
    // 确保 contacts 数据存在，避免初始渲染报错
    if (!contacts) return [];
    console.log('contacts', contacts);
    return activeTab === 'received' ? (contacts.pending_received || []) : (contacts.pending_sent || []);
  }, [activeTab, contacts]);

  const handleAccept = async (uid) => {
    await acceptContact(uid);
    setSelectedItem(null);
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <SafeAreaView style={styles.headerSafeArea} edges={['top']}>
        <View style={styles.headerContainer}>
          <TouchableOpacity style={styles.iconBtn} onPress={() => navigation.goBack()}>
            <ArrowLeft size={20} color={THEME.colors.text_primary} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Pending Sparks</Text>
          <View style={styles.headerPlaceholder} />
        </View>
      </SafeAreaView>

      {/* Tab Switcher */}
      <View style={styles.tabContainer}>
        <TouchableOpacity 
          style={[styles.tabBtn, activeTab === 'received' && styles.tabBtnActive]} 
          onPress={() => setActiveTab('received')}
        >
          <Text style={[styles.tabText, activeTab === 'received' && styles.tabTextActive]}>Received</Text>
        </TouchableOpacity>
        <TouchableOpacity 
          style={[styles.tabBtn, activeTab === 'sent' && styles.tabBtnActive]} 
          onPress={() => setActiveTab('sent')}
        >
          <Text style={[styles.tabText, activeTab === 'sent' && styles.tabTextActive]}>Sent</Text>
        </TouchableOpacity>
      </View>

      {/* List */}
      <ScrollView contentContainerStyle={styles.content}>
        {displayList.length > 0 ? (
          displayList.map((item, index) => {
            const isSeek = item.source === 'seek';
            
            return (
              <Animated.View key={item.id} entering={FadeInDown.delay(index * 100)} layout={Layout.springify()}>
                <TouchableOpacity 
                  style={[styles.card, isSeek ? styles.cardSeek : styles.cardDirect]} 
                  onPress={() => setSelectedItem(item)}
                  activeOpacity={0.7}
                >
                  {/* 👑 头像材质区分 */}
                  <View style={styles.avatarBox}>
                    {isSeek ? (
                      <AuraSphere seedText={item.name} size={56} />
                    ) : (
                      item.avatar_url ? (
                        <Image source={{ uri: item.avatar_url }} style={{ width: 56, height: 56 }} />
                      ) : (
                        <View style={[styles.avatarBox, styles.avatarDirectBg]}>
                          <Text style={styles.avatarText}>{item.name.charAt(0).toUpperCase()}</Text>
                        </View>
                      )
                    )}
                  </View>
                  
                  {/* 文字区分 */}
                  <View style={styles.cardInfo}>
                    <View style={styles.nameRow}>
                      <Text style={styles.cardName}>{item.name}</Text>
                      {!isSeek && <AtSign size={12} color={THEME.colors.text_disabled} />}
                    </View>
                    <Text style={styles.cardRole} numberOfLines={1}>
                      {Array.isArray(item.role) ? item.role.join(' • ') : (item.role || 'Connection')}
                    </Text>
                  </View>

                  {/* 图标区分 */}
                  <View style={[styles.sourceBadge, isSeek ? styles.sourceBadgeSeek : styles.sourceBadgeDirect]}>
                    {isSeek ? (
                      <Sparkles size={16} color="#a18cd1" />
                    ) : (
                      <QrCode size={16} color="#78716c" />
                    )}
                  </View>
                </TouchableOpacity>
              </Animated.View>
            );
          })
        ) : (
          <View style={styles.emptyContainer}>
            <Clock size={48} color={THEME.colors.text_disabled} strokeWidth={1} />
            <Text style={styles.emptyText}>No pending sparks found in this frequency.</Text>
          </View>
        )}
      </ScrollView>

      {/* Detail Modal */}
      <Modal visible={!!selectedItem} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <TouchableOpacity style={{flex: 1}} onPress={() => setSelectedItem(null)} />
          {selectedItem && (
            <View style={styles.modalContent}>
              <View style={styles.modalHandle} />
              <View style={styles.modalHeader}>
                
                {/* Modal 内部的头像也遵循材质区分 */}
                <View style={[styles.modalAvatar, !selectedItem.avatar_url && selectedItem.source !== 'seek' && styles.avatarDirectBg]}>
                  {selectedItem.source === 'seek' ? (
                    <AuraSphere seedText={selectedItem.name} size={96} />
                  ) : (
                    selectedItem.avatar_url ? (
                      <Image source={{ uri: selectedItem.avatar_url }} style={{ width: 96, height: 96 }} />
                    ) : (
                      <Text style={styles.modalAvatarText}>{selectedItem.name.charAt(0).toUpperCase()}</Text>
                    )
                  )}
                </View>

                <Text style={styles.modalTitle}>{selectedItem.name}</Text>
                <Text style={styles.modalSubtitle}>
                   {selectedItem.source === 'seek' ? 'Soul Resonance Match' : `@${(selectedItem.handle || selectedItem.name).toLowerCase()} • Direct Link`}
                </Text>
              </View>

              <View style={styles.introBox}>
                <Text style={styles.introLabel}>
                  {selectedItem.source === 'seek' ? "Echo's Insight" : "Message"}
                </Text>
                <Text style={styles.introText}>"{selectedItem.icebreaker}"</Text>
              </View>

              {activeTab === 'received' ? (
                <TouchableOpacity 
                  style={[styles.actionBtn, selectedItem.source === 'seek' ? styles.actionBtnSeek : styles.actionBtnDirect]} 
                  onPress={() => handleAccept(selectedItem.other_uid)}
                >
                  <Zap size={20} color="#fff" />
                  <Text style={styles.actionBtnText}>
                    {selectedItem.source === 'seek' ? 'Confirm Resonance' : 'Accept Connection'}
                  </Text>
                </TouchableOpacity>
              ) : (
                <View style={[styles.actionBtn, { backgroundColor: '#f5f5f4', borderWidth: 1, borderColor: THEME.colors.border }]}>
                  <Clock size={20} color={THEME.colors.text_disabled} />
                  <Text style={[styles.actionBtnText, { color: THEME.colors.text_disabled }]}>Awaiting Reply...</Text>
                </View>
              )}

              <TouchableOpacity style={styles.closeBtn} onPress={() => setSelectedItem(null)}>
                <Text style={{color: THEME.colors.text_secondary, fontWeight: 'bold'}}>Close</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </Modal>
    </View>
  );
};