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
  Mail, Phone, CheckCircle, MessageSquare, Link, Copy, Globe, Bookmark, Sparkles,
  Search,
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
    pendingButtonInteractive: { backgroundColor: '#fff', paddingVertical: 12, borderRadius: 12, alignItems: 'center', flexDirection: 'row', justifyContent: 'center', borderWidth: 1, borderColor: '#e7e5e4' },
    pendingTextInteractive: { color: THEME.colors.text_primary, fontSize: 12, fontWeight: 'bold', marginLeft: 8 },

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

    // --- NEW: Dossier / Candidate Modal Styles ---
    dossierCard: { width: '85%', height: '70%', backgroundColor: '#fff', borderRadius: 32, overflow: 'hidden', shadowColor: '#000', shadowOffset: { width: 0, height: 20 }, shadowOpacity: 0.3, shadowRadius: 30, elevation: 20 },
    dossierHeader: { backgroundColor: THEME.colors.bg_contrast, padding: 24, flexDirection: 'row', alignItems: 'center' },
    dossierHeaderContent: { flexDirection: 'row', alignItems: 'center', gap: 16 },
    closeButtonAbsolute: { position: 'absolute', top: 20, right: 20, zIndex: 10, padding: 4 },
    dossierAvatar: { width: 64, height: 64, borderRadius: 32, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: 'rgba(255,255,255,0.5)' },
    dossierAvatarText: { fontSize: 28, fontWeight: 'bold', color: THEME.colors.bg_contrast },
    dossierBadge: { backgroundColor: 'rgba(255,255,255,0.2)', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 12, alignSelf: 'flex-start', marginBottom: 4, borderWidth: 1, borderColor: 'rgba(255,255,255,0.3)' },
    dossierBadgeText: { color: '#fff', fontSize: 10, fontWeight: 'bold', letterSpacing: 1 },
    dossierName: { fontSize: 24, fontWeight: 'bold', color: '#fff' },
    dossierRole: { fontSize: 14, color: 'rgba(255,255,255,0.9)', fontWeight: '500' },
    dossierBody: { padding: 24 },
    notesBox: { backgroundColor: '#fff7ed', padding: 16, borderRadius: 20, borderWidth: 1, borderColor: '#ffedd5', marginBottom: 24 },
    notesLabelRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 8, gap: 6 },
    notesLabel: { fontSize: 12, fontWeight: 'bold', color: '#7c2d12', letterSpacing: 0.5 },
    notesText: { fontSize: 14, color: THEME.colors.text_primary, lineHeight: 22, fontStyle: 'italic' },

    // Action Buttons
    actionRow: { flexDirection: 'row', gap: 12, marginBottom: 24 },
    rejectButton: { flex: 1, height: 48, borderRadius: 16, borderWidth: 2, borderColor: '#f0dcd3', alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8 },
    rejectButtonText: { fontWeight: 'bold', color: '#9c8980', fontSize: 14 },
    acceptButton: { flex: 1, height: 48, borderRadius: 16, backgroundColor: THEME.colors.bg_contrast, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8, shadowColor: '#fed7aa', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.5, shadowRadius: 8, elevation: 4 },
    acceptButtonText: { fontWeight: 'bold', color: '#fff', fontSize: 14 },

    // Tracking Card
    trackingCard: { backgroundColor: '#f5f5f4', borderRadius: 20, padding: 16, marginBottom: 24, flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: '#e7e5e4' },
    trackingIconBox: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#e7e5e4', alignItems: 'center', justifyContent: 'center', marginRight: 12 },
    trackingTitle: { fontSize: 14, fontWeight: 'bold', color: THEME.colors.text_primary, marginBottom: 2 },
    trackingDesc: { fontSize: 12, color: THEME.colors.text_secondary, lineHeight: 16, flex: 1 },

    // Deep Dive
    deepDiveSection: { paddingTop: 20, borderTopWidth: 1, borderTopColor: '#f0dcd3' },
    deepDiveLabelRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 },
    deepDiveLabel: { fontSize: 14, fontWeight: 'bold', color: THEME.colors.text_primary },
    deepDiveHint: { fontSize: 12, color: THEME.colors.text_secondary, marginBottom: 12 },
    inquiryInput: { backgroundColor: '#fff', borderWidth: 2, borderColor: '#f0dcd3', borderRadius: 20, padding: 16, height: 100, textAlignVertical: 'top', fontSize: 15, color: THEME.colors.text_primary, marginBottom: 16 },
    investigateButton: { backgroundColor: THEME.colors.bg_warm, height: 48, borderRadius: 16, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8, borderWidth: 1, borderColor: '#ffedd5' },
    investigateButtonDisabled: { backgroundColor: '#f5f5f4', borderColor: '#e7e5e4' },
    investigateButtonText: { fontWeight: 'bold', color: THEME.colors.text_primary, fontSize: 14 },
    investigateButtonTextDisabled: { color: '#a8a29e' },
});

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
            {/* <TouchableOpacity style={styles.modalFooterBtnPrimary}>
              <Text style={styles.modalFooterBtnTextPrimary}>Send Message</Text>
            </TouchableOpacity> */}
          </View>

        </View>
      </View>
    </Modal>
  );
}

// --- NEW: Candidate Modal (Pending Status with Interest Check) ---
function CandidateModal({ contact, visible, onClose, onAccept, onReject, onAskAI }) {
  const [query, setQuery] = useState('');
  if (!contact) return null;

  return (
    <Modal animationType="slide" transparent={true} visible={visible} onRequestClose={onClose}>
      <View style={styles.profileModalOverlay}>
        <TouchableOpacity style={styles.profileModalBackdrop} onPress={onClose} activeOpacity={1} />
        
        <View style={styles.dossierCard}>
          {/* Header - Dossier Style */}
          <View style={styles.dossierHeader}>
            <TouchableOpacity onPress={onClose} style={styles.closeButtonAbsolute}><X size={20} color="rgba(255,255,255,0.8)" /></TouchableOpacity>
            <View style={styles.dossierHeaderContent}>
              <View style={styles.dossierAvatar}>
                <Text style={styles.dossierAvatarText}>{contact.name.substring(0,1)}</Text>
              </View>
              <View>
                <View style={styles.dossierBadge}><Text style={styles.dossierBadgeText}>CANDIDATE FILE</Text></View>
                <Text style={styles.dossierName}>{contact.name}</Text>
                <Text style={styles.dossierRole}>{contact.role}</Text>
              </View>
            </View>
          </View>

          <ScrollView contentContainerStyle={styles.dossierBody}>
            {/* Field Notes */}
            <View style={styles.notesBox}>
              <View style={styles.notesLabelRow}>
                <Bookmark size={14} color="#f97316" />
                <Text style={styles.notesLabel}>FIELD NOTES</Text>
              </View>
              <Text style={styles.notesText}>"{contact.description || "No specific notes available."}"</Text>
            </View>

            {/* Conditional Action Section */}
            {contact.status === 'sender_interested' ? (
              <View style={styles.trackingCard}>
                <View style={styles.trackingIconBox}>
                  <Sparkles size={20} color="#78716c" />
                </View>
                <View style={{flex: 1}}>
                  <Text style={styles.trackingTitle}>Interest Confirmed</Text>
                  <Text style={styles.trackingDesc}>AI Agent is actively monitoring social overlaps and interaction opportunities.</Text>
                </View>
              </View>
            ) : (
              <View style={styles.actionRow}>
                 <TouchableOpacity onPress={() => onReject(contact)} style={styles.rejectButton}>
                   <X size={18} color="#9c8980" />
                   <Text style={styles.rejectButtonText}>Reject</Text>
                 </TouchableOpacity>
                 <TouchableOpacity onPress={() => onAccept(contact)} style={styles.acceptButton}>
                   <CheckCircle size={18} color="#fff" />
                   <Text style={styles.acceptButtonText}>Accept</Text>
                 </TouchableOpacity>
              </View>
            )}

            {/* Deep Dive */}
            <View style={styles.deepDiveSection}>
              <View style={styles.deepDiveLabelRow}>
                <Search size={14} color={THEME.colors.accent} />
                <Text style={styles.deepDiveLabel}>Deep Dive Inquiry</Text>
              </View>
              <Text style={styles.deepDiveHint}>I need to know more about this person in terms of the following...</Text>
              
              <TextInput 
                style={styles.inquiryInput}
                multiline
                placeholder="e.g. Do they have a partner? What are their red flags?"
                placeholderTextColor="#d6d3d1"
                value={query}
                onChangeText={setQuery}
              />

              <TouchableOpacity 
                style={[styles.investigateButton, !query && styles.investigateButtonDisabled]}
                disabled={!query}
                onPress={() => onAskAI(contact, query)}
              >
                <Text style={[styles.investigateButtonText, !query && styles.investigateButtonTextDisabled]}>Investigate</Text>
                <Send size={14} color={query ? THEME.colors.text_primary : "#a8a29e"} />
              </TouchableOpacity>
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

export const FriendsScreen = ({ navigation }) => {
  const insets = useSafeAreaInsets();

  const { contacts } = useContactsContext();

  const [selectedContact, setSelectedContact] = useState(null);
  const [pendingCandidate, setPendingCandidate] = useState(null);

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
            
            {c.status === 'match_confirmed' ? (
              <TouchableOpacity 
                style={styles.actionButtonSecondary} 
                onPress={() => {
                  setSelectedContact(c)
                  setPendingCandidate(null);
                }}
              >
                <Link size={16} color={THEME.colors.text_primary} style={{marginRight: 8}} />
                <Text style={styles.actionButtonTextSecondary}>View Links</Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity 
                style={styles.pendingButtonInteractive}
                onPress={() => {
                  setPendingCandidate(c)
                  setSelectedContact(null);
                }}
              >
                <Search size={14} color="#a8a29e" />
                <Text style={styles.pendingTextInteractive}>Investigate...</Text>
              </TouchableOpacity>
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

      {/* Candidate Modal */}
      <CandidateModal
        contact={pendingCandidate}
        visible={!!pendingCandidate}
        onClose={() => setPendingCandidate(null)}
        onAccept={(contact) => {
          navigation.navigate('ChatDetail', { session:null, stackedMessage: `Please proceed with the introduction to ${contact.name}.` });
          setPendingCandidate(null);
        }}
        onReject={(contact) => {
          navigation.navigate('ChatDetail', { session:null, stackedMessage: `I'm not interested in ${contact.name}.` });
          setPendingCandidate(null);
        }}
        onAskAI={(contact, query) => {
          navigation.navigate('ChatDetail', { session:null, stackedMessage: `I need to know more about ${contact.name} in terms of the following: ${query}.` });
          setPendingCandidate(null);
        }}
      />
    </View>
  );
};