import mqtt from 'mqtt';
import { config } from '../config.js';

/** 巴法云 MQTT：用 uid 作为 clientId，订阅主题以接收消息 */
let client = null;
const messageHandlers = new Set();
const reconnectedHandlers = new Set();
let hadConnected = false;

export function getClient() {
  return client;
}

export function isConnected() {
  return client?.connected ?? false;
}

export function onMessage(handler) {
  if (typeof handler === 'function') messageHandlers.add(handler);
  return () => messageHandlers.delete(handler);
}

/** 重连后触发（断线后再次 connect 时调用），用于重试失败的操作 */
export function onReconnect(handler) {
  if (typeof handler === 'function') reconnectedHandlers.add(handler);
  return () => reconnectedHandlers.delete(handler);
}

export function connect() {
  const { uid, topics, topicType, mqtt: mqttOpts } = config.bemfa;
  if (!uid) {
    console.warn('[Bemfa MQTT] 未配置 BEMFA_UID，跳过 MQTT 连接');
    return null;
  }

  const url = `mqtt://${mqttOpts.host}:${mqttOpts.port}`;
  client = mqtt.connect(url, {
    clientId: uid,
    username: '',
    password: '',
    clean: true,
    reconnectPeriod: 5000,
    connectTimeout: 10000,
    keepalive: mqttOpts.keepalive ?? 15,
  });

  client.on('connect', () => {
    if (hadConnected) {
      console.log('[Bemfa MQTT] 已重连');
      reconnectedHandlers.forEach((fn) => {
        try { fn(); } catch (e) { console.error('[Bemfa MQTT] 重连回调异常:', e); }
      });
    } else {
      hadConnected = true;
    }
    console.log('[Bemfa MQTT] 已连接');
    if (topics.length) {
      topics.forEach((topic) => {
        client.subscribe(topic, { qos: 0 }, (err) => {
          if (err) console.error('[Bemfa MQTT] 订阅失败:', topic, err);
          else console.log('[Bemfa MQTT] 已订阅主题:', topic);
        });
      });
    }
  });

  client.on('message', (topic, payload) => {
    const msg = payload.toString();
    const payloadObj = { topic, msg, topicType };
    console.log('[Bemfa MQTT] 收到消息:', payloadObj);
    messageHandlers.forEach((fn) => {
      try {
        fn(payloadObj);
      } catch (e) {
        console.error('[Bemfa MQTT] 消息处理异常:', e);
      }
    });
  });

  client.on('error', (err) => console.error('[Bemfa MQTT] 错误:', err));
  client.on('close', () => console.log('[Bemfa MQTT] 连接关闭'));
  client.on('offline', () => console.log('[Bemfa MQTT] 离线'));

  return client;
}

export function disconnect() {
  if (client) {
    client.end();
    client = null;
  }
}
