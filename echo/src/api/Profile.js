import { PostToLambda, GetFromLambda, RegisterForPushNotificationsAsync } from './base';

export const ProfileAPI = {
    markFreeSubscription: async () => {
        const response = await GetFromLambda('/user/markfreepackage');
        console.log('🔗 ProfileAPI.markFreeSubscription response:', response);
        return response;
    },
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
    },
    registerPushNotifications: async () => {
        const pushToken = await RegisterForPushNotificationsAsync();
        const response = await PostToLambda('/user/device', { deviceToken: pushToken });
        console.log('🔗 ProfileAPI.registerPushNotifications response:', response);
        return response;
    },
    unregisterPushNotifications: async () => {
        const pushToken = await RegisterForPushNotificationsAsync();
        const response = await PostToLambda('/user/device/delete', { deviceToken: pushToken });
        console.log('🔗 ProfileAPI.unregisterPushNotifications response:', response);
        return response;
    }
};