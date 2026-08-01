import { 
    subscribeToFirestoreDoc,
    subscribeToFirestoreCollection,
    fetchFirestoreDoc,
    apiGet,
    apiPost,
    apiDelete
} from './base';

export const BubbleAPI = {
    getBubbles: async () => {
        return await apiGet("/bubbles");
    },
    submitBubbleAnswer: async (bubbleId, payload) => {
        return await apiPost(`/bubbles/${bubbleId}/answer`, payload);
    },
    dismissBubble: async (bubbleId) => {
        return await apiDelete(`/bubbles/${bubbleId}`);
    },
};