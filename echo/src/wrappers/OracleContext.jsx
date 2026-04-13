import React, {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useState,
} from "react";

import { useFirebaseAuthContext } from '@/wrappers/FirebaseAuthContext';
import { useSignalsContext } from '@/wrappers/SignalsContext';
import { useRegInfoContext } from "./RegInfoContext";
import { JournalsAPI } from '@/api';

const isSealedToday = (timestamp) => {
    if (!timestamp) return false;
  
    // 1. 统一转换成标准的 JS Date 对象
    let lastDate;
    if (typeof timestamp.toDate === 'function') {
        // 如果是直接从 Firestore SDK 拿到的 Timestamp 对象
        lastDate = timestamp.toDate(); 
    } else {
        // 如果是通过 API 拿到的 ISO 字符串或毫秒时间戳
        lastDate = new Date(timestamp); 
    }
  
    // 2. 获取用户设备当前的本地时间
    const now = new Date();
  
    // 3. 极其粗暴且绝对准确的比对：在本地时区下，年、月、日是否完全一致
    return (
        lastDate.getFullYear() === now.getFullYear() &&
        lastDate.getMonth() === now.getMonth() &&
        lastDate.getDate() === now.getDate()
    );
};

export const OracleContext = createContext(null);

export const OracleContextProvider = (props) => {
    const { firebaseUser } = useFirebaseAuthContext();
    const { waitForSignal } = useSignalsContext();
    const { profile } = useRegInfoContext();

    const hasPlayedOracle = useMemo(() => {
        if (profile) {
            return isSealedToday(profile?.last_oracle_timestamp ?? 0);
        }
        return true;
    }, [profile,]);

    const oracleDepth = useMemo(() => {
        if (profile?.oracle_depth) {
            return profile.oracle_depth;
        }
        return 0;
    }, [profile,])

    const [cardsRequested, setCardsRequested] = useState(false);
    const [cards, setCards] = useState([]);
    const [selectedId, setSelectedId] = useState(null);

    const [isDismissed, setIsDismissed] = useState(false);
    const [isOracleLoading, setIsOracleLoading] = useState(false);
    const [isAnalyzing, setIsAnalyzing] = useState(false);

    const requestOracleCards = useCallback(async () => {
        if (firebaseUser) {
            setCards([]);
            setIsOracleLoading(true);
            const res = await JournalsAPI.requestOracleCards();
            const reqId = res.request_id;

            waitForSignal(reqId, (payload, eventType) => {
                if (eventType === "oracle_cards_ready") {
                    // console.log(payload.cards);
                    setCards(payload.cards);
                }else if (eventType === "oracle_cards_error") {
                    console.log("Oracle cards error: " + payload.message);
                }

                setIsOracleLoading(false);
            });
        }
    }, [firebaseUser, waitForSignal, setCards, setIsOracleLoading]);

    const sealOracleResonance = useCallback(async (req_payload) => {
        if (!firebaseUser) return; // 提前返回，让代码更扁平

        setIsAnalyzing(true);
        
        try {
            const userTimeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;

            const res = await JournalsAPI.sealOracleResonance({
                ...req_payload,
                timezone: userTimeZone || "UTC"
            });
            const reqId = res.request_id;

            // 👑 核心：用 Promise 桥接 Callback 世界，强行阻塞函数直到 resolve 被调用
            await new Promise((resolve) => {
                waitForSignal(reqId, (payload, eventType) => {
                    if (eventType === "oracle_sealed") {
                        console.log("Seal oracle result:" + payload.message);
                    }
                    setIsAnalyzing(false);
                    resolve(payload); // 信号到达，闭包执行完毕，放行！
                });
            });

            // 只有当 RTDB 监听到信号，且上面的 resolve() 被执行后，代码才会走到这里
            console.log("The oracle sealing process is completely finished.");

        } catch (error) {
            console.error("Seal oracle failed:", error);
            setIsAnalyzing(false); // 🛡️ 兜底：万一网络断了或 API 报错，确保解除转圈状态
            throw error; // 如果外层需要捕获错误，继续抛出
        }

    }, [firebaseUser, waitForSignal, setIsAnalyzing]);

    useEffect(() => {
        if (firebaseUser && !hasPlayedOracle) {
            if (!cardsRequested) {
                requestOracleCards();
                setCardsRequested(true);
            }
        }else if (firebaseUser) {
            setCards([{id: 1, word: ""}, {id: 2, word: ""}, {id: 3, word: ""}, ])
        }
    }, [firebaseUser, hasPlayedOracle, setCards, cardsRequested, setCardsRequested,]);

    const contextValue = useMemo(() => ({
        hasPlayedOracle, oracleDepth, isDismissed, setIsDismissed, isOracleLoading, 
        setIsOracleLoading, cards, requestOracleCards, isAnalyzing, sealOracleResonance,
        selectedId, setSelectedId,
    }), [
        hasPlayedOracle, oracleDepth, isDismissed, setIsDismissed, isOracleLoading, 
        setIsOracleLoading, cards, requestOracleCards, isAnalyzing, sealOracleResonance,
        selectedId, setSelectedId,
    ]);

    return (
        <OracleContext.Provider value={contextValue}>
            {props.children}
        </OracleContext.Provider>
    );
};

export const useOracleContext = () => {
    const ctx = useContext(OracleContext);
    if ( ctx === null ) {
        throw new Error(`You're not supposed to access oracle context without an ancestor provider for it`);
    }
    return ctx;
};
