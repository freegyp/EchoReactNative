import { PostToLambda, GetFromLambda } from './base';

export const ContactsAPI = {
    fetchContacts: async () => {
        const response = await GetFromLambda('/contacts');
        console.log('🔗 ContactsAPI.fetchContacts response:', response);
        return response;
    },
    fetchUserLinks: async () => {
        const response = await GetFromLambda('/contacts/mylinks');
        console.log('🔗 ContactsAPI.fetchUserLinks response:', response);
        return response;
    },
};