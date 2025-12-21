import React, { useState, useEffect, useRef } from 'react';
import { 
  StyleSheet, View, Text, TouchableOpacity, TextInput, ScrollView, 
  SafeAreaView, StatusBar, Platform, KeyboardAvoidingView, Modal, FlatList, Dimensions
} from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { 
  MessageCircle, Heart, UserCircle, Plus, Send, ArrowLeft, ArrowRight,
  MoreHorizontal, Lock, ChevronRight, Camera, Coffee, Sun, Calendar, X, Check,
  Mail, Phone, CheckCircle, MessageSquare, Link, Copy, Globe
} from 'lucide-react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';

import { useContactsContext } from '@/wrappers/ContactsContext';
import { THEME } from '@/constants';

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: THEME.colors.bg_paper,
    },
    scrollContent: {
        padding: 24,
        paddingBottom: 100,
    },

    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-end',
        paddingHorizontal: 24,
        paddingBottom: 24,
        paddingTop: 12,
    },
    headerTitle: {
        fontSize: 30,
        fontWeight: 'bold',
        color: THEME.colors.text_primary,
    },
    headerSubtitleRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 4,
    },
    headerSubtitle: {
        fontSize: 13,
        color: THEME.colors.text_secondary,
        fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    },
    addButton: {
        width: 48,
        height: 48,
        borderRadius: 16,
        backgroundColor: THEME.colors.bg_contrast,
        alignItems: 'center',
        justifyContent: 'center',
        shadowColor: '#fed7aa',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.5,
        shadowRadius: 8,
        elevation: 4,
    },

    contactCard: {
        backgroundColor: '#fff',
        borderRadius: 24,
        padding: 20,
        marginBottom: 16,
        borderWidth: 1,
        borderColor: THEME.colors.border,
    },
    contactHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 16,
    },
    contactInfo: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    avatarLarge: {
        width: 56,
        height: 56,
        borderRadius: 28,
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 16,
    },
    avatarText: {
        fontSize: 20,
        fontWeight: 'bold',
    },
    contactName: {
        fontSize: 18,
        fontWeight: 'bold',
        color: THEME.colors.text_primary,
    },
    contactRole: {
        fontSize: 12,
        color: THEME.colors.text_secondary,
        marginTop: 2,
    },
    actionButton: {
        backgroundColor: THEME.colors.bg_contrast,
        paddingVertical: 12,
        borderRadius: 12,
        alignItems: 'center',
    },
    actionButtonText: {
        color: '#fff',
        fontWeight: 'bold',
        fontSize: 14,
    },
    actionButtonSecondary: { backgroundColor: THEME.colors.bg_warm, paddingVertical: 12, borderRadius: 12, alignItems: 'center', flexDirection: 'row', justifyContent: 'center', borderWidth: 1, borderColor: '#ffedd5' },
    actionButtonTextSecondary: { color: THEME.colors.text_primary, fontWeight: 'bold', fontSize: 14 },
    pendingButton: {
        backgroundColor: '#f5f5f4',
        paddingVertical: 12,
        borderRadius: 12,
        alignItems: 'center',
        flexDirection: 'row',
        justifyContent: 'center',
        borderWidth: 1,
        borderColor: '#e7e5e4',
    },
    pendingText: {
        color: '#a8a29e',
        fontSize: 12,
        fontWeight: 'bold',
        marginLeft: 8,
    },

    // --- Profile Modal Styles (NEW) ---
    profileModalOverlay: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.5)' },
    profileModalBackdrop: { position: 'absolute', top: 0, bottom: 0, left: 0, right: 0 },
    profileModalCard: { width: '85%', backgroundColor: '#fff', borderRadius: 32, padding: 24, paddingBottom: 32, alignItems: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.2, shadowRadius: 20, elevation: 10 },
    dragHandle: { width: 40, height: 6, borderRadius: 3, backgroundColor: '#f0f0f0', marginBottom: 24 },
    profileModalHeader: { alignItems: 'center', marginBottom: 24 },
    avatarHuge: { width: 96, height: 96, borderRadius: 48, alignItems: 'center', justifyContent: 'center', marginBottom: 16, borderWidth: 8, borderColor: '#fafafa' },
    avatarTextHuge: { fontSize: 36, fontWeight: 'bold' },
    profileNameLarge: { fontSize: 24, fontWeight: 'bold', color: THEME.colors.text_primary, marginBottom: 4 },
    profileRoleLarge: { fontSize: 14, color: THEME.colors.text_secondary, fontWeight: '500' },
    linksContainer: { width: '100%', marginBottom: 24 },
    linksHeaderLabel: { fontSize: 10, fontWeight: 'bold', color: THEME.colors.text_secondary, letterSpacing: 1, marginBottom: 12, marginLeft: 4 },
    linkButtonLarge: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', padding: 16, borderRadius: 20, marginBottom: 12, borderWidth: 1, borderColor: THEME.colors.border },
    linkIconLarge: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', marginRight: 16 },
    linkInfoLarge: { flex: 1 },
    linkPlatformLarge: { fontSize: 16, fontWeight: 'bold', color: THEME.colors.text_primary },
    linkHandleLarge: { fontSize: 12, color: THEME.colors.text_secondary },
    emptyLinksBox: { padding: 20, borderWidth: 1, borderStyle: 'dashed', borderColor: '#e7e5e4', borderRadius: 16, alignItems: 'center', backgroundColor: '#fafaf9' },
    emptyLinksText: { color: '#a8a29e', fontSize: 14 },
    modalFooterRow: { flexDirection: 'row', width: '100%', gap: 12 },
    modalFooterBtnOutline: { flex: 1, paddingVertical: 14, borderRadius: 16, borderWidth: 1, borderColor: '#e7e5e4', alignItems: 'center' },
    modalFooterBtnPrimary: { flex: 1, paddingVertical: 14, borderRadius: 16, backgroundColor: THEME.colors.bg_contrast, alignItems: 'center', shadowColor: '#fed7aa', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.5, shadowRadius: 8, elevation: 4 },
    modalFooterBtnTextSecondary: { fontWeight: 'bold', color: '#78716c' },
    modalFooterBtnTextPrimary: { fontWeight: 'bold', color: '#fff' },
});

// const MOCK_CONTACTS = [
//   { 
//     id: 1, 
//     name: "Candidate_E ✨", 
//     role: "Biology · Research", 
//     status: "connected", 
//     color: "#10b981", 
//     bg: "#ecfdf5",
//     links: [
//       { id: 'l1', platform: "WhatsApp", handle: "+1 (757) 555-0199", iconId: 'whatsapp' },
//       { id: 'l2', platform: "Instagram", handle: "@cand_e_sci", iconId: 'instagram' },
//       { id: 'l3', platform: "Email", handle: "e.research@uni.edu", iconId: 'email' }
//     ]
//   },
//   { 
//     id: 2, 
//     name: "Aaron (Roomie)", 
//     role: "Law · Year 2", 
//     status: "connected", 
//     color: "#3b82f6", 
//     bg: "#eff6ff",
//     links: [
//       { id: 'l1', platform: "WeChat", handle: "wxid_law_logic", iconId: 'wechat' },
//       { id: 'l2', platform: "Phone", handle: "+1 (555) 000-1234", iconId: 'phone' }
//     ]
//   }
// ];

const getPlatformIcon = (id) => {
  switch(id) {
    case 'whatsapp': return { icon: MessageCircle, color: THEME.colors.whatsapp, bg: THEME.colors.whatsapp_bg };
    case 'wechat': return { icon: MessageSquare, color: THEME.colors.wechat, bg: THEME.colors.wechat_bg };
    case 'instagram': return { icon: Camera, color: THEME.colors.instagram, bg: THEME.colors.instagram_bg };
    case 'phone': return { icon: Phone, color: THEME.colors.phone, bg: THEME.colors.phone_bg };
    case 'email': return { icon: Mail, color: THEME.colors.email, bg: THEME.colors.email_bg };
    default: return { icon: Globe, color: THEME.colors.text_primary, bg: THEME.colors.bg_warm };
  }
};

function ContactProfileModal({ contact, visible, onClose }) {
  if (!contact) return null;

  return (
    <Modal
      animationType="fade"
      transparent={true}
      visible={visible}
      onRequestClose={onClose}
    >
      <View style={styles.profileModalOverlay}>
        <TouchableOpacity style={styles.profileModalBackdrop} onPress={onClose} activeOpacity={1} />
        
        <View style={styles.profileModalCard}>
          {/* Handle bar for visual cue */}
          <View style={styles.dragHandle} />

          {/* Header */}
          <View style={styles.profileModalHeader}>
            <View style={[styles.avatarHuge, { backgroundColor: contact.bg }]}>
              <Text style={[styles.avatarTextHuge, { color: contact.color }]}>{contact.name.substring(0,1)}</Text>
            </View>
            <Text style={styles.profileNameLarge}>{contact.name}</Text>
            <Text style={styles.profileRoleLarge}>{contact.role}</Text>
          </View>

          {/* Links List */}
          <View style={styles.linksContainer}>
            <Text style={styles.linksHeaderLabel}>CONNECT VIA</Text>
            
            {contact.links && contact.links.length > 0 ? (
              contact.links.map((link) => {
                const { icon: Icon, color, bg } = getPlatformIcon(link.iconId);
                return (
                  <TouchableOpacity key={link.id} style={styles.linkButtonLarge} activeOpacity={0.7}>
                    <View style={[styles.linkIconLarge, { backgroundColor: bg }]}>
                      <Icon size={24} color={color} />
                    </View>
                    <View style={styles.linkInfoLarge}>
                      <Text style={styles.linkPlatformLarge}>{link.platform}</Text>
                      <Text style={styles.linkHandleLarge}>{link.handle}</Text>
                    </View>
                    <Copy size={20} color={THEME.colors.text_secondary} />
                  </TouchableOpacity>
                );
              })
            ) : (
              <View style={styles.emptyLinksBox}>
                <Text style={styles.emptyLinksText}>No public links shared yet.</Text>
              </View>
            )}
          </View>

          {/* Footer Actions */}
          <View style={styles.modalFooterRow}>
            <TouchableOpacity style={styles.modalFooterBtnOutline} onPress={onClose}>
              <Text style={styles.modalFooterBtnTextSecondary}>Close</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.modalFooterBtnPrimary}>
              <Text style={styles.modalFooterBtnTextPrimary}>Send Message</Text>
            </TouchableOpacity>
          </View>

        </View>
      </View>
    </Modal>
  );
}

export const FriendsScreen = () => {
  const insets = useSafeAreaInsets();

  const { contacts } = useContactsContext();

  const [selectedContact, setSelectedContact] = useState(null);

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Friends</Text>
        <View style={styles.headerSubtitleRow}>
          <Coffee size={14} color="#a8a29e" />
          <Text style={styles.headerSubtitle}> {contacts.length} Connections</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {contacts.map((c) => (
          <View key={c.id} style={styles.contactCard}>
            <View style={styles.contactHeader}>
              <View style={styles.contactInfo}>
                <View style={[styles.avatarLarge, { backgroundColor: c.bg }]}>
                  <Text style={[styles.avatarText, { color: c.color }]}>{c.name.substring(0,1)}</Text>
                </View>
                <View>
                  <Text style={styles.contactName}>{c.name}</Text>
                  <Text style={styles.contactRole}>{c.role}</Text>
                </View>
              </View>
            </View>
            
            {c.status === 'connected' ? (
              <TouchableOpacity 
                style={styles.actionButtonSecondary} 
                onPress={() => setSelectedContact(c)}
              >
                <Link size={16} color={THEME.colors.text_primary} style={{marginRight: 8}} />
                <Text style={styles.actionButtonTextSecondary}>View Links</Text>
              </TouchableOpacity>
            ) : (
              <View style={styles.pendingButton}>
                <Lock size={14} color="#a8a29e" />
                <Text style={styles.pendingText}>Pending...</Text>
              </View>
            )}
          </View>
        ))}
      </ScrollView>

      {/* Modal Overlay */}
      <ContactProfileModal 
        contact={selectedContact} 
        visible={!!selectedContact} 
        onClose={() => setSelectedContact(null)} 
      />
    </View>
  );
};