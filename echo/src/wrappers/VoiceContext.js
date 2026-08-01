import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { 
  StyleSheet, View, Text, Modal, TextInput, 
  TouchableOpacity, ActivityIndicator, Platform, 
  Keyboard // 👑 必须引入
} from 'react-native';
import { Mic, X, Check, RotateCcw, Square } from 'lucide-react-native';
import { Audio } from 'expo-av';
import { apiPostMultipart } from '@/api/base'; 
import { THEME } from '@/constants';

const VoiceContext = createContext({});

export const useVoiceContext = () => useContext(VoiceContext);

export const VoiceContextProvider = ({ children }) => {
  // --- 流程控制状态 ---
  const [modalVisible, setModalVisible] = useState(false); 
  const [actionCallback, setActionCallback] = useState(null); 
  
  // --- 录音底层状态 ---
  const [recording, setRecording] = useState(null);
  const [isRecording, setIsRecording] = useState(false);

  // --- 解析与回显状态 ---
  const [isProcessing, setIsProcessing] = useState(false); 
  const [transcribedText, setTranscribedText] = useState(''); 

  // 👑 新增：极其稳健的手动键盘高度状态
  const [kbHeight, setKbHeight] = useState(0);

  useEffect(() => {
    // iOS 用 Will 动画更平滑，Android 只能用 Did
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

    const showSub = Keyboard.addListener(showEvent, (e) => {
      setKbHeight(e.endCoordinates.height);
    });
    const hideSub = Keyboard.addListener(hideEvent, () => {
      setKbHeight(0);
    });

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  /**
   * 🚀 暴露给外部的唯一入口：唤起语音工作站
   */
  const requestVoiceInput = useCallback((onComplete) => {
    setActionCallback(() => onComplete); 
    setTranscribedText('');
    setIsProcessing(false);
    setIsRecording(false);
    setModalVisible(true);
  }, []);

  // --- 1. 录音逻辑 ---
  const startRecording = async () => {
    try {
      await Audio.requestPermissionsAsync();
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
      });

      const { recording } = await Audio.Recording.createAsync(
        Audio.RecordingOptionsPresets.HIGH_QUALITY
      );
      setRecording(recording);
      setIsRecording(true);
    } catch (err) {
      console.error('Failed to start recording', err);
      alert('Echo requires microphone access to hear your thoughts.');
    }
  };

  const stopRecordingAndProcess = async () => {
    if (!recording) return;
    
    setIsRecording(false);
    await recording.stopAndUnloadAsync();
    const uri = recording.getURI(); 
    setRecording(null); // 清除实例

    if (uri) {
      processAudio(uri);
    }
  };

  // --- 2. 上传与解析逻辑 ---
  const processAudio = async (audioUri) => {
    setIsProcessing(true);
    try {
      const formData = new FormData();
      formData.append('audio_file', {
        uri: audioUri,
        name: `voice_${Date.now()}.m4a`,
        type: 'audio/m4a'
      });

      const result = await apiPostMultipart('/voice/transcribe', formData);
      
      if (result && result.text) {
        setTranscribedText(result.text);
      } else {
        throw new Error("No text returned.");
      }
    } catch (error) {
      console.error("Voice processing failed:", error);
      alert("The void could not hear you clearly. Please try again.");
    } finally {
      setIsProcessing(false);
    }
  };

  // --- 3. 弹窗按钮交互 ---
  const handleConfirm = () => {
    if (actionCallback && transcribedText.trim()) {
      actionCallback(transcribedText.trim()); 
    }
    closeModal();
  };

  const handleRetry = () => {
    // 清空当前文字，回到“准备录音”状态
    setTranscribedText('');
  };

  const closeModal = async () => {
    if (recording) {
      await recording.stopAndUnloadAsync();
      setRecording(null);
      setIsRecording(false);
    }
    setModalVisible(false);
    setTranscribedText('');
    setActionCallback(null);
    setIsProcessing(false);
  };

  // --- 渲染模态框内部的 UI 状态机 ---
  const renderModalContent = () => {
    // 状态 A: 正在调用 Groq 翻译
    if (isProcessing) {
      return (
        <View style={styles.centerStage}>
          <ActivityIndicator size="large" color={THEME.colors.accent} />
          <Text style={styles.processingText}>Decoding frequency...</Text>
        </View>
      );
    }

    // 状态 B: 翻译完成，等待用户修改和确认
    if (transcribedText) {
      return (
        <View style={{ width: '100%' }}>
          <Text style={styles.helperText}>Signal decoded. Edit if necessary:</Text>
          <TextInput
            style={styles.textArea}
            multiline
            value={transcribedText}
            onChangeText={setTranscribedText}
          />
          <View style={styles.actionRow}>
            <TouchableOpacity style={styles.retryBtn} onPress={handleRetry}>
              <RotateCcw size={16} color={THEME.colors.text_secondary} />
              <Text style={styles.retryBtnText}>Retry</Text>
            </TouchableOpacity>
            
            <TouchableOpacity 
              style={[styles.confirmBtn, !transcribedText.trim() && styles.disabledBtn]} 
              onPress={handleConfirm}
              disabled={!transcribedText.trim()}
            >
              <Text style={styles.confirmBtnText}>Apply</Text>
              <Check size={16} color="#fff" />
            </TouchableOpacity>
          </View>
        </View>
      );
    }

    // 状态 C: 初始态 / 录音态 (点击麦克风开始/停止)
    return (
      <View style={styles.centerStage}>
        <TouchableOpacity 
          style={[styles.micButton, isRecording && styles.micButtonActive]}
          onPress={isRecording ? stopRecordingAndProcess : startRecording}
          activeOpacity={0.8}
        >
          {isRecording ? (
            <Square size={32} color="#fff" fill="#fff" /> // 正在录音时显示停止方块
          ) : (
            <Mic size={36} color={THEME.colors.accent} />
          )}
        </TouchableOpacity>
        <Text style={styles.recordingStatusText}>
          {isRecording ? "Listening... Tap to stop" : "Tap to speak to the Void"}
        </Text>
      </View>
    );
  };

  return (
    <VoiceContext.Provider value={{ requestVoiceInput }}>
      {children}

      <Modal
        visible={modalVisible}
        transparent={true}
        animationType="fade" // 👑 必须用 fade，防止 slide 动画与键盘弹起产生高度计算冲突
        onRequestClose={closeModal}
      >
        {/* 1. 铺满全屏的底层容器 */}
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'flex-end' }}>
          
          {/* 2. 绝对定位的隐形关闭按钮：只要点在弹窗外，立刻收起键盘并关门 */}
          <TouchableOpacity 
            style={StyleSheet.absoluteFill} 
            activeOpacity={1} 
            onPress={() => {
              Keyboard.dismiss();
              closeModal();
            }} 
          />

          {/* 3. 核心面板：用 marginBottom 完美避让键盘，绝不变形！ */}
          <View style={[styles.modalContainer, { marginBottom: kbHeight }]}>
            
            {/* Header */}
            <View style={styles.modalHeader}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Mic size={18} color={THEME.colors.accent} />
                <Text style={styles.modalTitle}>Echo Receiver</Text>
              </View>
              <TouchableOpacity onPress={() => { Keyboard.dismiss(); closeModal(); }} style={styles.closeBtn}>
                <X size={20} color={THEME.colors.text_secondary} />
              </TouchableOpacity>
            </View>

            {/* Content State Machine */}
            <View style={styles.modalContentBody}>
              {renderModalContent()}
            </View>

          </View>

        </View>
      </Modal>

    </VoiceContext.Provider>
  );
};

const styles = StyleSheet.create({
    modalContainer: { 
      backgroundColor: '#1c1917', 
      borderTopLeftRadius: 32, 
      borderTopRightRadius: 32, 
      paddingBottom: Platform.OS === 'ios' ? 40 : 24, // 给底部留出安全区
      minHeight: 350,
    },
    modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 24, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.05)' },
    modalTitle: { fontSize: 16, fontWeight: '900', color: '#fff', textTransform: 'uppercase', letterSpacing: 1 },
    closeBtn: { padding: 8, backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: 20 },
    modalContentBody: { padding: 24, flex: 1, justifyContent: 'center' },
    
    // Center Stage (Recording & Loading)
    centerStage: { alignItems: 'center', justifyContent: 'center', paddingVertical: 20 },
    micButton: { width: 88, height: 88, borderRadius: 44, backgroundColor: 'rgba(255, 126, 103, 0.1)', borderWidth: 2, borderColor: THEME.colors.accent, alignItems: 'center', justifyContent: 'center', marginBottom: 20 },
    micButtonActive: { backgroundColor: '#f43f5e', borderColor: '#f43f5e' },
    recordingStatusText: { fontSize: 14, color: THEME.colors.text_secondary, fontWeight: 'bold' },
    processingText: { marginTop: 16, color: THEME.colors.accent, fontSize: 14, fontWeight: 'bold', letterSpacing: 1 },
  
    // Text Area & Actions
    helperText: { fontSize: 13, color: THEME.colors.text_secondary, marginBottom: 12, fontWeight: '500' },
    textArea: { backgroundColor: '#292524', borderRadius: 16, padding: 16, fontSize: 16, color: '#fff', minHeight: 120, textAlignVertical: 'top', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
    actionRow: { flexDirection: 'row', gap: 12, marginTop: 24 },
    retryBtn: { flex: 1, paddingVertical: 16, borderRadius: 24, backgroundColor: '#292524', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
    retryBtnText: { color: THEME.colors.text_secondary, fontSize: 16, fontWeight: 'bold' },
    confirmBtn: { flex: 2, paddingVertical: 16, borderRadius: 24, backgroundColor: THEME.colors.bg_contrast, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8 },
    disabledBtn: { backgroundColor: THEME.colors.bg_disabled, opacity: 0.5 },
    confirmBtnText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
});