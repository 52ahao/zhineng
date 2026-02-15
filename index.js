import app from './app.js';
import { config } from './config.js';
import { connect as connectMqtt, onMessage, onReconnect } from './services/bemfaMqtt.js';
import { setRecirculatorPower, initTokenStore, refreshToken } from './services/ismartlifeApi.js';

const MAX_RETRIES = 3;
const RETRY_DELAY_MS = 2000;

/** 上次语音控制失败时的指令，MQTT 重连后重试 */
let lastFailedVoiceCommand = null;

function runVoiceControl(on, attempt = 1) {
  setRecirculatorPower(on)
    .then((res) => {
      if (res.success) {
        lastFailedVoiceCommand = null;
        console.log(`[语音联动] 回水器已${on ? '开' : '关'}，平台 result=${res.result}`);
      } else {
        tryRetryOrSave(on, attempt, res.msg || res.message);
      }
    })
    .catch((e) => tryRetryOrSave(on, attempt, e.message, e));
}

function tryRetryOrSave(on, attempt, message, err) {
  lastFailedVoiceCommand = { on };
  if (attempt < MAX_RETRIES) {
    console.warn(`[语音联动] 第 ${attempt} 次失败，${RETRY_DELAY_MS / 1000} 秒后重试:`, message);
    setTimeout(() => runVoiceControl(on, attempt + 1), RETRY_DELAY_MS);
  } else {
    console.error('[语音联动] 回水器异常（已重试 ' + MAX_RETRIES + ' 次）:', message, err || '');
  }
}

onReconnect(() => {
  if (!lastFailedVoiceCommand) return;
  const { on } = lastFailedVoiceCommand;
  console.log('[语音联动] MQTT 已重连，重试上次失败操作:', on ? '开' : '关');
  lastFailedVoiceCommand = null;
  runVoiceControl(on, 1);
});

onMessage(({ topic, msg }) => {
  console.log(`[智能家居] 主题 ${topic} 收到: ${msg}`);

  const voiceTopic = config.bemfa.topicRecirculator;
  if (voiceTopic && topic === voiceTopic && (msg === 'on' || msg === 'off')) {
    runVoiceControl(msg === 'on', 1);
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
