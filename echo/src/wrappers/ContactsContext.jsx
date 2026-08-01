import React, {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useState,
} from "react";
import { Alert } from 'react-native';

import { ContactsAPI } from '@/api';
import { useFirebaseAuthContext } from "./FirebaseAuthContext";

export const ContactsContext = createContext(null);

export const ContactsContextProvider = (props) => {
    const { firebaseUser } = useFirebaseAuthContext();
    
    const [pendingContacts, setPendingContacts] = useState({ pending_sent: [], pending_received: [] });
    const [matchedContacts, setMatchedContacts] = useState([]);
    
    const [matchedCursor, setMatchedCursor] = useState(null);
    const [hasMoreMatched, setHasMoreMatched] = useState(true);
    const [isLoadingMatched, setIsLoadingMatched] = useState(false);

    // 👑 新增：全局收件箱状态
    const [inboxItems, setInboxItems] = useState([]);
    const [totalUnread, setTotalUnread] = useState(0);

    const fetchPendingSparks = useCallback(async () => {
        if (!firebaseUser) return;
        try {
            const res = await ContactsAPI.listPendingSparks();
            setPendingContacts(res.data);
        } catch (error) {
            console.error("Failed to fetch pending sparks:", error);
        }
    }, [firebaseUser]);

    const fetchMatchedConnections = useCallback(async (isLoadMore = false) => {
        if (!firebaseUser) return;
        if (isLoadMore && (!hasMoreMatched || isLoadingMatched)) return;

        setIsLoadingMatched(true);
        try {
            const cursorToPass = isLoadMore ? matchedCursor : null;
            const res = await ContactsAPI.listMatchedConnections(20, cursorToPass);
            
            const newData = res.data.matched || [];
            setMatchedContacts(prev => isLoadMore ? [...prev, ...newData] : newData);
            setMatchedCursor(res.data.next_cursor);
            setHasMoreMatched(res.data.has_more);
        } catch (error) {
            console.error("Failed to fetch matched connections:", error);
        } finally {
            setIsLoadingMatched(false);
        }
    }, [firebaseUser, hasMoreMatched, isLoadingMatched, matchedCursor]);

    // 👑 基础数据的拉取 (只跑一次)
    useEffect(() => {
        if (firebaseUser) {
            fetchPendingSparks();
            fetchMatchedConnections(false);
        }
    }, [firebaseUser,]);
    
    // 👑 新增：收件箱实时监听 (WebSocket / onSnapshot)
    useEffect(() => {
        let unsubscribe = null;

        if (firebaseUser?.uid) {
            // 开启 Firestore 全局监听
            unsubscribe = ContactsAPI.subscribeToInbox(firebaseUser.uid, {
                onData: (items) => {
                    setInboxItems(items);
                    
                    // 实时计算总的未读消息数
                    const unreadCount = items.filter(
                        item => item.latest_event_update_time > (item.latest_check_time || 0)
                    ).length;
                    
                    setTotalUnread(unreadCount);
                }
            });
        } else {
            // 用户登出时清空状态
            setInboxItems([]);
            setTotalUnread(0);
        }

        // 组件卸载或用户切换时，务必销毁监听器，防止内存泄漏和幽灵计费
        return () => {
            if (unsubscribe) {
                unsubscribe();
            }
        };
    }, [firebaseUser]);

    // 👑 新增：实时计算哪些联系人有未读消息，返回一个字典 (快速查询)
    // 格式例如: { "contact_123": true, "contact_456": true }
    const unreadContactsMap = useMemo(() => {
        const map = {};
        inboxItems.forEach(item => {
            // 如果事件更新时间 > 上次检查时间，说明有未读新动态
            if (item.latest_event_update_time > (item.latest_check_time || 0)) {
                map[item.contact_id] = true;
            }
        });
        return map;
    }, [inboxItems]);

    const acceptContact = useCallback(async (target_uid) => {
        if (!firebaseUser) return;
        try {
            await ContactsAPI.acceptContact(target_uid);
            fetchPendingSparks();
            fetchMatchedConnections(false);
        } catch (error) {
            Alert.alert("Error", "Failed to accept connection.");
        }
    }, [firebaseUser, fetchPendingSparks, fetchMatchedConnections]);

    const createSeekSpark = useCallback(async (target_uid, wingman_intro, ui_payload) => {
        if (!firebaseUser) return;
        try {
            await ContactsAPI.createSeekSpark(target_uid, wingman_intro, ui_payload);
            fetchPendingSparks();
        } catch (error) {
            Alert.alert("Error", "Failed to send spark.");
        }
    }, [firebaseUser, fetchPendingSparks]);

    const createDirectSpark = useCallback(async (target_uid, custom_intro) => {
        if (!firebaseUser) return;
        try {
            await ContactsAPI.createDirectSpark(target_uid, custom_intro);
            fetchPendingSparks(); 
        } catch (error) {
            Alert.alert("Error", "Failed to add connection.");
            throw error; 
        }
    }, [firebaseUser, fetchPendingSparks]);

    const legacyContactsShape = useMemo(() => ({
        pending_sent: pendingContacts.pending_sent,
        pending_received: pendingContacts.pending_received,
        matched: matchedContacts
    }), [pendingContacts, matchedContacts]);

    const contextValue = useMemo(() => ({
        // 兼容旧 UI
        contacts: legacyContactsShape, 
        listContacts: fetchPendingSparks, 
        
        // 新数据与翻页状态
        fetchPendingSparks,
        fetchMatchedConnections,
        hasMoreMatched,
        isLoadingMatched,
        
        // 👑 暴露收件箱状态供全局使用
        inboxItems,
        totalUnread,
        unreadContactsMap, // <--- 👑 把这个暴露出去
        
        // 交互动作
        acceptContact, 
        createSeekSpark, 
        createDirectSpark,
    }), [
        legacyContactsShape, fetchPendingSparks, fetchMatchedConnections, 
        hasMoreMatched, isLoadingMatched, inboxItems, totalUnread, unreadContactsMap, // <--- 记得加进依赖数组
        acceptContact, createSeekSpark, createDirectSpark
    ]);

    return (
        <ContactsContext.Provider value={contextValue}>
            {props.children}
        </ContactsContext.Provider>
    );
};

export const useContactsContext = () => {
    const ctx = useContext(ContactsContext)
    if (ctx === null) {
        throw new Error(`You're not supposed to access contacts context without an ancestor provider for it`)
    }
    return ctx
};