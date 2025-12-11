import { StatusBar } from 'expo-status-bar';
import { StyleSheet, Text, View } from 'react-native';
import { useEffect } from 'react';
import { Amplify } from 'aws-amplify';
import { Authenticator, useAuthenticator } from "@aws-amplify/ui-react-native";
import { fetchAuthSession, getCurrentUser } from 'aws-amplify/auth';
import { NavigationContainer } from '@react-navigation/native';
import config from './amplify_outputs.json';

import MainStack from '@/ui/navigators/MainStack';
import { RegInfoContextProvider } from '@/wrappers/RegInfoContext';


Amplify.configure(config);

export default function App() {

  return (
    <Authenticator.Provider>
      <Authenticator>
        <RegInfoContextProvider>
          <NavigationContainer>
            <MainStack />
          </NavigationContainer>
        </RegInfoContextProvider>
      </Authenticator>
    </Authenticator.Provider>
  );
}

