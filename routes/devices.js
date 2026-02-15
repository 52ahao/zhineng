import { Router } from 'express';
import * as bemfaApi from '../services/bemfaApi.js';
import { isConnected } from '../services/bemfaMqtt.js';

const router = Router();
/** 推送消息到主题（控制设备） POST /api/devices/push */
router.post('/push', async (req, res) => {
  try {
    const { topic, msg, wemsg, share } = req.body;
    if (!topic || msg === undefined) {
      return res.status(400).json({ code: 10002, message: '缺少 topic 或 msg' });
    }
    const result = await bemfaApi.pushMessage({ topic, msg, wemsg, share });
    return res.json(result);
  } catch (e) {
    console.error(e);
    return res.status(500).json({ code: 40000, message: '服务器错误' });
  }
});

/** 获取主题历史消息 GET /api/devices/messages?topic=xxx&num=10 */
router.get('/messages', async (req, res) => {
  try {
    const { topic, num } = req.query;
    if (!topic) return res.status(400).json({ code: 10002, message: '缺少 topic' });
    const result = await bemfaApi.getMessages({
      topic,
      num: num ? parseInt(String(num), 10) : 1,
    });
    return res.json(result);
  } catch (e) {
    console.error(e);
    return res.status(500).json({ code: 40000, message: '服务器错误' });
  }
});

/** 获取所有主题 GET /api/devices/topics */
router.get('/topics', async (req, res) => {
  try {
    const result = await bemfaApi.getAllTopics();
    return res.json(result);
  } catch (e) {
    console.error(e);
    return res.status(500).json({ code: 40000, message: '服务器错误' });
  }
});

/** 设备是否在线 GET /api/devices/online?topic=xxx */
router.get('/online', async (req, res) => {
  try {
    const { topic } = req.query;
    if (!topic) return res.status(400).json({ code: 10002, message: '缺少 topic' });
    const result = await bemfaApi.isOnline({ topic });
    return res.json(result);
  } catch (e) {
    console.error(e);
    return res.status(500).json({ code: 40000, message: '服务器错误' });
  }
});

/** MQTT 连接状态 GET /api/devices/mqtt-status */
router.get('/mqtt-status', (_req, res) => {
  res.json({ connected: isConnected() });
});

export default router;
