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
    // AsyncStorage,
} from 'react-native';

import { 
    getAuth, 
    onAuthStateChanged, 
    signOut,
    signInWithCredential,
    GoogleAuthProvider,
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
} from '@react-native-firebase/auth';
import { GoogleSignin } from '@react-native-google-signin/google-signin';

import { LoadingScreen } from '@/ui/screens/LoadingScreen';
import { SignInScreen } from '@/ui/screens/SignInScreen';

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
        const subscriber = onAuthStateChanged(getAuth(), handleAuthStateChanged);
        return () => subscriber();
    }, [handleAuthStateChanged]);

    const signOutFirebase = useCallback(async () => {
        await signOut(getAuth());
        await GoogleSignin.signOut();
    }, []);

    const createUserWithEmailAndPasswordFirebase = useCallback(async (email, password) => {
        await createUserWithEmailAndPassword(getAuth(), email, password);
    }, []);

    const signInWithEmailAndPasswordFirebase = useCallback(async (email, password) => {
        await signInWithEmailAndPassword(getAuth(), email, password);
    }, []);

    const signInWithGoogle = useCallback(async () => {
        await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
        // Get the users ID token
        const signInResult = await GoogleSignin.signIn();

        console.log('signInResult', signInResult);

        // Try the new style of google-sign in result, from v13+ of that module
        let idToken = signInResult.data?.idToken;
        if (!idToken) {
            // if you are using older versions of google-signin, try old style result
            idToken = signInResult.idToken;
        }
        if (!idToken) {
            throw new Error('No ID token found');
        }

        console.log('idToken', idToken);

        // Create a Google credential with the token
        const googleCredential = GoogleAuthProvider.credential(signInResult.data.idToken);

        // Sign-in the user with the credential
        const signInResultFirebase = await signInWithCredential(getAuth(), googleCredential);

        console.log('signInWithGoogle', signInResultFirebase);
    }, []);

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