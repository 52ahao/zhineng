import { MongoClient } from 'mongodb';
import { config } from '../config.js';

const COLLECTION = 'ismartlife_tokens';
const DOC_ID = 'tokens';
let client = null;

function getUri() {
  if (config.db.uri) return config.db.uri;
  const { host, port, user, password, database } = config.db;
  const auth = user && password ? `${encodeURIComponent(user)}:${encodeURIComponent(password)}@` : '';
  return `mongodb://${auth}${host}:${port}/${database}`;
}

async function getClient() {
  if (!config.db.enabled) return null;
  if (client) return client;
  const uri = getUri();
  if (!uri || uri === 'mongodb:///') return null;
  client = new MongoClient(uri);
  await client.connect();
  return client;
}

async function getCollection() {
  const c = await getClient();
  if (!c) return null;
  const dbName = config.db.database || 'zhineng';
  return c.db(dbName).collection(COLLECTION);
}

/** 从数据库读取 token，无或未启用则返回 null */
export async function loadTokens() {
  try {
    const col = await getCollection();
    if (!col) return null;
    const doc = await col.findOne({ _id: DOC_ID });
    if (!doc || (!doc.accessToken && !doc.refreshToken)) return null;
    return {
      accessToken: doc.accessToken || '',
      refreshToken: doc.refreshToken || '',
    };
  } catch (e) {
    console.warn('[TokenStore] 读取失败:', e.message);
    return null;
  }
}

/** 写入数据库（刷新后调用） */
export async function saveTokens({ accessToken, refreshToken }) {
  try {
    const col = await getCollection();
    if (!col) return false;
    await col.updateOne(
      { _id: DOC_ID },
      {
        $set: {
          accessToken: accessToken || '',
          refreshToken: refreshToken || '',
          updatedAt: new Date(),
        },
      },
      { upsert: true }
    );
    console.log('[TokenStore] token 已保存到 MongoDB');
    return true;
  } catch (e) {
    console.warn('[TokenStore] 保存失败:', e.message);
    return false;
  }
}

/** 关闭连接（进程退出时可选） */
export async function close() {
  if (client) {
    await client.close();
    client = null;
  }
}
