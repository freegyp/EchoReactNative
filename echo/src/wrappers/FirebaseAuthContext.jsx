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
} from 'react-native';
import Purchases from 'react-native-purchases';

import * as Location from 'expo-location';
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

            // 👇 新增：静默获取最新 Token 并存入 AsyncStorage 兜底
            try {
                const token = await getIdToken(user);
                await AsyncStorage.setItem('echo_fallback_token', token);
                console.log('🔒 备份 Token 已更新到本地');
            } catch (error) {
                console.error('备份 Token 失败:', error);
            }

            await silentStartTracking();
        } else {
            setSignedIn(false);
            setFirebaseUser(null);

            // 👇 新增：用户登出时，务必销毁本地兜底 Token，防止安全泄露
            await AsyncStorage.removeItem('echo_fallback_token');

            await stopAndClearTracking();
        }
        setInitializing(false);
        console.log('handleAuthStateChanged', user);
    }, [setSignedIn, setInitializing, setFirebaseUser, silentStartTracking, stopAndClearTracking,]);

    useEffect(() => {
        const subscriber = onIdTokenChanged(auth, handleAuthStateChanged);
        return () => subscriber(); // JS SDK 的 onAuthStateChanged 同样返回一个 unsubscribe 函数
    }, [handleAuthStateChanged]);

    const signOutFirebase = useCallback(async () => {
        await signOut(auth);
        await GoogleSignin.signOut();
        await AsyncStorage.removeItem('echo_fallback_token');
        await stopAndClearTracking();
    }, [stopAndClearTracking,]);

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