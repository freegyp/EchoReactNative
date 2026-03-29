// import { get, post } from 'aws-amplify/api';
// import { fetchAuthSession } from 'aws-amplify/auth';

import { Platform } from 'react-native';

import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import Constants from 'expo-constants';

import firestore from '@react-native-firebase/firestore';

import auth from '@react-native-firebase/auth';

import { THEME, StageName } from '@/constants';

// const FIREBASE_DB_ID = "echo-firestore";

const BASE_URL = `https://echo-api-tf-${StageName}-158789665438.us-central1.run.app`;

function handleRegistrationError(errorMessage) {
  alert(errorMessage);
  throw new Error(errorMessage);
}

const getAuthToken = async () => {
  const currentUser = auth().currentUser;
  if (!currentUser) {
    throw new Error('User not logged in, cannot make API request');
  }
  // 获取 Token。Firebase 会自动处理过期刷新，极其省心
  return await currentUser.getIdToken();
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

export function subscribeToFirestoreDoc(docPath, { onData, onUpdated } = {}) {
  const docRef = firestore().doc(docPath);
  
  const unsubscribe = docRef.onSnapshot((snap) => {
    // console.log('snap', snap);
    
    // 场景 A：如果业务需要完整的底层数据，调用 onData
    if (typeof onData === 'function') {
      onData(snap.data());
    }
    
    // 场景 B (Signal-then-Fetch)：如果业务只关心“是否有更新/是否存在”，调用 onUpdated
    if (typeof onUpdated === 'function') {
      onUpdated(snap.exists);
    }
    
  }, (error) => {
    console.log('error', error);
    // 确保你的 handleRegistrationError 已经在这个文件里被正确 import
    if (typeof handleRegistrationError === 'function') {
      handleRegistrationError(`${error}`);
    }
  });
  
  return unsubscribe;
}

export function subscribeToFirestoreCollection(collectionPath, { onData, onUpdated } = {}) {
  const collectionRef = firestore().collection(collectionPath);
  
  const unsubscribe = collectionRef.onSnapshot((querySnapshot) => {
    
    // 场景 A：如果业务需要完整的列表数据
    if (typeof onData === 'function') {
      const items = [];
      querySnapshot.forEach((doc) => {
        // 👑 最佳实践：强行把 Firestore 原生的 doc.id 塞进对象里
        // 这样就算后端忘了存 id，前端也能拿到唯一键用于 React 的 key={item.id}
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

export async function fetchFirestoreDoc(docPath) {
  const docRef = firestore().doc(docPath);
  return await docRef.get().data({ source: 'server' });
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