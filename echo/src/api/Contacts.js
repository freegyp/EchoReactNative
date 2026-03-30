import { 
    subscribeToFirestoreDoc,
    subscribeToFirestoreCollection,
    fetchFirestoreDoc,
    apiGet,
    apiPost,
} from './base';

export const ContactsAPI = {
    listContacts: async () => {
        return await apiGet("/contacts");
    },
    acceptContact: async (target_uid) => {
        return await apiPost("/contacts/accept", {target_uid: target_uid});
    },
    sparkContact: async (target_uid) => {
        return await apiPost("/contacts/spark", {target_uid: target_uid});
    },
};