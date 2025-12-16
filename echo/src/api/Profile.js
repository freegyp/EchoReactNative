import { PostToLambda, GetFromLambda } from './base';

export const ProfileAPI = {
    fetchProfile: async () => {
        const response = await GetFromLambda('/user/profile');
        console.log('🔗 ProfileAPI.fetchProfile response:', response);
        return response;
    },
    updateProfile: async (profile) => {
        const response = await PostToLambda('/user/profile', profile);
        console.log('🔗 ProfileAPI.updateProfile response:', response);
        return response;
    },
    registerProfile: async (profile) => {
        const response = await PostToLambda('/user/init', profile);
        console.log('🔗 ProfileAPI.registerProfile response:', response);
        return response;
    }
};