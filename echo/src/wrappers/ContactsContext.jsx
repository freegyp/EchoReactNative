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
    }, [firebaseUser]);


    useEffect(() => {
        if (firebaseUser) {
            fetchPendingSparks();
            fetchMatchedConnections(false);
        }
    }, [firebaseUser]);
    
    const acceptContact = useCallback(async (target_uid) => {
        if (!firebaseUser) return;
        try {
            await ContactsAPI.acceptContact(target_uid);
            // 接受成功后，同时刷新两端的数据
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
            fetchPendingSparks(); // 发送完毕后刷新 pending_sent 列表
        } catch (error) {
            Alert.alert("Error", "Failed to send spark.");
        }
    }, [firebaseUser, fetchPendingSparks]);

    const createDirectSpark = useCallback(async (target_uid, custom_intro) => {
        if (!firebaseUser) return;
        try {
            await ContactsAPI.createDirectSpark(target_uid, custom_intro);
            fetchPendingSparks(); // 直加完毕也刷新
        } catch (error) {
            Alert.alert("Error", "Failed to add connection.");
            throw error; // 抛出异常让 UI 层处理（比如关闭 loading）
        }
    }, [firebaseUser, fetchPendingSparks]);

    // 👑 优雅后向兼容：缝合一个旧格式的 contacts 对象
    // 这样你的 ConnectionsScreen 不用改任何代码，依然能用 contacts.pending_sent 读到数据
    const legacyContactsShape = useMemo(() => ({
        pending_sent: pendingContacts.pending_sent,
        pending_received: pendingContacts.pending_received,
        matched: matchedContacts
    }), [pendingContacts, matchedContacts]);

    const contextValue = useMemo(() => ({
        // 兼容旧 UI
        contacts: legacyContactsShape, 
        listContacts: fetchPendingSparks, // 临时指向 pending，以免旧代码调用报错
        
        // 新数据与翻页状态
        fetchPendingSparks,
        fetchMatchedConnections,
        hasMoreMatched,
        isLoadingMatched,
        
        // 交互动作
        acceptContact, 
        createSeekSpark, 
        createDirectSpark,
    }), [
        legacyContactsShape, fetchPendingSparks, fetchMatchedConnections, 
        hasMoreMatched, isLoadingMatched, acceptContact, createSeekSpark, createDirectSpark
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