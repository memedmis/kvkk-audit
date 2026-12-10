import express from 'express';
import * as Sentry from '@sentry/node';
import pg from 'pg';

Sentry.init({ dsn: process.env.SENTRY_DSN, sendDefaultPii: false });
const db = new pg.Pool();
const app = express();
app.use(express.json());

app.post('/api/kayit', async (req, res) => {
  const { ad_soyad, email, telefon } = req.body;
  const { rows } = await db.query('INSERT INTO uyeler (ad_soyad, email, telefon) VALUES ($1,$2,$3) RETURNING id', [ad_soyad, email, telefon]);
  console.log('Yeni üye, id:', rows[0].id);
  res.cookie('oturum', 'abc', { httpOnly: true, secure: true, sameSite: 'lax' });
  res.json({ ok: true });
});

// KVKK m.7 ve m.11: kullanıcı hesabını ve verilerini silebilir.
app.delete('/api/hesabim', async (req, res) => {
  await db.query('DELETE FROM uyeler WHERE id = $1', [req.user.id]);
  res.clearCookie('oturum');
  res.json({ silindi: true });
});

app.listen(3000);
