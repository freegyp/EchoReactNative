import { 
    subscribeToFirestoreDoc,
    subscribeToFirestoreCollection,
    fetchFirestoreDoc,
    apiGet,
    apiPost,
} from './base';

export const BubbleAPI = {
    getBubbles: async () => {
        return await apiGet("/bubbles");
    },
    submitBubbleAnswer: async (bubbleId, answer) => {
        return await apiPost(`/bubbles/${bubbleId}/answer`, { selected_option: answer });
    },
};