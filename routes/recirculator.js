import { Router } from 'express';
import * as ismartlife from '../services/ismartlifeApi.js';

const router = Router();

/** 回水器开关：POST /api/recirculator/switch  body: { on: true|false } */
router.post('/switch', async (req, res) => {
  try {
    const on = req.body?.on;
    if (typeof on !== 'boolean') {
      return res.status(400).json({ success: false, message: '请传 body.on (true/false)' });
    }
    console.log('[回水器 API] 请求 switch, on=', on);
    const data = await ismartlife.setRecirculatorPower(on);
    if (!data.success) {
      return res.status(400).json({
        success: false,
        message: data.message || '控制失败',
        ...data,
      });
    }
    console.log('[回水器 API] 响应 success=true, result=', data.result);
    return res.json({ success: true, on, result: data.result });
  } catch (e) {
    console.error('[回水器 API] 异常', e);
    return res.status(500).json({
      success: false,
      message: e.message || '服务器错误',
    });
  }
});

/** 开：POST /api/recirculator/on */
router.post('/on', async (req, res) => {
  try {
    console.log('[回水器 API] 请求 开');
    const data = await ismartlife.setRecirculatorPower(true);
    if (!data.success) {
      return res.status(400).json({ success: false, message: data.message || '控制失败' });
    }
    return res.json({ success: true, on: true, result: data.result });
  } catch (e) {
    console.error('[回水器 API] 异常', e);
    return res.status(500).json({ success: false, message: e.message });
  }
});

/** 关：POST /api/recirculator/off */
router.post('/off', async (req, res) => {
  try {
    console.log('[回水器 API] 请求 关');
    const data = await ismartlife.setRecirculatorPower(false);
    if (!data.success) {
      return res.status(400).json({ success: false, message: data.message || '控制失败' });
    }
    return res.json({ success: true, on: false, result: data.result });
  } catch (e) {
    console.error('[回水器 API] 异常', e);
    return res.status(500).json({ success: false, message: e.message });
  }
});

/** 状态：GET /api/recirculator/status */
router.get('/status', async (req, res) => {
  try {
    console.log('[回水器 API] 请求 status');
    const data = await ismartlife.getDeviceDetails();
    if (!data.success) {
      return res.status(400).json({ success: false, message: data.message || '获取失败' });
    }
    const status = (data.result?.status || []).find((s) => s.code === 'on1');
    const on = status ? status.value === '1' : null;
    console.log('[回水器 API] 状态 on1=', status?.value, 'on=', on === true);
    return res.json({
      success: true,
      on: on === true,
      on1: status?.value,
      device: data.result,
    });
  } catch (e) {
    console.error('[回水器 API] 异常', e);
    return res.status(500).json({ success: false, message: e.message });
  }
});

export default router;
