import * as TaskManager from 'expo-task-manager';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ProfileAPI } from '@/api/Profile'; // 👈 引入你刚写的 API

export const DWELL_TASK_NAME = 'ECHO_BACKGROUND_DWELL_TASK';

// ⚙️ 算法配置参数
const DWELL_RADIUS_METERS = 100; // 多少米内算作“没有移动”
const DWELL_TIME_MS = 15 * 60 * 1000; // 停留多久触发 (15分钟)

// 📐 计算两点经纬度的距离 (Haversine formula)
function getDistanceFromLatLonInM(lat1, lon1, lat2, lon2) {
  const R = 6371e3; 
  const dLat = (lat2 - lat1) * (Math.PI / 180);
  const dLon = (lon2 - lon1) * (Math.PI / 180);
  const a = 
    Math.sin(dLat/2) * Math.sin(dLat/2) +
    Math.cos(lat1 * (Math.PI / 180)) * Math.cos(lat2 * (Math.PI / 180)) * Math.sin(dLon/2) * Math.sin(dLon/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a)); 
  return R * c; 
}

// 🛡️ 补发离线队列函数
async function flushOfflineQueue() {
  try {
    const queueStr = await AsyncStorage.getItem('echo_offline_footprints');
    if (!queueStr) return;
    
    let queue = JSON.parse(queueStr);
    if (queue.length === 0) return;

    console.log(`[后台定位] 发现 ${queue.length} 个离线积压足迹，尝试趁着有网补发...`);
    
    let stillFailed = []; // 存再次失败的记录
    for (let fp of queue) {
      try {
        await ProfileAPI.recordFootprint(fp);
        console.log(`✅ 离线足迹补发成功 (客户端发生时间: ${new Date(fp.client_timestamp).toLocaleString()})`);
      } catch (e) {
        console.log(`❌ 补发失败，网络依然不佳，继续积压。`);
        stillFailed.push(fp);
      }
    }
    
    // 用剩下没发成功的覆盖旧队列
    await AsyncStorage.setItem('echo_offline_footprints', JSON.stringify(stillFailed));
  } catch (error) {
    console.error('处理离线队列失败:', error);
  }
}

// 👑 定义后台任务
TaskManager.defineTask(DWELL_TASK_NAME, async ({ data, error }) => {
  if (error) {
    console.error('后台位置任务发生错误:', error);
    return;
  }
  
  if (data) {
    // 💡 每次被系统唤醒，第一件事先看看有没有以前欠下的离线账单
    await flushOfflineQueue();

    const { locations } = data;
    const currentLocation = locations[0]; 
    const now = Date.now();
    
    try {
      const anchorDataStr = await AsyncStorage.getItem('echo_location_anchor');
      let anchorData = anchorDataStr ? JSON.parse(anchorDataStr) : null;

      // 如果还没有锚点，设为当前位置
      if (!anchorData) {
        anchorData = {
          lat: currentLocation.coords.latitude,
          lng: currentLocation.coords.longitude,
          timestamp: now,
          hasReported: false
        };
        await AsyncStorage.setItem('echo_location_anchor', JSON.stringify(anchorData));
        return;
      }

      const distance = getDistanceFromLatLonInM(
        anchorData.lat, anchorData.lng,
        currentLocation.coords.latitude, currentLocation.coords.longitude
      );

      const timeSpent = now - anchorData.timestamp;

      if (distance > DWELL_RADIUS_METERS) {
        // 🏃 动作 A：用户走出了锚点范围，重置锚点
        console.log(`[后台定位] 距离变动 ${distance.toFixed(2)} 米，离开旧锚点。`);
        
        // 🚨 离线保护拦截：
        // 如果离开旧锚点时，发现停留时间早已达标，但还没成功发送过（说明一直在弱网）
        // 必须把它存进离线队列，决不能直接丢弃！
        if (timeSpent >= DWELL_TIME_MS && !anchorData.hasReported) {
          console.log(`⚠️ 检测到未发送的旧足迹，已转移至离线队列保护！`);
          const offlineFp = {
            latitude: anchorData.lat,
            longitude: anchorData.lng,
            stay_duration_minutes: Math.floor(timeSpent / 60000),
            client_timestamp: anchorData.timestamp
          };
          
          const queueStr = await AsyncStorage.getItem('echo_offline_footprints');
          let queue = queueStr ? JSON.parse(queueStr) : [];
          queue.push(offlineFp);
          await AsyncStorage.setItem('echo_offline_footprints', JSON.stringify(queue));
        }

        // 彻底重置新锚点
        anchorData = {
          lat: currentLocation.coords.latitude,
          lng: currentLocation.coords.longitude,
          timestamp: now,
          hasReported: false
        };
        await AsyncStorage.setItem('echo_location_anchor', JSON.stringify(anchorData));
      
      } else {
        // 🧘 动作 B：用户还在锚点范围内
        if (timeSpent >= DWELL_TIME_MS && !anchorData.hasReported) {
          
          // 🛡️ 架构师防线：弱网冷却机制 (Cooldown)
          // 如果之前失败过，必须等至少 5 分钟 (300,000ms) 才能再次尝试发起网络请求
          const COOLDOWN_MS = 5 * 60 * 1000; 
          if (anchorData.lastRetryTimestamp && (now - anchorData.lastRetryTimestamp < COOLDOWN_MS)) {
             console.log(`[后台定位] 弱网冷却中 (距离下次重试还有 ${Math.round((COOLDOWN_MS - (now - anchorData.lastRetryTimestamp))/1000)} 秒)，跳过本次网络请求，保护电池...`);
             return; // 👈 核心：直接 return，让 CPU 迅速休眠！
          }

          console.log(`[后台定位] 停留超过 15 分钟！尝试发送...`);
          
          const payload = {
            latitude: anchorData.lat,
            longitude: anchorData.lng,
            stay_duration_minutes: Math.floor(timeSpent / 60000),
            client_timestamp: anchorData.timestamp
          };

          try {
            await ProfileAPI.recordFootprint(payload);
            
            // 成功：打上成功标记，清理重试时间
            anchorData.hasReported = true;
            anchorData.lastRetryTimestamp = null; 
            await AsyncStorage.setItem('echo_location_anchor', JSON.stringify(anchorData));
            console.log('✅ 当前锚点气场足迹已烙印。');
            
          } catch (apiError) {
            // ❌ 失败：记录下这次失败的时间，触发 5 分钟冷却期！
            console.log('❌ 弱网导致发送失败，触发 5 分钟休眠冷却期。');
            anchorData.lastRetryTimestamp = now;
            await AsyncStorage.setItem('echo_location_anchor', JSON.stringify(anchorData));
          }
        }
      }
    } catch (e) {
      console.error('处理后台位置逻辑崩溃:', e);
    }
  }
});