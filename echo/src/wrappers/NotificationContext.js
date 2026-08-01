import React, { createContext, useContext, useState, useEffect } from 'react';
import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';

export const NotificationContext = createContext(null);

export const NotificationContextProvider = ({ children }) => {
    const [notification, setNotification] = useState(null);
    const [lastResponse, setLastResponse] = useState(null);

    useEffect(() => {
        // 你原本 App.js 里的清理逻辑
        const clearAllNotifications = async () => {
            try {
                await Notifications.dismissAllNotificationsAsync();
                await Notifications.setBadgeCountAsync(0);
            } catch (error) {
                console.error("❌ Failed to clear notifications:", error);
            }
        };
        clearAllNotifications();

        // 监听推送到达
        const notificationListener = Notifications.addNotificationReceivedListener(notif => {
            setNotification(notif);
        });

        // 监听用户点击了推送
        const responseListener = Notifications.addNotificationResponseReceivedListener(response => {
            console.log("User tapped notification:", response);
            setLastResponse(response); 
        });

        return () => {
            notificationListener.remove();
            responseListener.remove();
        };
    }, []);

    // 提供一个手动清空通知的方法给全局使用
    const clearAllNotificationStates = () => {
        setNotification(null);
        setLastResponse(null);
    };

    return (
        <NotificationContext.Provider value={{ 
            notification, 
            lastResponse, 
            clearAllNotificationStates 
        }}>
            {children}
        </NotificationContext.Provider>
    );
};

export const useNotificationContext = () => useContext(NotificationContext);