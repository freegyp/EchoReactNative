import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { 
  StyleSheet, View, Text, TouchableOpacity, TextInput, ScrollView, 
  StatusBar, Platform, KeyboardAvoidingView, Modal, Dimensions,
  ActivityIndicator, Animated, Easing
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { 
  MessageCircle, Heart, UserCircle, Plus, Send, ArrowLeft, ArrowRight,
  MoreHorizontal, Lock, ChevronRight, Camera, Coffee, Sun, Calendar, X, Check,
  Mail, Phone, CheckCircle, MessageSquare, Link, Copy, Globe, Search, Bookmark, 
  Sparkles, LogOut, Loader2, Cloud, ArrowDown, Star, Crown, Coins
} from 'lucide-react-native';
import { SafeAreaProvider, SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import Purchases from 'react-native-purchases'

import { useRegInfoContext } from '@/wrappers/RegInfoContext';

import { THEME } from '@/constants';

const styles = StyleSheet.create({
  screenContainer: { flex: 1 },
  screenContent: { padding: 24, paddingBottom: 100 }, 

  subLinksRow: { flexDirection: 'row', justifyContent: 'center', gap: 24, marginTop: 16 },
  subLinkText: { fontSize: 10, color: '#78716c', fontWeight: 'bold', textTransform: 'uppercase', letterSpacing: 1 },

  // --- Store Screen Styles ---
  storeOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: THEME.colors.bg_paper, zIndex: 200 },
  storeBgOrb: { position: 'absolute', top: '10%', right: '-10%', width: 300, height: 300, borderRadius: 150, backgroundColor: '#ffedd5', opacity: 0.6 },
  storeHeader: { height: 64, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 24, zIndex: 10 },
  storeCreditsBadge: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(255,237,213,0.8)', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16, borderWidth: 1, borderColor: '#ffedd5' },
  storeCreditsText: { fontSize: 10, fontWeight: 'bold', color: THEME.colors.accent, letterSpacing: 1 },
  storeHero: { alignItems: 'center', marginTop: 24, marginBottom: 40 },
  storeHeroIconBox: { width: 80, height: 80, borderRadius: 32, backgroundColor: '#fff', shadowColor: '#fed7aa', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.4, shadowRadius: 24, elevation: 8, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: '#fff0e6', transform: [{rotate: '3deg'}], marginBottom: 24 },
  storeHeroTitle: { fontSize: 32, fontWeight: '900', color: THEME.colors.text_primary, textAlign: 'center', marginBottom: 12 },
  storeHeroSubtitle: { fontSize: 14, color: THEME.colors.text_secondary, textAlign: 'center', paddingHorizontal: 16, lineHeight: 22 },
  storePkgBtn: { backgroundColor: '#fff', borderWidth: 2, borderColor: THEME.colors.border, borderRadius: 24, padding: 24, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  storePkgBtnSelected: { borderColor: THEME.colors.accent, backgroundColor: '#fff0e6' },
  storePkgPopularBadge: { position: 'absolute', top: -12, right: 24, backgroundColor: THEME.colors.accent, paddingHorizontal: 12, paddingVertical: 4, borderRadius: 12, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4, elevation: 2, zIndex: 10 },
  storePkgPopularText: { color: '#fff', fontSize: 10, fontWeight: 'bold', letterSpacing: 1 },
  storePkgIconBox: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  storePkgAmount: { fontSize: 20, fontWeight: '900', color: THEME.colors.text_primary },
  storePkgLabel: { fontSize: 10, fontWeight: 'bold', color: THEME.colors.text_secondary, textTransform: 'uppercase', marginTop: 2, letterSpacing: 1 },
  storePkgPrice: { fontSize: 20, fontWeight: 'bold', color: THEME.colors.text_primary },
  storeFooter: { position: 'absolute', bottom: 0, left: 0, right: 0, padding: 24, paddingTop: 32, backgroundColor: 'rgba(255, 255, 255, 0.95)' },
  storeCtaBtn: { width: '100%', height: 64, borderRadius: 32, backgroundColor: THEME.colors.bg_contrast, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12, shadowColor: '#fed7aa', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.4, shadowRadius: 24, elevation: 8 },
  storeCtaBtnDisabled: { backgroundColor: THEME.colors.bg_disabled, shadowOpacity: 0, elevation: 0 },
  storeCtaText: { color: '#fff', fontSize: 18, fontWeight: '900' },
  storeCtaTextDisabled: { color: THEME.colors.text_disabled }
});

// const CREDIT_PACKAGES = [
//     { id: 'pack_3', amount: 3, price: '$4.99', label: 'Starter' },
//     { id: 'pack_10', amount: 10, price: '$12.99', label: 'Popular', recommended: true }
// ];

/**
 * 将 RevenueCat 的 Package 数组转化为 UI 渲染所需的高级结构
 * @param {Array} rcPackages - 从 RevenueCat Offerings 获取的 packages 数组
 * @returns {Array} 格式化并排序后的套餐数组
 */
const formatCreditPackages = (rcPackages) => {
    if (!rcPackages || rcPackages.length === 0) return [];
  
    const formattedPackages = rcPackages.map(pkg => {
      // 1. 用正则从 identifier 中安全提取数字 
      // 例如从 "com.Pepster.echo.introcredits.10credits" 提取出 10
      const amountMatch = pkg.identifier.match(/(\d+)credits/i);
      const amount = amountMatch ? parseInt(amountMatch[1], 10) : 0;
  
      // 2. 根据数量动态分配营销文案 (Marketing Labels)
      let label = 'Starter';
      let recommended = false;
  
      if (amount === 10) {
        label = 'Popular';
        recommended = true; // 10个的利润率通常最高，打上高亮标签
      } else if (amount > 10) {
        label = 'Best Value';
      }
  
      // 3. 组装前端需要的对象
      return {
        id: pkg.identifier, // 作为 React FlatList/map 的 key
        amount: amount,
        // 💡 必须用 pkg.product.priceString，它会自动处理多国货币符号（￥, $, €）
        price: pkg.product?.priceString || 'N/A', 
        label: label,
        recommended: recommended,
        rawPackage: pkg // 🔥 极其重要：把 RevenueCat 原始对象塞进来，支付时要用！
      };
    });
  
    // 4. 按数量从小到大排序，确保 UI 展示顺序永远是 3 -> 10，不会乱
    return formattedPackages.sort((a, b) => a.amount - b.amount);
};

export function StoreScreen() {
    const navigation = useNavigation();

    const { profile } = useRegInfoContext();
    const currentCredits = useMemo(() => {
        return profile?.intro_credits ?? 0;
    }, [profile,]);

    const [creditPackages, setCreditPackages] = useState([]);
    const [selectedPkgId, setSelectedPkgId] = useState(null);
    const selectedPackage = useMemo(() => {
        return creditPackages.find(p => p.id === selectedPkgId);
    },[creditPackages, selectedPkgId,]);
    const hasSelection = !!selectedPackage;

    const onClose = useCallback(() => {
        navigation.goBack();
    }, [navigation, ]);

    const confirmPurchase = useCallback(async () => {
        try {
            if (selectedPackage.rawPackage){
                const { customerInfo } = await Purchases.purchasePackage(selectedPackage.rawPackage)

                if (
                    typeof customerInfo.entitlements.active["my_entitlement_identifier"] !==
                    "undefined"
                ) {
                    console.log(customerInfo);
                }
            }
            
        } catch (e) {
            if (!e.userCancelled) {
              console.error(e.message);
            }
        }
    }, [selectedPackage,]);

    useEffect(() => {
        (async () => {
            try{
                const offerings = await Purchases.getOfferings();
                console.log("Offering All Credits:");
                console.log(offerings.all.credits);
                const pkgs = offerings.all.credits.availablePackages;
                setCreditPackages(formatCreditPackages(pkgs));
            } catch (e) {
                console.log("Error fetching credits packages: " + e);
            }
        })();
    }, [setCreditPackages,]);

    return (
      <View style={styles.storeOverlay}>
        <View style={styles.storeBgOrb} />
        
        <SafeAreaView style={{ flex: 1 }} edges={['top', 'bottom']}>
          <View style={styles.storeHeader}>
            <TouchableOpacity onPress={onClose} style={styles.iconBtn}>
              <ArrowLeft size={24} color={THEME.colors.text_secondary} />
            </TouchableOpacity>
            <View style={styles.storeCreditsBadge}>
              <Coins size={14} color={THEME.colors.accent} />
              <Text style={styles.storeCreditsText}>{currentCredits} CREDITS</Text>
            </View>
          </View>
  
          <ScrollView contentContainerStyle={styles.screenContent}>
            <View style={styles.storeHero}>
              <View style={styles.storeHeroIconBox}>
                <Coins size={36} color={THEME.colors.accent} strokeWidth={1.5} />
              </View>
              <Text style={styles.storeHeroTitle}>Boost Your{'\n'}Seek Power</Text>
              <Text style={styles.storeHeroSubtitle}>Out of Seeks? Grab some Credits to keep discovering and connecting with nearby profiles!</Text>
            </View>
  
            <View style={{ gap: 16 }}>
              {creditPackages.map(pkg => {
                const isSelected = selectedPkgId === pkg.id;
                return (
                  <TouchableOpacity 
                    key={pkg.id}
                    onPress={() => setSelectedPkgId(pkg.id)}
                    style={[styles.storePkgBtn, isSelected && styles.storePkgBtnSelected]}
                    activeOpacity={0.8}
                  >
                    {pkg.recommended && (
                      <View style={styles.storePkgPopularBadge}>
                        <Text style={styles.storePkgPopularText}>POPULAR</Text>
                      </View>
                    )}
                    <View style={{flexDirection: 'row', alignItems: 'center', gap: 16}}>
                      <View style={[styles.storePkgIconBox, { backgroundColor: isSelected ? '#fff' : '#ffeadd' }]}>
                        <Coins size={24} color={isSelected ? THEME.colors.accent : THEME.colors.text_secondary} />
                      </View>
                      <View>
                        <Text style={styles.storePkgAmount}>{pkg.amount} Credits</Text>
                        <Text style={styles.storePkgLabel}>{pkg.label}</Text>
                      </View>
                    </View>
                    <Text style={[styles.storePkgPrice, isSelected && { color: THEME.colors.accent }]}>{pkg.price}</Text>
                  </TouchableOpacity>
                )
              })}
            </View>
          </ScrollView>
  
          <View style={styles.storeFooter}>
            <TouchableOpacity 
              disabled={!hasSelection}
              onPress={confirmPurchase}
              style={[styles.storeCtaBtn, !hasSelection && styles.storeCtaBtnDisabled]}
            >
              <Text style={[styles.storeCtaText, !hasSelection && styles.storeCtaTextDisabled]}>
                {hasSelection ? `Buy for ${selectedPackage.price}` : 'Select a Package'}
              </Text>
            </TouchableOpacity>
            <View style={styles.subLinksRow}>
              <TouchableOpacity><Text style={styles.subLinkText}>Terms</Text></TouchableOpacity>
              <TouchableOpacity><Text style={styles.subLinkText}>Privacy</Text></TouchableOpacity>
              <TouchableOpacity><Text style={styles.subLinkText}>Restore</Text></TouchableOpacity>
            </View>
          </View>
        </SafeAreaView>
      </View>
    );
}