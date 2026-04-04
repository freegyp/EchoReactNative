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
} from 'react-native';

import { ContactsAPI } from '@/api';
import { useFirebaseAuthContext } from "./FirebaseAuthContext";

export const ContactsContext = createContext(null);

export const ContactsContextProvider = (props) => {
    const { firebaseUser } = useFirebaseAuthContext();
    const [contacts, setContacts] = useState([]);

    const listContacts = useCallback(async () => {
        if (firebaseUser) {
            const res = await ContactsAPI.listContacts();
            console.log("listContacts", res.data);
            setContacts(res.data);
        }
    }, [firebaseUser, setContacts,]);

    const acceptContact = useCallback(async (target_uid) => {
        if (firebaseUser) {
            await ContactsAPI.acceptContact(target_uid);
        }
    }, [firebaseUser,]);

    const sparkContact = useCallback(async (target_uid, ui_payload) => {
        if (firebaseUser) {
            await ContactsAPI.sparkContact(target_uid, ui_payload);
        }
    }, [firebaseUser,]);

    useEffect(() => {
        if (firebaseUser) {
            listContacts();
        }
    }, [firebaseUser, listContacts,]);

    const contextValue = useMemo(() => ({
        contacts, listContacts, acceptContact, sparkContact,
    }), [contacts, listContacts, acceptContact, sparkContact,]);

    return (
        <ContactsContext.Provider value={contextValue}>
            {props.children}
        </ContactsContext.Provider>
    );
};

export const useContactsContext = () => {
    const ctx = useContext(ContactsContext)
    if ( ctx === null ) {
        throw new Error(`You're not supposed to access contacts context without an ancetor provider for it`)
    }
    return ctx
};