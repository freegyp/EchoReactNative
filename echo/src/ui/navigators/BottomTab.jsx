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
  Users, UserCircle, MessageSquare, Activity // 👑 预留了一个消息图标，未来你加聊天页可以用
} from 'lucide-react-native';

import { ConnectionsScreen } from '@/ui/screens/contacts/ConnectionsScreen';
import { ProfileSettingsScreen } from '@/ui/screens/profile/ProfileSettingsScreen';
import { SignalsScreen } from '@/ui/screens/signals/SignalsScreen';

import { THEME } from '@/constants';

const Tab = createBottomTabNavigator();

const styles = StyleSheet.create({
  // TabBar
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
          strokeWidth: isFocused ? 2.5 : 2
        }) : null;

        return (
          <TouchableOpacity key={route.key} onPress={onPress} style={styles.tabItem} activeOpacity={0.7}>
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
  return (
    <Tab.Navigator
      tabBar={(props) => <CustomTabBar {...props} />} 
      screenOptions={{
        headerShown: false, // 👑 彻底干掉全局 Header
        sceneStyle: { backgroundColor: THEME.colors.bg_paper } 
      }}
    >
      
      <Tab.Screen 
        name="Signals" 
        component={SignalsScreen} 
        options={{ 
          tabBarIcon: ({ color, focused }) => (
            <View>
              <Activity size={24} color={color} />
              {/* 这里可以加个小红点，如果有未处理的冒泡 */}
              {!focused && <View style={styles.redDot} />}
            </View>
          )
        }} 
      />
      <Tab.Screen 
        name="Connections"
        component={ConnectionsScreen} 
        options={{ 
          tabBarLabel: 'Contacts', 
          tabBarIcon: (props) => <Users {...props} /> 
        }}
      />
      <Tab.Screen 
        name="Profile" 
        component={ProfileSettingsScreen} 
        options={{ 
          tabBarLabel: 'Profile', 
          tabBarIcon: (props) => <UserCircle {...props} />
        }}
      />
    </Tab.Navigator>
  );
}