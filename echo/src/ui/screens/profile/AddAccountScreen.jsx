import React, { useState, useEffect, useCallback } from 'react';
import { 
  StyleSheet, View, Text, TouchableOpacity, TextInput, ScrollView, Alert, TouchableWithoutFeedback,
  Keyboard
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { 
    ArrowLeft, CheckCircle, Trash2
} from 'lucide-react-native';

import { useRegInfoContext } from '@/wrappers/RegInfoContext';
import { THEME, LINK_PLATFORM_THEME } from '@/constants';

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: THEME.colors.bg_paper },
    scrollContent: { padding: 24, paddingBottom: 100 },

    headerSimple: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingBottom: 16, marginTop: 10 },
    backButtonSimple: { padding: 8, marginRight: 8, marginLeft: -8, borderRadius: 20 },
    headerTitleSimple: { fontSize: 24, fontWeight: 'bold', color: THEME.colors.text_primary },

    platformGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 12 },
    platformCard: { width: '48%', backgroundColor: '#fff', borderRadius: 24, padding: 24, alignItems: 'center', borderWidth: 1, borderColor: THEME.colors.border, marginBottom: 12, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.03, shadowRadius: 8, elevation: 2 },
    platformIconWrapper: { width: 60, height: 60, borderRadius: 30, alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
    platformName: { fontSize: 16, fontWeight: 'bold', color: THEME.colors.text_primary },

    stepTwoContainer: { flex: 1, padding: 24 },
    selectedPlatformHeader: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', padding: 16, borderRadius: 24, borderWidth: 1, borderColor: THEME.colors.border, marginBottom: 32 },
    platformIconWrapperSmall: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', marginRight: 16 },
    labelSmall: { fontSize: 10, fontWeight: 'bold', color: THEME.colors.text_secondary, letterSpacing: 1, marginBottom: 4 },
    platformNameLarge: { fontSize: 18, fontWeight: 'bold', color: THEME.colors.text_primary },
    hintText: { fontSize: 12, color: THEME.colors.text_disabled, marginTop: 8, marginLeft: 4, fontStyle: 'italic' },
    
    bottomButtonContainer: { flex: 1, justifyContent: 'flex-end', paddingBottom: 24, gap: 16 },
    saveButton: { width: '100%', height: 56, borderRadius: 28, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
    saveButtonActive: { backgroundColor: THEME.colors.bg_contrast, shadowColor: '#fed7aa', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.5, shadowRadius: 8, elevation: 4 },
    saveButtonDisabled: { backgroundColor: THEME.colors.bg_disabled },
    saveButtonText: { color: '#fff', fontSize: 16, fontWeight: 'bold', letterSpacing: 1, textTransform: 'uppercase' },

    // 👑 新增：删除按钮样式
    deleteButton: { width: '100%', height: 56, borderRadius: 28, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: '#fff', borderWidth: 1, borderColor: '#fecaca' },
    deleteButtonText: { color: '#ef4444', fontSize: 14, fontWeight: 'bold', letterSpacing: 1, textTransform: 'uppercase' },
});

export function AddAccountScreen({ route, navigation }) {
    const insets = useSafeAreaInsets();
    // 👑 接收传过来的参数
    const existingLink = route.params?.existingLink || null;
    const isEditMode = !!existingLink;

    // 如果是编辑模式，直接跳到 step 2
    const [step, setStep] = useState(isEditMode ? 2 : 1);
    const [selectedPlatform, setSelectedPlatform] = useState(null);
    const [handle, setHandle] = useState('');
    const [isLoading, setIsLoading] = useState(false);

    // 假设你的 context 之后会提供一个 deleteUserLink 方法
    const { createOrUpdateUserLink, deleteUserLink } = useRegInfoContext();

    const platforms = ['Instagram', 'LinkedIn', 'WhatsApp', 'Phone'].map((pltf) => ({
      id: pltf.toLowerCase(), name: pltf, ...LINK_PLATFORM_THEME[pltf]
    }));

    // 初始化编辑模式的数据
    useEffect(() => {
        if (isEditMode) {
            const platformObj = platforms.find(p => p.name === existingLink.platform);
            if (platformObj) {
                setSelectedPlatform(platformObj);
                setHandle(existingLink.handle);
            }
        }
    }, [isEditMode, existingLink]);
  
    const handleNext = useCallback(async () => {
      if (handle && selectedPlatform && !isLoading) {
        try {
          setIsLoading(true);
          // 👑 核心逻辑：如果是修改，传入 link_id
          const payload = {
            platform: selectedPlatform.name,
            handle: handle,
          };
          
          if (isEditMode && existingLink.id) {
              payload.link_id = existingLink.id;
          }

          await createOrUpdateUserLink(payload);
          navigation.goBack();
        } catch (err) {
          console.log(err.message);
          Alert.alert("Transmission Failed", "Could not establish the link.");
        } finally {
          setIsLoading(false);
        }
      }
    }, [handle, selectedPlatform, isLoading, navigation, createOrUpdateUserLink, isEditMode, existingLink]);

    // 👑 删除逻辑
    const handleDelete = useCallback(() => {
        Alert.alert(
            "Remove Channel",
            "Are you sure you want to remove this contact method? Your matches will no longer be able to see it.",
            [
                { text: "Cancel", style: "cancel" },
                { 
                    text: "Remove",
                    style: "destructive",
                    onPress: async () => {
                        setIsLoading(true);
                        try {
                            // 预留给后端的删除接口
                            if (deleteUserLink) {
                                await deleteUserLink(existingLink.id);
                            } else {
                                console.log("TODO: Implement deleteUserLink in RegInfoContext with link_id:", existingLink.id);
                            }
                            navigation.goBack();
                        } catch (err) {
                            Alert.alert("Error", "Could not sever the connection.");
                        } finally {
                            setIsLoading(false);
                        }
                    }
                }
            ]
        );
    }, [existingLink, deleteUserLink, navigation]);
  
    return (
      <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
        <View style={[styles.container, { paddingTop: insets.top }]}>
          <View style={styles.headerSimple}>
            <TouchableOpacity 
              onPress={() => (step === 1 || isEditMode) ? navigation.goBack() : setStep(1)} 
              style={styles.backButtonSimple}
            >
              <ArrowLeft size={24} color={THEME.colors.text_secondary} />
            </TouchableOpacity>
            <Text style={styles.headerTitleSimple}>
              {isEditMode ? 'Modify Channel' : (step === 1 ? 'Drop a Flare' : 'Establish Link')}
            </Text>
          </View>
    
          {step === 1 && !isEditMode ? (
            <ScrollView contentContainerStyle={styles.scrollContent}>
              <Text style={{ fontSize: 14, color: THEME.colors.text_secondary, marginBottom: 24, fontStyle: 'italic', lineHeight: 22 }}>
                Where should your resonant echoes reach you when the journal is closed?
              </Text>

              <View style={styles.platformGrid}>
                {platforms.map(p => {
                  const Icon = p.icon;
                  return (
                    <TouchableOpacity
                      key={p.id}
                      style={styles.platformCard}
                      onPress={() => { setSelectedPlatform(p); setStep(2); }}
                      activeOpacity={0.8}
                    >
                      <View style={[styles.platformIconWrapper, { backgroundColor: p.bg }]}>
                        <Icon size={28} color={p.color} />
                      </View>
                      <Text style={styles.platformName}>{p.name}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </ScrollView>
          ) : (
            <View style={styles.stepTwoContainer}>
              {selectedPlatform && (
                  <View style={styles.selectedPlatformHeader}>
                      <View style={[styles.platformIconWrapperSmall, { backgroundColor: selectedPlatform.bg }]}>
                        <selectedPlatform.icon size={24} color={selectedPlatform.color} />
                      </View>
                      <View>
                        <Text style={styles.labelSmall}>{isEditMode ? 'CURRENT CHANNEL' : 'CONNECTING TO'}</Text>
                        <Text style={styles.platformNameLarge}>{selectedPlatform.name}</Text>
                      </View>
                  </View>
              )}
    
              <View>
                <Text style={[styles.labelSmall, { marginBottom: 8, color: THEME.colors.text_secondary }]}>
                  {selectedPlatform?.id === 'phone' ? 'PHONE NUMBER' : 'USERNAME / HANDLE'}
                </Text>
                <TextInput
                  style={{ fontSize: 24, fontWeight: 'bold', color: THEME.colors.text_primary, borderBottomWidth: 2, borderBottomColor: THEME.colors.border, paddingVertical: 12 }}
                  autoFocus={true}
                  value={handle}
                  onChangeText={setHandle}
                  placeholder={selectedPlatform?.id === 'phone' ? '+1 (123) 456-7890' : (selectedPlatform?.id === 'linkedin' ? 'in/username' : '@username')}
                  placeholderTextColor={THEME.colors.text_disabled}
                />
                <Text style={styles.hintText}>This channel is strictly revealed to mutually resonant souls.</Text>
              </View>
    
              <View style={styles.bottomButtonContainer}>
                {/* 👑 保存按钮 */}
                <TouchableOpacity
                    onPress={handleNext}
                    disabled={(!handle) || isLoading}
                    style={[styles.saveButton, handle ? styles.saveButtonActive : styles.saveButtonDisabled]}
                >
                  <Text style={styles.saveButtonText}>{isEditMode ? 'Update Seal' : 'Seal This Channel'}</Text>
                  <CheckCircle size={20} color="#fff" />
                </TouchableOpacity>

                {/* 👑 删除按钮 */}
                {isEditMode && (
                    <TouchableOpacity
                        onPress={handleDelete}
                        disabled={isLoading}
                        style={styles.deleteButton}
                    >
                      <Trash2 size={18} color="#ef4444" />
                      <Text style={styles.deleteButtonText}>Remove Channel</Text>
                    </TouchableOpacity>
                )}
              </View>
            </View>
          )}
        </View>
      </TouchableWithoutFeedback>
    );
}