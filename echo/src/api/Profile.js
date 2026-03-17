// import { PostToLambda, GetFromLambda, RegisterForPushNotificationsAsync } from './base';

import { subscribeToFirestoreDoc, fetchFirestoreDoc } from './base';

export const ProfileAPI = {
    subscribeToProfile: (userId, onData) => subscribeToFirestoreDoc(`Profiles/${userId}`, onData),
    fetchProfile: (userId) => fetchFirestoreDoc(`Profiles/${userId}`),
};