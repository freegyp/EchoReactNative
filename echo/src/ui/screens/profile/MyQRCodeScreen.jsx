import React, { useRef } from 'react';
import { 
  StyleSheet, Text, View, TouchableOpacity, Image, Share
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft, Share as ShareIcon, ScanLine } from 'lucide-react-native';
import QRCode from 'react-native-qrcode-svg';
import { captureRef } from 'react-native-view-shot';
import * as Sharing from 'expo-sharing';
import { useNavigation } from '@react-navigation/native';

import { useRegInfoContext } from '@/wrappers/RegInfoContext';
import { THEME } from '@/constants';

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: THEME.colors.bg_paper },
  header: { height: 64, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 24 },
  iconBtn: { padding: 8, borderRadius: 20 },
  
  cardWrapper: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  card: { width: '100%', maxWidth: 320, backgroundColor: '#fff', borderRadius: 32, padding: 32, alignItems: 'center', shadowColor: THEME.colors.accent, shadowOffset: { width: 0, height: 12 }, shadowOpacity: 0.1, shadowRadius: 24, elevation: 10, borderWidth: 1, borderColor: '#fff7ed' },
  
  avatar: { width: 80, height: 80, borderRadius: 40, backgroundColor: THEME.colors.accent_bg, alignItems: 'center', justifyContent: 'center', marginBottom: 16, borderWidth: 4, borderColor: '#fff7ed' },
  avatarImage: { width: '100%', height: '100%', borderRadius: 40 },
  avatarText: { fontSize: 32, fontWeight: '900', color: '#fff' },
  
  name: { fontSize: 24, fontWeight: 'bold', color: THEME.colors.text_primary, marginBottom: 4 },
  handle: { fontSize: 14, color: THEME.colors.text_secondary, marginBottom: 32 },
  
  qrContainer: { padding: 16, backgroundColor: '#fff', borderRadius: 24, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.05, shadowRadius: 8, elevation: 2 },
  
  instructionText: { marginTop: 32, fontSize: 13, color: THEME.colors.text_secondary, textAlign: 'center', lineHeight: 20 },
  nfcHighlight: { color: THEME.colors.accent, fontWeight: 'bold' },

  shareBtn: { width: '100%', maxWidth: 320, height: 56, borderRadius: 28, backgroundColor: THEME.colors.bg_contrast, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, alignSelf: 'center', marginBottom: 40 },
  shareBtnText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
});

export const MyQRCodeScreen = () => {
  const navigation = useNavigation();
  const { profile } = useRegInfoContext();
  const cardRef = useRef(null);

  const echoUrl = `https://followecho.com/inapp/profiles/@${profile?.handle ?? "na"}`;

  const handleShare = async () => {
    try {
      const uri = await captureRef(cardRef, { format: 'png', quality: 1 });
      const isAvailable = await Sharing.isAvailableAsync();
      if (isAvailable) {
        await Sharing.shareAsync(uri, { dialogTitle: 'Share my Echo Profile' });
      }
    } catch (error) {
      console.error("Error sharing QR code:", error);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.iconBtn}>
          <ArrowLeft size={24} color={THEME.colors.text_primary} />
        </TouchableOpacity>
      </View>

      <View style={styles.cardWrapper}>
        <View style={styles.card} ref={cardRef} collapsable={false}>
          <View style={styles.avatar}>
            {profile?.avatar_url ? (
              <Image source={{ uri: profile.avatar_url }} style={styles.avatarImage} />
            ) : (
              <Text style={styles.avatarText}>{profile?.nickname ? profile.nickname.charAt(0).toUpperCase() : 'Y'}</Text>
            )}
          </View>
          <Text style={styles.name}>{profile?.nickname || 'Echo User'}</Text>
          {profile?.handle && <Text style={styles.handle}>@{profile.handle}</Text>}

          <View style={styles.qrContainer}>
            <QRCode 
              value={echoUrl} 
              size={180} 
              backgroundColor="#fff" 
              color={THEME.colors.text_primary} 
            />
          </View>

          {/* 👑 核心替换：抛弃“揭露身份”的压迫感，换成带有诱惑性的私密邀请 */}
          <Text style={styles.instructionText}>
            Scan to enter my radar and drop a blind signal. No tracks left behind.
          </Text>
        </View>
      </View>

      <TouchableOpacity style={styles.shareBtn} activeOpacity={0.8} onPress={handleShare}>
        <ShareIcon size={20} color="#fff" />
        <Text style={styles.shareBtnText}>Share Profile Card</Text>
      </TouchableOpacity>
    </SafeAreaView>
  );
};