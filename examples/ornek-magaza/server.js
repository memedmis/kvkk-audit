import express from 'express';
import * as Sentry from '@sentry/node';
import Mixpanel from 'mixpanel';
import pg from 'pg';

Sentry.init({ dsn: process.env.SENTRY_DSN });
const mixpanel = Mixpanel.init(process.env.MIXPANEL_TOKEN);
const db = new pg.Pool();
const app = express();
app.use(express.json());

app.post('/api/kayit', async (req, res) => {
  const { ad_soyad, email, telefon, tckn } = req.body;
  console.log('Yeni üye:', email, telefon, tckn);
  await db.query('INSERT INTO uyeler (ad_soyad, email, telefon, tckn) VALUES ($1,$2,$3,$4)', [ad_soyad, email, telefon, tckn]);
  mixpanel.track('kayit', { email });
  res.cookie('oturum', 'abc', { httpOnly: true });
  res.json({ ok: true });
});

app.listen(3000);
