import React, {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useState,
} from "react";
import {
    Alert
} from "react-native";

import { CoachAPI } from '@/api';
import { useFirebaseAuthContext } from '@/wrappers/FirebaseAuthContext';
import { useSignalsContext } from "@/wrappers/SignalsContext";

export const CoachContext = createContext(null);

export const CoachContextProvider = (props) => {
    const { firebaseUser } = useFirebaseAuthContext();
    const { waitForSignal } = useSignalsContext();

    const [tipQuestions, setTipQuestions] = useState([]);
    const [tipReply, setTipReply] = useState("");
    const [isTyping, setIsTyping] = useState(false);

    const fetchTipQuestions = useCallback(async () => {
        if (firebaseUser) {
            const res = await CoachAPI.getRecommendedQuestions();
            setTipQuestions(res.data);
        }
    }, [firebaseUser, setTipQuestions,]);

    const sendCoachQuestion = useCallback(async (question) => {
        if (firebaseUser) {
            try {
                setIsTyping(true);
                setTipReply("");

                const res = await CoachAPI.sendCoachMessage({message: question});
                const reqId = res.request_id;

                waitForSignal(reqId, (payload, eventType) => {
                    setIsTyping(false);

                    console.log(eventType);
                    console.log(payload);

                    if (eventType === "chat_reply") {
                        setTipReply(payload.message);
                    }
                });
            } catch (error) {
                setIsTyping(false);
                Alert.alert("Coach answer failed", error.message);
            }
        }
    }, [firebaseUser, waitForSignal, setTipReply, setIsTyping,]);

    useEffect(() => {
        if (firebaseUser) {
            fetchTipQuestions();
        }
    }, [firebaseUser, fetchTipQuestions,]);

    const contextValue = useMemo(() => ({
        tipQuestions, tipReply, isTyping, sendCoachQuestion,
    }), [
        tipQuestions, tipReply, isTyping, sendCoachQuestion,
    ]);

    return (
        <CoachContext.Provider value={contextValue}>
            {props.children}
        </CoachContext.Provider>
    );
};

export const useCoachContext = () => {
    const ctx = useContext(CoachContext)
    if ( ctx === null ) {
      throw new Error(`You're not supposed to access coach context without an ancestor provider for it`)
    }
    return ctx
};