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
import { WSConnContextProvider } from '@/wrappers/WSConnContext';
import { StageName } from '@/constants';


Amplify.configure({
  ...config,
  API: {
    REST: {
      EchoBackend: {
        endpoint: `https://wip9izzzk5.execute-api.us-east-1.amazonaws.com/${StageName}`,
        region: 'us-east-1',
        // 🚨 关键：把这里从 'AWS_IAM' 改成 'AMAZON_COGNITO_USER_POOLS'
        authorizationType: 'AMAZON_COGNITO_USER_POOLS' 
      }
    }
  },
});

export default function App() {

  return (
    <Authenticator.Provider>
      <Authenticator>
        <RegInfoContextProvider>
          <WSConnContextProvider>
            <NavigationContainer>
              <MainStack />
            </NavigationContainer>
          </WSConnContextProvider>
        </RegInfoContextProvider>
      </Authenticator>
    </Authenticator.Provider>
  );
}

