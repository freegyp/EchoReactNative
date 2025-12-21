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
import { ContactsContextProvider } from '@/wrappers/ContactsContext'
import { ChatContextProvider } from '@/wrappers/ChatContext';
import { StageName } from '@/constants';

// // 1. 提取 Custom REST 配置
// const customApi = config.custom?.EchoBackend;

// // 2. 提取 Data (GraphQL) 配置
// // 我们需要手动把 amplify_outputs.json 里的 data 映射回 API.GraphQL 格式
// const dataConfig = config.data;

// Amplify.configure({
//   ...config,
//   API: {
//     // 🔥 第一部分：手动重建 GraphQL 配置
//     // 因为我们定义了 API 对象，Amplify 不会再自动从 config.data 读取了，必须手动写
//     GraphQL: {
//       endpoint: dataConfig?.url,
//       region: dataConfig?.aws_region,
//       defaultAuthMode: dataConfig?.default_authorization_type,
//       apiKey: dataConfig?.api_key,
//     },
//     // 🔥 第二部分：您的 REST API
//     REST: {
//       EchoBackend: {
//         endpoint: customApi?.endpoint,
//         region: customApi?.region,
//         authorizationType: customApi?.authorizationType,
//         paths: ['/'] // 🚨 这个不能少，这是让 Client 识别 API 的关键
//       }
//     }
//   },
// });

// ------------------------------------------------------------------
// 🚀 步骤 1: 先让 Amplify 自动解析 Gen 2 配置
// 这会确保 Auth 和 Data (GraphQL) 被正确加载并转换为 camelCase
// ------------------------------------------------------------------
Amplify.configure(config);

// ------------------------------------------------------------------
// 🚀 步骤 2: 获取解析后的配置，并追加 REST API
// ------------------------------------------------------------------

// 1. 拿到刚才自动生成的干净配置
const existingConfig = Amplify.getConfig();

// 2. 从原始 JSON 中提取我们的自定义 REST 信息
const customApi = config.custom?.EchoBackend;

// 3. 重新配置，把 REST 缝合进去
if (customApi) {
  Amplify.configure({
    ...existingConfig, // 保留现有的 Auth 和 GraphQL
    API: {
      ...existingConfig.API, // 🔥 关键：保留自动生成的 GraphQL 配置
      REST: {
        EchoBackend: {
          endpoint: customApi.endpoint,
          region: customApi.region,
          authorizationType: customApi.authorizationType,
          paths: ['/'] // 🚨 必不可少的路径匹配符
        }
      }
    }
  });
}

console.log('Amplify Config:', JSON.stringify(Amplify.getConfig(), null, 2));

export default function App() {

  return (
    <Authenticator.Provider>
      <Authenticator>
        <RegInfoContextProvider>
          <ContactsContextProvider>
            <WSConnContextProvider>
              <ChatContextProvider>
                <NavigationContainer>
                  <MainStack />
                </NavigationContainer>
              </ChatContextProvider>
            </WSConnContextProvider>
          </ContactsContextProvider>
        </RegInfoContextProvider>
      </Authenticator>
    </Authenticator.Provider>
  );
}

