import React, { useEffect, useCallback } from 'react';
import {
  Alert,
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
    MessageCircle, Heart, UserCircle, Plus, Send, ArrowLeft, 
    MoreHorizontal, Lock, ChevronRight, Camera, Coffee, Sun 
  } from 'lucide-react-native';
  import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';

import { ChatsScreen } from '@/ui/screens/chats';
import { FriendsScreen } from '@/ui/screens/FriendsScreen';
import { ProfileScreen } from '@/ui/screens/ProfileScreen';

import { THEME } from '@/constants';


const Tab = createBottomTabNavigator();

const styles = StyleSheet.create({
    // Tab Bar
  tabBar: {
    height: 85,
    paddingTop: 8,
    paddingBottom: 28,
    borderTopWidth: 1,
    borderTopColor: THEME.colors.border,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    position: 'absolute',
    elevation: 0,
  },
  tabLabel: {
    fontSize: 10,
    fontWeight: 'bold',
    marginTop: 4,
  },
  tabIconContainer: {
    padding: 6,
    borderRadius: 12,
  },
  tabIconActive: {
    backgroundColor: '#ffefe9',
  },
});

export default function BottomTabs() {
    return (
        <Tab.Navigator
            screenOptions={({ route }) => ({
                headerShown: false,
                tabBarStyle: styles.tabBar,
                tabBarShowLabel: true,
                tabBarLabelStyle: styles.tabLabel,
                tabBarActiveTintColor: THEME.colors.accent,
                tabBarInactiveTintColor: THEME.colors.text_secondary,
                tabBarIcon: ({ focused, color, size }) => {
                    let IconComponent;
                    if (route.name === 'Chats') IconComponent = MessageCircle;
                    else if (route.name === 'Friends') IconComponent = Heart;
                    else if (route.name === 'Profile') IconComponent = UserCircle;
      
                    return (
                      <View style={[styles.tabIconContainer, focused && styles.tabIconActive]}>
                        <IconComponent size={24} color={color} strokeWidth={focused ? 2.5 : 2} />
                      </View>
                    );
                },
            })}
        >
            <Tab.Screen
                name="Chats"
                component={ChatsScreen}
            />
            <Tab.Screen
                name="Friends"
                component={FriendsScreen}
            />
            <Tab.Screen
                name="Profile"
                component={ProfileScreen}
            />
        </Tab.Navigator>
    );
}
