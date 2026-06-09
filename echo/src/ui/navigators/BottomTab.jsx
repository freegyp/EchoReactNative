import React from 'react';
import {
  Platform,
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
} from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { 
  Users, UserCircle, MessageSquare, Activity 
} from 'lucide-react-native';

import { ConnectionsScreen } from '@/ui/screens/contacts/ConnectionsScreen';
import { ProfileSettingsScreen } from '@/ui/screens/profile/ProfileSettingsScreen';
import { SignalsScreen } from '@/ui/screens/signals/SignalsScreen';
// 🎬 引入刚刚加进去的全新游戏剧场屏幕
import { StoryGameSessionsScreen } from '@/ui/screens/storygame/StoryGameSessionsScreen';

// 👑 引入 ContactsContext 来获取全局未读总数
import { useContactsContext } from '@/wrappers/ContactsContext';
import { THEME } from '@/constants';

const Tab = createBottomTabNavigator();

const styles = StyleSheet.create({
  tabBar: { 
    height: 80, 
    backgroundColor: 'rgba(255,255,255,0.95)', 
    borderTopWidth: 1, 
    borderTopColor: THEME.colors.border, 
    flexDirection: 'row', 
    alignItems: 'center', 
    justifyContent: 'space-around', 
    paddingBottom: Platform.OS === 'ios' ? 20 : 0 
  },
  tabItem: { alignItems: 'center', justifyContent: 'center', width: 64 },
  tabIconWrapper: { padding: 8, borderRadius: 16, marginBottom: 4 },
  tabLabel: { fontSize: 10, fontWeight: 'bold' },
  
  // Signals 预留的红点
  redDot: { position: 'absolute', top: -2, right: -2, width: 8, height: 8, borderRadius: 4, backgroundColor: '#ef4444', borderWidth: 1, borderColor: '#fff' },
  
  // 👑 新增：数字角标的样式 (用于 Connections)
  badgeContainer: {
    position: 'absolute',
    top: -6,
    right: -8,
    backgroundColor: '#ef4444',
    borderRadius: 10,
    minWidth: 18,
    height: 18,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#fff',
    paddingHorizontal: 4,
    zIndex: 10,
  },
  badgeText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '900',
    fontVariant: ['tabular-nums'],
  },
});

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
          if (!isFocused && !event.defaultPrevented) {
            navigation.navigate(route.name);
          }
        };

        const iconElement = Icon ? Icon({
          color: isFocused ? THEME.colors.accent : THEME.colors.text_secondary,
          size: 24,
          strokeWidth: isFocused ? 2.5 : 2,
          focused: isFocused
        }) : null;

        // 🎨 动态调整高亮背景：让 Theaters (MessageSquare) 激活时带有高级的淡紫色，延续你的暗爽视觉
        const getActiveBgColor = (routeName) => {
          if (routeName === 'Theaters') return '#f5f3ff'; // 优雅的淡紫色，对应剧场人设色系
          return '#ffefe9'; // 沿用原本的浅橘色
        };

        return (
          <TouchableOpacity key={route.key} onPress={onPress} style={styles.tabItem} activeOpacity={0.7}>
            <View style={[styles.tabIconWrapper, isFocused && { backgroundColor: getActiveBgColor(route.name) }]}>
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
  // 👑 获取全局未读消息总数
  const { totalUnread } = useContactsContext();

  return (
    <Tab.Navigator
      tabBar={(props) => <CustomTabBar {...props} />} 
      screenOptions={{
        headerShown: false, 
        sceneStyle: { backgroundColor: THEME.colors.bg_paper } 
      }}
    >
      <Tab.Screen 
        name="Signals" 
        component={SignalsScreen} 
        options={{ 
          tabBarIcon: ({ color, strokeWidth, focused }) => (
            <View>
              <Activity size={24} color={color} strokeWidth={strokeWidth} />
              {!focused && <View style={styles.redDot} />}
            </View>
          )
        }} 
      />
      
      {/* 🎬 全新插队：游戏会话剧场 (Theaters) */}
      <Tab.Screen 
        name="Theaters" 
        component={StoryGameSessionsScreen} 
        options={{ 
          tabBarLabel: 'Theaters', 
          tabBarIcon: ({ color, strokeWidth }) => (
            <View>
              <MessageSquare size={24} color={color} strokeWidth={strokeWidth} />
              {/* 💡 未来如果剧场里有“轮到我施法”的未读提示，也可以在这里挂红点 */}
            </View>
          )
        }} 
      />

      <Tab.Screen 
        name="Connections"
        component={ConnectionsScreen} 
        options={{ 
          tabBarLabel: 'Contacts', 
          tabBarIcon: ({ color, strokeWidth }) => (
            <View>
              <Users size={24} color={color} strokeWidth={strokeWidth} />
              {/* 👑 渲染未读数字角标 */}
              {totalUnread > 0 && (
                <View style={styles.badgeContainer}>
                  <Text style={styles.badgeText}>
                    {totalUnread > 9 ? '9+' : totalUnread}
                  </Text>
                </View>
              )}
            </View>
          ) 
        }}
      />
      <Tab.Screen 
        name="Profile" 
        component={ProfileSettingsScreen} 
        options={{ 
          tabBarLabel: 'Profile', 
          tabBarIcon: ({ color, strokeWidth }) => <UserCircle size={24} color={color} strokeWidth={strokeWidth} />
        }}
      />
    </Tab.Navigator>
  );
}