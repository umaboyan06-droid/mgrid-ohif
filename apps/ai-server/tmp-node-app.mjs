import express from 'express';
const app = express();
app.get('/health', (_req, res) => res.json({ ok: true }));
app.listen(7001, '0.0.0.0', () => console.log('listen 7001'));
