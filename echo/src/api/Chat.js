import { PostToLambda, GetFromLambda } from './base';

export const ChatAPI = {
    fetchChatSessions: async () => {
        const response = await GetFromLambda('/chat/sessions');
        console.log('🔗 ChatAPI.fetchChatSessions response:', response);
        return response;
    },
    fetchChatHistory: async (session_id) => {
        const response = await GetFromLambda(`/chat/history/${session_id}`);
        console.log(`🔗 ChatAPI.fetchChatHistory ${session_id} response:`, response);
        return response;
    },
    sendMessage: async (payload) => {
        const response = await PostToLambda('/chat/send', payload);
        console.log('🔗 ChatAPI.sendMessage response:', response);
        return response;
    },
};