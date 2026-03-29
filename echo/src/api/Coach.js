import { 
    subscribeToFirestoreDoc,
    subscribeToFirestoreCollection,
    fetchFirestoreDoc,
    apiGet,
    apiPost,
    apiDelete,
} from './base';

export const CoachAPI = {
    getRecommendedQuestions: async () => {
        return await apiGet("/coach/recommended");
    },
    sendCoachMessage: async (payload) => {
        return await apiPost("/coach/chat", payload);
    },
};