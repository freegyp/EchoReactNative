import React, { useState, useCallback, useEffect, useMemo } from 'react';
import { 
  StyleSheet, Text, View, TextInput, TouchableOpacity, 
  ActivityIndicator, Keyboard, Platform, Image
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft, Search, UserMinus, UserCheck, Zap, AtSign } from 'lucide-react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import Animated, { FadeInDown } from 'react-native-reanimated';

// 确认你的引入路径
import { ContactsAPI } from '@/api';
import { useContactsContext } from '@/wrappers/ContactsContext';
import { THEME } from '@/constants'; 

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: THEME.colors.bg_paper },
  
  headerSafeArea: { backgroundColor: 'rgba(250, 249, 246, 0.95)', borderBottomWidth: 1, borderBottomColor: THEME.colors.border, zIndex: 10 },
  headerContainer: { height: 64, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 24 },
  headerTitle: { fontSize: 18, fontWeight: 'bold', color: THEME.colors.text_primary },
  iconBtn: { padding: 8, borderRadius: 20, backgroundColor: THEME.colors.bg_card, borderWidth: 1, borderColor: THEME.colors.border },
  headerPlaceholder: { width: 38 },

  content: { flex: 1, padding: 24 },
  
  searchContainer: { marginBottom: 32 },
  inputWrapper: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderWidth: 2, borderColor: THEME.colors.border, borderRadius: 24, paddingHorizontal: 20, height: 64 },
  // 👑 修复重点：去掉了 shadow 和 elevation，只保留颜色变化，防止原生视图重建导致掉焦点
  inputWrapperFocused: { borderColor: THEME.colors.accent, backgroundColor: '#fafaf9' }, 
  atSign: { marginRight: 12, color: THEME.colors.text_disabled },
  input: { flex: 1, fontSize: 18, fontWeight: '600', color: THEME.colors.text_primary, height: '100%' },
  
  searchBtn: { backgroundColor: THEME.colors.bg_contrast, height: 56, borderRadius: 28, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 16 },
  searchBtnDisabled: { backgroundColor: THEME.colors.bg_disabled },
  searchBtnText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },

  stateContainer: { flex: 1, alignItems: 'center', paddingTop: 40 },
  iconBox: { width: 80, height: 80, borderRadius: 40, backgroundColor: '#f5f5f4', alignItems: 'center', justifyContent: 'center', marginBottom: 16 },
  stateTitle: { fontSize: 20, fontWeight: 'bold', color: THEME.colors.text_primary, marginBottom: 8 },
  stateSubtitle: { fontSize: 14, color: THEME.colors.text_secondary, textAlign: 'center', paddingHorizontal: 32 },

  card: { width: '100%', backgroundColor: '#fff', borderWidth: 1, borderColor: THEME.colors.border, borderRadius: 24, padding: 24, alignItems: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.05, shadowRadius: 12, elevation: 3 },
  avatar: { width: 80, height: 80, borderRadius: 40, alignItems: 'center', justifyContent: 'center', marginBottom: 16, backgroundColor: '#fef3c7' },
  avatarText: { fontSize: 32, fontWeight: 'bold', color: '#d97706' },
  cardName: { fontSize: 22, fontWeight: 'bold', color: THEME.colors.text_primary, marginBottom: 4 },
  cardHandle: { fontSize: 14, color: THEME.colors.text_secondary, fontWeight: '600', marginBottom: 24 },
  
  actionBtn: { width: '100%', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, height: 56, borderRadius: 28 },
  connectBtn: { backgroundColor: THEME.colors.bg_contrast },
  connectedBtn: { backgroundColor: '#f5f5f4', borderWidth: 1, borderColor: THEME.colors.border },
  btnTextWhite: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
  btnTextDark: { color: THEME.colors.text_secondary, fontSize: 16, fontWeight: 'bold' },
});

export const SearchHandleScreen = () => {
    const navigation = useNavigation();
    const route = useRoute();

    const initialHandle = useMemo(() => {
        return route.params?.handle || '';
    }, [route.params]);

    const { createDirectSpark } = useContactsContext(); 
    
    const [handle, setHandle] = useState('');
    const [isFocused, setIsFocused] = useState(false);
    const [status, setStatus] = useState('idle'); 
    const [resultUser, setResultUser] = useState(null);
    const [connectionStatus, setConnectionStatus] = useState('none'); 

    // 将 performSearch 独立出来，依赖项剥离，保证绝对稳定
    const performSearch = useCallback(async (searchTargetStr) => {
        const searchTarget = searchTargetStr.trim().toLowerCase();
        if (!searchTarget) return;
    
        Keyboard.dismiss();
        setStatus('searching');
    
        try {
          const res = await ContactsAPI.searchByHandle(searchTarget);
          
          if (res.data && res.data.found) {
            setResultUser(res.data.user);
            setConnectionStatus(res.data.connection_status); 
            setStatus('found');
          } else {
            setResultUser(null);
            setStatus('not_found');
          }
        } catch (error) {
          console.error("Search failed:", error);
          setStatus('not_found'); 
        }
    }, []); 
  
    const handleSearch = useCallback(() => {
        performSearch(handle);
    }, [handle, performSearch]);

    useEffect(() => {
        if (initialHandle) {
          setHandle(initialHandle); // 👑 保证扫码进来时，输入框里有字
          performSearch(initialHandle);
        }
    }, [initialHandle, performSearch]);
  
    const handleSendSpark = useCallback(async () => {
        if (!resultUser) return;
        try {
          await createDirectSpark(resultUser.id, "Hi, I found your handle!");
          setConnectionStatus('pending_sent'); // 原地改变状态，UX 丝滑
        } catch (error) {
          console.error(error);
        }
    }, [resultUser, createDirectSpark]);

    return (
        <View style={styles.container}>
          <SafeAreaView style={styles.headerSafeArea} edges={['top']}>
              <View style={styles.headerContainer}>
              <TouchableOpacity style={styles.iconBtn} activeOpacity={0.7} onPress={() => navigation.goBack()}>
                  <ArrowLeft size={20} color={THEME.colors.text_primary} />
              </TouchableOpacity>
              <Text style={styles.headerTitle}>Search Handle</Text>
              <View style={styles.headerPlaceholder} />
              </View>
          </SafeAreaView>

          <View style={styles.content}>
              <View style={styles.searchContainer}>
                <View style={[styles.inputWrapper, isFocused && styles.inputWrapperFocused]}>
                    <AtSign size={20} style={styles.atSign} />
                    <TextInput
                        style={styles.input}
                        placeholder="username"
                        placeholderTextColor={THEME.colors.text_disabled}
                        value={handle}
                        onChangeText={(text) => {
                            setHandle(text);
                            if (status !== 'idle') setStatus('idle'); 
                        }}
                        onFocus={() => setIsFocused(true)}
                        onBlur={() => setIsFocused(false)}
                        autoCapitalize="none" 
                        autoCorrect={false} 
                        onSubmitEditing={handleSearch} 
                        returnKeyType="search"
                    />
                </View>

                <TouchableOpacity 
                    style={[styles.searchBtn, (!handle.trim() || status === 'searching') && styles.searchBtnDisabled]} 
                    onPress={handleSearch}
                    disabled={!handle.trim() || status === 'searching'}
                    activeOpacity={0.8}
                >
                    {status === 'searching' ? (
                      <ActivityIndicator color="#fff" />
                    ) : (
                    <>
                        <Search size={18} color="#fff" />
                        <Text style={styles.searchBtnText}>Find Echo</Text>
                    </>
                    )}
                </TouchableOpacity>
              </View>

              <View style={styles.stateContainer}>
                {status === 'not_found' && (
                    <Animated.View entering={FadeInDown} style={{ alignItems: 'center' }}>
                    <View style={styles.iconBox}><UserMinus size={32} color={THEME.colors.text_disabled} /></View>
                    <Text style={styles.stateTitle}>Signal Lost</Text>
                    <Text style={styles.stateSubtitle}>No one found with the handle @{handle}.{"\n"}Check the spelling and try again.</Text>
                    </Animated.View>
                )}

                {status === 'found' && resultUser && (
                    <Animated.View entering={FadeInDown} style={styles.card}>
                    <View style={styles.avatar}>
                        {resultUser.avatar_url ? (
                        <Image source={{ uri: resultUser.avatar_url }} style={{ width: 80, height: 80, borderRadius: 40 }} />
                        ) : (
                        <Text style={styles.avatarText}>{resultUser.name.substring(0, 1).toUpperCase()}</Text>
                        )}
                    </View>
                    
                    <Text style={styles.cardName}>{resultUser.name}</Text>
                    <Text style={styles.cardHandle}>@{resultUser.handle}</Text>

                    {/* 👑 修复崩溃点：彻底移除 isAlreadyConnected，接入后端的全量状态机 */}
                    {connectionStatus === 'self' ? (
                      <View style={[styles.actionBtn, styles.connectedBtn]}>
                        <UserCheck size={18} color={THEME.colors.text_secondary} />
                        <Text style={styles.btnTextDark}>This is You</Text>
                      </View>
                    ) : connectionStatus === 'matched' ? (
                      <View style={[styles.actionBtn, styles.connectedBtn]}>
                        <UserCheck size={18} color={THEME.colors.text_secondary} />
                        <Text style={styles.btnTextDark}>Already Connected</Text>
                      </View>
                    ) : connectionStatus === 'pending_sent' || connectionStatus === 'pending_received' ? (
                      <View style={[styles.actionBtn, styles.connectedBtn]}>
                        <UserCheck size={18} color={THEME.colors.text_secondary} />
                        <Text style={styles.btnTextDark}>Pending Request...</Text>
                      </View>
                    ) : (
                      <TouchableOpacity style={[styles.actionBtn, styles.connectBtn]} onPress={handleSendSpark} activeOpacity={0.8}>
                        <Zap size={18} color="#fff" />
                        <Text style={styles.btnTextWhite}>Send Spark</Text>
                      </TouchableOpacity>
                    )}
                    </Animated.View>
                )}
              </View>
          </View>
        </View>
    );
};