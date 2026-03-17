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
import { useRegInfoContext } from "./RegInfoContext";

export const ContactsContext = createContext(null);

export const ContactsContextProvider = (props) => {
    // const { profile } = useRegInfoContext();

    // const { lastJsonMessage } = useWSConnContext();

    // const [curUserLinks, setCurUserLinks] = useState([]);

    // const [contacts, setContacts] = useState([]);

    // const addUserLink = useCallback(async (link) => {
    //     const response = await ContactsAPI.addUserLink(link);
    //     const fetchedLinks = await ContactsAPI.fetchUserLinks();
    //     setCurUserLinks(fetchedLinks?.links ?? []);
    // }, [setCurUserLinks]);

    // const removeUserLink = useCallback(async (link) => {
    //     const response = await ContactsAPI.removeUserLink(link);
    //     const fetchedLinks = await ContactsAPI.fetchUserLinks();
    //     setCurUserLinks(fetchedLinks?.links ?? []);
    // }, [setCurUserLinks]);

    // useEffect(() => {
    //     (async () => {
    //         if (profile){
    //             const fetchedContacts = await ContactsAPI.fetchContacts();
    //             setContacts(fetchedContacts?.contacts ?? []);
    //         }
    //     })();
    //     (async () => {
    //         if (profile){
    //             const fetchedLinks = await ContactsAPI.fetchUserLinks();
    //             setCurUserLinks(fetchedLinks?.links ?? []);
    //         }
    //     })();
    // }, [profile, setContacts, setCurUserLinks,]);

    // useEffect(() => {
    //     if (lastJsonMessage && lastJsonMessage.type === "contacts_updated"){
    //         (async () => {
    //             const fetchedContacts = await ContactsAPI.fetchContacts();
    //             setContacts(fetchedContacts?.contacts ?? []);
    //         })();
    //     }
    // }, [lastJsonMessage, setContacts]);

    const contextValue = useMemo(() => ({
        // contacts,
        // curUserLinks,
        // addUserLink,
        // removeUserLink,
    }), []);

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