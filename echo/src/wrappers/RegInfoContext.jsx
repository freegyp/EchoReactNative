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

  export const RegInfoContext = createContext(null);

  export const RegInfoContextProvider = (props) => {
    const [profileReady, setProfileReady] = useState(false);

    const contextValue = useMemo(() => ({
      profileReady,
    }), [profileReady,]);

    return (
      <RegInfoContext.Provider value={contextValue}>
        {props.children}
      </RegInfoContext.Provider>
    );
  };

  export const useRegInfoContext = () => {
    const ctx = useContext(RegInfoContext)
    if ( ctx === null ) {
      throw new Error(`You're not supposed to access registration info context without an ancetor provider for it`)
    }
    return ctx
  };