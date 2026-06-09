import React, { useState, useEffect } from 'react';
import { 
  StyleSheet, Text, View, TextInput, 
  TouchableOpacity, KeyboardAvoidingView, 
  Platform, ActivityIndicator, Modal,
  Keyboard, TouchableWithoutFeedback
} from 'react-native';
import { PenTool, X } from 'lucide-react-native';
import { THEME } from '@/constants';

const styles = StyleSheet.create({
  mendModalOverlay: { flex: 1, backgroundColor: 'rgba(20, 16, 14, 0.6)', justifyContent: 'flex-end' },
  mendModalContent: { backgroundColor: THEME.colors.bg_paper, borderTopLeftRadius: 32, borderTopRightRadius: 32, padding: 24, paddingBottom: Platform.OS === 'ios' ? 40 : 24, minHeight: '60%' },
  mendHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 },
  mendHeaderTitle: { fontSize: 18, fontWeight: 'bold', color: THEME.colors.text_primary },
  mendQuestionBox: { backgroundColor: 'rgba(255, 204, 153, 0.1)', padding: 16, borderRadius: 16, borderWidth: 1, borderColor: 'rgba(255, 204, 153, 0.3)', marginBottom: 24 },
  mendQuestionText: { fontSize: 15, color: '#9a3412', fontStyle: 'italic', lineHeight: 22 },
  mendInput: { backgroundColor: '#fff', borderWidth: 1, borderColor: THEME.colors.border, borderRadius: 20, padding: 16, fontSize: 15, color: THEME.colors.text_primary, minHeight: 120, textAlignVertical: 'top', marginBottom: 24 },
  mendSubmitBtn: { backgroundColor: THEME.colors.bg_contrast, paddingVertical: 16, borderRadius: 20, alignItems: 'center' },
  mendSubmitBtnText: { color: '#fff', fontSize: 15, fontWeight: 'bold' },
});

export const GlobalMendModal = ({ isOpen, onClose, questionObj, onSubmit, isSubmitting }) => {
  const [answer, setAnswer] = useState('');

  // 每次打开弹窗时清空输入框
  useEffect(() => {
    if (isOpen) {
      setAnswer('');
    }
  }, [isOpen]);

  const handleSubmit = () => {
    if (!answer.trim() || isSubmitting) return;
    onSubmit(answer.trim());
  };

  // 后端返回的结构是 {"category": "...", "question": "..."}
  const displayQuestion = questionObj?.question || "Reaching into the void to find your next anchor...";

  return (
    <Modal visible={isOpen} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.mendModalOverlay}>
        <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
            <View style={styles.mendModalContent}>
            
            <View style={styles.mendHeader}>
                <View style={{flexDirection: 'row', alignItems: 'center', gap: 8}}>
                <PenTool size={20} color={THEME.colors.accent} />
                <Text style={styles.mendHeaderTitle}>Mend the Archive</Text>
                </View>
                <TouchableOpacity onPress={onClose} hitSlop={{top:10, bottom:10, left:10, right:10}} disabled={isSubmitting}>
                <X size={24} color={THEME.colors.text_secondary} style={{ opacity: isSubmitting ? 0.3 : 1 }} />
                </TouchableOpacity>
            </View>

            <View style={styles.mendQuestionBox}>
                {questionObj ? (
                <Text style={styles.mendQuestionText}>"{displayQuestion}"</Text>
                ) : (
                <ActivityIndicator size="small" color="#9a3412" style={{ alignSelf: 'flex-start' }} />
                )}
            </View>

            <TextInput
                style={styles.mendInput}
                placeholder="Type your echo here..."
                placeholderTextColor={THEME.colors.text_disabled}
                multiline
                value={answer}
                onChangeText={setAnswer}
                editable={!isSubmitting}
                autoFocus
            />

            <TouchableOpacity 
                style={[styles.mendSubmitBtn, (!answer.trim() || isSubmitting || !questionObj) && {opacity: 0.5}]} 
                disabled={!answer.trim() || isSubmitting || !questionObj}
                onPress={handleSubmit}
                activeOpacity={0.8}
            >
                {isSubmitting ? (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <ActivityIndicator color="#fff" size="small" />
                    <Text style={styles.mendSubmitBtnText}>Syncing to Graph...</Text>
                </View>
                ) : (
                <Text style={styles.mendSubmitBtnText}>Commit to the Void</Text>
                )}
            </TouchableOpacity>
            </View>
        </TouchableWithoutFeedback>
      </KeyboardAvoidingView>
    </Modal>
  );
};