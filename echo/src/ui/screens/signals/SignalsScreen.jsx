import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { 
  StyleSheet, Text, View, ScrollView, TouchableOpacity, Image,
  TextInput, ImageBackground, Dimensions, FlatList, ActivityIndicator, Keyboard
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { 
    ChevronRight, X, Flame, ShieldAlert, RefreshCw,
    Images, Search, Users, Zap, Sparkles, Mic, Send, Compass, Eye, MessageCircle
} from 'lucide-react-native';
import Animated, { 
  FadeIn, FadeOut, FadeInDown, FadeOutUp, FadeInUp, FadeOutDown, FadeInRight, FadeOutLeft,
  Layout, useSharedValue, useAnimatedStyle, withTiming, Easing, ZoomIn, withRepeat
} from 'react-native-reanimated';
import { useNavigation } from '@react-navigation/native';

import { getFirestore, collection, doc, query, where, orderBy, onSnapshot, deleteDoc } from 'firebase/firestore';

import { BubbleAPI, ContactsAPI, FeedsAPI } from '@/api';
import { useSignalsContext } from '@/wrappers/SignalsContext';
import { useFirebaseAuthContext } from '@/wrappers/FirebaseAuthContext';
import { useVoiceContext } from '@/wrappers/VoiceContext'; 

import { THEME } from '@/constants';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const CARD_WIDTH = SCREEN_WIDTH - 40;

// =====================================================================
// 🌟 新增：极简呼吸灯包裹组件 (用于引导用户点击)
// =====================================================================
const PulseWrapper = ({ children }) => {
  const scale = useSharedValue(1);
  useEffect(() => {
    scale.value = withRepeat(
      withTiming(1.03, { duration: 1000, easing: Easing.inOut(Easing.ease) }),
      -1, // 无限循环
      true // 往复运动
    );
  }, []);
  const animatedStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  return <Animated.View style={animatedStyle}>{children}</Animated.View>;
};

// =====================================================================
// 1. 气泡组件 (Targeted Signals)
// =====================================================================
const BubbleItem = ({ data, onExpire, onRespond }) => {
  const initialSeconds = useMemo(() => {
    const diff = Math.floor((new Date(data.expiresAt).getTime() - Date.now()) / 1000);
    return diff > 0 ? diff : 0;
  }, [data.expiresAt]);

  const [timeLeft, setTimeLeft] = useState(initialSeconds);
  const progress = useSharedValue(1);

  useEffect(() => {
    if (timeLeft <= 0) { onExpire(data.id); return; }
    progress.value = withTiming(0, { duration: timeLeft * 1000, easing: Easing.linear });
    const timer = setInterval(() => setTimeLeft(p => p > 0 ? p - 1 : 0), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => { if (timeLeft === 0) onExpire(data.id); }, [timeLeft]);

  const formatTime = (totalSeconds) => {
    const d = Math.floor(totalSeconds / 86400); 
    const h = Math.floor((totalSeconds % 86400) / 3600);
    const m = Math.floor((totalSeconds % 3600) / 60);
    const s = totalSeconds % 60;
    if (d > 0) return `${d}d ${h}h`;
    if (h > 0) return `${h}h ${m}m`;
    if (m >= 10) return `${m}m`;
    return `${m}m ${s}s`;
  };
  
  const config = useMemo(() => {
    switch (data.type) {
      case 'System Probe': return { color: THEME.colors.accent, icon: Flame };
      case 'Phantom Probe V2': 
      case 'Phantom Probe': return { color: '#8b5cf6', icon: Zap }; 
      case 'Direct Message': return { color: '#3b82f6', icon: MessageCircle }; 
      case 'Probe Reply': return { color: '#f59e0b', icon: Sparkles }; 
      default: return { color: THEME.colors.text_primary, icon: Flame };
    }
  }, [data.type]);

  const IconComponent = config.icon;

  const animatedLifelineStyle = useAnimatedStyle(() => ({
    width: `${progress.value * 100}%`,
  }));

  return (
    <Animated.View entering={FadeInDown} exiting={FadeOutUp} layout={Layout.springify()} style={styles.bubbleCard}>
      <TouchableOpacity activeOpacity={0.7} onPress={() => onRespond(data)} style={styles.bubbleContent}>
        <View style={styles.bubbleLeft}>
          <View style={[styles.iconWrapper, { backgroundColor: config.color + '15' }]}>
            <IconComponent size={16} color={config.color} />
          </View>
          <View style={{ flex: 1, marginLeft: 10 }}>
            <Text style={styles.bubbleTitle} numberOfLines={1}>
                {data.type === 'Direct Message' ? `Message from ${data.sender_name}` : `"${data.prompt}"`}
            </Text>
            <Text style={styles.compactContextText}>
              {data.type === 'Direct Message' ? 'Encrypted Direct Link' : 'Echo Resonance'}
            </Text>
          </View>
        </View>
        <View style={styles.bubbleRight}>
          <Text style={[styles.timeRemaining, timeLeft < 60 && { color: THEME.colors.accent }]}>{formatTime(timeLeft)}</Text>
          <ChevronRight size={16} color={THEME.colors.text_disabled} />
        </View>
      </TouchableOpacity>
      <View style={styles.lifelineContainer}>
        <Animated.View style={[styles.lifelineBar, animatedLifelineStyle, { backgroundColor: config.color }]} />
      </View>
    </Animated.View>
  );
};

const REACTION_POOLS = [
    ["🔥 Fire", "💳 Need This", "🤮 Hard Pass", "👀 Cop the Vibe"],
    ["🥶 Cold", "🏃 Run", "🤨 Sus", "📸 Based"],
    ["🥺 Wholesome", "❤️ Love It", "✨ Vibe", "💀 Bruh"]
];

// =====================================================================
// 2. The Void (FeedItem) - 现已升级为“单张纸牌”
// =====================================================================
const FeedItem = ({ data, onNextCard }) => {
  const { requestVoiceInput } = useVoiceContext(); 

  const [selectedReaction, setSelectedReaction] = useState(null);
  const [currentImageIdx, setCurrentImageIdx] = useState(0);
  const [poolIndex, setPoolIndex] = useState(() => Math.floor(Math.random() * REACTION_POOLS.length));

  const [showCustomInput, setShowCustomInput] = useState(false);
  const [customText, setCustomText] = useState('');

  const handleSwapReactions = () => {
    setPoolIndex(prev => (prev + 1) % REACTION_POOLS.length);
  };

  const submitReactionToVoid = (text, isCustom = false) => {
      FeedsAPI.reactToFeed({
          image_id: data.id,
          reaction: text,
          is_custom: isCustom, 
          context: data.subreddit 
      }).catch(err => console.log("Feed reaction silently failed", err));
  };

  const triggerNext = () => {
    // 延迟 800ms 翻页，让用户能看清自己刚刚发出的 Signal 动效
    setTimeout(() => {
      onNextCard();
    }, 800);
  };

  const handleReactionPress = (idx, reactionText) => {
      if (selectedReaction !== null) return; 
      setSelectedReaction(idx);
      submitReactionToVoid(reactionText, false);
      triggerNext();
  };
  
  const handleCustomSubmit = () => {
      if (!customText.trim() || selectedReaction !== null) return;
      setSelectedReaction('custom'); 
      setShowCustomInput(false); 
      submitReactionToVoid(customText.trim(), true);
      triggerNext();
  };

  const renderMedia = ({ item }) => {
    // 💡 直接写死具体的物理像素高度，彻底干掉 flex 坍塌！
    const CARD_HEIGHT = 460; 
    const INNER_WIDTH = CARD_WIDTH - 8; 
  
    return (
      <View style={{ width: INNER_WIDTH, height: CARD_HEIGHT, overflow: 'hidden' }}>
        
        {/* 💡 弃用极其容易出 Bug 的 ImageBackground，换成最底层的 Image + 绝对定位 */}
        <Image 
          source={{ uri: item.url }} 
          style={{ 
            width: INNER_WIDTH, 
            height: CARD_HEIGHT, 
            position: 'absolute', // 把它当背景贴在最底层
            top: 0,
            left: 0
          }} 
          resizeMode="cover"
        />
        
        {/* 💡 蒙层和文字作为 Image 的兄弟节点，盖在上面 */}
        <View style={[styles.darkOverlay, { width: INNER_WIDTH }]} />
        
        {selectedReaction === null && (
          <Animated.View entering={FadeIn.delay(300)} style={styles.overlayHint}>
            <Text style={styles.overlayHintText}>A mind is hidden here...</Text>
          </Animated.View>
        )}
      </View>
    );
  };

  return (
    <View style={styles.feedCardWrapper}>
      <View style={styles.feedCardContainer}>
        <View style={styles.galleryWrapper}>
          <FlatList
            data={data.media}
            renderItem={renderMedia}
            keyExtractor={(_, i) => i.toString()}
            horizontal pagingEnabled showsHorizontalScrollIndicator={false}
            onMomentumScrollEnd={(e) => {
              const idx = Math.round(e.nativeEvent.contentOffset.x / (CARD_WIDTH - 8));
              setCurrentImageIdx(idx);
            }}
          />
        </View>
  
        <View style={styles.feedInner}>
          <View style={styles.feedHeader}>
            {data.media.length > 1 ? (
              <View style={styles.mediaCountBadge}>
                <Images size={12} color="#fff" style={{ marginRight: 4 }} />
                <Text style={styles.mediaCountText}>{currentImageIdx + 1} / {data.media.length}</Text>
              </View>
            ) : <View />}
          </View>
          
          <View style={styles.feedFooter}>
            {showCustomInput && selectedReaction === null ? (
                <Animated.View entering={FadeInDown.duration(200)} style={styles.customInputWrapper}>
                    <TextInput
                        style={styles.customInput}
                        placeholder="Send a whisper under the mask..."
                        placeholderTextColor="rgba(255,255,255,0.4)"
                        value={customText} onChangeText={setCustomText} autoFocus
                    />
                    <TouchableOpacity style={styles.customMicBtn} onPress={() => { requestVoiceInput((text) => { setCustomText(prev => prev ? `${prev} ${text}` : text); }); }}>
                        <Mic size={18} color="#fff" />
                    </TouchableOpacity>
                    <TouchableOpacity style={[styles.customSubmitBtn, !customText.trim() && { opacity: 0.5 }]} disabled={!customText.trim()} onPress={handleCustomSubmit}>
                        <Send size={16} color="#000" />
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.customCancelBtn} onPress={() => setShowCustomInput(false)}>
                        <X size={18} color="rgba(255,255,255,0.6)" />
                    </TouchableOpacity>
                </Animated.View>
            ) : (
                <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
                  <View style={styles.reactionsRow}>
                    {REACTION_POOLS[poolIndex].map((reaction, idx) => {
                      const isSelected = selectedReaction === idx;
                      const hasReacted = selectedReaction !== null;
                      const isDimmed = hasReacted && !isSelected; 
                      return (
                        <TouchableOpacity 
                          key={idx} activeOpacity={0.6} disabled={hasReacted} 
                          onPress={() => handleReactionPress(idx, reaction)}
                          style={[styles.reactionBtn, isSelected && styles.reactionBtnActive, isDimmed && { opacity: 0.3, borderColor: 'transparent' }]}
                        >
                          <Text style={[styles.reactionText, isSelected && styles.reactionTextActive]}>{reaction}</Text>
                        </TouchableOpacity>
                      );
                    })}
                    {/* 用呼吸灯包裹最重要的动作入口 */}
                    <PulseWrapper>
                      <TouchableOpacity 
                          activeOpacity={0.6} disabled={selectedReaction !== null} onPress={() => setShowCustomInput(true)}
                          style={[
                              styles.reactionBtn, { backgroundColor: 'rgba(255,255,255,0.2)', borderStyle: 'dashed' },
                              selectedReaction === 'custom' && styles.reactionBtnActive,
                              (selectedReaction !== null && selectedReaction !== 'custom') && { opacity: 0.3, borderColor: 'transparent' }
                          ]}
                      >
                          <Text style={[styles.reactionText, selectedReaction === 'custom' && styles.reactionTextActive]}>
                              {selectedReaction === 'custom' ? `"${customText}"` : "✍️ I wanna say..."}
                          </Text>
                      </TouchableOpacity>
                    </PulseWrapper>
                  </View>
      
                  {/* 💡 修改的地方在这里！横向排列“换一换”和“下一张(Pass)”按钮 */}
                  {selectedReaction === null && (
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                      <TouchableOpacity activeOpacity={0.6} onPress={handleSwapReactions} style={[styles.refreshBtn, { marginRight: 8 }]}>
                          <RefreshCw size={16} color="rgba(255,255,255,0.5)" />
                      </TouchableOpacity>

                      <TouchableOpacity 
                        activeOpacity={0.6} 
                        onPress={() => onNextCard()} 
                        style={[styles.refreshBtn, { backgroundColor: 'rgba(255,255,255,0.15)' }]}
                      >
                        <ChevronRight size={22} color="#fff" />
                      </TouchableOpacity>
                    </View>
                  )}
                </View>
            )}
            
            <View style={styles.feedbackContainer}>
              {selectedReaction !== null ? (
                <Animated.View entering={FadeInDown.duration(300)} style={styles.privacyRow}>
                  <Zap size={14} color={THEME.colors.accent} />
                  <Text style={[styles.privacyText, { color: THEME.colors.accent, fontWeight: '700' }]}>Signal captured. Flipping next...</Text>
                </Animated.View>
              ) : (
                <View style={styles.privacyRow}>
                  <ShieldAlert size={12} color="rgba(255,255,255,0.4)" />
                  <Text style={styles.privacyText}>Swipe or respond to flip the card.</Text>
                </View>
              )}
            </View>
          </View>
        </View>
      </View>
    </View>
  );
};

// =====================================================================
// 3. 主屏幕
// =====================================================================
export const SignalsScreen = () => {
  const navigation = useNavigation();
  const { firebaseUser: currentUser } = useFirebaseAuthContext();
  const { waitForSignal } = useSignalsContext();
  const { requestVoiceInput } = useVoiceContext();

  const [searchQuery, setSearchQuery] = useState('');
  const [searchKeywords, setSearchKeywords] = useState([]); 
  
  const [isTranslating, setIsTranslating] = useState(false);
  const [isDiscovering, setIsDiscovering] = useState(true);

  const [bubbles, setBubbles] = useState([]);
  const [isLoadingBubbles, setIsLoadingBubbles] = useState(true);
  const [activeSignal, setActiveSignal] = useState(null);

  const [surfaceText, setSurfaceText] = useState('');
  const [subtextText, setSubtextText] = useState('');
  const [vibeAlert, setVibeAlert] = useState(null);

  // 状态：瀑布流改为单张卡牌流
  const [feedData, setFeedData] = useState([]);
  const [nextCursor, setNextCursor] = useState(null);
  const [isLoadingFeed, setIsLoadingFeed] = useState(false);
  const [isFetchingMore, setIsFetchingMore] = useState(false);
  
  const feedListRef = useRef(null);
  const [currentCardIndex, setCurrentCardIndex] = useState(0);

  useEffect(() => {
    if (!currentUser?.uid) {
        setBubbles([]);
        setIsLoadingBubbles(false);
        return;
    }

    setIsLoadingBubbles(true);
    const db = getFirestore();

    const queueCollectionRef = collection(db, 'BubbleQuestions', currentUser.uid, 'QuestionsQueue');
    const nowISO = new Date().toISOString();
    
    const q = query(
      queueCollectionRef,
      where('expiresAt', '>', nowISO),
      orderBy('expiresAt', 'asc') 
    );

    const unsubscribeBubbles = onSnapshot(
        q,
        (querySnapshot) => {
          const activeList = [];
          querySnapshot.forEach((docSnap) => {
            activeList.push({ id: docSnap.id, ...docSnap.data() });
          });
          activeList.sort((a, b) => {
            const pA = a.priority || 0;
            const pB = b.priority || 0;
            if (pB !== pA) return pB - pA;
            return a.expiresAt.localeCompare(b.expiresAt); 
          });
          setBubbles(activeList);
          setIsLoadingBubbles(false);
        },
        (error) => {
          console.error("❌ 气泡监听风铃碎了:", error);
          setIsLoadingBubbles(false);
        }
    );

    const unsubscribeAlerts = FeedsAPI.subscribeToInterestAlert(currentUser.uid, async (exists) => {
        if (exists) {
            try {
                const res = await FeedsAPI.getInterestAlert();
                if (res && res.has_alert && res.data) {
                    setVibeAlert(res.data);
                }
            } catch (error) {
                console.error("The void obscured the message:", error);
            }
        } else {
            setVibeAlert(null); 
        }
    });
    
    return () => {
        unsubscribeBubbles();
        unsubscribeAlerts();
    };
  }, [currentUser]);

  const handleBubbleExpire = useCallback((id) => {
    setBubbles(p => p.filter(x => x.id !== id));
    if (currentUser?.uid) {
        const db = getFirestore();
        const bubbleDocRef = doc(db, 'BubbleQuestions', currentUser.uid, 'QuestionsQueue', id);
        deleteDoc(bubbleDocRef).catch(() => {});
    }
  }, [currentUser]);

  const handleBubblePress = (bubble) => {
    if (bubble.type === 'Direct Message' || bubble.type === 'Probe Reply') {
        setBubbles(prev => prev.filter(b => b.id !== bubble.id));
        navigation.navigate('ChatRoomScreen', { 
            user: { id: bubble.sender_uid, name: bubble.sender_name || 'Connection' },
            autoFocus: bubble.type === 'Direct Message' 
        });
        if (BubbleAPI.dismissBubble) {
            BubbleAPI.dismissBubble(bubble.id).catch(e => console.log("Dismiss failed"));
        }
    } else {
        setActiveSignal(bubble);
        setSurfaceText('');
        setSubtextText('');
    }
};

const handleBubbleSubmit = async () => {
  const signalToProcess = activeSignal; 
  setActiveSignal(null);
  
  setBubbles(prev => prev.filter(b => b.id !== signalToProcess.id));

  try {
    if (signalToProcess.type === 'Direct Request') {
      const verdict = surfaceText.toLowerCase().includes('yes') ? 'accept' : 'decline';
      await ContactsAPI.submitTargetVerdict(signalToProcess.contact_id, signalToProcess.probe_id, {
         verdict: verdict, target_raw_reply: surfaceText 
      });
    } else {
      const payload = {
        surface_text: surfaceText.trim(),
        hidden_subtext: subtextText.trim()
      };
      await BubbleAPI.submitBubbleAnswer(signalToProcess.id, payload);
    }
  } catch (error) {
    console.error("Answer submission failed", error);
  }
};

  const handleVibeAlertAnswer = async (answer) => {
      const alertId = vibeAlert.id;
      setVibeAlert(null); 
      try {
          await FeedsAPI.submitAlertAnswer(alertId, answer);
      } catch (e) {
          console.error("Failed to submit vibe answer", e);
      }
  };

  const initiateDiscovery = useCallback(async () => {
    try {
      setIsDiscovering(true);
      const res = await FeedsAPI.initiateDiscoverTranslation();
      waitForSignal(res.request_id, (payload, eventType) => {
        if (eventType === "vibe_discovered") {
          setSearchKeywords(payload.tags || []);
        } else {
          setSearchKeywords(['Streetwear', 'Cyberpunk', 'Aesthetics']);
        }
        setIsDiscovering(false);
      });
    } catch (error) {
      setSearchKeywords(['Streetwear', 'Cyberpunk']); 
      setIsDiscovering(false);
    }
  }, [waitForSignal]);

  useEffect(() => { initiateDiscovery(); }, [initiateDiscovery]);

  const handleSearchSubmit = useCallback(async () => {
    if (!searchQuery.trim()) return;
    Keyboard.dismiss();
    setIsTranslating(true);

    try {
      const res = await FeedsAPI.initiateIntentTranslation(searchQuery);
      setSearchQuery('');
      waitForSignal(res.request_id, (payload, eventType) => {
        if (eventType === "feed_intent_translated") {
           setSearchKeywords(prev => [...payload.tags.filter(t => !prev.includes(t))]);
        } else {
           setSearchKeywords(prev => [...payload.fallback_tags]);
        }
        setIsTranslating(false);
        setCurrentCardIndex(0); // 搜索新内容后重置卡牌索引
      });
    } catch (error) {
      setIsTranslating(false);
    }
  }, [searchQuery, waitForSignal]);

  const loadFeed = useCallback(async (isRefresh = false) => {
    if (searchKeywords.length === 0) { setFeedData([]); return; }
    if (!isRefresh && !nextCursor) return;
    if (isLoadingFeed || isFetchingMore) return;

    try {
      isRefresh ? setIsLoadingFeed(true) : setIsFetchingMore(true);
      const currentCursor = isRefresh ? null : nextCursor;
      const res = await FeedsAPI.searchFeeds(searchKeywords, currentCursor, 10);

      console.log("Results:");
      console.log(res);
      
      if (res.status === 'success') {
        setFeedData(prev => isRefresh ? res.data : [...prev, ...res.data]);
        setNextCursor(res.pagination?.next_cursor || null);
        if (isRefresh) setCurrentCardIndex(0);
      }
    } catch (error) {
    } finally {
      setIsLoadingFeed(false);
      setIsFetchingMore(false);
    }
  }, [searchKeywords, nextCursor, isLoadingFeed, isFetchingMore]);

  useEffect(() => { if (!isDiscovering) loadFeed(true); }, [searchKeywords, isDiscovering]);

  const removeKeyword = (indexToRemove) => {
    setSearchKeywords(prev => prev.filter((_, idx) => idx !== indexToRemove));
  };

  // 👑 全新：单卡状态机的“下一张”与预加载逻辑
  const handleScrollToNextCard = useCallback(() => {
    // 提前 2 张触发后台“静默加载”下一页，实现无缝对接
    if (currentCardIndex >= feedData.length - 3 && nextCursor && !isFetchingMore && !isLoadingFeed) {
      loadFeed(false);
    }

    // 只要还没到底，就直接切下一张
    if (currentCardIndex < feedData.length - 1) {
      setCurrentCardIndex(prev => prev + 1);
    }
  }, [currentCardIndex, feedData.length, nextCursor, isFetchingMore, isLoadingFeed, loadFeed]);

  return (
    <View style={styles.container}>
      <SafeAreaView edges={['top']} style={{ backgroundColor: THEME.colors.bg_paper }} />
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Radar</Text>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={[styles.content, { paddingBottom: 60 }]}>
        
        {/* === 顶部：气泡和搜索区域 === */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Targeted Signals</Text>
          <View style={styles.badge}><Text style={styles.badgeText}>{bubbles.length}</Text></View>
        </View>
        
        {isLoadingBubbles ? (
          <View style={styles.emptyBubbles}><ActivityIndicator size="small" color={THEME.colors.accent} /></View>
        ) : bubbles.length > 0 ? (
          bubbles.map(b => (
            <BubbleItem key={b.id} data={b} onExpire={handleBubbleExpire} onRespond={handleBubblePress} />
          ))
        ) : (
          <View style={styles.emptyBubbles}><Text style={styles.emptyBubblesText}>Clear.</Text></View>
        )}

        <View style={[styles.sectionHeader, { marginTop: 32, marginBottom: 12 }]}>
          <Text style={styles.sectionTitle}>The Void</Text>
        </View>

        <View style={[styles.searchBarContainer, (isTranslating || isDiscovering) && { borderColor: THEME.colors.accent, backgroundColor: THEME.colors.bg_warm }]}>
          {(isTranslating || isDiscovering) ? <Sparkles size={18} color={THEME.colors.accent} /> : <Search size={18} color={THEME.colors.text_disabled} />}
          
          <TextInput 
            style={[styles.searchInput, (isTranslating || isDiscovering) && { color: THEME.colors.accent }]}
            placeholder={isDiscovering ? "Echo is probing your soul..." : isTranslating ? "Translating intent..." : "Whisper your intent to the Void..."}
            placeholderTextColor={(isTranslating || isDiscovering) ? THEME.colors.accent : THEME.colors.text_disabled}
            value={searchQuery} onChangeText={setSearchQuery} onSubmitEditing={handleSearchSubmit} 
            returnKeyType="search" editable={!isTranslating && !isDiscovering}
          />

          {!(isTranslating || isDiscovering) && (
            <TouchableOpacity 
              style={{ padding: 4, marginLeft: 8 }}
              onPress={() => {
                Keyboard.dismiss(); 
                setTimeout(() => { requestVoiceInput((text) => { setSearchQuery(prev => prev ? `${prev} ${text}` : text); }); }, 100);
              }}
            >
              <Mic size={18} color={THEME.colors.text_disabled} />
            </TouchableOpacity>
          )}

          {(isTranslating || isDiscovering) && <ActivityIndicator size="small" color={THEME.colors.accent} style={{ marginLeft: 10 }} />}
        </View>

        {searchKeywords.length > 0 && (
          <View style={styles.keywordsWrapper}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
              {searchKeywords.map((kw, idx) => (
                <View key={idx} style={styles.keywordPill}>
                  <Text style={styles.keywordText}>{kw}</Text>
                  {searchKeywords.length > 1 && (
                    <TouchableOpacity onPress={() => removeKeyword(idx)} style={styles.keywordCloseBtn}>
                      <X size={14} color={THEME.colors.text_secondary} />
                    </TouchableOpacity>
                  )}
                </View>
              ))}
            </ScrollView>
          </View>
        )}

        {/* === 核心玩法：真正的“单张纸牌流” === */}
        {isLoadingFeed && feedData.length === 0 ? (
           <View style={{ height: 480, justifyContent: 'center', alignItems: 'center' }}>
             <ActivityIndicator size="large" color={THEME.colors.accent} />
             <Text style={{ marginTop: 12, color: THEME.colors.text_disabled, fontWeight: 'bold' }}>Shuffling minds...</Text>
           </View>
        ) : feedData.length > 0 && feedData[currentCardIndex] ? (
           <View style={styles.deckContainer}>
              {/* 💡 这里的 key 是灵魂！只要 ID 一变，Reanimated 就会自动执行飞入飞出动画 */}
              <Animated.View 
                key={feedData[currentCardIndex].id}
                entering={FadeInRight.springify().damping(20).stiffness(150)}
                exiting={FadeOutLeft.duration(200)}
                style={{ width: '100%', alignItems: 'center' }}
              >
                <FeedItem 
                  data={feedData[currentCardIndex]} 
                  onNextCard={handleScrollToNextCard} 
                />
              </Animated.View>
           </View>
        ) : !isDiscovering && !isTranslating && (
          <View style={{ height: 480, justifyContent: 'center', alignItems: 'center' }}>
            <Compass size={40} color={THEME.colors.text_disabled} style={{ opacity: 0.5, marginBottom: 12 }} />
            <Text style={{ color: THEME.colors.text_secondary, fontWeight: '500' }}>No minds found in this frequency.</Text>
          </View>
        )}

        {/* 底部静默加载提示 */}
        {isFetchingMore && (
           <View style={{ paddingVertical: 20, alignItems: 'center' }}>
             <ActivityIndicator size="small" color={THEME.colors.accent} />
             <Text style={{ marginTop: 8, fontSize: 12, color: THEME.colors.text_disabled }}>Slipping into deeper dimensions...</Text>
           </View>
        )}

      </ScrollView>

      {/* --- Modal 区域保持不变 --- */}
      {activeSignal && (
        <>
          <Animated.View entering={FadeIn.duration(200)} exiting={FadeOut.duration(200)} style={styles.modalBackdrop}>
            <TouchableOpacity style={{ flex: 1 }} onPress={() => setActiveSignal(null)} />
          </Animated.View>
          <Animated.View entering={FadeInUp.springify().damping(20).stiffness(200)} exiting={FadeOutDown.duration(200)} style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: THEME.colors.text_primary }]}>Anonymous Probe</Text>
              <TouchableOpacity style={styles.closeBtn} onPress={() => setActiveSignal(null)}>
                <X size={20} color={THEME.colors.text_secondary} />
              </TouchableOpacity>
            </View>
            <ScrollView contentContainerStyle={styles.modalContent} keyboardShouldPersistTaps="handled">
              <Text style={styles.modalPrompt}>"{activeSignal.prompt}"</Text>
              {activeSignal.options && activeSignal.options.length > 0 ? (
                  <View style={styles.optionsWrapper}>
                      {activeSignal.options.map((opt, idx) => (
                          <TouchableOpacity key={idx} style={styles.seedOptionBtn} onPress={() => { setSurfaceText(opt); handleBubbleSubmit(); }}>
                              <Text style={styles.seedOptionText}>{opt}</Text>
                          </TouchableOpacity>
                      ))}
                  </View>
              ) : (
                <View style={styles.openEndedWrapper}>
                    <Text style={styles.inputLabel}>What you would say:</Text>
                    <View style={[styles.inputRow, { minHeight: 80, marginBottom: 16 }]}>
                        <TextInput style={styles.openEndedInput} placeholder="Type your response..." placeholderTextColor={THEME.colors.text_disabled} multiline value={surfaceText} onChangeText={setSurfaceText} autoFocus />
                        <TouchableOpacity style={styles.micBtn} onPress={() => { requestVoiceInput((text) => { setSurfaceText(prev => prev ? `${prev} ${text}` : text); }); }}>
                            <Mic size={18} color={THEME.colors.text_secondary} />
                        </TouchableOpacity>
                    </View>
                    <Text style={[styles.inputLabel, { color: '#8b5cf6' }]}>What you really thought (Hidden):</Text>
                    <View style={[styles.inputRow, { minHeight: 80, backgroundColor: '#f5f3ff', borderColor: '#ddd6fe' }]}>
                        <TextInput style={[styles.openEndedInput, { color: '#6d28d9' }]} placeholder="Confess to the void..." placeholderTextColor="#c4b5fd" multiline value={subtextText} onChangeText={setSubtextText} />
                        <TouchableOpacity style={[styles.micBtn, { backgroundColor: '#ede9fe', shadowOpacity: 0 }]} onPress={() => { requestVoiceInput((text) => { setSubtextText(prev => prev ? `${prev} ${text}` : text); }); }}>
                            <Mic size={18} color="#8b5cf6" />
                        </TouchableOpacity>
                    </View>
                    <Text style={styles.confessionHint}>* Echo will use your hidden thoughts to build a more profound resonance map. The asker will NOT see this text directly.</Text>
                    <TouchableOpacity style={[styles.submitBtn, !surfaceText.trim() && styles.submitBtnDisabled]} disabled={!surfaceText.trim()} onPress={handleBubbleSubmit}>
                        <Text style={styles.submitBtnText}>Submit to Oracle</Text>
                        <Send size={16} color="#fff" style={{ marginLeft: 8 }} />
                    </TouchableOpacity>
                </View>
              )}
            </ScrollView>
          </Animated.View>
        </>
      )}

      {vibeAlert && (
        <>
          <Animated.View entering={FadeIn.duration(300)} exiting={FadeOut.duration(300)} style={styles.vibeBackdrop}>
            <View style={styles.vibeNoiseOverlay} />
          </Animated.View>
          <View style={styles.vibeModalContainer} pointerEvents="box-none">
            <Animated.View entering={ZoomIn.duration(400).springify().damping(18)} exiting={FadeOutDown.duration(200)} style={styles.vibeCard}>
              <View style={styles.vibeHeader}>
                <Eye size={24} color="#ec4899" />
                <Text style={styles.vibeHeaderTitle}>Echo Resonance</Text>
              </View>
              <Text style={styles.vibePromptText}>{vibeAlert.prompt}</Text>
              <View style={styles.vibeOptionsRow}>
                {vibeAlert.options?.map((opt, idx) => (
                  <TouchableOpacity key={idx} style={[styles.vibeOptionBtn, opt.toLowerCase() === 'yes' && styles.vibeOptionBtnYes]} onPress={() => handleVibeAlertAnswer(opt)}>
                    <Text style={[styles.vibeOptionText, opt.toLowerCase() === 'yes' && { color: '#fff' }]}>{opt}</Text>
                  </TouchableOpacity>
                ))}
              </View>
              <TouchableOpacity style={styles.vibeDismissBtn} onPress={() => setVibeAlert(null)}>
                <Text style={styles.vibeDismissText}>Dismiss into the void</Text>
              </TouchableOpacity>
            </Animated.View>
          </View>
        </>
      )}

    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: THEME.colors.bg_paper },
  header: { height: 60, justifyContent: 'center', paddingHorizontal: 24, borderBottomWidth: 1, borderBottomColor: THEME.colors.border, backgroundColor: THEME.colors.bg_paper },
  headerTitle: { fontSize: 24, fontWeight: '900', color: THEME.colors.text_primary, letterSpacing: -0.5 },
  content: { paddingHorizontal: 20, paddingTop: 20 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  sectionTitle: { fontSize: 18, fontWeight: '900', color: THEME.colors.text_primary },
  badge: { backgroundColor: THEME.colors.accent, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 12, marginLeft: 8 },
  badgeText: { color: '#fff', fontSize: 12, fontWeight: 'bold' },
  searchBarContainer: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderRadius: 16, paddingHorizontal: 16, height: 50, marginBottom: 12, borderWidth: 1, borderColor: THEME.colors.border },
  searchInput: { flex: 1, marginLeft: 10, fontSize: 15, color: THEME.colors.text_primary },
  keywordsWrapper: { marginBottom: 12 },
  keywordPill: { flexDirection: 'row', alignItems: 'center', backgroundColor: THEME.colors.bg_warm, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 16, borderWidth: 1, borderColor: THEME.colors.border },
  keywordText: { fontSize: 13, fontWeight: '600', color: THEME.colors.text_primary },
  keywordCloseBtn: { marginLeft: 6, padding: 2, backgroundColor: '#fff', borderRadius: 10 },
  bubbleCard: { backgroundColor: '#fff', borderRadius: 16, borderWidth: 1, borderColor: THEME.colors.border, marginBottom: 10, overflow: 'hidden' },
  bubbleContent: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 12 },
  bubbleLeft: { flexDirection: 'row', alignItems: 'center', flex: 1, paddingRight: 10 },
  iconWrapper: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  bubbleTitle: { fontSize: 14, fontWeight: '700', color: THEME.colors.text_primary },
  compactContextText: { fontSize: 12, color: THEME.colors.text_secondary, marginTop: 2 },
  bubbleRight: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  timeRemaining: { fontSize: 12, fontWeight: '700', color: THEME.colors.text_disabled, fontVariant: ['tabular-nums'] },
  lifelineContainer: { height: 3, backgroundColor: THEME.colors.bg_disabled, width: '100%' },
  lifelineBar: { height: '100%' },
  emptyBubbles: { padding: 16, backgroundColor: THEME.colors.bg_disabled, borderRadius: 12, alignItems: 'center', marginBottom: 16 },
  emptyBubblesText: { fontSize: 13, color: THEME.colors.text_disabled, fontWeight: '500' },
  
  // 🌟 拍立得/纸牌组的外观容器
  deckContainer: { 
    height: 520, // 给底部留出阴影空间
    marginHorizontal: -20, // 抵消父级 content 的 padding，让卡片可以占满横向屏幕滑动
  },
  
  // 1. 容纳整张卡牌的外层（给阴影留够空间）
  feedCardWrapper: {
    width: CARD_WIDTH,
    height: 480, // 💡 强制锁死卡牌外层高度
    marginLeft: 20, 
    marginRight: 20, 
    paddingVertical: 10, 
  },

  // 2. 拍立得卡牌容器本身
  feedCardContainer: { 
    width: CARD_WIDTH - 8, // 💡 强制锁死卡牌宽度
    height: 460, // 💡 强制锁死卡牌本身高度，和 Wrapper 呼应
    borderRadius: 20, 
    backgroundColor: '#e7e5e4', 
    overflow: 'hidden',
    borderWidth: 6,
    borderColor: '#fafaf9', 
    shadowColor: '#000', 
    shadowOffset: { width: 0, height: 12 }, 
    shadowOpacity: 0.25, 
    shadowRadius: 16, 
    elevation: 10, 
  },
  
  // 3. 图片轮播的绝对定位层（必须拉满卡牌）
  galleryWrapper: { 
    position: 'absolute',
    top: 0,
    left: 0,
    width: '100%',
    height: '100%', // 💡 强制拉满卡牌容器
  },

  // 4. 图片本身的背景样式
  feedImageBg: { 
    width: '100%',
    height: '100%', // 💡 确保 ImageBackground 的物理像素不是 0
  },

  darkOverlay: { 
    position: 'absolute', 
    bottom: 0, 
    left: 0, 
    right: 0, 
    height: '50%', // 💡 2. 稍微收敛高度，只遮罩下半部分的按钮文字区域
    // 💡 3. 用渐变黑代替死黑，顶部透明，底部微黑，保证 Pexels 的真人照片能完美露出来
    backgroundColor: 'transparent',
    backgroundImage: 'linear-gradient(to top, rgba(0,0,0,0.8), rgba(0,0,0,0))', 
    // 注意：React Native 不支持标准的 CSS linear-gradient，如果报错，请直接用下面这一行兼容写法：
    // backgroundColor: 'rgba(0,0,0,0.4)', 
  },
  
  // galleryWrapper: { ...StyleSheet.absoluteFillObject },
  // feedImageBg: { flex: 1 },
  // darkOverlay: { position: 'absolute', bottom: 0, left: 0, right: 0, height: '65%', backgroundColor: 'rgba(0,0,0,0.55)', opacity: 0.9 }, 
  
  // 🌟 面具蒙层的文字提示
  overlayHint: { position: 'absolute', top: 30, width: '100%', alignItems: 'center' },
  overlayHintText: { color: 'rgba(255,255,255,0.85)', fontSize: 14, fontWeight: '800', letterSpacing: 1, textTransform: 'uppercase', textShadowColor: 'rgba(0,0,0,0.8)', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 4 },

  feedInner: { flex: 1, padding: 20, justifyContent: 'space-between', pointerEvents: 'box-none' },
  feedHeader: { flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center' },
  mediaCountBadge: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.5)', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 16 },
  mediaCountText: { color: '#fff', fontSize: 12, fontWeight: 'bold' },
  feedFooter: { marginTop: 'auto' },
  reactionsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, flex: 1, marginBottom: 16 },
  reactionBtn: { backgroundColor: 'rgba(255,255,255,0.15)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)', paddingHorizontal: 14, paddingVertical: 10, borderRadius: 20 },
  reactionBtnActive: { backgroundColor: THEME.colors.accent, borderColor: THEME.colors.accent },
  reactionText: { fontSize: 14, fontWeight: '700', color: '#fff' },
  reactionTextActive: { color: '#fff' },
  refreshBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.1)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.05)', alignItems: 'center', justifyContent: 'center', marginLeft: 12, marginTop: 2 },
  feedbackContainer: { height: 24, justifyContent: 'center' },
  privacyRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  privacyText: { color: 'rgba(255,255,255,0.6)', fontSize: 12, fontWeight: '500' },
  
  modalBackdrop: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.4)', zIndex: 999 },
  modalContainer: { position: 'absolute', bottom: 0, left: 0, right: 0, top: 'auto', backgroundColor: '#fff', borderTopLeftRadius: 32, borderTopRightRadius: 32, zIndex: 1000, paddingBottom: 40 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 24, paddingVertical: 20, borderBottomWidth: 1, borderBottomColor: THEME.colors.border },
  modalTitle: { fontSize: 14, fontWeight: 'bold', textTransform: 'uppercase', letterSpacing: 1 },
  closeBtn: { padding: 8, backgroundColor: THEME.colors.bg_disabled, borderRadius: 20 },
  modalContent: { padding: 24 },
  modalPrompt: { fontSize: 24, fontWeight: '900', color: THEME.colors.text_primary, lineHeight: 34, marginBottom: 24 },
  optionsWrapper: { gap: 12 },
  seedOptionBtn: { backgroundColor: '#fff', borderWidth: 2, borderColor: THEME.colors.border, padding: 18, borderRadius: 20 },
  seedOptionText: { fontSize: 16, fontWeight: '700', color: THEME.colors.text_primary, textAlign: 'center' },
  openEndedWrapper: { marginTop: 10 },
  inputRow: { flexDirection: 'row', alignItems: 'flex-end', backgroundColor: THEME.colors.bg_warm, borderRadius: 24, borderWidth: 1, borderColor: THEME.colors.border, padding: 16, minHeight: 120 },
  openEndedInput: { flex: 1, fontSize: 16, color: THEME.colors.text_primary, paddingTop: 0, textAlignVertical: 'top' },
  micBtn: { padding: 10, backgroundColor: '#fff', borderRadius: 20, marginLeft: 12, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 4, elevation: 2 },
  submitBtn: { backgroundColor: THEME.colors.text_primary, borderRadius: 24, paddingVertical: 16, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', marginTop: 16 },
  submitBtnDisabled: { backgroundColor: THEME.colors.bg_disabled },
  submitBtnText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },

  vibeBackdrop: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(15, 15, 20, 0.85)', zIndex: 1000 },
  vibeNoiseOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'transparent' },
  vibeModalContainer: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, justifyContent: 'center', alignItems: 'center', padding: 24, zIndex: 1001 },
  vibeCard: { backgroundColor: '#1E1E24', width: '100%', borderRadius: 24, padding: 32, borderWidth: 1, borderColor: 'rgba(236, 72, 153, 0.3)', shadowColor: '#ec4899', shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0.3, shadowRadius: 20, elevation: 10 },
  vibeHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginBottom: 24 },
  vibeHeaderTitle: { color: '#ec4899', fontSize: 14, fontWeight: '900', letterSpacing: 2, textTransform: 'uppercase' },
  vibePromptText: { color: '#fff', fontSize: 22, fontWeight: '700', lineHeight: 32, textAlign: 'center', marginBottom: 32 },
  vibeOptionsRow: { flexDirection: 'row', gap: 12, width: '100%', marginBottom: 20 },
  vibeOptionBtn: { flex: 1, backgroundColor: 'rgba(255,255,255,0.05)', borderRadius: 16, paddingVertical: 16, alignItems: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  vibeOptionBtnYes: { backgroundColor: '#ec4899', borderColor: '#ec4899' },
  vibeOptionText: { color: 'rgba(255,255,255,0.7)', fontSize: 16, fontWeight: '700' },
  vibeDismissBtn: { alignItems: 'center', paddingVertical: 8 },
  vibeDismissText: { color: 'rgba(255,255,255,0.3)', fontSize: 13, fontWeight: '600' },

  customInputWrapper: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.7)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)', borderRadius: 24, paddingLeft: 16, paddingRight: 8, paddingVertical: 6, marginBottom: 16, width: '100%' },
  customInput: { flex: 1, color: '#fff', fontSize: 15, minHeight: 36 },
  customMicBtn: { padding: 8, marginRight: 6 },
  customSubmitBtn: { backgroundColor: THEME.colors.accent, width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', marginRight: 8 },
  customCancelBtn: { padding: 6, backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: 16 },
  inputLabel: { fontSize: 13, fontWeight: '800', color: THEME.colors.text_secondary, textTransform: 'uppercase', marginBottom: 8, letterSpacing: 0.5 },
  confessionHint: { fontSize: 11, color: THEME.colors.text_disabled, fontStyle: 'italic', marginTop: 12, lineHeight: 16 },
});