CREATE TABLE uyeler (
  id SERIAL PRIMARY KEY,
  ad_soyad TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  telefon TEXT,
  tckn VARCHAR(11),
  kan_grubu VARCHAR(3),
  olusturma TIMESTAMPTZ DEFAULT now()
);
