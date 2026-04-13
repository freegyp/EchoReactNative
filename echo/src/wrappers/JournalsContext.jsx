import React, {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useState,
    useRef,
} from "react";

import { JournalsAPI } from '@/api';
import { useFirebaseAuthContext } from '@/wrappers/FirebaseAuthContext';

export const JournalsContext = createContext(null);

export const JournalsContextProvider = (props) => {
    const { firebaseUser } = useFirebaseAuthContext();

    const [journals, setJournals] = useState([]);

    const journalsUpdated = useCallback(async (exists) => {
        if (exists) {
            const res = await JournalsAPI.getJournals();
            setJournals(res.journals);
        }else {
            setJournals([]);
        }
    }, [setJournals]);

    const createJournal = useCallback(async (payload) => {
        if (firebaseUser) {
            const userTimeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;

            await JournalsAPI.createJournal({
                ...payload,
                timezone: userTimeZone || "UTC"
            });
        }
    }, [firebaseUser,]);

    const editJournal = useCallback(async (journalId, payload) => {
        if (firebaseUser) {
            await JournalsAPI.editJournal(journalId, payload);
        }
    }, [firebaseUser,]);

    const deleteJournal = useCallback(async (journalId) => {
        if (firebaseUser) {
            await JournalsAPI.deleteJournal(journalId);
        }
    }, [firebaseUser,]);

    const generateCheckInQuiz = useCallback(async (lat, lng) => {
        if (firebaseUser) {
            const res = await JournalsAPI.generateCheckInQuiz(lat, lng);
            return res.request_id;
        }
    }, [firebaseUser,]);

    const submitCheckInQuizAnswer = useCallback(async (answers) => {
        if (firebaseUser) {
            const res = await JournalsAPI.submitCheckInQuizAnswer(answers);
            return res.request_id;
        }
    }, [firebaseUser,]);

    useEffect(() => {
        if (firebaseUser) {
            const journalsUnsubscribe = JournalsAPI.subscribeToJournals(firebaseUser.uid, journalsUpdated);

            return () => {
                journalsUnsubscribe();
            };
        }
    }, [firebaseUser, journalsUpdated,]);

    const contextValue = useMemo(() => ({
        journals, createJournal, editJournal, deleteJournal, generateCheckInQuiz,
        submitCheckInQuizAnswer,
    }), [journals, createJournal, editJournal, deleteJournal, generateCheckInQuiz,
        submitCheckInQuizAnswer,
    ]);

    return (
        <JournalsContext.Provider value={contextValue}>
            {
                props.children
            }
        </JournalsContext.Provider>
    );
};

export const useJournalsContext = () => {
    const ctx = useContext(JournalsContext)
    if ( ctx === null ) {
      throw new Error(`You're not supposed to access journals context without an ancetor provider for it`)
    }
    return ctx
};
