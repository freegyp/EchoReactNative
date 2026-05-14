import { 
    subscribeToFirestoreDoc,
    subscribeToFirestoreCollection,
    fetchFirestoreDoc,
    apiGet,
    apiPost,
} from './base';

export const ContactsAPI = {
    // 👑 1. 获取待处理的请求 (轻量级)
    listPendingSparks: async () => {
        return await apiGet("/contacts/pending");
    },
    
    // 👑 2. 获取已匹配的联系人 (支持翻页)
    listMatchedConnections: async (limit = 20, last_doc_id = null) => {
        let url = `/contacts/matched?limit=${limit}`;
        if (last_doc_id) {
            url += `&last_doc_id=${last_doc_id}`;
        }
        return await apiGet(url);
    },

    // 👑 3. 接受请求
    acceptContact: async (target_uid) => {
        return await apiPost("/contacts/accept", { target_uid: target_uid });
    },

    // 👑 4. 灵魂敲门 (Seek 双盲匹配)
    createSeekSpark: async (target_uid, wingman_intro, target_ui_payload) => {
        return await apiPost("/contacts/spark/seek", {
            target_uid: target_uid, 
            wingman_intro: wingman_intro,
            target_ui_data: target_ui_payload
        });
    },

    // 👑 5. 熟人直加 (Search Handle 或扫码)
    createDirectSpark: async (target_uid, custom_intro = null) => {
        return await apiPost("/contacts/spark/direct", {
            target_uid: target_uid, 
            custom_intro: custom_intro
        });
    },

    // 👑 6. Handle 精准搜索
    searchByHandle: async (handle) => {
        return await apiGet(`/contacts/search/${handle}`);
    },

    // 👑 7. 提交印象进行 AI 分析 (获得 task_id)
    syncImpression: async (contact_id, raw_text) => {
        return await apiPost(`/contacts/${contact_id}/impressions/sync`, {
            raw_text: raw_text
        });
    },

    // 👑 8. 凭证提取并销毁 (阅后即焚)
    claimImpression: async (contact_id, task_id) => {
        // GET 请求通常把参数放在 URL 里
        return await apiGet(`/contacts/${contact_id}/impressions/claim/${task_id}`);
    },

    // 👑 9. 最终确认提交入库
    commitImpression: async (contact_id, payload) => {
        // payload 就是那个包含 encrypted_impression_payload 和 updated_perspective_snapshot 的大对象
        return await apiPost(`/contacts/${contact_id}/impressions/commit`, payload);
    },

    // ==========================================
    // 👑 Phantom Probes (幽灵试探) 相关的 API
    // ==========================================

    // 👑 10. 提交试探意图生成草案 (推入队列，获得 task_id)
    draftProbe: async (contact_id, payload) => {
        // payload 包含: category, camouflage_mode, raw_tension, 以及 Premium 专用的 directive 和 previous_tactics
        return await apiPost(`/contacts/${contact_id}/probes/draft`, payload);
    },

    // 👑 11. 提取试探草案结果并销毁 (阅后即焚，获得分析报告与战术选项 A/B)
    claimProbeDraft: async (contact_id, task_id) => {
        return await apiGet(`/contacts/${contact_id}/probes/draft/${task_id}`);
    },
    
    // (预留) 👑 12. 正式部署幽灵雷达 (Execute Probe)
    deployProbe: async (contact_id, payload) => {
        return await apiPost(`/contacts/${contact_id}/probes`, payload);
    },

    // 👑 13. 获取针对某个联系人已部署的试探列表 (支持翻页)
    listProbes: async (contact_id, limit = 20, last_doc_id = null) => {
        let url = `/contacts/${contact_id}/probes?limit=${limit}`;
        if (last_doc_id) {
            url += `&last_doc_id=${last_doc_id}`;
        }
        return await apiGet(url);
    },

    // 👑 14. (可选) 获取当前用户全局的所有活跃试探 (用于类似 "My Active Probes" 面板)
    listAllActiveProbes: async (limit = 20, last_doc_id = null) => {
        let url = `/probes/active?limit=${limit}`;
        if (last_doc_id) {
            url += `&last_doc_id=${last_doc_id}`;
        }
        return await apiGet(url);
    },

    // 👑 15. 提交发起者决策 (揭盲或继续潜伏)
    submitInitiatorDecision: async (contact_id, probe_id, decision) => {
        return await apiPost(
            `/contacts/${contact_id}/probes/${probe_id}/unmask_decision`, 
            { decision: decision }
        );
    },

    // 👑 16. 提交目标决策 (同意或拒绝揭盲)
    submitTargetVerdict: async (contact_id, probe_id, payload) => {
        return await apiPost(
            `/contacts/${contact_id}/probes/${probe_id}/verdict`, 
            payload
        );
    },
};