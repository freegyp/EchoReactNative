import React, { useEffect, useCallback, useMemo } from 'react';
import {
  Platform,
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { 
  Users, UserCircle, Search, Compass, BookOpen, Sparkles
} from 'lucide-react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Animated, { FadeIn, useSharedValue, useAnimatedStyle, withRepeat, withTiming } from 'react-native-reanimated';

import { SeekScreen } from '@/ui/screens/SeekScreen';
import { JournalScreen } from '@/ui/screens/JournalScreen';
import { ConnectionsScreen } from '@/ui/screens/ConnectionsScreen';
import { CoachScreen } from '@/ui/screens/CoachScreen';

import { THEME } from '@/constants';

// 👑 引入独立出来的 Oracle Context
import { OracleContextProvider, useOracleContext } from '@/wrappers/OracleContext';
import { useNotificationContext } from '@/wrappers/NotificationContext';

const Tab = createBottomTabNavigator();

const styles = StyleSheet.create({
  // Header
  headerSafeArea: { backgroundColor: 'rgba(255,255,255,0.9)', borderBottomWidth: 1, borderBottomColor: THEME.colors.border },
  headerContainer: { height: 64, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 24 },
  headerLeftGroup: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  headerTitle: { fontSize: 20, fontWeight: 'bold', color: THEME.colors.text_primary },
  headerProfileBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: THEME.colors.bg_card, borderWidth: 1, borderColor: THEME.colors.border, alignItems: 'center', justifyContent: 'center' },
  
  // TabBar
  tabBar: { height: 80, backgroundColor: 'rgba(255,255,255,0.95)', borderTopWidth: 1, borderTopColor: THEME.colors.border, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around', paddingBottom: Platform.OS === 'ios' ? 20 : 0 },
  tabItem: { alignItems: 'center', justifyContent: 'center', width: 64 },
  tabIconWrapper: { padding: 8, borderRadius: 16, marginBottom: 4 },
  tabLabel: { fontSize: 10, fontWeight: 'bold' },

  // Aura Icon
  auraBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: THEME.colors.bg_card, borderWidth: 1, borderColor: THEME.colors.border, alignItems: 'center', justifyContent: 'center' },
  auraBtnActive: { borderColor: THEME.colors.accent, transform: [{ scale: 1.1 }] },
  auraCircle: { ...StyleSheet.absoluteFillObject, borderRadius: 20, backgroundColor: THEME.colors.accent },
});

// --- 全局呼吸灯组件 ---
const BreathingAuraIcon = ({ hasPlayed, isActive, isLoading, onPress }) => {
  const scale = useSharedValue(0.8);
  const opacity = useSharedValue(0.8);

  useEffect(() => {
    if (!hasPlayed) {
      scale.value = withRepeat(withTiming(1.8, { duration: 2000 }), -1, false);
      opacity.value = withRepeat(withTiming(0, { duration: 2000 }), -1, false);
    } else {
      scale.value = 0.8;
      opacity.value = 0;
    }
  }, [hasPlayed]);

  const auraStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    opacity: opacity.value,
  }));

  return (
    <TouchableOpacity 
      onPress={onPress} 
      disabled={isLoading}
      activeOpacity={0.8} 
      style={[
        styles.auraBtn, 
        isActive && !isLoading && styles.auraBtnActive,
        isLoading && { opacity: 0.8 }
      ]}
    >
      {!hasPlayed && !isLoading && <Animated.View style={[styles.auraCircle, auraStyle]} />}
      {isLoading ? (
        <ActivityIndicator size="small" color={THEME.colors.accent} style={{ zIndex: 10 }} />
      ) : (
        <Sparkles size={20} color={hasPlayed ? THEME.colors.text_secondary : THEME.colors.accent} style={{ zIndex: 10 }} />
      )}
    </TouchableOpacity>
  );
};

// --- 全局通用 Header ---
const GlobalHeader = ({ title, routeName, onOpenProfile }) => {
  const { lastResponse, clearAllNotificationStates } = useNotificationContext();
  const { hasPlayedOracle, isDismissed, setIsDismissed, isOracleLoading } = useOracleContext();
  const navigation = useNavigation();

  // 仅在当前处于 Journal 页面，且游戏尚未结束也未被跳过时，标记为活跃（隐藏文字聚焦卡牌）
  const isOracleVisibleOnScreen = useMemo(() => {
    return routeName === 'Journal' && !hasPlayedOracle && !isDismissed;
  }, [routeName, hasPlayedOracle, isDismissed,]);

  const handleOpenOracle = useCallback(() => {
    // if (!hasPlayedOracle) {
    //   setIsDismissed(false); 
    // }
    setIsDismissed(false);
    // 无论目前在哪个 tab，点击该图标都跳转到 Journal
    navigation.navigate('Journal');
  }, [hasPlayedOracle, setIsDismissed, navigation]);

  useEffect(() => {
    if (lastResponse) {
        // 1. 提取通知的内容
        const triggerTitle = "A quiet space awaits.";
        const content = lastResponse.notification.request.content;

        // 2. 识别是否是那个“催促打卡”的通知
        if (content.title === triggerTitle) {
            console.log("🚀 检测到打卡通知点击，正在开启 Oracle...");
            
            // 执行你定义的函数
            handleOpenOracle();

            // 3. 极其重要：处理完后立刻清空状态，防止组件重绘时重复触发
            clearAllNotificationStates();
        }
    }
}, [lastResponse, handleOpenOracle, clearAllNotificationStates]);

  return (
    <View style={styles.headerSafeArea}>
      <SafeAreaView edges={['top']} />
      <View style={styles.headerContainer}>
        <View style={styles.headerLeftGroup}>
          <BreathingAuraIcon 
            hasPlayed={hasPlayedOracle} 
            isActive={isOracleVisibleOnScreen} 
            isLoading={isOracleLoading}
            onPress={handleOpenOracle} 
          />
          {!isOracleVisibleOnScreen && (
            <Animated.Text entering={FadeIn.duration(300)} style={styles.headerTitle}>
              {title}
            </Animated.Text>
          )}
        </View>
        <TouchableOpacity onPress={onOpenProfile} style={styles.headerProfileBtn}>
          <UserCircle size={22} color={THEME.colors.text_secondary} />
        </TouchableOpacity>
      </View>
    </View>
  );
};

const CustomTabBar = ({ state, descriptors, navigation }) => {
  const { setIsDismissed } = useOracleContext();

  return (
    <View style={styles.tabBar}>
      {state.routes.map((route, index) => {
        const { options } = descriptors[route.key];
        const label = options.tabBarLabel !== undefined ? options.tabBarLabel : route.name;
        const Icon = options.tabBarIcon;
        const isFocused = state.index === index;

        const onPress = () => {
          const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
          if (!isFocused && !event.defaultPrevented) {
            if (route.name === "Journal") {
              setIsDismissed(true);
            }
            navigation.navigate(route.name);
          }
        };

        const iconElement = Icon ? Icon({
          color: isFocused ? THEME.colors.accent : THEME.colors.text_secondary,
          size: 24,
          strokeWidth: isFocused ? 2.5 : 2
        }) : null;

        return (
          <TouchableOpacity key={route.key} onPress={onPress} style={styles.tabItem}>
            <View style={[styles.tabIconWrapper, isFocused && { backgroundColor: '#ffefe9' }]}>
              {iconElement}
            </View>
            <Text style={[styles.tabLabel, { color: isFocused ? THEME.colors.accent : THEME.colors.text_secondary }]}>
              {label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
};

export default function BottomTabs() {
  const navigation = useNavigation();
  const navToProfile = useCallback(() => {
    navigation.navigate('ProfileSettings');
  }, [navigation]);

  return (
    <OracleContextProvider>
      <Tab.Navigator
        tabBar={(props) => <CustomTabBar {...props} />} 
        screenOptions={({ route }) => ({
          header: ({ options }) => (
            <GlobalHeader 
              title={options.headerTitle !== undefined ? options.headerTitle : route.name} 
              routeName={route.name}
              onOpenProfile={navToProfile} 
            />
          ),
          sceneStyle: { backgroundColor: THEME.colors.bg_paper } 
        })}
      >
          <Tab.Screen 
            name="Seek" 
            component={SeekScreen} 
            options={{ headerTitle: 'The Echo Universe', tabBarLabel: 'Seek', tabBarIcon: (props) => <Search {...props} /> }} 
          />
          <Tab.Screen 
            name="Journal" 
            component={JournalScreen} 
            options={{ headerTitle: 'Sanctuary', tabBarLabel: 'Journal', tabBarIcon: (props) => <BookOpen {...props} /> }} 
          />
          <Tab.Screen 
            name="Connections"
            component={ConnectionsScreen} 
            options={{ headerTitle: 'Contacts', tabBarLabel: 'Contacts', tabBarIcon: (props) => <Users {...props} /> }}
          />
          <Tab.Screen 
            name="Coach" 
            component={CoachScreen} 
            options={{ headerTitle: 'Zen Coach', tabBarLabel: 'Coach', tabBarIcon: (props) => <Compass {...props} /> }} 
          />
      </Tab.Navigator>
    </OracleContextProvider>
  );
}