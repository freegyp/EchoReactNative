import { 
    subscribeToFirestoreDoc,
    subscribeToFirestoreCollection,
    fetchFirestoreDoc,
    apiGet,
    apiPost,
} from './base';

export const ProfileAPI = {
    subscribeToProfile: (userId, onData) => subscribeToFirestoreDoc(`Profiles/${userId}`, {onData: onData}),
    fetchProfile: async (userId) => {
        return await fetchFirestoreDoc(`Profiles/${userId}`);
    },
    updateProfile: async (profile) => {
        return await apiPost(`/users/update-profile`, profile);
    },
    submitOnboardingSurvey: async (survey) => {
        return await apiPost(`/users/onboarding-survey`, survey);
    },
    subscribeToGraphTraits: (userId, onUpdated) => subscribeToFirestoreDoc(`Profiles/${userId}/GraphTraits/latest`, {onUpdated: onUpdated}),
    getGraphTraits: async () => {
        return await apiGet('/users/profile-tags');
    },
    subscribeToCurrentUserLinks: (userId, onData) => subscribeToFirestoreCollection(`Profiles/${userId}/UserLinks`, {onData: onData}),
    createOrUpdateUserLink: async (socialLink) => {
        console.log(socialLink);
        return await apiPost(`/users/links`, socialLink);
    },
    markFreemiumSubscription: async () => {
        return await apiPost("/users/subscription/freemium", {});
    },
};