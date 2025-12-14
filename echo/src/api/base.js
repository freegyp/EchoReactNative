import { Amplify } from 'aws-amplify';
import { get, post } from 'aws-amplify/api';
import { StageName } from '@/constants';

// Amplify.configure({
//   // ... 其他配置
//   API: {
//     REST: {
//       "EchoBackend": { // 您的 API 名字，要在 SAM 输出里找
//         endpoint: `https://wip9izzzk5.execute-api.us-east-1.amazonaws.com/${StageName}`,
//         region: "us-east-1"
//       }
//     }
//   }
// });

export async function PostToLambda(path, payload) {
//   return post('EchoBackend', lambdaName, payload);
    try {
      // 2. 发起请求
      // Amplify 会自动使用当前登录用户的 IAM 凭证对请求进行签名
      const restOperation = post({ 
        apiName: 'EchoBackend', // 必须和上面配置的名字一致
        path: path,         // 您的 Lambda 路由路径
        options: {
          body: payload
        }
      });

      const { body } = await restOperation.response;
      const json = await body.json();
      
    //   console.log('Lambda返回:', json);
    //   setResponseText(JSON.stringify(json));
      return json;

    } catch (error) {
      console.error('调用失败:', error);
      return null;
    }
}

export async function GetFromLambda(path) {
//   return get('EchoBackend', lambdaName);
    try {
      const restOperation = get({ 
        apiName: 'EchoBackend', // 必须和上面配置的名字一致
        path: path         // 您的 Lambda 路由路径
      });
      const { body } = await restOperation.response;
      const json = await body.json();
      return json;
    } catch (error) {
      console.error('调用失败:', error);
      return null;
    }
}