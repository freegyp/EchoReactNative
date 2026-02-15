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
import { useWSConnContext } from "./WSConnContext";

export const ChatContext = createContext(null);

export const ChatContextProvider = (props) => {
    const { profile } = useRegInfoContext();

    const { lastJsonMessage } = useWSConnContext();

    const [sessions, setSessions] = useState([]);

    const [selectedSessionId, setSelectedSessionId] = useState(null);

    const [selectedSessionTitle, setSelectedSessionTitle] = useState(null);

    const [selectedSessionUpdateTime, setSelectedSessionUpdateTime] = useState(null);

    const [sessionAgentsUpdateTimes, setSessionAgentsUpdateTimes] = useState({});

    const [chatSessionStatus, setChatSessionStatus] = useState("Online");

    const [messages, setMessages] = useState([]);

    const fetchSessions = useCallback(async () => {
        const fetchedSessions = await ChatAPI.fetchChatSessions();
        setSessions(fetchedSessions?.sessions ?? []);
    }, [setSessions,]);

    const fetchMessages = useCallback(async (session_id) => {
        const fetchedMessages = await ChatAPI.fetchChatHistory(session_id);
        setMessages(fetchedMessages?.messages ?? []);
        setSelectedSessionTitle(fetchedMessages?.session?.title ?? null);
        setSelectedSessionUpdateTime(fetchedMessages?.session?.time ?? null);
        if (session_id in sessionAgentsUpdateTimes) {
            if (sessionAgentsUpdateTimes[session_id] > fetchedMessages?.session?.time) {
                setChatSessionStatus(`Processing...`);
            }else{
                setChatSessionStatus(`Online`);
            }
        }
    }, [setMessages, setSelectedSessionTitle, setSelectedSessionUpdateTime, setChatSessionStatus, sessionAgentsUpdateTimes]);

    const [sendMsgLock, setSendMsgLock] = useState(false);

    const sendMessage = useCallback(async (message, image_url = null) => {
        try{
            if(sendMsgLock)return;
            setSendMsgLock(true);
            let _session_id;
            if (selectedSessionId) {
                const {sessionId} = await ChatAPI.sendMessage({
                    sessionId: selectedSessionId,
                    message: message,
                    image_url: image_url
                });
                _session_id = sessionId;
            }else{
                const {sessionId} = await ChatAPI.sendMessage({
                    message: message,
                    image_url: image_url
                });
                _session_id = sessionId;
            }
            if (selectedSessionId) {
                fetchMessages(selectedSessionId);
            }else{
                setSelectedSessionId(_session_id);
                fetchMessages(_session_id);
            }
            fetchSessions();
            setSendMsgLock(false);
        } catch(e) {
            setSendMsgLock(false);
        }
    }, [setSelectedSessionId, selectedSessionId, setSendMsgLock, sendMsgLock]);

    const attachMessageImage = useCallback(async (localUri, mimeType = 'image/jpeg') => {
        const response = await ChatAPI.attachMessageImage(localUri, mimeType);
        return response;
    }, []);

    const [notifiedFileUpload, setNotifiedFileUpload] = useState([]);

    useEffect(() => {
        console.log(lastJsonMessage);
        if (!lastJsonMessage || lastJsonMessage.type === "ai_response") {
            (async () => {
                if (profile) {
                    setMessages([]);
                    if (selectedSessionId) {
                        fetchMessages(selectedSessionId);
                    }
                    fetchSessions()
                }
            })();
        }else if(lastJsonMessage.type === "image_upload") {
            const {file_key, url} = lastJsonMessage;

            if (file_key){
                setNotifiedFileUpload({file_key, url});
            }else{
                setNotifiedFileUpload({});
            }
        }
    }, [selectedSessionId, setMessages, lastJsonMessage, setNotifiedFileUpload]);

    useEffect(() => {
        if (lastJsonMessage && lastJsonMessage.type === "agent_dispatch") {
            const {session_id, agent_names} = lastJsonMessage;
            const wsUpdatedTime = lastJsonMessage.time;
            setSessionAgentsUpdateTimes(prev => ({
                ...prev,
                [session_id]: wsUpdatedTime
            }));
            if (session_id === selectedSessionId && wsUpdatedTime > selectedSessionUpdateTime) {
                setChatSessionStatus(`Calling ${agent_names}...`);
            }
        }
    }, [lastJsonMessage, setChatSessionStatus, selectedSessionId, selectedSessionUpdateTime,
        setSessionAgentsUpdateTimes,
    ]);

    useEffect(() => {
        if (!selectedSessionId) {
            setSelectedSessionTitle(null);
        }
    }, [selectedSessionId, setSelectedSessionTitle])

    useEffect(() => {
        (async () => {
            if (profile) {
                await fetchSessions();
            }
        })();
    }, [profile, fetchSessions,]);

    // useEffect(() => {
    //     console.log(lastJsonMessage);
    // }, [lastJsonMessage]);

    const contextValue = useMemo(() => ({
        sessions,
        selectedSessionId,
        setSelectedSessionId,
        selectedSessionTitle,
        chatSessionStatus,
        messages,
        sendMsgLock,
        sendMessage,
        fetchSessions,
        fetchMessages,
        attachMessageImage,
        notifiedFileUpload,
    }), [sessions, selectedSessionId, setSelectedSessionId, selectedSessionTitle, messages, 
        sendMsgLock, sendMessage, fetchSessions, fetchMessages, attachMessageImage, notifiedFileUpload,
        chatSessionStatus,
    ]);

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
