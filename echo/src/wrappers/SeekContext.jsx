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
import { useContactsContext } from "./ContactsContext";

export const SeekContext = createContext(null);

export const SeekContextProvider = (props) => {
    const { firebaseUser } = useFirebaseAuthContext();
    const { waitForSignal } = useSignalsContext();
    const { createSeekSpark } = useContactsContext();

    // 👑 暴露给 UI 的状态
    const [step, setStep] = useState('idle'); // 'idle' | 'parsing' | 'confirming' | 'searching' | 'results'
    const [isParsing, setIsParsing] = useState(false);
    const [isSearching, setIsSearching] = useState(false);
    const [isSparking, setIsSparking] = useState(false);
    const [parsedIntents, setParsedIntents] = useState([]); // 👈 新增：存放解析出的特征标签
    const [searchedCandidates, setSearchedCandidates] = useState([]);
    const [stackedHardFilters, setStackedHardFilters] = useState(null);
    const [stackedSoftIntents, setStackedSoftIntents] = useState([]);
    const [extractError, setExtractError] = useState("");

    const sendSparkToContact = useCallback(async (target_uid, wingman_intro, ui_payload) => {
        if (firebaseUser) {
            try {
                if (isSparking) return;
                setIsSparking(true);

                await createSeekSpark(target_uid, wingman_intro, ui_payload);

                setSearchedCandidates(prev => prev.filter(candidate => candidate.id !== target_uid));
            } catch (error) {
                Alert.alert("Send spark failed", error.message);
            } finally {
                setIsSparking(false);
            }
        }
    }, [firebaseUser, createSeekSpark, setSearchedCandidates, isSparking, setIsSparking]);

    const initiateSearchIntentConfirmation = useCallback(async () => {
        if (firebaseUser) {
            try {
                if (isSearching) return;
                setIsSearching(true);
                setStep('searching');
                setSearchedCandidates([]);

                const res = await SeekAPI.initiateSearchIntentConfirmation({
                    hard_filters: stackedHardFilters,
                    intents: stackedSoftIntents,
                });
                const reqId = res.request_id;

                waitForSignal(reqId, (payload, eventType) => {
                    setIsSearching(false);

                    if (eventType === "search_results_ready") {
                        console.log("解析出的后端原始数据:", payload);

                        setSearchedCandidates(payload.candidates ?? []);

                        if ((payload.candidates ?? []).length > 0) {
                            setStep('results');
                        }else {
                            setStep('no_results');
                        }
                    }else {
                        console.log(payload);
                    }
                });
            } catch (error) {
                setIsSearching(false);
                Alert.alert("Search confirm failed", error.message);
            }
        }
    }, [
        firebaseUser, waitForSignal, setSearchedCandidates, setStep, stackedHardFilters,
        stackedSoftIntents, isSearching, setIsSearching,
    ]);

    const initiateSearchIntentProcessing = useCallback(async (queryText) => {
        if (firebaseUser) {
            try {
                if (isParsing) return;
                setIsParsing(true);
                setStep('parsing');
                setParsedIntents([]); // 👑 每次发起新搜索时，先清空上一次的旧标签
                
                const res = await SeekAPI.initiateSearchIntentProcessing(queryText);
                const reqId = res.request_id;

                waitForSignal(reqId, (payload, eventType) => {
                    setIsParsing(false);

                    if (eventType === "search_parsed_success") {
                        console.log("解析出的后端原始数据:", payload);
                        
                        const combinedIntents = [];
                        const hardFilters = payload.hard_filters || {};
                        const softIntents = payload.intents || [];

                        setStackedHardFilters(hardFilters);
                        setStackedSoftIntents(softIntents);

                        // 1. 处理性别 (Gender)
                        if (hardFilters.gender) {
                            combinedIntents.push({
                                display_label: hardFilters.gender,
                                isHardFilter: true, // 💡 加个标记，方便你 UI 层给它染个不同颜色
                                filterKey: 'gender',
                                rawValue: hardFilters.gender
                            });
                        }

                        // 2. 处理年龄区间 (Age Range)
                        if (hardFilters.min_age || hardFilters.max_age) {
                            let ageLabel = '';
                            if (hardFilters.min_age && hardFilters.max_age) {
                                ageLabel = `${hardFilters.min_age} - ${hardFilters.max_age} yo`;
                            } else if (hardFilters.min_age) {
                                ageLabel = `${hardFilters.min_age}+ yo`;
                            } else if (hardFilters.max_age) {
                                ageLabel = `Up to ${hardFilters.max_age} yo`;
                            }
                            
                            combinedIntents.push({
                                display_label: ageLabel,
                                isHardFilter: true,
                                filterKey: 'age',
                                rawValue: { min: hardFilters.min_age, max: hardFilters.max_age }
                            });
                        }

                        // 3. 处理星座 (Zodiac)
                        if (hardFilters.zodiac_sign) {
                            combinedIntents.push({
                                display_label: hardFilters.zodiac_sign,
                                isHardFilter: true,
                                filterKey: 'zodiac_sign',
                                rawValue: hardFilters.zodiac_sign
                            });
                        }

                        // 4. 把柔性特征 (Soft Intents) 追加进去
                        // softIntents 里面本身就已经自带 display_label、search_query 和 graph_category 了
                        combinedIntents.push(...softIntents.map(intent => ({
                            ...intent,
                            isHardFilter: false 
                        })));

                        // 5. 存入统一的 State 供 UI 渲染
                        setParsedIntents(combinedIntents);
                        setExtractError("");
                        setStep('confirming');
                        
                    } else if (eventType === "search_rejected") {
                        console.log("search_rejected", payload);
                        // Alert.alert("提示", payload.message || "无法解析你的搜索意图");
                        setExtractError(payload.message || "Failed to extract signals");
                        setStep('confirming');
                    }
                });
            } catch (error) {
                setIsParsing(false);
                Alert.alert("Search intent failed", error.message);
            }
        }
    }, [firebaseUser, waitForSignal, setIsParsing, setParsedIntents, setStep, setStackedHardFilters,
        setStackedSoftIntents, isParsing, setExtractError,
    ]);

    // 👑 新增：删除指定意图的函数
    const removeParsedIntent = useCallback((intentToRemove) => {
        // 1. 从 UI 展示数组中移除
        setParsedIntents(prev => prev.filter(intent => intent.display_label !== intentToRemove.display_label));

        // 2. 从后端 payload 状态中移除
        if (intentToRemove.isHardFilter) {
            // 处理硬性过滤条件 (Object)
            setStackedHardFilters(prev => {
                if (!prev) return prev;
                const newFilters = { ...prev };
                
                // 根据构建时赋予的 filterKey 删除对应的键值对
                if (intentToRemove.filterKey === 'gender') {
                    delete newFilters.gender;
                } else if (intentToRemove.filterKey === 'age') {
                    delete newFilters.min_age;
                    delete newFilters.max_age;
                } else if (intentToRemove.filterKey === 'zodiac_sign') {
                    delete newFilters.zodiac_sign;
                }
                
                return newFilters;
            });
        } else {
            // 处理柔性特征条件 (Array)
            setStackedSoftIntents(prev => 
                prev.filter(intent => intent.display_label !== intentToRemove.display_label)
            );
        }
    }, [setParsedIntents, setStackedHardFilters, setStackedSoftIntents]);

    const resetSeek = useCallback(() => {
        setStep('idle');
        setParsedIntents([]);
        setStackedHardFilters(null);
        setStackedSoftIntents([]);
        setExtractError("");
    }, [setStep, setParsedIntents, setStackedHardFilters, setStackedSoftIntents, setExtractError,]);

    const contextValue = useMemo(() => ({
        isParsing, parsedIntents, initiateSearchIntentProcessing, step, setStep, resetSeek,
        initiateSearchIntentConfirmation, searchedCandidates, sendSparkToContact, removeParsedIntent,
        extractError,
    }), [
        isParsing, parsedIntents, initiateSearchIntentProcessing, step, setStep, resetSeek,
        initiateSearchIntentConfirmation, searchedCandidates, sendSparkToContact, removeParsedIntent,
        extractError,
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