import { Platform } from 'react-native';

import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import Constants from 'expo-constants';

// 👇 1. 替换 Firebase 引入方式
// 移除: import firestore from '@react-native-firebase/firestore';
// 移除: import auth from '@react-native-firebase/auth';
import { getAuth, getIdToken, onAuthStateChanged } from 'firebase/auth';
import { getFirestore, doc, collection, onSnapshot, getDoc } from 'firebase/firestore';

import { THEME, StageName } from '@/constants';

// const FIREBASE_DB_ID = "echo-firestore";

const BASE_URL = `https://echo-api-tf-${StageName}-158789665438.us-central1.run.app`;

function handleRegistrationError(errorMessage) {
  alert(errorMessage);
  throw new Error(errorMessage);
}

// 👇 2. 改造 Token 获取逻辑 (引入 Promise 等待状态恢复机制，保证后台安全)
const getAuthToken = async () => {
  const auth = getAuth(); // 获取当前 App 的 Auth 实例

  return new Promise((resolve, reject) => {
    // onAuthStateChanged 可以确保即使用户状态存在本地异步存储中（AsyncStorage），也能正确拿到
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      unsubscribe(); // 拿到状态后立即取消监听
      if (user) {
        try {
          const token = await getIdToken(user);
          resolve(token);
        } catch (error) {
          reject(new Error('Failed to get token: ' + error.message));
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

export function subscribeToFirestoreCollection(collectionPath, { onData, onUpdated } = {}) {
  const db = getFirestore();
  const collectionRef = collection(db, collectionPath); // JS SDK 创建引用方式
  
  const unsubscribe = onSnapshot(collectionRef, (querySnapshot) => {
    
    // 场景 A：如果业务需要完整的列表数据
    if (typeof onData === 'function') {
      const items = [];
      querySnapshot.forEach((doc) => {
        // 👑 最佳实践：强行把 Firestore 原生的 doc.id 塞进对象里
        items.push({ id: doc.id, ...doc.data() });
      });
      onData(items);
    }
    
    // 场景 B：如果业务只关心这个集合“有没有东西”或“发生了变化”
    if (typeof onUpdated === 'function') {
      // empty 属性表示这个集合是不是空的
      onUpdated(!querySnapshot.empty); 
    }
    
  }, (error) => {
    console.log('Collection subscription error', error);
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
  
  // 原生 SDK 里的 { source: 'server' } 在 JS SDK 里稍有不同。
  // 默认情况下 JS SDK 会自己决定是否读缓存。
  // 如果你确实强依赖强制从服务端拉取，在 JS SDK 中不需要特别声明，getDoc 默认会尝试网络。
  const docSnap = await getDoc(docRef);
  return docSnap.data();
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