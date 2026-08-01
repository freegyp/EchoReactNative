import React, {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useState,
    useRef,
} from "react";

import { useFirebaseAuthContext } from '@/wrappers/FirebaseAuthContext';

// 👇 唯一的改动：去掉了 '@react-native-firebase/database'，换成了纯 JS 的 'firebase/database'
import { getDatabase, ref, onChildAdded, remove } from 'firebase/database';

export const SignalsContext = createContext(null);

export const SignalsContextProvider = (props) => {
    const { firebaseUser } = useFirebaseAuthContext();
    
    // 1. 暴露给全局的最新信号（如果有组件仅仅想监听最新动态，可以用这个）
    const [latestSignal, setLatestSignal] = useState(null);

    // 2. 👑 核心注册表：用来存放 { request_id: callbackFunction }
    // 使用 useRef 而不是 useState，避免注册回调时引发全局无意义的 re-render
    const pendingCallbacksRef = useRef(new Map());

    // 3. 注册回调的接口
    const waitForSignal = useCallback((requestId, callback) => {
        if (!requestId) return;
        
        console.log(`📝 [SignalsContext] 已注册回调等待 ReqID: ${requestId}`);
        pendingCallbacksRef.current.set(requestId, callback);

        // 返回一个手动取消的函数，防止组件在收到信号前就被卸载 (Unmount) 了，导致内存泄漏
        return () => {
            if (pendingCallbacksRef.current.has(requestId)) {
                console.log(`🗑️ [SignalsContext] 手动注销 ReqID: ${requestId} 的回调`);
                pendingCallbacksRef.current.delete(requestId);
            }
        };
    }, []);

    // 4. RTDB 监听与“阅后即焚”逻辑
    useEffect(() => {
        if (!firebaseUser?.uid) return;

        // 1. 获取数据库实例和引用路径
        // 因为我们在 App.js 已经 initializeApp 了，这里的 getDatabase() 会自动找到实例
        const db = getDatabase();
        const signalsPath = `signals/${firebaseUser.uid}`;
        const signalsRef = ref(db, signalsPath);

        // 2. 使用新版 onChildAdded 监听
        // JS SDK 同样完美支持直接返回一个取消监听的函数 (unsubscribe)
        const unsubscribe = onChildAdded(signalsRef, (snapshot) => {
            const signalData = snapshot.val();
            const signalKey = snapshot.key;

            // 🚨 穿透打印：看看到底收到了个什么鬼东西！
            console.log(`\n🔍 [Debug] 捕获到节点 Key:`, signalKey);

            if (!signalData || typeof signalData !== 'object' || !signalData.event_type) {
                console.warn(`👻 [SignalsContext] 发现本地缓存的幽灵节点 [${signalKey}]，直接忽略...`);
                return; // 👈 核心：仅仅 return，绝对不要在这里调用 remove()
            }

            console.log(`📥 [SignalsContext] 收到合法新信号 [${signalData.event_type}]`);

            setLatestSignal(signalData);

            const reqId = signalData.payload?.request_id || signalData.payload?.task_id;
            
            if (reqId && pendingCallbacksRef.current.has(reqId)) {
                const targetCallback = pendingCallbacksRef.current.get(reqId);
                try {
                    targetCallback(signalData.payload, signalData.event_type);
                } catch (error) {
                    console.error("执行注册的回调函数时出错:", error);
                } finally {
                    pendingCallbacksRef.current.delete(reqId);
                    console.log(`🔥 [SignalsContext] 回调已执行并自动销毁 ReqID: ${reqId}`);
                }
            }

            // 🛡️ 阅后即焚 (JS SDK 下这步依然非常迅速)
            const specificSignalRef = ref(db, `${signalsPath}/${signalKey}`);
            remove(specificSignalRef)
                .then(() => console.log(`✨ 信号 ${signalKey} 已阅后即焚`))
                .catch(err => console.error("清理 RTDB 信号失败", err));
        });

        // 3. 极简的清理函数
        return () => {
            unsubscribe(); // 直接调用返回的注销函数
            pendingCallbacksRef.current.clear();
        };
    }, [firebaseUser]);

    const contextValue = useMemo(() => ({
        latestSignal,
        waitForSignal
    }), [latestSignal, waitForSignal]);

    return (
        <SignalsContext.Provider value={contextValue}>
            {props.children}
        </SignalsContext.Provider>
    );
};

export const useSignalsContext = () => {
    const ctx = useContext(SignalsContext);
    if (ctx === null) {
        throw new Error(`You're not supposed to access signals context without an ancestor provider for it`);
    }
    return ctx;
};