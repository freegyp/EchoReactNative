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
    addUserLink: async (link) => {
        const response = await PostToLambda('/contacts/mylinks', link);
        console.log('🔗 ContactsAPI.addUserLink response:', response);
        return response;
    },
    removeUserLink: async (link) => {
        const response = await GetFromLambda(`/contacts/mylinks/delete/${link.id}`);
        console.log('🔗 ContactsAPI.removeUserLink response:', response);
        return response;
    },
};