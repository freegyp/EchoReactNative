import { 
    subscribeToFirestoreDoc, 
    fetchFirestoreDoc,
    apiGet,
    apiPost,
} from './base';

export const ProfileAPI = {
    subscribeToProfile: (userId, onData) => subscribeToFirestoreDoc(`Profiles/${userId}`, {onData: onData}),
    fetchProfile: (userId) => fetchFirestoreDoc(`Profiles/${userId}`),
    updateProfile: (profile) => apiPost(`/users/update-profile`, profile),
    submitOnboardingSurvey: (survey) => apiPost(`/users/onboarding-survey`, survey),
    subscribeToGraphTraits: (userId, onUpdated) => subscribeToFirestoreDoc(`Profiles/${userId}/GraphTraits/latest`, {onUpdated: onUpdated}),
    getGraphTraits: () => apiGet('/users/profile-tags'),
};