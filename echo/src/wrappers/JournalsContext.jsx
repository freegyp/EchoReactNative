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

import { DailySnapshotModal } from "@/ui/unit/DailySnapshotModal";
import { AIRoastModal } from "@/ui/unit/AIRoastModal";

const getRoastContent = (concept, userAttitude) => {
    // concept 比如是 "intellectual sparring", "clingy behavior" 
    const topic = concept ? `[${concept.toUpperCase()}]` : "THIS ANOMALY";

    switch (userAttitude) {
      case 'supply': // This is me
        return {
          roastText: `Warning: This node actively generates ${topic}. High probability of causing collateral emotional damage to surrounding units.`,
          tag1: 'Status: Radioactive',
          tag2: 'Self-Awareness: Maximum'
        };

      case 'demand': // I seek this in others
        return {
          roastText: `Scanners indicate a severe deficit. This node is actively broadcasting a high-gain distress signal for ${topic}.`,
          tag1: 'Status: Starving',
          tag2: 'Signal: Unmasked'
        };

      case 'reject': // I reject it
        return {
          roastText: `Firewall activated. This node has initiated a hard block against ${topic}. Zero tolerance policy enforced.`,
          tag1: 'Boundary: Locked',
          tag2: 'Vibe: Hostile'
        };

      case 'complicated': // It's complicated...
        return {
          roastText: `Logic conflict. This node is caught in a recursive loop regarding ${topic}. Desires connection, fears proximity.`,
          tag1: 'State: Paradoxical',
          tag2: 'CPU: Overheating'
        };

      default: // 理论上跑不到这里，但兜个底
        return {
          roastText: `Echo registered a fluctuation. Parameters regarding ${topic} remain unstable.`,
          tag1: 'Status: Unreadable',
          tag2: 'Vibe: Cryptic'
        };
    }
};

export const JournalsContext = createContext(null);

export const JournalsContextProvider = (props) => {
    const { firebaseUser } = useFirebaseAuthContext();

    const [journals, setJournals] = useState([]);

    const [dailySnapshot, setDailySnapshot] = useState(null);

    const markDailySnapshot = useCallback(async (payload) => {
        if (firebaseUser) {
            await JournalsAPI.markDailySnapshot(payload);
        }
    }, [firebaseUser]);

    const [showDailySnapshotModal, setShowDailySnapshotModal] = useState(false);

    useEffect(() => {
        if (dailySnapshot && !dailySnapshot?.is_viewed) {
            setShowDailySnapshotModal(true);
        }
    }, [dailySnapshot, setShowDailySnapshotModal]);

    const [aiRoast, setAiRoast] = useState(null);
    const [roastModalVisible, setRoastModalVisible] = useState(false);

    const popUpRoastModal = useCallback((concept, userAttitude) => {
        setAiRoast(getRoastContent(concept, userAttitude));
        setRoastModalVisible(true);
    }, [setAiRoast, setRoastModalVisible])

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
            const dailySnapshotUnsubscribe = JournalsAPI.subscribeToDailySnapshot(firebaseUser.uid, setDailySnapshot);

            return () => {
                journalsUnsubscribe();
                dailySnapshotUnsubscribe();
            };
        }
    }, [firebaseUser, journalsUpdated, setDailySnapshot,]);

    const contextValue = useMemo(() => ({
        journals, createJournal, editJournal, deleteJournal, generateCheckInQuiz,
        submitCheckInQuizAnswer, popUpRoastModal,
    }), [journals, createJournal, editJournal, deleteJournal, generateCheckInQuiz,
        submitCheckInQuizAnswer, popUpRoastModal,
    ]);

    return (
        <JournalsContext.Provider value={contextValue}>
            {
                props.children
            }

            {
                showDailySnapshotModal &&
                <DailySnapshotModal
                    visible={showDailySnapshotModal}
                    onClose={() => setShowDailySnapshotModal(false)}
                    markDailySnapshot={markDailySnapshot}
                    dailySnapshot={dailySnapshot}
                />
            }

            {
                roastModalVisible &&
                <AIRoastModal
                    visible={roastModalVisible}
                    onClose={() => setRoastModalVisible(false)}
                    aiRoast={aiRoast}
                />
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
