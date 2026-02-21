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
import useWebSocket, { ReadyState } from 'react-use-websocket';
import { fetchAuthSession } from 'aws-amplify/auth';

import { useRegInfoContext } from "./RegInfoContext";
import { StageName } from '@/constants';

export const WSConnContext = createContext(null);

export const WSConnContextProvider = (props) => {
    const [socketUrl, setSocketUrl] = useState(null);

    const { fetchProfile } = useRegInfoContext();

    // 1. 异步获取 Token 并准备 URL
    useEffect(() => {
        const prepareConnection = async () => {
            try {
                const session = await fetchAuthSession();
                const token = session.tokens?.idToken?.toString();
                
                if (token) {
                    // 这里不需要复杂的 SigV4 签名，只需要把 Token 拼上去
                    // 或者让 react-use-websocket 的 queryParams 帮我们拼
                    // 注意：有些库版本处理 queryParams 有延迟，直接拼在 URL 最稳
                    const BASE_URL = `wss://0bncer6b3g.execute-api.us-east-1.amazonaws.com/${StageName}`;
                    setSocketUrl(`${BASE_URL}?token=${encodeURIComponent(token)}`);
                }
            } catch (e) {
                console.error("Failed to get auth token", e);
            }
        };
        
        prepareConnection();
    }, []);

    // 2. 初始化 WebSocket
    // 只有当 socketUrl 有值时（即 Token以此获取到了），才会尝试连接
    const { sendMessage, lastJsonMessage, readyState } = useWebSocket(socketUrl, {
        shouldReconnect: () => true,
        reconnectAttempts: 10,
        share: true, // 全局共享
        onOpen: () => console.log('✅ Echo Socket Connected'),
        onClose: () => console.log('❌ Socket Disconnected'),
        onError: (error) => console.error('❌ Socket Error:', error),
        // 如果您不想手动拼 URL，也可以用 queryParams 选项（视库版本而定）
        // queryParams: { token: myToken } 
    }, !!socketUrl); // 👈 最后一个参数是 "connect" 开关，socketUrl 为空时不连

    useEffect(() => {
        if (lastJsonMessage?.type === "profile_updated") {
            fetchProfile();
        }
    }, [lastJsonMessage, fetchProfile,]);

    const contextValue = useMemo(() => ({
        sendMessage,
        lastJsonMessage,
        isConnected: readyState === ReadyState.OPEN
    }), [sendMessage, lastJsonMessage, readyState, socketUrl]);

    return (
        <WSConnContext.Provider value={contextValue}>
            {props.children}
        </WSConnContext.Provider>
    );
};

export const useWSConnContext = () => {
    const ctx = useContext(WSConnContext)
    if ( ctx === null ) {
        throw new Error(`You're not supposed to access websocket connection context without an ancetor provider for it`)
    }
    return ctx
};