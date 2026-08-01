import { 
    subscribeToFirestoreDoc,
    subscribeToFirestoreCollection,
    uploadImageToGCS,
    fetchFirestoreDoc,
    apiGet,
    apiPost,
    apiPatch,
    apiDelete,
} from './base';

export const ProfileAPI = {
    subscribeToProfile: (userId, onData) => subscribeToFirestoreDoc(`Profiles/${userId}`, {onData: onData}),
    fetchProfile: async (userId) => {
        return await fetchFirestoreDoc(`Profiles/${userId}`);
    },
    updateProfile: async (profile) => {
        return await apiPost(`/users/update-profile`, profile);
    },
    uploadAvatarImage: async (localUri) => {
        const res_url = await apiPost(`/users/avatar-upload-url`, {});

        if (res_url.upload_url && res_url.request_id) {
            const upload_url = res_url.upload_url;

            const upload_result = await uploadImageToGCS(localUri, upload_url);

            if (upload_result) {
                console.log("Upload success");
                return {success: true, request_id: res_url.request_id};
            }else{
                console.log("Upload failed");
                return {success: false, request_id: null, error: 'Upload failed'};
            }
        }else{
            console.log("Failed to get upload URL");
            return {success: false, request_id: null, error: 'Failed to get upload URL'};
        }
    },
    subscribeToHandle: (handle, onUpdated) => subscribeToFirestoreDoc(`UserHandles/${handle}`, {onUpdated: onUpdated}),
    addDeviceToken: async (payload) => {
        return await apiPost("/users/me/devices/sync", payload);
    },
    deleteDeviceToken: async (deviceId) => {
        return await apiDelete(`/users/me/devices/${deviceId}`);
    },
    updateTimezone: async (timezone) => {
        return await apiPatch(`/users/me/timezone`, {timezone: timezone});
    },
    fetchWaitlistResults: async (email) => {
        return await fetchFirestoreDoc(`waitlist/${email}`);
    },
    uploadImageForAnalysis: async (localUri) => {
        const res_url = await apiPost(`/users/photo-upload-url`, {});

        if (res_url.upload_url && res_url.request_id) {
            const upload_url = res_url.upload_url;

            const upload_result = await uploadImageToGCS(localUri, upload_url);

            if (upload_result) {
                console.log("Upload success");
                return {success: true, request_id: res_url.request_id};
            }else{
                console.log("Upload failed");
                return {success: false, request_id: null, error: 'Upload failed'};
            }
        }else{
            console.log("Failed to get upload URL");
            return {success: false, request_id: null, error: 'Failed to get upload URL'};
        }
    },
    recordFootprint: async (footprintData) => {
        return await apiPost(`/users/record-footprint`, footprintData);
    },
    submitOnboardingSurvey: async (survey) => {
        return await apiPost(`/users/onboarding-survey`, survey);
    },
    subscribeToGraphTraits: (userId, onUpdated) => subscribeToFirestoreDoc(`Profiles/${userId}/GraphTraits/latest`, {onUpdated: onUpdated}),
    getGraphTraits: async () => {
        return await apiGet('/users/profile-tags');
    },
    getGraphCompleteness: async () => {
        return await apiGet('/users/graph-completeness');
    },
    getQuickMendQuestion: async () => {
        return await apiGet('/users/quick-mend-question');
    },
    submitQuickMendAnswer: async (payload) => {
        return await apiPost('/users/quick-mend', payload);
    },
    subscribeToCurrentUserLinks: (userId, onData) => subscribeToFirestoreCollection(`Profiles/${userId}/UserLinks`, {onData: onData}),
    createOrUpdateUserLink: async (socialLink) => {
        return await apiPost(`/users/links`, socialLink);
    },
    deleteUserLink: async (socialLinkId) => {
        return await apiDelete(`/users/links/${socialLinkId}`);
    },
    markFreemiumSubscription: async () => {
        return await apiPost("/users/subscription/freemium", {});
    },
};