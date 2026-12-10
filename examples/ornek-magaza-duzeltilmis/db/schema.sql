-- TCKN ve kan grubu toplanmıyor: hizmet için gerekli değil (KVKK m.4, ölçülülük).
CREATE TABLE uyeler (
  id SERIAL PRIMARY KEY,
  ad_soyad TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  telefon TEXT,
  olusturma TIMESTAMPTZ DEFAULT now()
);
