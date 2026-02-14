import React, {
    useCallback,
    useEffect,
    useMemo,
    useState
} from "react";
import {
    Alert,
} from 'react-native';
import * as Updates from 'expo-updates';

import { UpdatingScreen } from '@/ui/screens/UpdatingScreen';

export function UpdateCheckHelper(props) {
    const [isUpdating, setIsUpdating] = useState(false);
    const [isUpdated, setIsUpdated] = useState(false);
    const [initialChecked, setInitialChecked] = useState(false);
    const [progress, setProgress] = useState(0);

    const checkUpdate = useCallback(async () => {
        if(__DEV__){
            setIsUpdated(true);
        }else{
            try{
                const update = await Updates.checkForUpdateAsync();

                if(update.isAvailable){
                    setIsUpdating(true);
                }else{
                    setIsUpdated(true);
                }
            }catch(err){
                checkUpdate();
            }
        }
    }, [setIsUpdating, setIsUpdated, checkUpdate]);

    useEffect(() => {
        checkUpdate();
    }, [checkUpdate, ]);

    const fetchUpdate = useCallback(async () => {
        if(isUpdating){
            try{
                await Updates.fetchUpdateAsync();
                await Updates.reloadAsync();
                setIsUpdated(true);
                setIsUpdating(false);
            }catch(err){
                console.log("Reupdate...");
                fetchUpdate();
            }
        }
    }, [isUpdating, setIsUpdated, setIsUpdating, fetchUpdate]);

    useEffect(() => {
        if(isUpdating){
            fetchUpdate();
        }
    }, [isUpdating, fetchUpdate, ]);

    useEffect(() => {
        if(isUpdated){
            setInitialChecked(true);
        }
    }, [isUpdated, setInitialChecked]);

    useEffect(() => {
        if (isUpdated){
            setProgress(100);
        }else if (isUpdating){
            setProgress(50);
        }else {
            setProgress(0);
        }
    }, [isUpdating, isUpdated, setProgress]);

    useEffect(() => {
        if(initialChecked && !__DEV__){
        const interval = setInterval(async () => {
            const update = await Updates.checkForUpdateAsync();

            if(update.isAvailable){
            Alert.alert(
                "New Updates Available!",
                "",
                [
                {
                    text: "Update Now",
                    onPress: () => {
                    setIsUpdated(false);
                    setIsUpdating(true);
                    }
                },
                ]
            );
            }
        }, 180000);

        return () => {
            clearInterval(interval);
        };
        }
    }, [initialChecked, setIsUpdated, setIsUpdating, ]);

    if(isUpdated){
        return props.children;
    }

    return (
        <UpdatingScreen progress={progress} />
    );
}