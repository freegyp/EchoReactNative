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
        return await apiGet(`/contacts/${contact_id}/impressions/claim/${task_id}`);
    },

    // 👑 9. 最终确认提交入库
    commitImpression: async (contact_id, payload) => {
        return await apiPost(`/contacts/${contact_id}/impressions/commit`, payload);
    },

    // ==========================================
    // 👑 V2 Session Stream (非对称时间线)
    // ==========================================

    // 👑 10. 获取专属时间线 (支持时间戳游标分页)
    getTimeline: async (contact_id, limit = 20, cursor = null) => {
        let url = `/contacts/${contact_id}/probes/timeline?limit=${limit}`;
        if (cursor) {
            url += `&cursor=${cursor}`;
        }
        return await apiGet(url);
    },

    // ==========================================
    // 👑 Direct Message (实名直球与安检)
    // ==========================================

    // 👑 11. 发起直球 (触发安检)
    initiateDirectMessage: async (contact_id, raw_text) => {
        return await apiPost(`/contacts/${contact_id}/probes/direct/initiate`, {
            raw_text: raw_text
        });
    },

    // 👑 12. 获取拦截警告详情
    fetchDMEvaluation: async (contact_id, dm_request_id) => {
        return await apiGet(`/contacts/${contact_id}/probes/direct/${dm_request_id}/evaluation`);
    },

    // 👑 13. 确认发送或取消 (Proceed or Cancel)
    confirmDM: async (contact_id, dm_request_id, decision) => {
        // decision: "proceed" | "cancel"
        return await apiPost(`/contacts/${contact_id}/probes/direct/${dm_request_id}/confirm`, {
            decision: decision
        });
    },

    // ==========================================
    // 👑 V2 Phantom Probes (神谕告解与匿名试探)
    // ==========================================

    // 👑 14. [V2] 提交试探意图生成草案 (推入队列，获得 task_id)
    draftProbeV2: async (contact_id, payload) => {
        // payload 包含: raw_tension, directive(可选), previous_tactics(可选), previous_analysis(可选)
        return await apiPost(`/contacts/${contact_id}/probes/v2/draft`, payload);
    },

    // 👑 15. [V2] 提取草案结果并销毁 (阅后即焚，获得 inferred_category 与战术选项)
    claimProbeDraftV2: async (contact_id, task_id) => {
        return await apiGet(`/contacts/${contact_id}/probes/v2/draft/${task_id}`);
    },
    
    // 👑 16. [V2] 正式发牌部署 (Execute Probe)
    deployProbeV2: async (contact_id, draft_task_id, selected_tactic_id) => {
        return await apiPost(`/contacts/${contact_id}/probes/v2/deploy`, {
            draft_task_id: draft_task_id,
            selected_tactic_id: selected_tactic_id
        });
    },

    // ==========================================
    // 👑 V1 遗留接口 (兼容老代码，后续视情况废弃)
    // ==========================================

    listProbes: async (contact_id, limit = 20, last_doc_id = null) => {
        let url = `/contacts/${contact_id}/probes?limit=${limit}`;
        if (last_doc_id) {
            url += `&last_doc_id=${last_doc_id}`;
        }
        return await apiGet(url);
    },

    submitInitiatorDecision: async (contact_id, probe_id, decision) => {
        return await apiPost(
            `/contacts/${contact_id}/probes/${probe_id}/unmask_decision`, 
            { decision: decision }
        );
    },

    submitTargetVerdict: async (contact_id, probe_id, payload) => {
        return await apiPost(
            `/contacts/${contact_id}/probes/${probe_id}/verdict`, 
            payload
        );
    },

    // ==========================================
    // 👑 收件箱与红点监听 (Inbox & Notification)
    // ==========================================

    // 👑 17. 监听全局收件箱 (挂载在全局状态或消息列表首页)
    subscribeToInbox: (userId, { onData, onUpdated }) => {
        // 路径：Profiles/{userId}/inbox
        const inboxPath = `Profiles/${userId}/inbox`;
        
        // 直接复用你封装好的集合监听器
        return subscribeToFirestoreCollection(inboxPath, {
            onData: (inboxItems) => {
                if (typeof onData === 'function') {
                    onData(inboxItems);
                }
            },
            onUpdated: onUpdated
        });
    },

    // 👑 18. 监听特定联系人的收件箱状态 (挂载在具体的聊天室内)
    subscribeToContactInbox: (userId, contact_id, { onData, onUpdated }) => {
        // 路径：Profiles/{userId}/inbox/{contact_id}
        const docPath = `Profiles/${userId}/inbox/${contact_id}`;
        
        // 直接复用你封装好的单文档监听器
        return subscribeToFirestoreDoc(docPath, {
            onData: (contactInboxData) => {
                // contactInboxData 包含: latest_event_update_time, latest_check_time, last_event_type 等
                if (typeof onData === 'function') {
                    onData(contactInboxData);
                }
            },
            onUpdated: onUpdated
        });
    },

    // 👑 19. 清除未读红点 (前端对应的完整修正)
    markInboxAsRead: async (contact_id) => {
        // 确保中间带有 /probes/，与后端的 prefix 保持绝对一致
        return await apiPost(`/contacts/${contact_id}/probes/inbox/read`);
    },
};