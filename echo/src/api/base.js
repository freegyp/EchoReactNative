import { get, post } from 'aws-amplify/api';
import { fetchAuthSession } from 'aws-amplify/auth';

export async function PostToLambda(path, payload) {
//   return post('EchoBackend', lambdaName, payload);
    try {
      const session = await fetchAuthSession();
  
      // 🚨 错误做法 (通常 Access Token 会导致 401)
      // const token = session.tokens.accessToken.toString();
      
      // ✅ 正确做法 (ID Token 包含 aud 字段)
      const token = session.tokens.idToken.toString();

      // 2. 发起请求
      // Amplify 会自动使用当前登录用户的 IAM 凭证对请求进行签名
      const restOperation = post({ 
        apiName: 'EchoBackend', // 必须和上面配置的名字一致
        path: path,         // 您的 Lambda 路由路径
        options: {
          body: payload,
          headers: {
            'Authorization': `Bearer ${token}`, // 注意：不需要 'Bearer ' 前缀，除非您的 IdentitySource 写了
            'Content-Type': 'application/json'
          }
        },
      });


      // console.log("Sending POST");
      const { body } = await restOperation.response;
      // console.log('Status Code:', response.statusCode);
      const json = await body.json();
      
    //   console.log('Lambda返回:', json);
    //   setResponseText(JSON.stringify(json));
      return json;

    } catch (error) {
      if (error.response.statusCode === 404){
        console.log("POST returned 404...");
        return error.response;
      }
      console.error('调用失败:', error);
      return null;
    }
}

export async function GetFromLambda(path) {
//   return get('EchoBackend', lambdaName);
    try {
      const session = await fetchAuthSession();
  
      // 🚨 错误做法 (通常 Access Token 会导致 401)
      // const token = session.tokens.accessToken.toString();
      
      // ✅ 正确做法 (ID Token 包含 aud 字段)
      const token = session.tokens.idToken.toString();

      const restOperation = get({ 
        apiName: 'EchoBackend', // 必须和上面配置的名字一致
        path: path,         // 您的 Lambda 路由路径
        options: {
          headers: {
            'Authorization': `Bearer ${token}`, // 注意：不需要 'Bearer ' 前缀，除非您的 IdentitySource 写了
            'Content-Type': 'application/json'
          },
        }
      });

      // console.log(restOperation);

      // console.log("Sending GET");
      const { body } = await restOperation.response;
      // console.log('Status Code:', response.statusCode);
      const json = await body.json();
      return json;
    } catch (error) {
      if (error.response.statusCode === 404){
        console.log("GET returned 404...");
        return error.response;
      }
      console.error('调用失败:', error);
      return null;
    }
}