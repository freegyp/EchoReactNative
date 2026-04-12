import { 
    subscribeToFirestoreDoc,
    subscribeToFirestoreCollection,
    fetchFirestoreDoc,
    apiGet,
    apiPost,
    apiDelete,
} from './base';

export const JournalsAPI = {
    subscribeToJournals: (userId, onUpdated) => subscribeToFirestoreCollection(`PrivatePosts/${userId}/Posts`, {onUpdated: onUpdated}),
    createJournal: async (payload) => {
        return await apiPost("/journals", payload);
    },
    getJournals: async () => {
        return await apiGet("/journals");
    },
    editJournal: async (journalId, payload) => {
        return await apiPut(`/journals/${journalId}`, payload);
    },
    deleteJournal: async (journalId) => {
        return await apiDelete(`/journals/${journalId}`);
    },
    generateCheckInQuiz: async (lat, lng) => {
        return await apiPost("/journals/checkin/generate-quiz", {lat: lat, lng: lng});
    },
    submitCheckInQuizAnswer: async (answers) => {
        return await apiPost("/journals/checkin/submit-answers", {answers: answers});
    },
    requestOracleCards: async () => {
        return await apiPost("/journals/oracle/draw", {});
    },
    sealOracleResonance: async (payload) => {
        return await apiPost("/journals/oracle/seal", payload);
    },
};