import { config } from '../config.js';
import * as tokenStore from './tokenStore.js';

const BASE = config.ismartlife.baseUrl;
const SCHEMA = config.ismartlife.schema;
const WX_APP_ID = config.ismartlife.wxAppId || 'wxc6b78331fdba8625';

let currentAccessToken = config.ismartlife.accessToken || '';
let currentRefreshToken = config.ismartlife.refreshToken || '';

function getHeaders() {
  return {
    'content-type': 'application/json',
    'sign_method': 'HMAC-SHA256',
    'x-fast-schema': SCHEMA,
    'x-wx-appid': WX_APP_ID,
    'User-Agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 MicroMessenger/8.0.69(0x18004529) NetType/WIFI Language/en',
    'Referer': `https://servicewechat.com/${WX_APP_ID}/3/page-frame.html`,
  };
}

/** 启动时从数据库加载 token，避免每次失效都改 .env */
export async function initTokenStore() {
  if (!config.db.enabled) return;
  const tokens = await tokenStore.loadTokens();
  if (tokens?.accessToken) {
    currentAccessToken = tokens.accessToken;
    console.log('[回水器] 已从数据库加载 access_token');
  }
  if (tokens?.refreshToken) {
    currentRefreshToken = tokens.refreshToken;
    console.log('[回水器] 已从数据库加载 refresh_token');
  }
}

/** 平台返回 token 过期：401、1010 或 msg 含 token/expired */
function isTokenExpired(data) {
  if (!data || data.success) return false;
  const code = data.code;
  const msg = (data.msg || '').toLowerCase();
  return code === 401 || code === 1010 || msg.includes('token') || msg.includes('expired');
}

function getBody(action, params, accessToken) {
  const token = accessToken ?? currentAccessToken ?? config.ismartlife.accessToken;
  return JSON.stringify({
    action,
    params: { ...params, uid: config.ismartlife.uid },
    access_token: token,
  });
}

/** 刷新 access_token，并写入数据库 */
export async function refreshToken() {
  const refresh = currentRefreshToken || config.ismartlife.refreshToken;
  if (!refresh) throw new Error('未配置 ISMARTLIFE_REFRESH_TOKEN');
  const body = JSON.stringify({
    action: 'user.refreshToken',
    params: { refresh_token: refresh, uid: config.ismartlife.uid },
    access_token: currentAccessToken || config.ismartlife.accessToken || refresh,
  });
  const res = await fetch(BASE, {
    method: 'POST',
    headers: getHeaders(),
    body,
  });
  let data;
  try {
    data = await res.json();
  } catch (e) {
    const text = await res.text().catch(() => '');
    console.warn('[回水器] 刷新 token 响应非 JSON:', res.status, text?.slice(0, 200));
    throw new Error(`刷新 token 响应异常: HTTP ${res.status}`);
  }
  if (!data.success || !data.result?.access_token) {
    const code = data.code;
    const msg = data.msg || data.message || (typeof data.result === 'object' && data.result?.msg) || '刷新 token 失败';
    if (code === 1011 && config.ismartlife.openId) {
      console.log('[回水器] refresh_token 失效(1011)，尝试用 open_id 重新拉取 token');
      return syncToken();
    }
    console.warn('[回水器] 刷新 token 失败，平台返回:', JSON.stringify(data));
    throw new Error(msg + (code != null ? ` (code=${code})` : ''));
  }
  currentAccessToken = data.result.access_token;
  if (data.result.refresh_token) currentRefreshToken = data.result.refresh_token;
  await tokenStore.saveTokens({
    accessToken: currentAccessToken,
    refreshToken: currentRefreshToken,
  });
  return data.result;
}

/** 用微信 open_id 拉取新 token（无需旧 token），refresh 失效(1011)时自动调用 */
export async function syncToken() {
  const openId = config.ismartlife.openId;
  if (!openId) throw new Error('未配置 ISMARTLIFE_OPEN_ID，无法自动拉取 token');
  const body = JSON.stringify({
    action: 'user.wx-applet.synchronization',
    params: { open_id: openId, app_schema: config.ismartlife.appSchema || 'cloud' },
  });
  const res = await fetch(BASE, {
    method: 'POST',
    headers: getHeaders(),
    body,
  });
  let data;
  try {
    data = await res.json();
  } catch (e) {
    const text = await res.text().catch(() => '');
    console.warn('[回水器] synchronization 响应非 JSON:', res.status, text?.slice(0, 200));
    throw new Error(`拉取 token 响应异常: HTTP ${res.status}`);
  }
  if (!data.success || !data.result?.access_token) {
    const msg = data.msg || data.message || 'open_id 拉取 token 失败';
    console.warn('[回水器] synchronization 失败，平台返回:', JSON.stringify(data));
    throw new Error(msg + (data.code != null ? ` (code=${data.code})` : ''));
  }
  currentAccessToken = data.result.access_token;
  if (data.result.refresh_token) currentRefreshToken = data.result.refresh_token;
  await tokenStore.saveTokens({
    accessToken: currentAccessToken,
    refreshToken: currentRefreshToken,
  });
  console.log('[回水器] 已通过 open_id 重新拉取 token');
  return data.result;
}

/** 设备控制：commands 如 [{ code: "on1", value: "1" }] */
export async function deviceControl(commands, accessToken) {
  const token = accessToken || currentAccessToken || config.ismartlife.accessToken;
  if (!token) throw new Error('未配置 ISMARTLIFE_ACCESS_TOKEN 或先刷新 token');
  const body = getBody(
    'device.control',
    { device_id: config.ismartlife.deviceId, commands },
    token
  );
  const res = await fetch(BASE, {
    method: 'POST',
    headers: getHeaders(),
    body,
  });
  const data = await res.json();
  return data;
}

/** 回水器开关：on true=开(on1=1)，false=关(on1=2) */
export async function setRecirculatorPower(on) {
  const op = on ? '开' : '关';
  const commands = [{ code: 'on1', value: on ? '1' : '2' }];
  console.log(`[回水器] 操作: ${op} (on1=${commands[0].value})`);
  let data = await deviceControl(commands);
  if (!data.success && isTokenExpired(data)) {
    console.log('[回水器] token 过期(code=%s)，刷新或拉取后重试', data.code);
    const refreshed = await refreshToken();
    currentAccessToken = refreshed.access_token;
    data = await deviceControl(commands, currentAccessToken);
  }
  console.log('[回水器] 响应:', JSON.stringify(data));
  console.log('[回水器] 操作结果:', data.success ? `成功，已${op}` : `失败: ${data.msg || data.message || data.result || '未知'}`);
  return data;
}

/** 获取设备详情（含当前状态） */
export async function getDeviceDetails(accessToken) {
  let token = accessToken || currentAccessToken || config.ismartlife.accessToken;
  if (!token) throw new Error('未配置 ISMARTLIFE_ACCESS_TOKEN');
  let body = getBody('device.details', { device_id: config.ismartlife.deviceId }, token);
  let res = await fetch(BASE, { method: 'POST', headers: getHeaders(), body });
  let data = await res.json();
  if (!data.success && isTokenExpired(data)) {
    const refreshed = await refreshToken();
    body = getBody('device.details', { device_id: config.ismartlife.deviceId }, refreshed.access_token);
    res = await fetch(BASE, { method: 'POST', headers: getHeaders(), body });
    data = await res.json();
  }
  return data;
}
