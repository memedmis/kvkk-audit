import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { tara, mdRapor, KURALLAR } from '../plugins/kvkk-denetim/skills/kvkk-denetim/scripts/tara.mjs';

const TARA = 'plugins/kvkk-denetim/skills/kvkk-denetim/scripts/tara.mjs';
const kodlar = (s) => [...new Set(s.bulgular.map((b) => b.kod))].sort();

test('örnek mağaza: 15 kontrolün hepsi yakalanır', () => {
  assert.deepEqual(kodlar(tara('examples/ornek-magaza')), Object.keys(KURALLAR).sort());
});

test('örnek mağaza: bulgular doğru dosya ve satırı gösterir', () => {
  const b = tara('examples/ornek-magaza').bulgular;
  const yer = (kod) => b.filter((x) => x.kod === kod).map((x) => `${x.dosya}:${x.satir}`);
  assert.deepEqual(yer('K02'), ['public/index.html:19']);
  assert.deepEqual(yer('K03'), ['public/kayit.html:12']);
  assert.deepEqual(yer('K05'), ['server.js:14']);
  assert.deepEqual(yer('K06'), ['db/schema.sql:6']);
  assert.deepEqual(yer('K07'), ['db/schema.sql:7']);
  assert.deepEqual(yer('K08'), ['package.json:6', 'package.json:7']);
  assert.deepEqual(yer('K13'), ['public/index.html:17']);
  assert.deepEqual(yer('K15'), ['public/kayit.html:19']);
});

test('düzeltilmiş mağaza: hiç bulgu yok', () => {
  assert.deepEqual(tara('examples/ornek-magaza-duzeltilmis').bulgular, []);
});

test('rıza mekanizması varsa izleme kodu K01 sayılmaz', () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'kvkk-'));
  fs.writeFileSync(path.join(d, 'a.html'), '<script src="https://www.googletagmanager.com/gtag/js"></script>');
  assert.ok(kodlar(tara(d)).includes('K01'));
  fs.writeFileSync(path.join(d, 'onay.js'), "gtag('consent','default',{analytics_storage:'denied'})");
  assert.ok(!kodlar(tara(d)).includes('K01'));
});

test('boş rıza kutusu ve maskelenmiş/şifreli TCKN işaretlenmez', () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'kvkk-'));
  fs.writeFileSync(path.join(d, 'f.html'), '<label><input type="checkbox" name="kampanya"> Kampanya bülteni</label>');
  fs.writeFileSync(path.join(d, 's.sql'), 'tckn_encrypted BYTEA, -- encrypt edilmiş\nkullanici_adi TEXT');
  const k = kodlar(tara(d));
  assert.ok(!k.includes('K02') && !k.includes('K06'), k.join(','));
});

test('node_modules ve gizli klasörler taranmaz', () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'kvkk-'));
  fs.mkdirSync(path.join(d, 'node_modules/x'), { recursive: true });
  fs.writeFileSync(path.join(d, 'node_modules/x/i.js'), "console.log(user.email)");
  assert.deepEqual(tara(d).bulgular, []);
});

test('CLI: yüksek bulguda çıkış kodu 2, temizde 0; --md rapor yazar', () => {
  const md = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'kvkk-')), 'r.md');
  const r = spawnSync(process.execPath, [TARA, 'examples/ornek-magaza', `--md=${md}`], { encoding: 'utf8' });
  assert.equal(r.status, 2);
  assert.match(r.stdout, /15 kontrol maddesinde 21 bulgu: 11 yüksek, 10 orta/);
  const rapor = fs.readFileSync(md, 'utf8');
  assert.match(rapor, /hukuki danışmanlık değildir/);
  assert.match(rapor, /## K01 · YÜKSEK/);
  assert.equal(spawnSync(process.execPath, [TARA, 'examples/ornek-magaza-duzeltilmis']).status, 0);
  const j = JSON.parse(execFileSync(process.execPath, [TARA, 'examples/ornek-magaza-duzeltilmis', '--json'], { encoding: 'utf8' }));
  assert.equal(j.bulgular.length, 0);
  assert.ok(mdRapor(tara('examples/ornek-magaza-duzeltilmis')).includes('bulunmadı'));
});

test('K08: aydınlatma metninde yurt dışı aktarımı belgelenen hizmet işaretlenmez', () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'kvkk-'));
  fs.writeFileSync(path.join(d, 'package.json'), JSON.stringify({ dependencies: { '@sentry/node': '1', mixpanel: '1' } }));
  fs.writeFileSync(path.join(d, 'aydinlatma.html'), '<h1>Aydınlatma</h1> Sentry (ABD) yurt dışı aktarım, standart sözleşme.');
  const b = tara(d).bulgular.filter((x) => x.kod === 'K08');
  assert.equal(b.length, 1);
  assert.match(b[0].kanit, /mixpanel/);
});

test('--kisa: her bulgu tek satır', () => {
  const r = spawnSync(process.execPath, [TARA, 'examples/ornek-magaza', '--kisa'], { encoding: 'utf8' }).stdout;
  assert.equal(r.split('\n').filter((l) => /^(YÜKSEK|ORTA)/.test(l)).length, 15);
});
