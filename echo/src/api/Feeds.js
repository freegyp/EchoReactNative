// src/api/Feeds.js
import { 
    subscribeToFirestoreDoc,
    apiGet,
    apiPost,
} from './base';

export const FeedsAPI = {
    initiateDiscoverTranslation: async () => {
        return await apiPost("/feeds/discover", {});
    },
    initiateIntentTranslation: async (queryText) => {
        const encodedQuery = encodeURIComponent(queryText.trim());
        return await apiPost(`/feeds/translate-intent?query=${encodedQuery}`);
    },
    searchFeeds: async (keywords, cursor = null, limit = 20) => {
        const params = new URLSearchParams();
        if (keywords && keywords.length > 0) {
            keywords.forEach(kw => params.append('keywords', kw));
        }
        if (cursor) params.append('cursor', cursor);
        params.append('limit', limit);
        return await apiGet(`/feeds/search?${params.toString()}`);
    },
    // 👑 投递用户的反应日志
    reactToFeed: async (payload) => {
        return await apiPost("/feeds/react", payload);
    },
    // 👑 监听和拉取潜意识弹窗
    subscribeToInterestAlert: (userId, onUpdated) => subscribeToFirestoreDoc(`FeedsReactions/${userId}/interest_alerts/current`, {onUpdated: onUpdated}),
    getInterestAlert: async () => {
        return await apiGet("/feeds/alerts/current"); // 修复了这里的拼写
    },
    // 👑 提交弹窗答复的接口 (稍后需要在后端 /feeds 路由里加上这个端点)
    submitAlertAnswer: async (alertId, selectedOption) => {
        return await apiPost("/feeds/alerts/answer", {
            alert_id: alertId,
            selected_option: selectedOption
        });
    }
};