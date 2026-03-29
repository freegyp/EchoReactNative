import { 
    subscribeToFirestoreDoc,
    subscribeToFirestoreCollection,
    fetchFirestoreDoc,
    apiGet,
    apiPost,
} from './base';

export const SeekAPI = {
    initiateSearchIntentProcessing: async (queryText) => {
        return await apiPost('/seek/intent', { search_query: queryText });
    },
};