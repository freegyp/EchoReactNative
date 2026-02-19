import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { 
  StyleSheet, View, Text, TouchableOpacity, TextInput, ScrollView, 
  StatusBar, Platform, KeyboardAvoidingView, Modal, Dimensions,
  ActivityIndicator, Animated, Easing
} from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { 
  MessageCircle, Heart, UserCircle, Plus, Send, ArrowLeft, ArrowRight,
  MoreHorizontal, Lock, ChevronRight, Camera, Coffee, Sun, Calendar, X, Check,
  Mail, Phone, CheckCircle, MessageSquare, Link, Copy, Globe, Search, Bookmark, 
  Sparkles, LogOut, Loader2, Cloud, ArrowDown, Star, Crown,
} from 'lucide-react-native';
import { SafeAreaProvider, SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import Purchases from 'react-native-purchases'

import { useRegInfoContext } from '@/wrappers/RegInfoContext';

import { THEME } from '@/constants';

const styles = StyleSheet.create({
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

const SUBSCRIPTION_FEATURES = [
    { icon: MessageCircle, text: "Unlimited Shadow Chat" },
    { icon: Star, text: "10 extra credits for Broker to get introduced to a match" }
];
  
// const PACKAGES = [
//     { id: '1_month', duration: '1 Month', price: '$9.99', label: 'Basic' },
//     { id: '3_months', duration: '3 Months', price: '$29.99', label: 'Best Value', recommended: true }
// ];

export function SubscriptionScreen() {
    const { markFreeSubscription } = useRegInfoContext();

    const [packages, setPackages] = useState([]);

    const [selectedPkgId, setSelectedPkgId] = useState(null);
    const selectedPackage = useMemo(() => {
        return packages.find(p => p.id === selectedPkgId);
    }, [packages, selectedPkgId,])
    const hasSelection = !!selectedPackage;

    const onClose = useCallback(() => {
        markFreeSubscription();
    }, [markFreeSubscription]);

    const makePurchase = useCallback(async () => {
        try {
            if (selectedPackage.pkg){
                const { customerInfo } = await Purchases.purchasePackage(selectedPackage.pkg)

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
                console.log(offerings.current.monthly);
                console.log(offerings.current.monthly.product.identifier);
                console.log(offerings.current.threeMonth);
                console.log(offerings.current.threeMonth.product.identifier);
                setPackages([
                    {
                        id: offerings.current.monthly.product.identifier,
                        duration: "1 Month",
                        price: offerings.current.monthly.product.priceString,
                        label: offerings.current.monthly.product.title,
                        pkg: offerings.current.monthly,
                    },
                    {
                        id: offerings.current.threeMonth.product.identifier,
                        duration: "3 Months",
                        price: offerings.current.threeMonth.product.priceString,
                        label: offerings.current.threeMonth.product.title,
                        pkg: offerings.current.threeMonth,
                    },
                ]);
            } catch (e) {
    
            }
        })();
    }, []);
  
    return (
        <Modal animationType="slide" transparent={false} visible={true} onRequestClose={onClose}>
          <SafeAreaView style={{ flex: 1, backgroundColor: THEME.colors.bg_paper }}>
            {/* Header */}
            <View style={styles.subHeader}>
              <TouchableOpacity onPress={onClose} style={styles.closeButton}>
                <X size={24} color={THEME.colors.text_secondary} />
              </TouchableOpacity>
              <View style={styles.proBadge}>
                <Text style={styles.proBadgeText}>PRO TIER</Text>
              </View>
            </View>
    
            <ScrollView contentContainerStyle={styles.subScrollContent}>
              {/* Hero */}
              <View style={styles.subHero}>
                <View style={styles.crownIconContainer}>
                  <Crown size={40} color={THEME.colors.bg_contrast} fill={THEME.colors.bg_contrast} />
                </View>
                <Text style={styles.subHeroTitle}>Unlock Echo's{'\n'}Full Potential</Text>
                <Text style={styles.subHeroSubtitle}>Get the ultimate toolkit for social reconnaissance.</Text>
              </View>
    
              {/* Features */}
              <View style={styles.featuresList}>
                {SUBSCRIPTION_FEATURES.map((f, i) => (
                  <View key={i} style={styles.featureRow}>
                    <View style={styles.featureIconBox}>
                      <f.icon size={20} color={THEME.colors.accent} strokeWidth={2.5} />
                    </View>
                    <Text style={styles.featureText}>{f.text}</Text>
                    <CheckCircle size={18} color="#10b981" style={{marginLeft: 'auto'}} />
                  </View>
                ))}
              </View>
    
              {/* Packages */}
              <View style={styles.packagesContainer}>
                {packages.map(pkg => {
                  const isSelected = selectedPkgId === pkg.id;
                  return (
                    <TouchableOpacity 
                      key={pkg.id} 
                      style={[
                        styles.packageCard, 
                        isSelected && styles.packageCardSelected
                      ]}
                      onPress={() => setSelectedPkgId(pkg.id)}
                      activeOpacity={0.9}
                    >
                      {pkg.recommended && (
                        <View style={styles.bestValueBadge}>
                          <Text style={styles.bestValueText}>BEST VALUE</Text>
                        </View>
                      )}
                      <View style={styles.packageContent}>
                        <View>
                          <Text style={[styles.packageDuration, isSelected && { color: THEME.colors.accent }]}>{pkg.duration}</Text>
                          <Text style={styles.packagePrice}>{pkg.price}</Text>
                          <Text style={styles.packageBilling}>Billed {pkg.duration.toLowerCase()}</Text>
                        </View>
                        <View style={[styles.radioCircle, isSelected && styles.radioCircleSelected]}>
                          {isSelected && <Check size={14} color="#fff" strokeWidth={3} />}
                        </View>
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </ScrollView>
    
            {/* Footer CTA & Legal */}
            <View style={styles.subFooter}>
              <TouchableOpacity 
                style={[
                  styles.subCtaButton,
                  !hasSelection && styles.subCtaButtonDisabled // Apply disabled style
                ]}
                disabled={!hasSelection}
                onPress={makePurchase}
              >
                {hasSelection ? (
                  <>
                    <Text style={styles.subCtaText}>Subscribe Now</Text>
                    <View style={styles.dotSeparator} />
                    <Text style={styles.subCtaPrice}>{selectedPackage.price}/{selectedPackage.duration === '1 Month' ? 'mo' : 'qtr'}</Text>
                  </>
                ) : (
                  <Text style={styles.subCtaTextDisabled}>Select a Plan</Text>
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