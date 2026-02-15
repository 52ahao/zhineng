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
      /** 保活间隔（秒），过大会被巴法云判超时断线，默认 15 */
      keepalive: parseInt(process.env.BEMFA_MQTT_KEEPALIVE || '15', 10) || 15,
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
    /** 微信 open_id，用于 refresh 失效(1011)时调 user.wx-applet.synchronization 重新拉取 token，抓包该请求可得 */
    openId: (process.env.ISMARTLIFE_OPEN_ID || '').trim() || null,
    /** synchronization 接口的 app_schema，抓包一般为 cloud */
    appSchema: process.env.ISMARTLIFE_APP_SCHEMA || 'cloud',
    /** 定时刷新 token 间隔（毫秒），access_token 约 2h 过期，建议 50 分钟刷新一次 */
    tokenRefreshIntervalMs: parseInt(process.env.TOKEN_REFRESH_INTERVAL_MS || String(50 * 60 * 1000), 10),
  },
};
