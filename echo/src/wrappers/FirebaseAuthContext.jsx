import React, {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useState,
    useRef,
} from "react";
import {
    Alert,
    Platform,
    AppState,
    AppStateStatus,
} from 'react-native';
import Purchases from 'react-native-purchases';

import * as Location from 'expo-location';
import * as Notifications from 'expo-notifications';
import * as Application from 'expo-application';
import { DWELL_TASK_NAME } from '@/services/locationDwellTask';

import AsyncStorage from '@react-native-async-storage/async-storage';
import { 
    getAuth, 
    onIdTokenChanged, 
    signOut,
    signInWithCredential,
    GoogleAuthProvider,
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    initializeAuth, 
    getReactNativePersistence,
    getIdToken
} from 'firebase/auth';
import { initializeApp, getApps, getApp } from 'firebase/app';

import { GoogleSignin } from '@react-native-google-signin/google-signin';

import { LoadingScreen } from '@/ui/screens/LoadingScreen';
import { SignInScreen } from '@/ui/screens/SignInScreen';

import { ProfileAPI } from '@/api';

const firebaseConfig = {
    apiKey: "AIzaSyCvWATyVOBGTiI6I8cM-lD66ZdSNpL5ZNU",
    authDomain: "echo-480608.firebaseapp.com",
    databaseURL: "https://echo-480608-default-rtdb.firebaseio.com",
    projectId: "echo-480608",
    storageBucket: "echo-480608.firebasestorage.app",
    messagingSenderId: "158789665438",
    appId: "1:158789665438:web:51c17440929f938ddeb18f",
    measurementId: "G-40EW7JPKGJ"
};

const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();

const auth = initializeAuth(app, {
    persistence: getReactNativePersistence(AsyncStorage)
});

export const FirebaseAuthContext = createContext(null);

export const FirebaseAuthContextProvider = (props) => {
    const [initializing, setInitializing] = useState(true);
    const [signedIn, setSignedIn] = useState(false);
    const [firebaseUser, setFirebaseUser] = useState(null);

    const syncDeviceToken = useCallback(async () => {
        try {
        // 1. 获取稳定且唯一的设备 ID
        let deviceId;
        if (Platform.OS === 'android') {
            deviceId = Application.getAndroidId();
        } else {
            deviceId = await Application.getIosIdForVendorAsync();
        }
        
        if (!deviceId) throw new Error("Could not fetch Device ID");

        // 2. 获取极其轻量的本地时区 (如 "America/Los_Angeles")
        const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;

        // 3. 检查推送权限 (如果没有权限，直接退出，别去麻烦后端了)
        const { status: existingStatus } = await Notifications.getPermissionsAsync();
        let finalStatus = existingStatus;
        if (existingStatus !== 'granted') {
            const { status } = await Notifications.requestPermissionsAsync();
            finalStatus = status;
        }
        if (finalStatus !== 'granted') {
            console.log('[Device Sync] Push permission denied. Skipping sync.');
            return;
        }

        // 4. 获取 Expo Push Token
        // 注意：如果你是用 EAS Build 打包的，这里可能需要传入 projectId
        // const projectId = Constants.expoConfig.extra.eas.projectId;
        // const tokenData = await Notifications.getExpoPushTokenAsync({ projectId });
        const tokenData = await Notifications.getExpoPushTokenAsync();
        const expoPushToken = tokenData.data;

        // 5. 【防抖核心】与本地缓存比对，没有变化就不要发网络请求
        const cacheKey = `@device_sync_${deviceId}`;
        const cachedData = await AsyncStorage.getItem(cacheKey);
        const currentDataStr = JSON.stringify({ expoPushToken, timezone });
        
        if (cachedData === currentDataStr) {
            console.log('[Device Sync] Data unchanged, resting quietly.');
            return;
        }

        // 6. 数据有变，呼叫后端 API
        await ProfileAPI.addDeviceToken({
            device_id: String(deviceId),
            expo_push_token: expoPushToken,
            timezone: timezone
        });

        // 7. 同步成功，更新本地缓存，顺便把 deviceId 记下来供 Logout 使用
        await AsyncStorage.setItem(cacheKey, currentDataStr);
        await AsyncStorage.setItem('@current_device_id', String(deviceId));
        console.log('[Device Sync] Successfully updated backend and cache.');

        } catch (error) {
        console.error('[Device Sync] Failed to sync device info:', error);
        // 这里的错误可以选择静默吞掉，不弹窗打扰用户
        }
    }, []);

    const removeDeviceToken = useCallback(async () => {
        try {
        // 1. 优先从缓存拿当前设备 ID，拿不到再调原生接口算一次
        let deviceId = await AsyncStorage.getItem('@current_device_id');
        if (!deviceId) {
            deviceId = Platform.OS === 'android' 
            ? Application.getAndroidId() 
            : await Application.getIosIdForVendorAsync();
        }

        if (deviceId) {
            // 2. 呼叫后端删除数据库里的记录
            await ProfileAPI.deleteDeviceToken(String(deviceId));

            console.log('Delete device token request successful.')
            
            // 3. 清理本地痕迹
            await AsyncStorage.removeItem('@current_device_id');
            await AsyncStorage.removeItem(`@device_sync_${deviceId}`);
            console.log('[Device Sync] Device token purged on logout.');
        }
        } catch (error) {
        console.error('[Device Sync] Failed to remove device token:', error);
        // 哪怕这里网络失败了，也绝对不要阻止用户退出登录的流程
        }
    }, []);

    // 🟢 辅助函数：静默启动追踪 (仅在已有权限时)
    const silentStartTracking = useCallback(async () => {
        try {
            // 检查是否已经有了后台权限 (不弹窗打扰用户)
            const { granted } = await Location.getBackgroundPermissionsAsync();
            if (granted) {
                const hasStarted = await Location.hasStartedLocationUpdatesAsync(DWELL_TASK_NAME);
                if (!hasStarted) {
                    await Location.startLocationUpdatesAsync(DWELL_TASK_NAME, {
                        accuracy: Location.Accuracy.Balanced,
                        timeInterval: 60000,
                        distanceInterval: 50,
                        deferredUpdatesInterval: 60000,
                        showsBackgroundLocationIndicator: true,
                        foregroundService: {
                            notificationTitle: 'Echo 正在感知世界',
                            notificationBody: '正在记录您的气场足迹...',
                        },
                    });
                    console.log('🌍 [Auth] 检测到用户已登录且有权限，后台足迹追踪已自动恢复！');
                }
            }
        } catch (error) {
            console.error('自动启动位置追踪失败:', error);
        }
    }, []);

    // 🔴 辅助函数：彻底停止追踪并清理锚点
    const stopAndClearTracking = useCallback(async () => {
        try {
            const hasStarted = await Location.hasStartedLocationUpdatesAsync(DWELL_TASK_NAME);
            if (hasStarted) {
                await Location.stopLocationUpdatesAsync(DWELL_TASK_NAME);
                console.log('🛑 [Auth] 后台足迹追踪已停止。');
            }
            // 🧹 极其重要：清除当前用户的停留锚点，防止下一个登录的用户继承
            await AsyncStorage.removeItem('echo_location_anchor');
        } catch (error) {
            console.error('停止位置追踪失败:', error);
        }
    }, []);

    const handleAuthStateChanged = useCallback(async (user) => {
        if (user) {
            setSignedIn(true);
            setFirebaseUser(user);

            console.log("Firebase user: ", user);

            try {
                const token = await getIdToken(user);
                await AsyncStorage.setItem('echo_fallback_token', token);
                console.log('🔒 备份 Token 已更新到本地');
            } catch (error) {
                console.error('备份 Token 失败:', error);
            }

            await silentStartTracking();
            await syncDeviceToken();
        } else {
            setSignedIn(false);
            setFirebaseUser(null);

            await AsyncStorage.removeItem('echo_fallback_token');

            await stopAndClearTracking();
        }
        setInitializing(false);
        console.log('handleAuthStateChanged', user);
    }, [setSignedIn, setInitializing, setFirebaseUser, silentStartTracking, stopAndClearTracking, 
        syncDeviceToken
    ]);

    useEffect(() => {
        const subscriber = onIdTokenChanged(auth, handleAuthStateChanged);
        return () => subscriber(); // JS SDK 的 onAuthStateChanged 同样返回一个 unsubscribe 函数
    }, [handleAuthStateChanged]);

    const signOutFirebase = useCallback(async () => {
        await removeDeviceToken();
        await signOut(auth);
        await GoogleSignin.signOut();
        await AsyncStorage.removeItem('echo_fallback_token');
        await stopAndClearTracking();
    }, [stopAndClearTracking, removeDeviceToken,]);

    const createUserWithEmailAndPasswordFirebase = useCallback(async (email, password) => {
        await createUserWithEmailAndPassword(auth, email, password);
    }, []);

    const signInWithEmailAndPasswordFirebase = useCallback(async (email, password) => {
        await signInWithEmailAndPassword(auth, email, password);
    }, []);

    const signInWithGoogle = useCallback(async () => {
        await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
        const signInResult = await GoogleSignin.signIn();

        console.log('signInResult', signInResult);

        let idToken = signInResult.data?.idToken;
        if (!idToken) {
            idToken = signInResult.idToken;
        }
        if (!idToken) {
            throw new Error('No ID token found');
        }

        console.log('idToken', idToken);

        // 创建 Google 凭证，这一步 JS SDK 完美兼容
        const googleCredential = GoogleAuthProvider.credential(signInResult.data.idToken);

        const signInResultFirebase = await signInWithCredential(auth, googleCredential);

        console.log('signInWithGoogle', signInResultFirebase);
    }, []);

    useEffect(() => {
        if (firebaseUser) {
            (async () => {
                try {
                    if (!Purchases.isConfigured()) {
                        const iosApiKey = 'appl_XAmpGXrEfBuhJwiLzUtWuGQvDSB';
                        const androidApiKey = 'test_dzULcBWOCoxWboBrPRJyIhoNktl';

                        if (Platform.OS === 'ios') {
                            Purchases.configure({apiKey: iosApiKey});
                        } else if (Platform.OS === 'android') {
                            Purchases.configure({apiKey: androidApiKey});
                        }
                    }

                    const { customerInfo, created } = await Purchases.logIn(firebaseUser.uid);

                    console.log("Successfully bound RevenueCat identity!", customerInfo);
                } catch (e) {
                    console.log("Failed to bind RevenueCat:", e);
                }
            })();
        }
    }, [firebaseUser,]);

    // 用 useRef 记录 App 当前的状态
    const appState = useRef(AppState.currentState);

    // 🟢 新增：监听 App 唤醒，防抖执行设备同步
    useEffect(() => {
        const subscription = AppState.addEventListener('change', nextAppState => {
            // 只要是从 'background' 或者 'inactive' 切到了 'active'
            if (
                appState.current.match(/inactive|background/) &&
                nextAppState === 'active'
            ) {
                console.log('📱 [App State] App has come to the foreground!');
                
                // 只有当用户确实登录着的时候，才去触发同步
                // 注意：这里需要依靠你现有的 signedIn 状态或者 firebaseUser 来判断
                // 为了避免闭包陷阱拿到旧的 signedIn，推荐检查 firebaseUser（你可能需要在这个 useEffect 的依赖数组里处理好）
                if (auth.currentUser) { 
                     // 静默调用。因为你已经在 syncDeviceToken 里写了 AsyncStorage 比对逻辑
                     // 如果时区没变、Token 没变，它就会打印一行 resting quietly 然后退出。不会浪费后端请求。
                     syncDeviceToken();
                }
            }

            appState.current = nextAppState;
            console.log('📱 AppState', appState.current);
        });

        return () => {
            subscription.remove();
        };
    }, [syncDeviceToken]); // 依赖数组

    const contextValue = useMemo(() => ({
        initializing,
        signedIn,
        firebaseUser,
        signOutFirebase,
        signInWithGoogle,
        createUserWithEmailAndPasswordFirebase,
        signInWithEmailAndPasswordFirebase,
    }), [
        initializing, signedIn, firebaseUser, signOutFirebase, signInWithGoogle, 
        createUserWithEmailAndPasswordFirebase, signInWithEmailAndPasswordFirebase,
    ]);

    return (
        <FirebaseAuthContext.Provider value={contextValue}>
            {
                initializing ? <LoadingScreen /> : (
                    signedIn ? props.children : <SignInScreen onLoginSuccess={() => setSignedIn(true)} />
                )
            }
        </FirebaseAuthContext.Provider>
    );
};

export const useFirebaseAuthContext = () => {
    const ctx = useContext(FirebaseAuthContext);
    if ( ctx === null ) {
        throw new Error(`You're not supposed to access firebase auth context without an ancetor provider for it`)
    }
    return ctx
};