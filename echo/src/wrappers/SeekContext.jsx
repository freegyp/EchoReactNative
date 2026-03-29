import React, {
    createContext,
    useCallback,
    useContext,
    useMemo,
    useState,
} from "react";
import {
    Alert
} from "react-native";

import { SeekAPI } from '@/api';
import { useFirebaseAuthContext } from '@/wrappers/FirebaseAuthContext';
import { useSignalsContext } from "@/wrappers/SignalsContext";

export const SeekContext = createContext(null);

export const SeekContextProvider = (props) => {
    const { firebaseUser } = useFirebaseAuthContext();
    const { waitForSignal } = useSignalsContext();

    // 👑 暴露给 UI 的状态
    const [step, setStep] = useState('idle'); // 'idle' | 'parsing' | 'confirming' | 'searching' | 'results'
    const [isParsing, setIsParsing] = useState(false);
    const [parsedIntents, setParsedIntents] = useState([]); // 👈 新增：存放解析出的特征标签

    const initiateSearchIntentProcessing = useCallback(async (queryText) => {
        if (firebaseUser) {
            try {
                setIsParsing(true);
                setStep('parsing')
                setParsedIntents([]); // 👑 每次发起新搜索时，先清空上一次的旧标签
                
                const res = await SeekAPI.initiateSearchIntentProcessing(queryText);
                const reqId = res.request_id;

                waitForSignal(reqId, (payload, eventType) => {
                    setIsParsing(false);

                    if (eventType === "search_parsed_success") {
                        console.log("解析出的搜索特征:", payload);
                        // 👑 从 payload 中提取 intents 数组并存入 State
                        // payload 结构类似于 { intents: [{display_label: "...", search_query: "..."}, ...], request_id: "..." }
                        setParsedIntents(payload.intents || []);
                        setStep('confirming');
                        
                    } else if (eventType === "search_rejected") {
                        // 顺手把安检机/废话拦截的处理也加上
                        Alert.alert("提示", payload.message || "无法解析你的搜索意图");
                    }
                });
            } catch (error) {
                setIsParsing(false);
                Alert.alert("Search intent failed", error.message);
            }
        }
    }, [firebaseUser, waitForSignal, setIsParsing, setParsedIntents, setStep,]);

    const resetSeek = useCallback(() => {
        setStep('idle');
        setParsedIntents([]);
    }, [setStep, setParsedIntents,]);

    const contextValue = useMemo(() => ({
        isParsing, parsedIntents, initiateSearchIntentProcessing, step, setStep, resetSeek,
    }), [
        isParsing, parsedIntents, initiateSearchIntentProcessing, step, setStep, resetSeek,
    ]);

    return (
        <SeekContext.Provider value={contextValue}>
            {props.children}
        </SeekContext.Provider>
    );
};

export const useSeekContext = () => {
    const ctx = useContext(SeekContext)
    if ( ctx === null ) {
      throw new Error(`You're not supposed to access seek context without an ancestor provider for it`)
    }
    return ctx
};