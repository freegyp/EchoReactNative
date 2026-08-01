import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { 
  StyleSheet, View, Text, TouchableOpacity, TextInput, ScrollView, 
  StatusBar, Platform, KeyboardAvoidingView, Modal, Dimensions,
  ActivityIndicator, Animated, Easing
} from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { useNavigation } from '@react-navigation/native';
import { 
  MessageSquare, MessageCircle, Users, UserCircle, Send, Lock, Unlock,
  Copy, Zap, Camera, Clock, ArrowLeft, Phone, Mail, Plus,
  CheckCircle, PenTool, Heart, Sun, ArrowRight as ArrowRightIcon, X, Link as LinkIcon, 
  Search, Sparkles, LogOut, Compass, BrainCircuit, Activity, BookOpen, Cpu, Wand2, Trash2,
  Shield, Layers, Crown, Star, Check
} from 'lucide-react-native';
import Svg, { Path } from 'react-native-svg';
import { SafeAreaProvider, SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import Purchases from 'react-native-purchases'

import { useRegInfoContext } from '@/wrappers/RegInfoContext';

import { THEME } from '@/constants';

const styles = StyleSheet.create({
  subscriptionOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: '#1c1917', zIndex: 200 },
  subBgOrb1: { position: 'absolute', top: '-10%', right: '-20%', width: 400, height: 400, borderRadius: 200, backgroundColor: THEME.colors.bg_contrast, opacity: 0.15 },
  subBgOrb2: { position: 'absolute', bottom: '-10%', left: '-10%', width: 300, height: 300, borderRadius: 150, backgroundColor: '#f43f5e', opacity: 0.1 },
  subHeader: { height: 64, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 24, zIndex: 10 },
  subProBadge: { paddingHorizontal: 12, paddingVertical: 4, backgroundColor: 'rgba(244, 63, 94, 0.2)', borderRadius: 16, borderWidth: 1, borderColor: 'rgba(244, 63, 94, 0.3)' },
  subProBadgeText: { fontSize: 10, fontWeight: 'bold', color: '#fb7185', letterSpacing: 2 },
  subCloseBtn: { padding: 8, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.1)' },
  subScroll: { flexGrow: 1, paddingHorizontal: 24, paddingBottom: 160 },
  subHeroBox: { alignItems: 'center', paddingTop: 16, marginBottom: 32 },
  subCrownIcon: { width: 80, height: 80, borderRadius: 32, backgroundColor: THEME.colors.bg_contrast, alignItems: 'center', justifyContent: 'center', marginBottom: 24, transform: [{rotate: '3deg'}], borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)' },
  subTitle: { fontSize: 32, fontWeight: '900', color: '#fff', textAlign: 'center', marginBottom: 12 },
  subSubtitle: { fontSize: 14, color: '#a8a29e', textAlign: 'center', lineHeight: 22, paddingHorizontal: 16 },
  subFeatureBox: { backgroundColor: 'rgba(255,255,255,0.05)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)', borderRadius: 24, padding: 20, flexDirection: 'row', gap: 16, marginBottom: 16 },
  subFeatureIconWrapper: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  subFeatureTitle: { fontSize: 16, fontWeight: 'bold', color: '#fff', marginBottom: 4 },
  subFeatureDesc: { fontSize: 12, color: '#a8a29e', lineHeight: 18 },
  subPkgContainer: { marginTop: 16, gap: 12 },
  subPkgBtn: { padding: 2, borderRadius: 24, borderWidth: 2 },
  subPkgBtnSelected: { borderColor: '#f43f5e', backgroundColor: 'rgba(244, 63, 94, 0.1)' },
  subPkgBtnUnselected: { borderColor: 'transparent', backgroundColor: 'rgba(255,255,255,0.05)' },
  subPkgContent: { padding: 20, borderRadius: 20, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  subPkgDuration: { fontSize: 12, fontWeight: '900', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 4 },
  subPkgPrice: { fontSize: 24, fontWeight: '900', color: '#fff' },
  subPkgBilling: { fontSize: 10, color: '#78716c', marginTop: 4 },
  subPkgRadio: { width: 24, height: 24, borderRadius: 12, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  subPkgRadioSelected: { borderColor: '#f43f5e', backgroundColor: '#f43f5e' },
  subPkgRadioUnselected: { borderColor: '#57534e' },
  subBestValueBadge: { position: 'absolute', top: -10, right: 24, backgroundColor: '#f43f5e', paddingHorizontal: 12, paddingVertical: 4, borderRadius: 12, zIndex: 10, elevation: 4 },
  subBestValueText: { color: '#fff', fontSize: 10, fontWeight: 'bold', letterSpacing: 1 },
  subFooter: { position: 'absolute', bottom: 0, left: 0, right: 0, padding: 24, paddingTop: 32, backgroundColor: 'rgba(28, 25, 23, 0.95)' }, 
  subCtaBtn: { width: '100%', height: 64, borderRadius: 32, backgroundColor: THEME.colors.bg_contrast, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12 },
  subCtaBtnDisabled: { backgroundColor: 'rgba(255,255,255,0.1)' },
  subCtaText: { color: '#fff', fontSize: 18, fontWeight: '900' },
  subCtaPrice: { color: 'rgba(255,255,255,0.8)', fontSize: 14, fontWeight: '500', marginLeft: 8, borderLeftWidth: 1, borderLeftColor: 'rgba(255,255,255,0.2)', paddingLeft: 12 },
  subLinksRow: { flexDirection: 'row', justifyContent: 'center', gap: 24, marginTop: 16 },
  subLinkText: { fontSize: 10, color: '#78716c', fontWeight: 'bold', textTransform: 'uppercase', letterSpacing: 1 },
});

// const SUBSCRIPTION_FEATURES = [
//     { icon: MessageCircle, text: "Unlimited Shadow Chat" },
//     { icon: Star, text: "10 extra credits for Broker to get introduced to a match" }
// ];
  
// const PACKAGES = [
//     { id: '1_month', duration: '1 Month', price: '$9.99', label: 'Basic' },
//     { id: '3_months', duration: '3 Months', price: '$29.99', label: 'Best Value', recommended: true }
// ];

export function SubscriptionScreen() {
    const navigation = useNavigation();

    const { markFreemiumSubscription, profile, subscriptionMarked } = useRegInfoContext();

    const [packages, setPackages] = useState([]);

    const [selectedPkgId, setSelectedPkgId] = useState(null);
    const selectedPackage = useMemo(() => {
        return packages.find(p => p.id === selectedPkgId);
    }, [packages, selectedPkgId,])
    const hasSelection = !!selectedPackage;

    const onClose = useCallback(() => {
        if (!subscriptionMarked) {
          markFreemiumSubscription();
        }else{
          navigation.goBack();
        }
    }, [ navigation, subscriptionMarked, markFreemiumSubscription]);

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
                console.log(offerings.all.credits);
                setPackages([
                    {
                        id: offerings.current.monthly.product.identifier,
                        duration: "1 Month",
                        billing: 'Billed monthly',
                        price: offerings.current.monthly.product.priceString,
                        label: offerings.current.monthly.product.title,
                        pkg: offerings.current.monthly,
                    },
                    {
                        id: offerings.current.threeMonth.product.identifier,
                        duration: "3 Months",
                        billing: 'Billed quarterly',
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
      <View style={styles.subscriptionOverlay}>
        <View style={styles.subBgOrb1} />
        <View style={styles.subBgOrb2} />
        
        <SafeAreaView style={{flex: 1}} edges={['top', 'bottom']}>
          <View style={styles.subHeader}>
            <View style={styles.subProBadge}>
              <Text style={styles.subProBadgeText}>PRO TIER</Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.subCloseBtn}>
              <X size={20} color="rgba(255,255,255,0.7)" />
            </TouchableOpacity>
          </View>
  
          <ScrollView style={{flex: 1}} contentContainerStyle={styles.subScroll}>
            <View style={styles.subHeroBox}>
              <View style={styles.subCrownIcon}>
                <Crown size={40} color="#fff" strokeWidth={1.5} />
              </View>
              <Text style={styles.subTitle}>Echo Plus</Text>
              <Text style={styles.subSubtitle}>Unlock the depths of your mind and resonate without limits.</Text>
            </View>
  
            <View style={{ marginBottom: 32 }}>
              <View style={styles.subFeatureBox}>
                <View style={[styles.subFeatureIconWrapper, { backgroundColor: 'rgba(255, 159, 137, 0.2)' }]}>
                  <BookOpen size={20} color="#ff9f89" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.subFeatureTitle}>Deep Reflection</Text>
                  <Text style={styles.subFeatureDesc}>Expand your Sanctuary. Up to 5 entries daily, plus exclusive <Text style={{color: '#ff9f89', fontWeight: 'bold'}}>Psychological Profile Reports</Text>.</Text>
                </View>
              </View>
  
              <View style={styles.subFeatureBox}>
                <View style={[styles.subFeatureIconWrapper, { backgroundColor: 'rgba(244, 63, 94, 0.2)' }]}>
                  <Search size={20} color="#fb7185" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.subFeatureTitle}>Limitless Resonance</Text>
                  <Text style={styles.subFeatureDesc}><Text style={{color: '#fb7185', fontWeight: 'bold'}}>15 exclusive Credits</Text> monthly. Never hesitate to spark a connection.</Text>
                </View>
              </View>
  
              <View style={styles.subFeatureBox}>
                <View style={[styles.subFeatureIconWrapper, { backgroundColor: 'rgba(245, 158, 11, 0.2)' }]}>
                  <Compass size={20} color="#fbbf24" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.subFeatureTitle}>Personalized Oracle</Text>
                  <Text style={styles.subFeatureDesc}><Text style={{color: '#fbbf24', fontWeight: 'bold'}}>Unlock free-text input</Text>. Ask specific, scenario-based questions for precise AI guidance.</Text>
                </View>
              </View>
            </View>
  
            <View style={styles.subPkgContainer}>
              {packages.map(pkg => {
                const isSelected = selectedPkgId === pkg.id;
                return (
                  <TouchableOpacity 
                    key={pkg.id} 
                    onPress={() => setSelectedPkgId(pkg.id)}
                    style={[styles.subPkgBtn, isSelected ? styles.subPkgBtnSelected : styles.subPkgBtnUnselected]}
                    activeOpacity={0.8}
                  >
                    {pkg.recommended && (
                      <View style={styles.subBestValueBadge}>
                        <Text style={styles.subBestValueText}>BEST VALUE</Text>
                      </View>
                    )}
                    <View style={styles.subPkgContent}>
                      <View>
                        <Text style={[styles.subPkgDuration, isSelected ? { color: '#fb7185' } : { color: '#a8a29e' }]}>{pkg.duration}</Text>
                        <View style={{flexDirection: 'row', alignItems: 'baseline'}}>
                          <Text style={styles.subPkgPrice}>{pkg.price}</Text>
                        </View>
                        <Text style={styles.subPkgBilling}>{pkg.billing}</Text>
                      </View>
                      <View style={[styles.subPkgRadio, isSelected ? styles.subPkgRadioSelected : styles.subPkgRadioUnselected]}>
                        {isSelected && <Check size={14} color="#fff" strokeWidth={3} />}
                      </View>
                    </View>
                  </TouchableOpacity>
                )
              })}
            </View>
          </ScrollView>
  
          <View style={styles.subFooter}>
            <TouchableOpacity style={styles.subCtaBtn} activeOpacity={0.8} disabled={!hasSelection} onPress={makePurchase}>
              <Text style={styles.subCtaText}>Subscribe Now</Text>
              {selectedPackage && <Text style={styles.subCtaPrice}>{selectedPackage.price}</Text>}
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