import React, { useEffect, useCallback, useRef } from 'react';
import { 
  StyleSheet, Text, View, TouchableOpacity, Modal, Dimensions, Platform 
} from 'react-native';
import { BlurView } from 'expo-blur';
import { X, Quote, Feather } from 'lucide-react-native'; // 👈 图标换成引言和羽毛笔
import Animated, { 
  FadeIn, ZoomIn, 
  useSharedValue, useAnimatedStyle, withRepeat, withTiming, withSequence, Easing
} from 'react-native-reanimated';

// 🚀 引入截图与分享库
import { captureRef } from 'react-native-view-shot';
import * as Sharing from 'expo-sharing';
import QRCode from 'react-native-qrcode-svg'; // 👈 引入二维码

const { width } = Dimensions.get('window');

export const DailySnapshotModal = ({ visible, onClose, markDailySnapshot, dailySnapshot }) => {
  const orb1Scale = useSharedValue(1);
  const orb2Scale = useSharedValue(1);
  const pulseOpacity = useSharedValue(0.4);
  
  // 👑 用于绑定截图区域的 Ref
  const posterRef = useRef(null);

  useEffect(() => {
    if (visible) {
      orb1Scale.value = withRepeat(
        withSequence(
          withTiming(1.15, { duration: 5000, easing: Easing.inOut(Easing.ease) }),
          withTiming(0.95, { duration: 5000, easing: Easing.inOut(Easing.ease) })
        ),
        -1, true
      );
      orb2Scale.value = withRepeat(
        withSequence(
          withTiming(1.2, { duration: 6000, easing: Easing.inOut(Easing.ease) }),
          withTiming(1, { duration: 6000, easing: Easing.inOut(Easing.ease) })
        ),
        -1, true
      );
      // 让光斑有一种缓慢的烛光摇曳感
      pulseOpacity.value = withRepeat(
        withSequence(
          withTiming(1, { duration: 1500 }),
          withTiming(0.3, { duration: 1500 })
        ),
        -1, true
      );
    }
  }, [visible]);

  const orb1Style = useAnimatedStyle(() => ({ transform: [{ scale: orb1Scale.value }] }));
  const orb2Style = useAnimatedStyle(() => ({ transform: [{ scale: orb2Scale.value }] }));
  const pulseStyle = useAnimatedStyle(() => ({ opacity: pulseOpacity.value }));


  const handleDismiss = useCallback(() => {
    if (markDailySnapshot) markDailySnapshot({ is_viewed: true });
    onClose();
  }, [markDailySnapshot, onClose]);

  // 🚀 核心动作：截图并调起系统分享
  const handleShare = useCallback(async () => {
    try {
      const imageUri = await captureRef(posterRef, { format: 'png', quality: 1 });
      
      const isAvailable = await Sharing.isAvailableAsync();
      if (!isAvailable) {
        alert("Sharing is not available on this device");
        return;
      }

      await Sharing.shareAsync(imageUri, {
        mimeType: 'image/png',
        dialogTitle: 'A Note from Today', // 更加私人化的分享标题
      });

      if (markDailySnapshot) {
         markDailySnapshot({ is_viewed: true, shared_to_ig: true });
      }
      
      onClose(); 
    } catch (error) {
      console.error("Screenshot failed: ", error);
    }
  }, [markDailySnapshot, onClose]);

  if (!visible || !dailySnapshot || !dailySnapshot.barnum_text) return null;

  return (
    <Modal visible={visible} transparent animationType="fade" statusBarTranslucent>
      <View style={styles.overlay}>
        
        {/* 背景依然深邃，但不再是死黑 */}
        <BlurView intensity={70} tint="dark" style={StyleSheet.absoluteFillObject} />
        <View style={styles.darkDimmer} />

        <View style={styles.header}>
          <View style={styles.headerSpacer} />
          <TouchableOpacity onPress={handleDismiss} style={styles.closeBtn} activeOpacity={0.7}>
            <X size={28} color="rgba(255, 204, 153, 0.4)" />
          </TouchableOpacity>
        </View>

        {/* 🚀 海报级容器 */}
        <Animated.View 
          entering={ZoomIn.springify().damping(25).stiffness(200).delay(100)} 
          style={styles.posterContainer}
        >
          <View ref={posterRef} collapsable={false} style={styles.posterInner}>
            
            {/* 👑 诗意的语境：今日随笔 */}
            <View style={styles.contextHeader}>
              <Text style={styles.contextHeaderText}>A Note from Today</Text>
            </View>

            <View style={styles.statusIndicator}>
              <Animated.View style={[styles.statusDot, pulseStyle]} />
              <Text style={styles.statusText}>Today's Echo</Text>
            </View>

            {/* 发光球体：杏色和柔和玫瑰金 */}
            <Animated.View style={[styles.orb1, orb1Style]} />
            <Animated.View style={[styles.orb2, orb2Style]} />

            {/* 坚固的卡片层 */}
            <View style={styles.cardSolid}>
              
              <View style={styles.iconWrapper}>
                <Quote size={24} color="rgba(255, 204, 153, 0.9)" strokeWidth={1.5} />
              </View>

              {/* 核心文案：优雅的衬线字体 */}
              <Text style={styles.barnumText}>
                "{dailySnapshot.barnum_text}"
              </Text>

              <View style={styles.tagsContainer}>
                {dailySnapshot.abstract_tags && dailySnapshot.abstract_tags.map((tag, index) => (
                  <View key={`tag-${index}`} style={styles.tagPill}>
                    <Text style={styles.tagText}>{tag}</Text>
                  </View>
                ))}
              </View>

              {/* 👑 带有二维码的复古印章区 */}
              <View style={styles.watermarkContainer}>
                 <View style={styles.watermarkTextWrapper}>
                    <Text style={styles.watermarkSubtitle}>Discover your own resonance.</Text>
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
        </Animated.View>

        {/* 🔘 按钮区域：被移到海报外部 */}
        <Animated.View entering={FadeIn.delay(300)} style={styles.actionArea}>
          <TouchableOpacity activeOpacity={0.8} style={styles.primaryBtn} onPress={handleShare}>
            <Feather size={18} color="#2A1D16" />
            <Text style={styles.primaryBtnText}>Leave this page in IG Story</Text>
          </TouchableOpacity>

          <TouchableOpacity activeOpacity={0.6} onPress={handleDismiss} style={styles.secondaryBtn}>
            <Text style={styles.secondaryBtnText}>Close Journal</Text>
          </TouchableOpacity>
        </Animated.View>

      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  // 基础布局：深咖啡/深褐色调
  overlay: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(20, 16, 14, 0.85)' },
  darkDimmer: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(24, 20, 18, 0.5)' },
  header: { position: 'absolute', top: Platform.OS === 'ios' ? 50 : 30, left: 0, right: 0, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 24, zIndex: 20 },
  headerSpacer: { width: 40 },
  closeBtn: { width: 40, height: 40, alignItems: 'flex-end', justifyContent: 'center' },
  
  // 海报级容器：带有更柔和的阴影
  posterContainer: {
    width: width * 0.85, maxWidth: 360, borderRadius: 36,
    shadowColor: '#000', shadowOffset: { width: 0, height: 20 }, shadowOpacity: 0.6, shadowRadius: 40, elevation: 15,
    overflow: 'hidden',
  },
  posterInner: {
    width: '100%', backgroundColor: '#1C1714', alignItems: 'center', position: 'relative', padding: 20,
    borderWidth: 1, borderColor: 'rgba(255, 204, 153, 0.15)',
  },

  // 顶部文案：优雅
  contextHeader: {
    backgroundColor: 'rgba(255, 204, 153, 0.08)', paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, marginBottom: 16,
    borderWidth: 1, borderColor: 'rgba(255, 204, 153, 0.2)', zIndex: 10,
  },
  contextHeaderText: { color: 'rgba(255, 204, 153, 0.9)', fontSize: 10, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 1.5 },

  statusIndicator: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 24, zIndex: 10 },
  statusDot: { width: 5, height: 5, borderRadius: 2.5, backgroundColor: '#FFCC99', shadowColor: '#FFCC99', shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0.8, shadowRadius: 6, elevation: 3 },
  statusText: { fontSize: 10, fontWeight: '600', color: '#FFCC99', textTransform: 'uppercase', letterSpacing: 2 },

  // 坚固版卡片
  cardSolid: {
    width: '100%', padding: 24, alignItems: 'center', backgroundColor: 'rgba(255, 255, 255, 0.03)',
    borderWidth: 1, borderColor: 'rgba(255, 255, 255, 0.05)', borderRadius: 28, zIndex: 10,
  },

  // 暖色光晕
  orb1: { position: 'absolute', top: 40, right: -40, width: 250, height: 250, borderRadius: 125, backgroundColor: '#FFCC99', opacity: 0.15, zIndex: 1 },
  orb2: { position: 'absolute', bottom: -20, left: -40, width: 200, height: 200, borderRadius: 100, backgroundColor: '#E6A8A8', opacity: 0.12, zIndex: 1 },

  iconWrapper: { marginBottom: 20 },
  
  // 核心日记文本
  barnumText: { 
    fontSize: 18, color: 'rgba(255, 255, 255, 0.9)', 
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif', 
    fontStyle: 'italic', textAlign: 'center', lineHeight: 28, marginBottom: 24 
  },
  
  tagsContainer: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8, width: '100%' },
  // 标签更像安静的印戳
  tagPill: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8, backgroundColor: 'rgba(255, 204, 153, 0.05)', borderWidth: 1, borderColor: 'rgba(255, 204, 153, 0.15)' },
  tagText: { fontSize: 10, fontWeight: 'bold', color: 'rgba(255, 204, 153, 0.7)', textTransform: 'uppercase', letterSpacing: 1 },

  // 👑 新版带二维码的底部
  watermarkContainer: {
    marginTop: 32, width: '100%', borderTopWidth: 1, borderColor: 'rgba(255, 255, 255, 0.08)', paddingTop: 20,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between'
  },
  watermarkTextWrapper: { flex: 1, paddingRight: 12 },
  watermarkSubtitle: { fontSize: 10, color: 'rgba(255,255,255,0.4)', fontStyle: 'italic', marginBottom: 4 },
  watermarkTitle: { fontSize: 12, color: 'rgba(255, 204, 153, 0.8)', fontWeight: 'bold', letterSpacing: 1.5 },
  qrWrapper: { padding: 4, backgroundColor: '#fff', borderRadius: 6, transform: [{ rotate: '3deg' }], shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 4 },

  // 🔘 独立的动作区域
  actionArea: { width: width * 0.85, maxWidth: 360, marginTop: 32, alignItems: 'center' },
  primaryBtn: { width: '100%', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, backgroundColor: '#FFCC99', paddingVertical: 18, borderRadius: 28, shadowColor: '#FFCC99', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.3, shadowRadius: 20, elevation: 8 },
  primaryBtnText: { color: '#2A1D16', fontSize: 13, fontWeight: 'bold', textTransform: 'uppercase', letterSpacing: 1 },
  secondaryBtn: { marginTop: 24, padding: 8 },
  secondaryBtnText: { fontSize: 11, color: 'rgba(255, 255, 255, 0.3)', textTransform: 'uppercase', letterSpacing: 1.5, fontWeight: 'bold' },
});