import app from './app.js';
import { config } from './config.js';
import { connect as connectMqtt, onMessage } from './services/bemfaMqtt.js';
import { setRecirculatorPower, initTokenStore, refreshToken } from './services/ismartlifeApi.js';

onMessage(({ topic, msg }) => {
  console.log(`[智能家居] 主题 ${topic} 收到: ${msg}`);

  // 语音控制：指定主题的 on/off 联动回水器
  const voiceTopic = config.bemfa.topicRecirculator;
  if (voiceTopic && topic === voiceTopic && (msg === 'on' || msg === 'off')) {
    const on = msg === 'on';
    setRecirculatorPower(on)
      .then((res) => {
        if (res.success) console.log(`[语音联动] 回水器已${on ? '开' : '关'}，平台 result=${res.result}`);
        else console.warn('[语音联动] 回水器控制失败:', res.message, '完整响应:', res);
      })
      .catch((e) => console.error('[语音联动] 回水器异常:', e.message, e));
  }
});

/** 定时刷新 ismartlife token，避免 access_token 过期（2h）且保持 refresh_token 有效 */
function startTokenRefreshTimer() {
  const intervalMs = config.ismartlife.tokenRefreshIntervalMs || 50 * 60 * 1000;
  if (!config.ismartlife.deviceId) return;
  const run = () => {
    refreshToken()
      .then(() => console.log('[定时任务] ismartlife token 已刷新'))
      .catch((e) => console.warn('[定时任务] token 刷新失败:', e.message));
  };
  setInterval(run, intervalMs);
  console.log(`[定时任务] token 每 ${Math.round(intervalMs / 60000)} 分钟刷新一次`);
}

(async () => {
  await initTokenStore();
  startTokenRefreshTimer();
  connectMqtt();
  app.listen(config.port, () => {
    console.log(`服务已启动 http://localhost:${config.port}`);
    console.log('巴法云主题:', config.bemfa.topics.length ? config.bemfa.topics : '(未配置 BEMFA_TOPICS)');
  });
})();
