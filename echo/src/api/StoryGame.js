import { 
    getFirestore, 
    collection, 
    query, 
    where, 
    orderBy, 
    onSnapshot, 
    doc 
  } from 'firebase/firestore';

import { 
    apiGet,
    apiPost,
} from './base';

export const StoryGameAPI = {

    // ==========================================
    // 👑 1. 神谕审查与世界观合规 (The Oracle Alignment)
    // ==========================================

    // 👑 1.1 提交捏脸设定，触发审查 (获得 request_id)
    initiateAlignment: async (character_description, is_join_mode, scenario_setting = null) => {
        return await apiPost("/storygame/alignment/initiate", {
            character_description: character_description,
            is_join_mode: is_join_mode,
            scenario_setting: scenario_setting
        });
    },

    // 👑 1.2 凭证提取判词并销毁 (阅后即焚，获得 parsedCharacter 和 sceneUnderstanding)
    fetchAlignmentResult: async (request_id) => {
        return await apiGet(`/storygame/alignment/${request_id}`);
    },

    // ==========================================
    // 👑 2. 剧场大厅与物理落盘 (The Global Lobby)
    // ==========================================

    // 👑 2.1 创建并公开招募剧场 (Publish Casting)
    createSession: async (payload) => {
        // payload 预期包含: 
        // { scenario_setting, scene_understanding, target_gender, parsed_character }
        return await apiPost("/storygame/sessions", payload);
    },

    // 👑 2.2 携人设撞门入局 (Join Active Stage)
    joinSession: async (session_id, parsed_character) => {
        return await apiPost(`/storygame/sessions/${session_id}/join`, {
            parsed_character: parsed_character
        });
    },

    // ==========================================
    // 👑 3. 剧场列表拉取 (The Radar)
    // ==========================================

    // 👑 3.1 拉取我的参演剧场 (My Theaters Tab)
    getMyActiveSessions: async (limit = 20) => {
        return await apiGet(`/storygame/sessions/me?limit=${limit}`);
    },

    // 👑 3.2 拉取全局大厅的开放招募 (Open Castings Tab)
    getOpenCastings: async (limit = 20) => {
        return await apiGet(`/storygame/sessions/open?limit=${limit}`);
    },

    // ==========================================
    // 🎲 4. 欲望回合动作博弈线 (Turn Action & Dice Roll)
    // ==========================================

    // 👑 4.1 提交本回合动作/口嗨脏输入，触发神谕剥离 (获得 request_id)
    initiateActionVerdict: async (session_id, action_input, scenario_setting) => {
        return await apiPost("/storygame/turn/action/initiate", {
            session_id: session_id,
            action_input: action_input,
            scenario_setting: scenario_setting
        });
    },

    // 👑 4.2 凭 request_id 从临时集合提货回合判词 (解包三段式分镜、犯规状态及暗箱赔率)
    fetchActionVerdictResult: async (request_id) => {
        return await apiGet(`/storygame/turn/action/${request_id}`);
    },

    // 👑 4.3 修正版：完美对齐外层 StoryActionRollRequest 契约，补齐 task_id 卫兵
    executeActionRoll: async (task_id, session_id, verdict_payload) => {
        return await apiPost("/storygame/turn/action/roll", {
            task_id: task_id,               // 👑 补上核心追踪令牌，核销落盘
            session_id: session_id,
            verdict_payload: verdict_payload
        });
    },

    // ==========================================
    // 🎬 5. 剧场对局主舞台历史馈送 (Theater Timeline Flow)
    // ==========================================

    // 👑 5.1 获取某场对局全量已经确权的历史回合列表 (最新回合倒序排列 Latest First)
    getSessionTurnsTimeline: async (session_id) => {
        return await apiGet(`/storygame/sessions/${session_id}/turns`);
    },

    // ==========================================
    // 🗺️ 6. 时空连续性变迁线 (Location Shift Lifecycle)
    // ==========================================

    // 👑 6.1 发起人提交意图切换的新地点，丢进队列审计 (获得用于提货的 request_id)
    initiateLocationShiftProposal: async (session_id, proposed_location) => {
        return await apiPost("/storygame/sessions/location/propose", {
            session_id: session_id,
            proposed_location: proposed_location
        });
    },

    // 👑 6.2 凭 request_id 从临时箱提取过审后的 6 字场景白描 (阅后即焚，供 A 本地 Modal 渲染确认)
    fetchLocationShiftProposalResult: async (request_id) => {
        return await apiGet(`/storygame/sessions/location/proposal/${request_id}`);
    },

    // 👑 6.2 A 端看完 6 字白描觉得效果满意，正式确权发牌，将盲盒挂载至主舞台 (驱动 B 的 Banner)
    commitLocationShiftToStage: async (session_id, verdict_payload) => {
        // verdict_payload 格式预期为：{ proposed_location, scene_understanding }
        return await apiPost("/storygame/sessions/location/commit", {
            session_id: session_id,
            task_id: "placeholder_token", // 对应 RespondLocationShiftRequest 壳
            is_accepted: true,
            verdict_payload: verdict_payload
        });
    },

    // 👑 6.3 B 端在 Sticky Top Banner 上点击 [接受] 或 [拒绝]，带回 action_token 终极核销
    finalConfirmLocationShift: async (session_id, action_token, is_accepted) => {
        return await apiPost("/storygame/sessions/location/confirm", {
            session_id: session_id,
            task_id: action_token, // 后端用 task_id 字段承接了存根中的 action_token
            is_accepted: is_accepted
        });
    },

    // ==========================================
    // 📡 7. 实时分布式看门狗网关 (Real-Time Watchdog Subscriptions - 完备修复版)
    // ==========================================

    // 👑 7.1 实时大厅：监听“和我有关”的所有活动对局列表 (纯 Signal 触发器)
    subscribeToMySessions: (currentUid, onTriggerFetch) => {
        const db = getFirestore();
        const q = query(
            collection(db, "story_game_sessions"),
            // 👑 终极超度：把下划线 array_contains 物理修正为中划线 array-contains，封死算子报错
            where("player_uids", "array-contains", currentUid),
            orderBy("updated_at", "desc")
        );

        return onSnapshot(q, (querySnapshot) => {
            // 🚨 绝对不碰底层加密数据，只管敲钟！
            console.log("⚡ [Watchdog-Lobby] Session list changed. Ringing the bell...");
            onTriggerFetch();
        }, (error) => {
            console.error("❌ [Watchdog] 订阅我的对局列表失败:", error);
        });
    },

    // 👑 7.2 剧场主舞台：无声监听单场 Session 核心文档的任何变动 (用于对局详情页)
    subscribeToSessionStage: (sessionId, onTriggerFetch) => {
        const db = getFirestore();
        const docRef = doc(db, "story_game_sessions", sessionId);

        return onSnapshot(docRef, (snapshot) => {
            if (snapshot.exists()) {
                console.log("⚡ [Watchdog-Stage] Main session doc shifted.");
                onTriggerFetch();
            }
        }, (error) => {
            console.error(`❌ [Watchdog] 舞台文档监听失败 [${sessionId}]:`, error);
        });
    },

    // 👑 7.3 剧场回合流：无声监听子集合 history_logs 的回合追加 (用于对局详情页)
    subscribeToSessionTurns: (sessionId, onTriggerFetch) => {
        const db = getFirestore();
        const collectionRef = collection(db, "story_game_sessions", sessionId, "history_logs");

        return onSnapshot(collectionRef, (snapshot) => {
            if (!snapshot.empty) {
                console.log("⚡ [Watchdog-Turns] New historical document appended.");
                onTriggerFetch();
            }
        }, (error) => {
            console.error(`❌ [Watchdog] 回合子集合监听失败 [${sessionId}]:`, error);
        });
    }
};