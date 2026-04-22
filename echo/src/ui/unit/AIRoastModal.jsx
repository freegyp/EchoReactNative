import React, { useEffect, useRef } from 'react';
import { 
  StyleSheet, Text, View, TouchableOpacity, Modal, Dimensions, Platform 
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { X, Sparkles, Feather } from 'lucide-react-native'; // 👈 告别 Zap 闪电，换成星星和羽毛笔
import Animated, { 
  FadeInDown, FadeOut, ZoomIn, 
  useSharedValue, useAnimatedStyle, withRepeat, withTiming, withSequence, Easing
} from 'react-native-reanimated';

// 🚀 引入截图与分享库
import { captureRef } from 'react-native-view-shot';
import * as Sharing from 'expo-sharing';

// 赛博风毛玻璃效果 -> 现在用来做深夜灯光透过窗户的模糊感
import { BlurView } from 'expo-blur';
import QRCode from 'react-native-qrcode-svg'; // 👈 引入二维码

const { width } = Dimensions.get('window');

export const AIRoastModal = ({ visible, onClose, aiRoast }) => {
  const orbScale = useSharedValue(1);
  const orbOpacity = useSharedValue(0.4);
  const textOpacity = useSharedValue(1);
  
  const posterRef = useRef(null);

  useEffect(() => {
    if (visible) {
      // 呼吸感变慢、变柔和，不再是急促的报警闪烁
      orbScale.value = withRepeat(
        withSequence(
          withTiming(1.1, { duration: 3000, easing: Easing.inOut(Easing.ease) }),
          withTiming(0.9, { duration: 3000, easing: Easing.inOut(Easing.ease) })
        ),
        -1, true
      );
      
      orbOpacity.value = withRepeat(
        withSequence(
          withTiming(0.2, { duration: 2500 }),
          withTiming(0.1, { duration: 2500 })
        ),
        -1, true
      );

      // 文字依然保留轻微的闪烁，但像是烛光摇曳，而不是系统故障
      textOpacity.value = withRepeat(
        withSequence(
          withTiming(0.7, { duration: 1500 }),
          withTiming(1, { duration: 1500 })
        ),
        -1, true
      );
    }
  }, [visible]);

  const orbStyle = useAnimatedStyle(() => ({
    transform: [{ scale: orbScale.value }],
    opacity: orbOpacity.value
  }));

  const textGlitchStyle = useAnimatedStyle(() => ({
    opacity: textOpacity.value
  }));

  const handleShare = async () => {
    try {
      const imageUri = await captureRef(posterRef, { format: 'png', quality: 1 });
      
      const isAvailable = await Sharing.isAvailableAsync();
      if (!isAvailable) {
        alert("Sharing is not available on this device");
        return;
      }

      await Sharing.shareAsync(imageUri, {
        mimeType: 'image/png',
        dialogTitle: 'A Midnight Epiphany',
      });

      onClose(); 
    } catch (error) {
      console.error("Screenshot failed: ", error);
    }
  };

  if (!visible || !aiRoast) return null;

  const { roastText, tag1, tag2 } = aiRoast;

  return (
    <Modal visible={visible} transparent animationType="fade" statusBarTranslucent>
      <View style={styles.overlay}>
        
        {/* 背景依然深邃，但不再是死黑 */}
        <BlurView intensity={70} tint="dark" style={StyleSheet.absoluteFillObject} />
        <View style={styles.darkDimmer} />

        <SafeAreaView style={styles.header}>
          <TouchableOpacity onPress={onClose} style={styles.closeBtn} activeOpacity={0.7}>
            <X size={28} color="rgba(255, 204, 153, 0.5)" />
          </TouchableOpacity>
        </SafeAreaView>

        <Animated.View 
          entering={ZoomIn.springify().damping(25).stiffness(200).delay(100)} 
          exiting={FadeOut.duration(200)}
          style={styles.modalContainer}
        >
          {/* 🚀 海报容器 (手账/日记卡片) */}
          <View ref={posterRef} collapsable={false} style={styles.posterInner}>

            {/* 👑 破冰语境：午夜洞察 */}
            <View style={styles.contextHeader}>
              <Text style={styles.contextHeaderText}>A Midnight Epiphany</Text>
            </View>

            <Animated.View style={[styles.warningHeader, textGlitchStyle]}>
              <Sparkles size={16} color="#FFCC99" strokeWidth={1.5} />
              <Text style={styles.warningText}>// Echo Insight Logged //</Text>
            </Animated.View>

            <View style={styles.cardSolid}>
              
              {/* 暖色的杏色和玫瑰金光晕 */}
              <Animated.View style={[styles.orb1, orbStyle]} />
              <Animated.View style={[styles.orb2, orbStyle]} />

              <View style={styles.contentWrapper}>
                
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>Truth Hurts</Text>
                </View>

                {/* 核心吐槽文案：换成优雅的衬线字体，像日记上的判词 */}
                <Text style={styles.roastText}>
                  "{roastText}"
                </Text>

                <View style={styles.tagsRow}>
                  <View style={styles.tagPillAlert}>
                    <Text style={styles.tagTextAlert}>{tag1}</Text>
                  </View>
                  <View style={styles.tagPillMuted}>
                    <Text style={styles.tagTextMuted}>{tag2}</Text>
                  </View>
                </View>
                
              </View>

              {/* 👑 带有二维码的复古印章区 */}
              <View style={styles.watermarkContainer}>
                 <View style={styles.watermarkTextWrapper}>
                    <Text style={styles.watermarkSubtitle}>Face your own echoes at:</Text>
                    <Text style={styles.watermarkTitle}>FOLLOWECHO.COM</Text>
                 </View>
                 
                 <View style={styles.qrWrapper}>
                    <QRCode
                      value="https://followecho.com"
                      size={44}
                      backgroundColor="#fff"
                      color="#2d2d2d"
                    />
                 </View>
              </View>

            </View>

          </View>

          {/* 🔘 动作区域 */}
          <Animated.View entering={FadeInDown.delay(300)} style={styles.actionArea}>
            <TouchableOpacity 
              activeOpacity={0.8} 
              style={styles.primaryBtn}
              onPress={handleShare} 
            >
              <Feather size={18} color="#2A1D16" />
              {/* 改为更文艺的装逼话术 */}
              <Text style={styles.primaryBtnText}>Leave this on IG Story</Text>
            </TouchableOpacity>

            <TouchableOpacity activeOpacity={0.6} onPress={onClose} style={styles.secondaryBtn}>
              <Text style={styles.secondaryBtnText}>Close Journal.</Text>
            </TouchableOpacity>
          </Animated.View>

        </Animated.View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  // 基础布局：色调回暖，用暗褐/深咖色替代纯黑
  overlay: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(20, 16, 14, 0.85)' },
  darkDimmer: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(24, 20, 18, 0.5)' },
  
  header: { position: 'absolute', top: 0, right: 0, zIndex: 100 },
  closeBtn: { padding: 24, marginTop: Platform.OS === 'ios' ? 40 : 20 },

  modalContainer: { width: '100%', alignItems: 'center', paddingHorizontal: 24, zIndex: 20 },

  // 海报底板：深褐色，带有一点点暖光边框
  posterInner: {
    width: '100%', backgroundColor: '#1C1714', alignItems: 'center', padding: 20,
    borderRadius: 36, borderWidth: 1, borderColor: 'rgba(255, 204, 153, 0.15)',
    shadowColor: '#000', shadowOffset: { width: 0, height: 15 }, shadowOpacity: 0.5, shadowRadius: 30, elevation: 15
  },

  // 顶部文案：优雅
  contextHeader: {
    backgroundColor: 'rgba(255, 204, 153, 0.08)', paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, marginBottom: 20,
    borderWidth: 1, borderColor: 'rgba(255, 204, 153, 0.2)',
  },
  contextHeaderText: { color: 'rgba(255, 204, 153, 0.9)', fontSize: 10, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 1.5 },

  warningHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 20 },
  // 字体告别 monospace (代码体)，使用优雅的衬线或圆润的无衬线
  warningText: { color: '#FFCC99', fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif', fontStyle: 'italic', fontSize: 12, fontWeight: '500', letterSpacing: 1 },

  cardSolid: {
    width: '100%', padding: 24, alignItems: 'center', backgroundColor: 'rgba(255, 255, 255, 0.03)',
    borderWidth: 1, borderColor: 'rgba(255, 255, 255, 0.05)', borderRadius: 28, overflow: 'hidden', position: 'relative',
  },
  
  // 暖色光晕 (Apricot Cream & Rose Gold)
  orb1: { position: 'absolute', top: -60, right: -60, width: 220, height: 220, borderRadius: 110, backgroundColor: '#FFCC99', zIndex: 0 },
  orb2: { position: 'absolute', bottom: -50, left: -50, width: 180, height: 180, borderRadius: 90, backgroundColor: '#E6A8A8', zIndex: 0 },

  contentWrapper: { alignItems: 'center', width: '100%', zIndex: 10 },
  badge: { backgroundColor: 'rgba(255, 204, 153, 0.15)', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20, marginBottom: 28 },
  badgeText: { color: '#FFCC99', fontSize: 10, fontWeight: 'bold', textTransform: 'uppercase', letterSpacing: 1.5 },
  
  // 吐槽文案：改为衬线体，更有判词的感觉
  roastText: { 
    fontSize: 22, color: 'rgba(255, 255, 255, 0.9)', fontWeight: '600', textAlign: 'center', 
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif', fontStyle: 'italic',
    lineHeight: 32, marginBottom: 32 
  },

  tagsRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 10, width: '100%' },
  // 标签不再是红色警告，而是温润的强调色
  tagPillAlert: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8, backgroundColor: 'rgba(255, 204, 153, 0.1)', borderWidth: 1, borderColor: 'rgba(255, 204, 153, 0.3)' },
  tagPillMuted: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8, backgroundColor: 'rgba(255, 255, 255, 0.05)', borderWidth: 1, borderColor: 'rgba(255, 255, 255, 0.1)' },
  tagTextAlert: { fontSize: 10, fontWeight: 'bold', color: '#FFCC99', textTransform: 'uppercase', letterSpacing: 1 },
  tagTextMuted: { fontSize: 10, fontWeight: 'bold', color: 'rgba(255, 255, 255, 0.6)', textTransform: 'uppercase', letterSpacing: 1 },

  // 👑 新版带二维码的底部
  watermarkContainer: {
    marginTop: 32, width: '100%', borderTopWidth: 1, borderColor: 'rgba(255, 255, 255, 0.08)', paddingTop: 20,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', zIndex: 10
  },
  watermarkTextWrapper: { flex: 1, paddingRight: 12 },
  watermarkSubtitle: { fontSize: 10, color: 'rgba(255,255,255,0.4)', fontStyle: 'italic', marginBottom: 4 },
  watermarkTitle: { fontSize: 12, color: 'rgba(255, 204, 153, 0.8)', fontWeight: 'bold', letterSpacing: 1.5 },
  qrWrapper: { padding: 4, backgroundColor: '#fff', borderRadius: 6, transform: [{ rotate: '3deg' }], shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 4 },

  actionArea: { width: '100%', maxWidth: 360, marginTop: 32, gap: 16 },
  // 按钮变为实心的暖杏色，文字为深色，形成对比
  primaryBtn: { width: '100%', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12, backgroundColor: '#FFCC99', paddingVertical: 18, borderRadius: 28, shadowColor: '#FFCC99', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.3, shadowRadius: 15, elevation: 8 },
  primaryBtnText: { color: '#2A1D16', fontSize: 13, fontWeight: 'bold', textTransform: 'uppercase', letterSpacing: 1 },
  secondaryBtn: { alignItems: 'center', paddingVertical: 10 },
  secondaryBtnText: { fontSize: 11, color: 'rgba(255, 255, 255, 0.3)', textTransform: 'uppercase', letterSpacing: 2, fontWeight: 'bold' },
});