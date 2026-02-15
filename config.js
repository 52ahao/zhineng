import 'dotenv/config';

export const config = {
  bemfa: {
    uid: process.env.BEMFA_UID || '',
    topics: (process.env.BEMFA_TOPICS || 'light002').split(',').map((t) => t.trim()).filter(Boolean),
    /** 语音控制回水器的主题，收到 on/off 时联动回水器 */
    topicRecirculator: (process.env.BEMFA_TOPIC_RECIRCULATOR || '').trim() || null,
    topicType: parseInt(process.env.BEMFA_TOPIC_TYPE || '1', 10),
    mqtt: {
      host: 'bemfa.com',
      port: 9501,
    },
  },
  port: parseInt(process.env.PORT || '3000', 10),
  /** MongoDB：用于持久化 ismartlife token */
  db: {
    enabled: process.env.DB_ENABLED !== '0',
    /** 连接串，优先使用；否则用 host/port/database/user/password 拼接 */
    uri: process.env.MONGODB_URI || '',
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '27017', 10),
    user: process.env.DB_USER || 'zhineng',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'zhineng',
  },
  /** 回水器 - ismartlife 平台（微信小程序抓包） */
  ismartlife: {
    baseUrl: 'https://weapp-public-panel.ismartlife.me/sdk/action',
    accessToken: process.env.ISMARTLIFE_ACCESS_TOKEN || '',
    refreshToken: process.env.ISMARTLIFE_REFRESH_TOKEN || '',
    uid: process.env.ISMARTLIFE_UID || '',
    deviceId: process.env.ISMARTLIFE_DEVICE_ID || '',
    schema: process.env.ISMARTLIFE_SCHEMA || '5a5cefde0733f3fa299909536b19e003',
    /** 微信小程序 AppId，抓包 Referer 里 servicewechat.com/ 后面的那串 */
    wxAppId: process.env.ISMARTLIFE_WX_APP_ID || 'wxc6b78331fdba8625',
    /** 定时刷新 token 间隔（毫秒），access_token 约 2h 过期，建议 50 分钟刷新一次 */
    tokenRefreshIntervalMs: parseInt(process.env.TOKEN_REFRESH_INTERVAL_MS || String(50 * 60 * 1000), 10),
  },
};
