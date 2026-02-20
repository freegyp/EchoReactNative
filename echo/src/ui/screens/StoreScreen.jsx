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
    // --- NEW: Store View Styles ---
    storePackageContent: { backgroundColor: '#fff', borderRadius: 24, padding: 24, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderWidth: 1, borderColor: THEME.colors.border },
    storePkgLeft: { flexDirection: 'row', alignItems: 'center', gap: 16 },
    storePkgIconBox: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
    storePkgAmount: { fontSize: 20, fontWeight: '900', color: THEME.colors.text_primary },
    storePkgLabel: { fontSize: 12, fontWeight: 'bold', color: THEME.colors.text_secondary, textTransform: 'uppercase', marginTop: 2, letterSpacing: 0.5 },
    storePkgPrice: { fontSize: 20, fontWeight: 'bold', color: THEME.colors.text_primary },
    buyCreditsContainer: { marginTop: 32 },
    buyCreditsButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: '#fff', height: 56, borderRadius: 28, borderWidth: 2, borderColor: THEME.colors.accent, gap: 8 },
    buyCreditsText: { color: THEME.colors.accent, fontSize: 16, fontWeight: 'bold' },

    subHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 24 },
    closeButton: { padding: 8, borderRadius: 20, borderWidth: 1, borderColor: THEME.colors.border, backgroundColor: '#fff' },
    proBadge: { backgroundColor: '#fff0e6', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 12 },
    proBadgeText: { color: THEME.colors.accent, fontSize: 10, fontWeight: 'bold', letterSpacing: 1 },
    subScrollContent: { paddingHorizontal: 24, paddingBottom: 120 },
    subHero: { alignItems: 'center', marginVertical: 16 },
    crownIconContainer: { width: 80, height: 80, borderRadius: 40, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', marginBottom: 16, shadowColor: '#fed7aa', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.3, shadowRadius: 16, elevation: 8, borderWidth: 2, borderColor: '#fff0e6' },
    subHeroTitle: { fontSize: 28, fontWeight: '900', color: THEME.colors.text_primary, textAlign: 'center', marginBottom: 8 },
    subHeroSubtitle: { fontSize: 16, color: THEME.colors.text_secondary, textAlign: 'center', maxWidth: '80%', lineHeight: 22 },
    featuresList: { marginVertical: 32 },
    featureRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 16, backgroundColor: '#fff', padding: 16, borderRadius: 20, borderWidth: 1, borderColor: THEME.colors.border },
    featureIconBox: { width: 40, height: 40, borderRadius: 12, backgroundColor: '#ffeadd', alignItems: 'center', justifyContent: 'center', marginRight: 16 },
    featureText: { fontSize: 14, fontWeight: 'bold', color: THEME.colors.text_primary, flex: 1 },
    packagesContainer: { gap: 16 },
    packageCard: { padding: 4, borderRadius: 28, borderWidth: 2, borderColor: 'transparent' },
    packageCardSelected: { borderColor: THEME.colors.accent, backgroundColor: '#fff0e6' },
    packageContent: { backgroundColor: '#fff', borderRadius: 24, padding: 20, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderWidth: 1, borderColor: THEME.colors.border },
    bestValueBadge: { position: 'absolute', top: -12, right: 24, backgroundColor: THEME.colors.accent, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 12, zIndex: 10 },
    bestValueText: { color: '#fff', fontSize: 10, fontWeight: 'bold', letterSpacing: 1 },
    packageDuration: { fontSize: 12, fontWeight: 'bold', color: THEME.colors.text_secondary, textTransform: 'uppercase', marginBottom: 4 },
    packagePrice: { fontSize: 24, fontWeight: '900', color: THEME.colors.text_primary },
    packageBilling: { fontSize: 12, color: THEME.colors.text_secondary, marginTop: 4 },
    radioCircle: { width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: '#d6d3d1', alignItems: 'center', justifyContent: 'center' },
    radioCircleSelected: { backgroundColor: THEME.colors.accent, borderColor: THEME.colors.accent },
    subFooter: { position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: 'rgba(255,255,255,0.95)', borderTopWidth: 1, borderTopColor: THEME.colors.border, padding: 24 },
    subCtaButton: { backgroundColor: THEME.colors.bg_contrast, height: 56, borderRadius: 28, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', shadowColor: '#fed7aa', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.4, shadowRadius: 16, elevation: 8, marginBottom: 24 },
    subCtaButtonDisabled: { backgroundColor: THEME.colors.bg_disabled, shadowOpacity: 0, elevation: 0 },
    subCtaText: { color: '#fff', fontSize: 18, fontWeight: 'bold' },
    subCtaTextDisabled: { color: THEME.colors.text_disabled, fontSize: 18, fontWeight: 'bold' },
    dotSeparator: { width: 4, height: 4, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.5)', marginHorizontal: 8 },
    subCtaPrice: { color: 'rgba(255,255,255,0.9)', fontSize: 16, fontWeight: '500' },
    legalLinksRow: { flexDirection: 'row', justifyContent: 'space-around', paddingHorizontal: 16 },
    legalLinkText: { fontSize: 10, fontWeight: 'bold', color: THEME.colors.text_secondary, textTransform: 'uppercase' },
    
    // Subscription Button in Profile
    subscriptionButtonContainer: { marginTop: 32, marginBottom: 16 },
    subscriptionButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: THEME.colors.accent, height: 56, borderRadius: 28, shadowColor: '#fed7aa', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8, elevation: 4, gap: 8 },
    subscriptionButtonText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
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
      <Modal animationType="slide" transparent={false} visible={true} onRequestClose={onClose}>
        <SafeAreaView style={{ flex: 1, backgroundColor: THEME.colors.bg_paper }}>
          <View style={styles.subHeader}>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <X size={24} color={THEME.colors.text_secondary} />
            </TouchableOpacity>
            <View style={[styles.proBadge, { flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, borderColor: '#ffedd5' }]}>
              <Coins size={14} color={THEME.colors.accent} />
              <Text style={styles.proBadgeText}>{`${profile?.attributes?.intro_credits ?? 0} CREDITS`}</Text>
            </View>
          </View>
  
          <ScrollView contentContainerStyle={styles.subScrollContent}>
            <View style={styles.subHero}>
              <View style={styles.crownIconContainer}>
                <Coins size={40} color={THEME.colors.bg_contrast} fill={THEME.colors.bg_contrast} />
              </View>
              <Text style={styles.subHeroTitle}>Get More{'\n'}Introductions</Text>
              <Text style={styles.subHeroSubtitle}>Use credits to have the Broker introduce you to high-quality matches.</Text>
            </View>
  
            <View style={styles.packagesContainer}>
              {creditPackages.map(pkg => {
                const isSelected = selectedPkgId === pkg.id;
                return (
                  <TouchableOpacity 
                    key={pkg.id} 
                    style={[styles.packageCard, isSelected && styles.packageCardSelected]}
                    onPress={() => setSelectedPkgId(pkg.id)}
                    activeOpacity={0.9}
                  >
                    {pkg.recommended && (
                      <View style={styles.bestValueBadge}>
                        <Text style={styles.bestValueText}>POPULAR</Text>
                      </View>
                    )}
                    <View style={styles.storePackageContent}>
                      <View style={styles.storePkgLeft}>
                        <View style={[styles.storePkgIconBox, isSelected ? {backgroundColor: '#fff0e6'} : {backgroundColor: '#f5e6e0'}]}>
                          <Coins size={24} color={isSelected ? THEME.colors.accent : THEME.colors.text_secondary} />
                        </View>
                        <View>
                          <Text style={styles.storePkgAmount}>{pkg.amount} Credits</Text>
                          <Text style={styles.storePkgLabel}>{pkg.label}</Text>
                        </View>
                      </View>
                      <Text style={[styles.storePkgPrice, isSelected && { color: THEME.colors.accent }]}>
                        {pkg.price}
                      </Text>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          </ScrollView>
  
          <View style={styles.subFooter}>
            <TouchableOpacity 
              style={[styles.subCtaButton, !hasSelection && styles.subCtaButtonDisabled]}
              disabled={!hasSelection}
              onPress={confirmPurchase}
            >
              {hasSelection ? (
                <Text style={styles.subCtaText}>Buy for {selectedPackage.price}</Text>
              ) : (
                <Text style={styles.subCtaTextDisabled}>Select a Package</Text>
              )}
            </TouchableOpacity>
            <View style={styles.legalLinksRow}>
              <TouchableOpacity><Text style={styles.legalLinkText}>Terms of Service</Text></TouchableOpacity>
              <TouchableOpacity><Text style={styles.legalLinkText}>Privacy Policy</Text></TouchableOpacity>
              <TouchableOpacity><Text style={styles.legalLinkText}>Restore Purchases</Text></TouchableOpacity>
            </View>
          </View>
        </SafeAreaView>
      </Modal>
    );
}