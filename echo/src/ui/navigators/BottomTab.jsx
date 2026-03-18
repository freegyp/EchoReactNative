import React, { useEffect, useCallback } from 'react';
import {
  Alert,
  Platform,
  StyleSheet,
  View,
  Text,
  Image,
  TouchableOpacity,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { 
  MessageSquare, Users, UserCircle, Send, Lock, Unlock,
  Copy, Zap, Camera, Clock, ArrowLeft, Phone, Mail, 
  CheckCircle, PenTool, Heart, Sun, ArrowRight, X, Link as LinkIcon, 
  Search, Sparkles, LogOut, Compass, BrainCircuit, Activity, BookOpen, Cpu, Wand2
} from 'lucide-react-native';
import { SafeAreaProvider, useSafeAreaInsets, SafeAreaView } from 'react-native-safe-area-context';

import { SeekScreen } from '@/ui/screens/SeekScreen';
import { JournalScreen } from '@/ui/screens/JournalScreen';
import { ConnectionsScreen } from '@/ui/screens/ConnectionsScreen';
import { CoachScreen } from '@/ui/screens/CoachScreen';

import { THEME } from '@/constants';


const Tab = createBottomTabNavigator();

const styles = StyleSheet.create({
  // Header
  headerSafeArea: { backgroundColor: 'rgba(255,255,255,0.9)', borderBottomWidth: 1, borderBottomColor: THEME.colors.border },
  headerContainer: { height: 64, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 24 },
  headerTitle: { fontSize: 20, fontWeight: 'bold', color: THEME.colors.text_primary },
  headerProfileBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: THEME.colors.bg_card, borderWidth: 1, borderColor: THEME.colors.border, alignItems: 'center', justifyContent: 'center' },
  iconBtn: { padding: 8, borderRadius: 20 },

  // TabBar
  tabBar: { height: 80, backgroundColor: 'rgba(255,255,255,0.95)', borderTopWidth: 1, borderTopColor: THEME.colors.border, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around', paddingBottom: Platform.OS === 'ios' ? 20 : 0 },
  tabItem: { alignItems: 'center', justifyContent: 'center', width: 64 },
  tabIconWrapper: { padding: 8, borderRadius: 16, marginBottom: 4 },
  tabLabel: { fontSize: 10, fontWeight: 'bold' },
});

const GlobalHeader = ({ title, onOpenProfile }) => (
  <View style={styles.headerSafeArea}>
    <SafeAreaView edges={['top']} />
    <View style={styles.headerContainer}>
      <Text style={styles.headerTitle}>{title}</Text>
      <TouchableOpacity onPress={onOpenProfile} style={styles.headerProfileBtn}>
        <UserCircle size={22} color={THEME.colors.text_secondary} />
      </TouchableOpacity>
    </View>
  </View>
);

const CustomTabBar = ({ state, descriptors, navigation }) => {
  return (
    <View style={styles.tabBar}>
      {state.routes.map((route, index) => {
        const { options } = descriptors[route.key];
        const label = options.tabBarLabel !== undefined ? options.tabBarLabel : route.name;
        const Icon = options.tabBarIcon;
        const isFocused = state.index === index;

        const onPress = () => {
          const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
          if (!isFocused && !event.defaultPrevented) navigation.navigate(route.name);
        };

        // ⚠️ 修复 3：用函数调用的方式渲染 Icon，避免组件重绘闪烁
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
    <Tab.Navigator
      tabBar={(props) => <CustomTabBar {...props} />} 
      
      screenOptions={({ route }) => ({
        header: ({ options }) => (
          <GlobalHeader 
            title={options.headerTitle !== undefined ? options.headerTitle : route.name} 
            onOpenProfile={navToProfile} 
          />
        ),
        sceneStyle: { backgroundColor: THEME.colors.bg_paper } 
      })}
    >
        <Tab.Screen 
          name="Seek" 
          component={SeekScreen} 
          options={{ 
            headerTitle: 'The Echo Universe', 
            tabBarLabel: 'Seek', 
            tabBarIcon: (props) => <Search {...props} /> 
          }} 
        />
        <Tab.Screen 
          name="Journal" 
          component={JournalScreen} 
          options={{ 
            headerTitle: 'Sanctuary', 
            tabBarLabel: 'Journal', 
            tabBarIcon: (props) => <BookOpen {...props} /> 
          }} 
        />
        <Tab.Screen 
          name="Connections"
          component={ConnectionsScreen} // 记得确保这个组件有 import
          options={{ 
            headerTitle: 'Contacts', 
            tabBarLabel: 'Contacts', 
            tabBarIcon: (props) => <Users {...props} /> 
          }}
        />
        <Tab.Screen 
          name="Coach" 
          component={CoachScreen} // 记得确保这个组件有 import
          options={{ 
            headerTitle: 'Zen Coach', 
            tabBarLabel: 'Coach', 
            tabBarIcon: (props) => <Compass {...props} /> 
          }} 
        />
    </Tab.Navigator>
  );
}
