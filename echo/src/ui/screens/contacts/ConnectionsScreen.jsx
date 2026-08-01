import React, { useState, useMemo } from 'react';
import { 
  StyleSheet, Text, View, ScrollView, TouchableOpacity, 
  Modal, Image, Platform 
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { 
  Clock, Plus, QrCode, Search, Sparkles, ChevronRight, Activity
} from 'lucide-react-native';
import { BlurView } from 'expo-blur';

import { useNavigation } from '@react-navigation/native';
import { useContactsContext } from '@/wrappers/ContactsContext';
import { THEME } from '@/constants';

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: THEME.colors.bg_paper },
  
  headerSafeArea: { backgroundColor: 'rgba(255,255,255,0.9)', borderBottomWidth: 1, borderBottomColor: THEME.colors.border },
  headerContainer: { height: 64, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 24 },
  headerTitle: { fontSize: 20, fontWeight: 'bold', color: THEME.colors.text_primary },
  iconBtn: { padding: 8, borderRadius: 20, backgroundColor: THEME.colors.bg_card, borderWidth: 1, borderColor: THEME.colors.border },

  screenContainer: { flex: 1 },
  screenContent: { padding: 24, paddingBottom: 100 }, 
  
  pendingEntryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 8,
    elevation: 2,
  },
  redDotBadge: { backgroundColor: '#ef4444', minWidth: 20, height: 20, borderRadius: 10, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 },
  
  // --- 新版 Matched 卡片样式 ---
  sectionTitle: { fontSize: 12, fontWeight: 'bold', color: THEME.colors.text_disabled, textTransform: 'uppercase', letterSpacing: 1.5, marginBottom: 12 },
  
  connectionCard: { 
    backgroundColor: '#fff', 
    borderWidth: 1, 
    borderColor: THEME.colors.border, 
    borderRadius: 24, 
    padding: 16, 
    marginBottom: 12, 
    flexDirection: 'row', 
    alignItems: 'center',
    gap: 16,
    shadowColor: '#000', 
    shadowOffset: { width: 0, height: 4 }, 
    shadowOpacity: 0.02, 
    shadowRadius: 8, 
    elevation: 1 
  },
  avatarContainer: { position: 'relative' },
  avatarBox: { width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  avatarText: { fontSize: 28, fontWeight: 'bold', color: '#78716c' },
  
  // 👑 新增：联系人未读小红点样式
  unreadDot: {
    position: 'absolute',
    top: 0,
    right: 0,
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: '#ef4444',
    borderWidth: 2,
    borderColor: '#fff',
    zIndex: 10,
  },

  cardInfo: { flex: 1 },
  cardTitle: { fontSize: 18, fontWeight: 'bold', color: THEME.colors.text_primary, marginBottom: 4 },
  cardRoleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  cardRole: { fontSize: 12, fontWeight: '600', color: THEME.colors.text_secondary },
  
  navIconBox: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#f8fafc', alignItems: 'center', justifyContent: 'center' },

  // --- Add Menu Modal 样式 ---
  modalHandle: { width: 48, height: 6, backgroundColor: '#e7e5e4', borderRadius: 3, alignSelf: 'center', marginBottom: 24 },
  linkItemBtn: { flexDirection: 'row', alignItems: 'center', padding: 16, borderRadius: 24, borderWidth: 1, borderColor: THEME.colors.border, backgroundColor: '#fff', marginBottom: 12 },
  linkPlatformIcon: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', marginRight: 16 },
  linkPlatformText: { fontSize: 16, fontWeight: 'bold', color: THEME.colors.text_primary },
  linkHandleText: { fontSize: 12, color: THEME.colors.text_secondary },
});

// AuraSphere 组件保持不变
const VIBE_PALETTES = [['#ff9a9e', '#fecfef'], ['#a18cd1', '#fbc2eb'], ['#84fab0', '#8fd3f4'], ['#fccb90', '#d57eeb'], ['#e0c3fc', '#8ec5fc'], ['#4facfe', '#00f2fe'], ['#fa709a', '#fee140']];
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


export const ConnectionsScreen = () => {
  const navigation = useNavigation();
  const { contacts, unreadContactsMap } = useContactsContext(); // 👑 引入 unreadContactsMap
  const [isAddMenuVisible, setIsAddMenuVisible] = useState(false);

  // 👑 数据组装逻辑
  const matchedConnections = useMemo(() => {
    const realMatched = contacts?.matched || [];
    
    const listToRender = realMatched; 

    return listToRender.map(c => ({
      ...c,
      roleDisplay: Array.isArray(c.role) ? c.role.join(' • ') : (c.role || 'Connection')
    }));
  }, [contacts]);

  const pendingCount = contacts?.pending_received?.length || 0;

  return (
    <View style={styles.container}>
      
      <SafeAreaView style={styles.headerSafeArea} edges={['top']}>
        <View style={styles.headerContainer}>
          <Text style={styles.headerTitle}>Connections</Text>
          <TouchableOpacity style={styles.iconBtn} activeOpacity={0.7} onPress={() => setIsAddMenuVisible(true)}>
            <Plus size={20} color={THEME.colors.text_primary} />
          </TouchableOpacity>
        </View>
      </SafeAreaView>

      <ScrollView style={styles.screenContainer} contentContainerStyle={styles.screenContent}>

        <TouchableOpacity style={styles.pendingEntryBtn} onPress={() => navigation.navigate('PendingSparks')} activeOpacity={0.8}>
          <View style={{flexDirection: 'row', alignItems: 'center', gap: 10}}>
            <Clock size={18} color={THEME.colors.accent} />
            <Text style={{fontWeight: 'bold'}}>Pending Requests</Text>
          </View>
          {pendingCount > 0 && (
            <View style={styles.redDotBadge}>
              <Text style={{color: '#fff', fontSize: 10}}>{pendingCount}</Text>
            </View>
          )}
        </TouchableOpacity>

        {/* 👑 Matched 列表渲染 */}
        <Text style={styles.sectionTitle}>Active Links ({matchedConnections.length})</Text>
        
        {matchedConnections.map((c) => {
          // 👑 极速查询当前联系人是否有未读新动态
          const hasUnread = unreadContactsMap?.[c.id];

          return (
            <TouchableOpacity 
              key={c.id} 
              style={styles.connectionCard} 
              activeOpacity={0.7}
              onPress={() => navigation.navigate('MatchedProfileScreen', { user: c })}
            >
              <View style={styles.avatarContainer}>
                <View style={[styles.avatarBox, !c.avatar_url && c.source !== 'seek' && { backgroundColor: '#e7e5e4' }]}>
                  {c.source === 'seek' ? (
                    <AuraSphere seedText={c.name} size={64} />
                  ) : c.avatar_url ? (
                    <Image source={{ uri: c.avatar_url }} style={{ width: 64, height: 64 }} />
                  ) : (
                    <Text style={styles.avatarText}>{c.name.substring(0, 1).toUpperCase()}</Text>
                  )}
                </View>
                
                {/* 👑 渲染右上角的小红点 */}
                {hasUnread && <View style={styles.unreadDot} />}
              </View>

              <View style={styles.cardInfo}>
                <Text style={styles.cardTitle}>{c.name}</Text>
                <View style={styles.cardRoleRow}>
                  <Activity size={12} color={THEME.colors.accent} />
                  <Text style={styles.cardRole} numberOfLines={1}>{c.roleDisplay}</Text>
                </View>
              </View>

              <View style={styles.navIconBox}>
                <ChevronRight size={18} color={THEME.colors.text_disabled} />
              </View>
            </TouchableOpacity>
          );
        })}

      </ScrollView>

      {/* 底部添加菜单 Modal 保持不变 */}
      <Modal visible={isAddMenuVisible} transparent animationType="fade" onRequestClose={() => setIsAddMenuVisible(false)}>
        <TouchableOpacity style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' }} activeOpacity={1} onPress={() => setIsAddMenuVisible(false)}>
          <View style={{ backgroundColor: '#fff', borderTopLeftRadius: 32, borderTopRightRadius: 32, padding: 24, paddingBottom: 40 }}>
            <View style={styles.modalHandle} />
            <Text style={{ fontSize: 20, fontWeight: 'bold', marginBottom: 24, textAlign: 'center' }}>Expand Your Circle</Text>

            <TouchableOpacity style={styles.linkItemBtn} onPress={() => { setIsAddMenuVisible(false); navigation.navigate('ScanEchoCode'); }}>
              <View style={[styles.linkPlatformIcon, { backgroundColor: '#eff6ff' }]}><QrCode size={22} color="#3b82f6" /></View>
              <View style={{flex: 1}}><Text style={styles.linkPlatformText}>Scan Echo Code</Text><Text style={styles.linkHandleText}>Add someone face-to-face</Text></View>
            </TouchableOpacity>

            <TouchableOpacity style={styles.linkItemBtn} onPress={() => { setIsAddMenuVisible(false); navigation.navigate('SearchHandleScreen'); }}>
              <View style={[styles.linkPlatformIcon, { backgroundColor: '#f3f4f6' }]}><Search size={22} color="#4b5563" /></View>
              <View style={{flex: 1}}><Text style={styles.linkPlatformText}>Search Handle</Text><Text style={styles.linkHandleText}>Find by exact Echo ID</Text></View>
            </TouchableOpacity>

            {/* <TouchableOpacity style={[styles.linkItemBtn, { borderColor: '#fbc2eb', backgroundColor: '#fff0f5' }]} onPress={() => { setIsAddMenuVisible(false); navigation.navigate('SeekScreen'); }}>
              <View style={[styles.linkPlatformIcon, { backgroundColor: '#fbc2eb' }]}><Sparkles size={22} color="#a18cd1" /></View>
              <View style={{flex: 1}}><Text style={styles.linkPlatformText}>AI Soul Seek</Text><Text style={styles.linkHandleText}>Let Echo find your resonance</Text></View>
            </TouchableOpacity> */}
          </View>
        </TouchableOpacity>
      </Modal>

    </View>
  );
};