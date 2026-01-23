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

import { ContactsAPI } from '@/api';
import { useRegInfoContext } from "./RegInfoContext";

export const ContactsContext = createContext(null);

export const ContactsContextProvider = (props) => {
    const { profile } = useRegInfoContext();

    const [curUserLinks, setCurUserLinks] = useState([]);

    const [contacts, setContacts] = useState([]);

    useEffect(() => {
        (async () => {
            if (profile){
                const fetchedContacts = await ContactsAPI.fetchContacts();
                setContacts(fetchedContacts?.contacts ?? []);
            }
        })();
        (async () => {
            if (profile){
                const fetchedLinks = await ContactsAPI.fetchUserLinks();
                setCurUserLinks(fetchedLinks?.links ?? []);
            }
        })();
    }, [profile, setContacts, setCurUserLinks,]);

    const contextValue = useMemo(() => ({
        contacts,
        curUserLinks,
    }), [contacts, curUserLinks,]);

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