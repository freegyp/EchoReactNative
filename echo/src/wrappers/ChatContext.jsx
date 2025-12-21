import React, {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useState,
    useRef,
} from "react";
import {
    Alert,
    // AsyncStorage,
} from 'react-native';

import { ChatAPI } from '@/api';
import { useRegInfoContext } from "./RegInfoContext";

export const ChatContext = createContext(null);

export const ChatContextProvider = (props) => {
    const { profile } = useRegInfoContext();

    const [sessions, setSessions] = useState([]);

    const [selectedSessionId, setSelectedSessionId] = useState(null);

    const [messages, setMessages] = useState([]);

    const fetchMessages = useCallback(async (session_id) => {
        const fetchedMessages = await ChatAPI.fetchChatHistory(session_id);
        setMessages(fetchedMessages.messages);
    }, [setMessages,]);

    const sendMessage = useCallback(async (message) => {
        if (selectedSessionId) {
            await ChatAPI.sendMessage({
                sessionId: selectedSessionId,
                message: message
            });
        }
    }, [selectedSessionId,]);

    useEffect(() => {
        setMessages([]);
        if (selectedSessionId) {
            fetchMessages(selectedSessionId);
        }
    }, [selectedSessionId, setMessages,]);

    useEffect(() => {
        (async () => {
            if (sessions) {
                const fetchedSessions = await ChatAPI.fetchChatSessions();
                setSessions(fetchedSessions.sessions);
            }
        })();
    }, [profile, setSessions,]);

    const contextValue = useMemo(() => ({
        sessions,
        selectedSessionId,
        setSelectedSessionId,
        messages,
        sendMessage,
    }), [sessions, selectedSessionId, setSelectedSessionId, messages, sendMessage,]);

    return (
        <ChatContext.Provider value={contextValue}>
            {props.children}
        </ChatContext.Provider>
    );
};

export const useChatContext = () => {
    const ctx = useContext(ChatContext)
    if ( ctx === null ) {
        throw new Error(`You're not supposed to access chat context without an ancetor provider for it`)
    }
    return ctx
};
