import { 
    subscribeToFirestoreDoc, 
    fetchFirestoreDoc,
    apiGet,
    apiPost,
} from './base';

export const ProfileAPI = {
    subscribeToProfile: (userId, onData) => subscribeToFirestoreDoc(`Profiles/${userId}`, onData),
    fetchProfile: (userId) => fetchFirestoreDoc(`Profiles/${userId}`),
    updateProfile: (profile) => apiPost(`/users/update-profile`, profile),
    submitOnboardingSurvey: (survey) => apiPost(`/users/onboarding-survey`, survey),
};