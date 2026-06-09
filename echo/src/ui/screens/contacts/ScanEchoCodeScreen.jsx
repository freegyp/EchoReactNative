import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, Dimensions, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft, ScanLine, XCircle } from 'lucide-react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { useNavigation } from '@react-navigation/native';
import Animated, { FadeIn, FadeOut, SlideInDown, SlideOutDown } from 'react-native-reanimated';

import { THEME } from '@/constants';

const { width, height } = Dimensions.get('window');
const SCAN_FRAME_SIZE = width * 0.65;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  camera: { flex: 1 },
  
  // 顶层遮罩 UI
  overlay: { ...StyleSheet.absoluteFillObject, zIndex: 10 },
  header: { paddingHorizontal: 24, paddingTop: 16, flexDirection: 'row', alignItems: 'center' },
  iconBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(0,0,0,0.5)', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  
  // 扫描框区域
  scanAreaContainer: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  scanFrame: { width: SCAN_FRAME_SIZE, height: SCAN_FRAME_SIZE, borderWidth: 2, borderColor: 'rgba(255, 204, 153, 0.4)', borderRadius: 32, backgroundColor: 'transparent', position: 'relative' },
  corner: { position: 'absolute', width: 32, height: 32, borderColor: '#FFCC99', borderWidth: 4 },
  topLeft: { top: -2, left: -2, borderBottomWidth: 0, borderRightWidth: 0, borderTopLeftRadius: 32 },
  topRight: { top: -2, right: -2, borderBottomWidth: 0, borderLeftWidth: 0, borderTopRightRadius: 32 },
  bottomLeft: { bottom: -2, left: -2, borderTopWidth: 0, borderRightWidth: 0, borderBottomLeftRadius: 32 },
  bottomRight: { bottom: -2, right: -2, borderTopWidth: 0, borderLeftWidth: 0, borderBottomRightRadius: 32 },
  
  instructionText: { color: 'rgba(255,255,255,0.8)', fontSize: 14, fontWeight: '600', marginTop: 40, letterSpacing: 1 },
  
  // 报错 Toast
  errorToast: { position: 'absolute', bottom: 100, alignSelf: 'center', backgroundColor: '#ef4444', paddingHorizontal: 24, paddingVertical: 14, borderRadius: 24, flexDirection: 'row', alignItems: 'center', gap: 10, shadowColor: '#ef4444', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.4, shadowRadius: 12, elevation: 8 },
  errorText: { color: '#fff', fontSize: 14, fontWeight: 'bold' },

  // 权限 UI
  permissionBox: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, backgroundColor: THEME.colors.bg_paper },
  grantBtn: { marginTop: 24, backgroundColor: THEME.colors.bg_contrast, paddingHorizontal: 32, paddingVertical: 16, borderRadius: 24 },
});

export const ScanEchoCodeScreen = () => {
  const navigation = useNavigation();
  const [permission, requestPermission] = useCameraPermissions();
  
  const [scanned, setScanned] = useState(false);
  const [errorMsg, setErrorMsg] = useState(null);

  // 1. 权限请求视图
  if (!permission) {
    return <View style={styles.container}><ActivityIndicator color="#FFCC99" style={{marginTop: '50%'}} /></View>;
  }

  if (!permission.granted) {
    return (
      <View style={styles.permissionBox}>
        <ScanLine size={48} color={THEME.colors.text_disabled} />
        <Text style={{ fontSize: 20, fontWeight: 'bold', marginTop: 16, color: THEME.colors.text_primary }}>Camera Access Required</Text>
        <Text style={{ fontSize: 14, color: THEME.colors.text_secondary, textAlign: 'center', marginTop: 8 }}>Echo needs your camera to scan connection codes.</Text>
        <TouchableOpacity style={styles.grantBtn} onPress={requestPermission}>
          <Text style={{ color: '#fff', fontWeight: 'bold' }}>Grant Permission</Text>
        </TouchableOpacity>
        <TouchableOpacity style={{ marginTop: 24 }} onPress={() => navigation.goBack()}>
          <Text style={{ color: THEME.colors.text_secondary }}>Cancel</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // 2. 扫码处理逻辑
  const handleBarCodeScanned = ({ type, data }) => {
    // 防抖：如果正在处理，或者已经报错冷却中，不响应新的扫码
    if (scanned || errorMsg) return;
    
    setScanned(true);

    // 👑 终极正则解析：只要符合 https://followecho.com/inapp/profiles/@xxx
    const regex = /^https:\/\/followecho\.com\/inapp\/profiles\/@([a-zA-Z0-9_.-]+)$/i;
    const match = data.match(regex);

    if (match && match[1]) {
      const extractedHandle = match[1];
      // 匹配成功！直接把这个页面替换为搜索页，并传入 handle
      // 用 replace 的好处是，用户在搜索页点“返回”，会直接退回到 Connections，而不是退回扫码页
      navigation.replace('SearchHandleScreen', { handle: extractedHandle });
    } else {
      // 匹配失败（扫了别的二维码）
      setErrorMsg('Invalid Echo Code. Try again.');
      
      // 2秒后清除错误，允许继续扫描
      setTimeout(() => {
        setErrorMsg(null);
        setScanned(false);
      }, 2000);
    }
  };

  return (
    <View style={styles.container}>
      <CameraView
        style={styles.camera}
        facing="back"
        barcodeScannerSettings={{ barcodeTypes: ["qr"] }}
        onBarcodeScanned={scanned ? undefined : handleBarCodeScanned}
      >
        <SafeAreaView style={styles.overlay} edges={['top', 'bottom']}>
          {/* Header */}
          <View style={styles.header}>
            <TouchableOpacity style={styles.iconBtn} onPress={() => navigation.goBack()} activeOpacity={0.7}>
              <ArrowLeft size={20} color="#fff" />
            </TouchableOpacity>
          </View>

          {/* 扫描框 */}
          <View style={styles.scanAreaContainer}>
            <View style={styles.scanFrame}>
              <View style={[styles.corner, styles.topLeft]} />
              <View style={[styles.corner, styles.topRight]} />
              <View style={[styles.corner, styles.bottomLeft]} />
              <View style={[styles.corner, styles.bottomRight]} />
            </View>
            <Text style={styles.instructionText}>Align Echo Code within frame</Text>
          </View>

          {/* 报错 Toast (如果扫错二维码) */}
          {errorMsg && (
            <Animated.View entering={SlideInDown.springify()} exiting={SlideOutDown} style={styles.errorToast}>
              <XCircle size={20} color="#fff" />
              <Text style={styles.errorText}>{errorMsg}</Text>
            </Animated.View>
          )}

          {/* 扫描成功时的遮罩反馈 */}
          {scanned && !errorMsg && (
            <Animated.View entering={FadeIn} exiting={FadeOut} style={{ ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(255,204,153,0.2)', alignItems: 'center', justifyContent: 'center' }}>
                <ActivityIndicator size="large" color="#FFCC99" />
            </Animated.View>
          )}
        </SafeAreaView>
      </CameraView>
    </View>
  );
};