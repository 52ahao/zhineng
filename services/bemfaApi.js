import { config } from '../config.js';

const BASE = 'https://apis.bemfa.com';

/** 向主题推送消息（控制设备） */
export async function pushMessage({ topic, msg, type, wemsg, share } = {}) {
  const uid = config.bemfa.uid;
  const topicType = type ?? config.bemfa.topicType;
  const body = { uid, topic, type: topicType, msg };
  if (wemsg != null) body.wemsg = wemsg;
  if (share != null) body.share = share;

  const res = await fetch(`${BASE}/va/postJsonMsg`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify(body),
  });
  const data = await res.json();
  return data;
}

/** 获取主题历史消息 */
export async function getMessages({ topic, type, num = 1 } = {}) {
  const uid = config.bemfa.uid;
  const topicType = type ?? config.bemfa.topicType;
  const params = new URLSearchParams({ uid, topic, type: String(topicType) });
  if (num != null) params.set('num', String(num));

  const res = await fetch(`${BASE}/va/getmsg?${params}`);
  const data = await res.json();
  return data;
}

/** 获取所有主题列表 */
export async function getAllTopics(type) {
  const openID = config.bemfa.uid;
  const topicType = type ?? config.bemfa.topicType;
  const params = new URLSearchParams({ openID, type: String(topicType) });
  const res = await fetch(`http://apis.bemfa.com/vb/api/v2/allTopic?${params}`);
  const data = await res.json();
  return data;
}

/** 查询设备是否在线 */
export async function isOnline({ topic, type } = {}) {
  const uid = config.bemfa.uid;
  const topicType = type ?? config.bemfa.topicType;
  const params = new URLSearchParams({ uid, topic, type: String(topicType) });
  const res = await fetch(`https://apis.bemfa.com/va/online?${params}`);
  const data = await res.json();
  return data;
}
