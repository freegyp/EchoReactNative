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

import AsyncStorage from '@react-native-async-storage/async-storage';
import { 
    getAuth, 
    onAuthStateChanged, 
    signOut,
    signInWithCredential,
    GoogleAuthProvider,
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    initializeAuth, 
    getReactNativePersistence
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

    const handleAuthStateChanged = useCallback(async (user) => {
        if (user) {
            setSignedIn(true);
            setFirebaseUser(user);
        } else {
            setSignedIn(false);
            setFirebaseUser(null);
        }
        setInitializing(false);
        console.log('handleAuthStateChanged', user);
    }, [setSignedIn, setInitializing, setFirebaseUser]);

    useEffect(() => {
        const subscriber = onAuthStateChanged(auth, handleAuthStateChanged);
        return () => subscriber(); // JS SDK 的 onAuthStateChanged 同样返回一个 unsubscribe 函数
    }, [handleAuthStateChanged]);

    const signOutFirebase = useCallback(async () => {
        await signOut(auth);
        await GoogleSignin.signOut();
    }, []);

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