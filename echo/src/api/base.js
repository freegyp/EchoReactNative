import { Platform } from 'react-native';

import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import Constants from 'expo-constants';
import AsyncStorage from '@react-native-async-storage/async-storage';

// 👇 1. 替换 Firebase 引入方式
// 移除: import firestore from '@react-native-firebase/firestore';
// 移除: import auth from '@react-native-firebase/auth';
import { getAuth, getIdToken, onAuthStateChanged } from 'firebase/auth';
import { getFirestore, doc, collection, onSnapshot, getDoc, query } from 'firebase/firestore';

import { THEME, StageName } from '@/constants';

// const FIREBASE_DB_ID = "echo-firestore";

const BASE_URL = `https://echo-api-tf-${StageName}-158789665438.us-central1.run.app`;

function handleRegistrationError(errorMessage) {
  alert(errorMessage);
  throw new Error(errorMessage);
}

// 👇 2. 改造 Token 获取逻辑 (引入 Promise 逃生舱机制，保证后台网络可用)
const getAuthToken = async () => {
  const auth = getAuth();

  return new Promise(async (resolve, reject) => {
    
    // 1. 极速通道：如果当前内存里已经有 user，直接拿了就走（前台运行时的常规路径）
    if (auth.currentUser) {
      try {
        const token = await getIdToken(auth.currentUser);
        return resolve(token);
      } catch (e) {
        console.warn('获取 currentUser token 失败，尝试降级...', e);
      }
    }

    // 2. 逃生舱定时器：针对后台唤醒，最多等 Firebase 2秒
    const fallbackTimer = setTimeout(async () => {
      console.warn('⚠️ Firebase 获取 Token 超时！启用 AsyncStorage 备用 Token...');
      try {
        const fallbackToken = await AsyncStorage.getItem('echo_fallback_token');
        if (fallbackToken) {
          resolve(fallbackToken);
        } else {
          reject(new Error('Firebase timeout and no fallback token found.'));
        }
      } catch (e) {
        reject(e);
      }
    }, 2000); 

    // 3. 正常通道：监听 Firebase 初始化状态
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      clearTimeout(fallbackTimer); // 如果 Firebase 在2秒内醒了，赶紧取消备用定时器
      unsubscribe(); 
      
      if (user) {
        try {
          const token = await getIdToken(user);
          resolve(token);
        } catch (error) {
          // 如果 Firebase 报错，最后挣扎一下读本地
          const fallbackToken = await AsyncStorage.getItem('echo_fallback_token');
          if (fallbackToken) resolve(fallbackToken);
          else reject(new Error('Failed to get token: ' + error.message));
        }
      } else {
        reject(new Error('User not logged in, cannot make API request'));
      }
    });
  });
};

/**
 * 🚀 封装好的 GET 请求
 * @param {string} endpoint - 比如 '/users/me'
 */
export const apiGet = async (endpoint) => {
  try {
    const token = await getAuthToken();
    
    const response = await fetch(`${BASE_URL}${endpoint}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`, // 👈 敲黑板：这就是咱们后端的“通行证”
      },
    });

    // 处理后端的非 200 报错 (比如 401, 422, 500)
    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.detail || `HTTP Error ${response.status}`);
    }

    return await response.json();
  } catch (error) {
    console.error(`[GET ${endpoint}] 请求失败:`, error);
    throw error; // 抛出给 UI 层去弹 Toast
  }
};

/**
 * 🚀 封装好的 POST 请求
 * @param {string} endpoint - 比如 '/users/update-profile'
 * @param {object} payload - 比如 { nickname: 'Neo', gender: 'male' }
 */
export const apiPost = async (endpoint, payload) => {
  try {
    const token = await getAuthToken();
    
    const response = await fetch(`${BASE_URL}${endpoint}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`, // 👈 同样带上通行证
      },
      // 自动把 JS 对象转成 JSON 字符串发给后端的 Pydantic 模具
      body: JSON.stringify(payload), 
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.detail || `HTTP Error ${response.status}`);
    }

    return await response.json();
  } catch (error) {
    console.error(`[POST ${endpoint}] 请求失败:`, error);
    throw error;
  }
};

/**
 * 🚀 封装好的 PUT 请求 (用于修改/更新现有资源)
 * @param {string} endpoint - 比如 '/journals/12345abcde'
 * @param {object} payload - 比如 { content: '今天心情变好了，修改一下日记' }
 */
export const apiPut = async (endpoint, payload) => {
  try {
    const token = await getAuthToken();
    
    const response = await fetch(`${BASE_URL}${endpoint}`, {
      method: 'PUT', // 👈 HTTP 标准：更新资源
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`, 
      },
      body: JSON.stringify(payload), 
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.detail || `HTTP Error ${response.status}`);
    }

    return await response.json();
  } catch (error) {
    console.error(`[PUT ${endpoint}] 请求失败:`, error);
    throw error;
  }
};

/**
 * 🚀 封装好的 PATCH 请求 (用于局部更新资源，例如修改点赞数、已读状态等)
 * @param {string} endpoint - 比如 '/journals/snapshots/status'
 * @param {object} payload - 比如 { is_viewed: true, shared_to_ig: true }
 */
export const apiPatch = async (endpoint, payload) => {
  try {
    const token = await getAuthToken();
    
    const response = await fetch(`${BASE_URL}${endpoint}`, {
      method: 'PATCH', // 👈 HTTP 标准：局部更新资源
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`, 
      },
      // 自动把 JS 对象转成 JSON 字符串发给后端的 Pydantic 模具
      body: JSON.stringify(payload), 
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.detail || `HTTP Error ${response.status}`);
    }

    return await response.json();
  } catch (error) {
    console.error(`[PATCH ${endpoint}] 请求失败:`, error);
    throw error;
  }
};

/**
 * 🚀 封装好的 DELETE 请求 (用于删除资源)
 * @param {string} endpoint - 比如 '/journals/12345abcde'
 */
export const apiDelete = async (endpoint) => {
  try {
    const token = await getAuthToken();
    
    const response = await fetch(`${BASE_URL}${endpoint}`, {
      method: 'DELETE', // 👈 HTTP 标准：删除资源
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`, 
      },
      // DELETE 请求通常不需要 body，因为要删谁已经写在 endpoint 路径里了
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.detail || `HTTP Error ${response.status}`);
    }

    return await response.json();
  } catch (error) {
    console.error(`[DELETE ${endpoint}] 请求失败:`, error);
    throw error;
  }
};

/**
 * 🚀 将本地照片直传到 GCS Signed URL
 * @param {string} localUri - Expo 相机拍完后返回的本地 URI (file://...)
 * @param {string} signedUrl - 后端给你的那个又长又乱的 upload_url
 */
export const uploadImageToGCS = async (localUri, signedUrl) => {
  try {
    // 1. 把本地的文件路径转换成二进制 Blob 对象
    const response = await fetch(localUri);
    const blob = await response.blob();

    // 2. 向 Google Storage 发起 PUT 请求，把二进制塞进 body
    const uploadResponse = await fetch(signedUrl, {
      method: 'PUT',
      headers: {
        // ⚠️ 注意：这里必须和后端生成 Signed URL 时的 Content-Type 保持一致！
        'Content-Type': 'image/jpeg', 
      },
      body: blob,
    });

    if (!uploadResponse.ok) {
      throw new Error(`Google Storage 上传失败: HTTP ${uploadResponse.status}`);
    }

    console.log('✅ 照片成功直传至 GCS 暗桶！');
    return true;

  } catch (error) {
    console.error('❌ 上传 GCS 失败:', error);
    throw error;
  }
};

/**
 * 🚀 封装好的 FormData 上传请求 (专门用于发送文件/录音给 FastAPI 的 UploadFile)
 * @param {string} endpoint - 比如 '/voice/transcribe'
 * @param {FormData} formData - 组装好的 FormData 对象
 */
export const apiPostMultipart = async (endpoint, formData) => {
  try {
    const token = await getAuthToken();
    
    const response = await fetch(`${BASE_URL}${endpoint}`, {
      method: 'POST',
      headers: {
        // ⚠️ 极其致命的细节：千万不要在这里手动写 'Content-Type': 'multipart/form-data' !!!
        // 当 React Native (或浏览器) 发现 body 是 FormData 时，
        // 会自动帮你加上 Content-Type，并且自动生成一个 Boundary (边界) 字符串。
        // 手动加会导致没有 Boundary，后端直接报 400 错误。
        'Authorization': `Bearer ${token}`, 
      },
      body: formData, 
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.detail || `HTTP Error ${response.status}`);
    }

    return await response.json();
  } catch (error) {
    console.error(`[POST MULTIPART ${endpoint}] 请求失败:`, error);
    throw error;
  }
};

// 👇 3. 改造 Firestore 监听逻辑 (纯 JS 风格)
export function subscribeToFirestoreDoc(docPath, { onData, onUpdated } = {}) {
  const db = getFirestore();
  const docRef = doc(db, docPath); // JS SDK 创建引用方式
  
  const unsubscribe = onSnapshot(docRef, (snap) => {
    
    // 场景 A：如果业务需要完整的底层数据，调用 onData
    if (typeof onData === 'function') {
      // snap.data() 在文档不存在时可能为 undefined
      onData(snap.data());
    }
    
    // 场景 B (Signal-then-Fetch)：如果业务只关心“是否有更新/是否存在”，调用 onUpdated
    if (typeof onUpdated === 'function') {
      onUpdated(snap.exists()); // JS SDK 中 exists 是一个函数
    }
    
  }, (error) => {
    console.log('error', error);
    if (typeof handleRegistrationError === 'function') {
      handleRegistrationError(`${error}`);
    }
  });
  
  return unsubscribe;
}

export function subscribeToFirestoreCollection(
  collectionPath, 
  { queryConstraints = [], onData, onDataChanges, onUpdated } = {}
) {
  const db = getFirestore();
  const baseCollectionRef = collection(db, collectionPath);
  
  // 💡 如果传入了 queryConstraints，则构建组合 query；否则保持原样使用 baseCollectionRef
  const finalQuery = (Array.isArray(queryConstraints) && queryConstraints.length > 0)
    ? query(baseCollectionRef, ...queryConstraints)
    : baseCollectionRef;
  
  const unsubscribe = onSnapshot(finalQuery, (querySnapshot) => {
    
    // 场景 A：如果业务需要完整的列表数据 (保持旧接口行径)
    if (typeof onData === 'function') {
      const items = [];
      querySnapshot.forEach((docSnap) => {
        // 👑 最佳实践：强行把 Firestore 原生的 doc.id 塞进对象里
        items.push({ id: docSnap.id, ...docSnap.data() });
      });
      onData(items);
    }

    // 场景 B (新扩展)：如果业务只关心增量变化（如只捕获新增的 verdict 事件）
    if (typeof onDataChanges === 'function') {
      const changes = querySnapshot.docChanges().map((change) => ({
        type: change.type, // 'added' | 'modified' | 'removed'
        doc: { id: change.doc.id, ...change.doc.data() }
      }));
      onDataChanges(changes);
    }
    
    // 场景 C：如果业务只关心这个集合/查询是否有数据
    if (typeof onUpdated === 'function') {
      onUpdated(!querySnapshot.empty); 
    }
    
  }, (error) => {
    console.log('[Firestore Collection Error]', error);
    if (typeof handleRegistrationError === 'function') {
      handleRegistrationError(`${error}`);
    }
  });
  
  return unsubscribe;
}

// 👇 4. 改造一次性读取逻辑
export async function fetchFirestoreDoc(docPath) {
  const db = getFirestore();
  const docRef = doc(db, docPath);
  
  try {
    const docSnap = await getDoc(docRef);
    
    // 明确判断文档是否存在
    if (docSnap.exists()) {
      // 也可以顺手把 id 塞进去，方便前端使用
      return { id: docSnap.id, ...docSnap.data() }; 
    } else {
      console.warn(`[Firestore] Document not found at path: ${docPath}`);
      return null; // 明确返回 null，而不是不可控的 undefined
    }
  } catch (error) {
    console.error(`[Firestore] Error fetching doc at ${docPath}:`, error);
    throw error; // 让调用方去 catch 网络错误或权限错误
  }
}

export async function RegisterForPushNotificationsAsync() {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'default',
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: THEME.colors.bg_paper,
    });
  }

  if (Device.isDevice) {
    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;
    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }
    if (finalStatus !== 'granted') {
      handleRegistrationError('Permission not granted to get push token for push notification!');
      return;
    }
    const projectId =
      Constants?.expoConfig?.extra?.eas?.projectId ?? Constants?.easConfig?.projectId;
    if (!projectId) {
      handleRegistrationError('Project ID not found');
    }
    try {
      const pushTokenString = (
        await Notifications.getExpoPushTokenAsync({
          projectId,
        })
      ).data;
      console.log(pushTokenString);
      return pushTokenString;
    } catch (e) {
      handleRegistrationError(`${e}`);
    }
  } else {
    handleRegistrationError('Must use physical device for push notifications');
  }
}