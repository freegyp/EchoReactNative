import { Platform } from 'react-native';
import { PostToLambda, GetFromLambda } from './base';
import { manipulate, SaveFormat, manipulateAsync } from 'expo-image-manipulator';

const formatToLocalTime = (timestamp) => {
  if (!timestamp) return '';
  // 确保转为数字类型 (防一手字符串输入)
  const date = new Date(Number(timestamp));
  
  // toLocaleString() 会自动根据手机/浏览器的语言和时区设置格式化
  // 例如： "2026/2/14 23:03:16" (中文环境) 或 "2/14/2026, 11:03:16 PM" (英文环境)
  return date.toLocaleString();
};

export const ChatAPI = {
    fetchChatSessions: async () => {
        const response = await GetFromLambda('/chat/sessions');
        console.log('🔗 ChatAPI.fetchChatSessions response:', response);
        response.sessions = response.sessions.map(session => ({
            ...session,
            time: formatToLocalTime(session.time)
        }));
        return response;
    },
    fetchChatHistory: async (session_id) => {
        const response = await GetFromLambda(`/chat/history/${session_id}`);
        console.log(`🔗 ChatAPI.fetchChatHistory ${session_id} response:`, response);
        return response;
    },
    sendMessage: async (payload) => {
        const response = await PostToLambda('/chat/send', payload);
        console.log('🔗 ChatAPI.sendMessage response:', response);
        return response;
    },
    attachMessageImage: async (localUri, mimeType = 'image/jpeg') => {
        try {

            let finalUri = localUri;
            const isHeic = localUri.toLowerCase().endsWith('.heic');

            if (isHeic || Platform.OS === 'ios') {
                console.log('🔄 Converting HEIC to JPEG using manipulateAsync...');
                
                const manipResult = await manipulateAsync(
                  localUri,
                  [], // 既然不需要resize，传空数组
                  { 
                    compress: 0.8, 
                    format: SaveFormat.JPEG // 使用导入的枚举
                  }
                );
                finalUri = manipResult.uri;
                console.log('✅ Conversion Done:', finalUri);
            }

            // if (isHeic || Platform.OS === 'ios') {
            //     console.log('🔄 Converting HEIC to JPEG using new API...');
                
            //     // ✨ 新 API 写法预测 (Builder Pattern)
            //     // 截图提示它是 "contextual and object-oriented"
            //     // 这意味着它可能允许链式调用，或者返回一个操作对象
                
            //     const imageContext = manipulate(localUri); // 初始化上下文
                
            //     // 注意：这里需要你打个点(.)看看 cursor 提示的方法是什么
            //     // 通常这种新 API 会长这样：
            //     const manipResult = await imageContext
            //       .resize({ width: 1080 }) // 如果不需要缩放可以不加，或者这一步跳过
            //       .compress(0.8)           // 设置压缩率
            //       .format(SaveFormat.JPEG) // 设置格式
            //       .renderAsync();          // 最后执行渲染/保存
                
            //     // 如果上面的链式调用不报错，就是这样。
            //     // 如果它不支持链式，可能是一个配置对象：
            //     // const manipResult = await manipulate(localUri).saveAsync({ format: SaveFormat.JPEG, compress: 0.8 });
                
            //     finalUri = manipResult.uri;
            // }

          // --- Step 1: 向你的后端请求预签名 URL (Pre-signed URL) ---
          // 假设你的后端接口需要文件名作为参数
          const filename = finalUri.split('/').pop();

          const signResponse = await PostToLambda('/chat/upload/url', {
            filename: filename,
            contentType: mimeType
          });

          if (!signResponse) throw new Error('Failed to get upload URL');

          const { upload_url, file_key } = signResponse;
          
        //   const signResponse = await fetch('https://api.your-echo-backend.com/chat/upload/url', {
        //     method: 'POST',
        //     headers: {
        //       'Content-Type': 'application/json',
        //       'Authorization': 'Bearer YOUR_USER_TOKEN' // 记得带上 Token
        //     },
        //     body: JSON.stringify({
        //       filename: filename,
        //       contentType: mimeType
        //     })
        //   });
      
        //   if (!signResponse.ok) throw new Error('Failed to get upload URL');
          
        //   // 假设后端返回格式: { uploadUrl: "https://s3...", fileUrl: "https://cdn...", key: "..." }
        //   const { uploadUrl, fileUrl } = await signResponse.json();
      
          // --- Step 2: 将图片转换为 Blob 并直接 PUT 到 S3 ---
          // 在 React Native 中，fetch 可以直接读取 file:// 协议并转为 blob
          const imageResponse = await fetch(localUri);
          const blob = await imageResponse.blob();
      
          const s3Response = await fetch(upload_url, {
            method: 'PUT',
            headers: {
              'Content-Type': mimeType // 这个必须和 Step 1 里的保持一致，否则 S3 会拒绝
            },
            body: blob
          });
      
          if (!s3Response.ok) throw new Error('Failed to upload image to S3');
      
          console.log('✅ Upload Successful:', file_key);
          return file_key; // 返回最终的图片 URL 给前端展示或发给 Scout
      
        } catch (error) {
          console.error('❌ Upload Error:', error);
          throw error;
        }
    },
};