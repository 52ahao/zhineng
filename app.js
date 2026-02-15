import express from 'express';
import devicesRouter from './routes/devices.js';
import recirculatorRouter from './routes/recirculator.js';

const app = express();
app.use(express.json());

app.use('/api/devices', devicesRouter);
app.use('/api/recirculator', recirculatorRouter);

app.get('/health', (_req, res) => {
  res.json({ ok: true });
});

export default app;
