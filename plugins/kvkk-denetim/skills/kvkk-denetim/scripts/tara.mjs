#!/usr/bin/env node
// KVKK ön denetim tarayıcısı: kaynak kodda kişisel veri risklerini işaretler. Bağımlılık yok.
//   node tara.mjs <proje klasörü> [--kisa] [--json] [--md=KVKK-RAPOR.md]
// Bu bir ön tarama aracıdır, hukuki danışmanlık değildir. Bulgular insan tarafından değerlendirilmelidir.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const UZANTILAR = new Set(['.html', '.htm', '.js', '.mjs', '.cjs', '.jsx', '.ts', '.tsx', '.vue', '.svelte', '.php', '.py', '.rb', '.sql', '.prisma', '.astro']);
const ATLA = new Set(['node_modules', '.git', 'dist', 'build', '.next', '.nuxt', 'out', 'coverage', 'vendor', '.venv', '__pycache__']);
const SEVIYE = { yuksek: 'YÜKSEK', orta: 'ORTA', bilgi: 'BİLGİ' };

export const KURALLAR = {
  K01: { seviye: 'yuksek', baslik: 'Analitik/reklam izleme kodu rıza alınmadan yükleniyor',
    dayanak: 'KVKK m.5/1 (açık rıza); KVKK Çerez Uygulamaları Hakkında Rehber',
    oneri: 'Zorunlu olmayan çerez ve izleme kodlarını kullanıcı "Kabul et" demeden yükleme; amaç bazlı seçim ve eşit görünürlükte "Reddet" sun.' },
  K02: { seviye: 'yuksek', baslik: 'Rıza / ileti onay kutusu önceden işaretli',
    dayanak: 'KVKK m.3 (açık rıza: özgür iradeyle açıklanan rıza); Çerez Rehberi',
    oneri: 'Rıza kutuları varsayılan olarak boş olmalı; kullanıcı kendisi işaretlemeli.' },
  K03: { seviye: 'yuksek', baslik: 'Açık rıza, sözleşme/kullanım koşullarıyla tek onaya bağlanmış',
    dayanak: 'KVKK m.3, m.5; Kurul kararları (açık rıza hizmet şartına bağlanamaz)',
    oneri: 'Sözleşme onayı, aydınlatma metninin okunduğu beyanı ve açık rıza ayrı ayrı alınmalı; rıza vermeyen de hizmeti kullanabilmeli.' },
  K04: { seviye: 'yuksek', baslik: 'Kişisel veri toplayan form, aydınlatma metnine bağlantı vermiyor',
    dayanak: 'KVKK m.10 (aydınlatma yükümlülüğü); Aydınlatma Yükümlülüğü Tebliği',
    oneri: 'Formun yanında veri toplanırken aydınlatma metnine bağlantı göster: kim, hangi amaçla, kime aktarılır, hukuki sebep, m.11 hakları.' },
  K05: { seviye: 'orta', baslik: 'Kişisel veri loglara yazılıyor',
    dayanak: 'KVKK m.4 (ölçülülük), m.12 (veri güvenliği)',
    oneri: 'Loglara e-posta, telefon, TCKN, şifre, kart bilgisi yazma; gerekiyorsa maskele (a***@x.com) ya da kullanıcı kimliği (id) yaz.' },
  K06: { seviye: 'orta', baslik: 'TC kimlik numarası düz metin olarak saklanıyor olabilir',
    dayanak: 'KVKK m.4 (ölçülülük), m.12 (teknik tedbirler)',
    oneri: 'TCKN gerçekten gerekli mi bak; gerekiyorsa şifreleyerek sakla, ekranda maskele, erişimi sınırla.' },
  K07: { seviye: 'yuksek', baslik: 'Özel nitelikli kişisel veri işleniyor',
    dayanak: 'KVKK m.6 (özel nitelikli veriler); Kurul 2018/10 sayılı yeterli önlemler kararı',
    oneri: 'Sağlık, din, biyometrik, ceza mahkûmiyeti gibi veriler yalnız m.6 şartlarıyla işlenir; ek güvenlik önlemleri ve ayrı aydınlatma gerekir.' },
  K08: { seviye: 'orta', baslik: 'Yurt dışına kişisel veri aktarımı olabilir (yabancı hizmet)',
    dayanak: 'KVKK m.9 (7499 sayılı Kanunla değişik); standart sözleşmeler 5 iş günü içinde Kuruma bildirilir',
    oneri: 'Bu hizmete hangi kişisel verinin gittiğini, sunucu konumunu ve aktarım dayanağını (yeterlilik kararı, standart sözleşme vb.) belgele; aydınlatma metninde belirt.' },
  K09: { seviye: 'orta', baslik: 'Hesap silme / verilerin silinmesi yolu bulunamadı',
    dayanak: 'KVKK m.7 (silme, yok etme), m.11 (ilgili kişinin hakları); Silme, Yok Etme veya Anonim Hale Getirme Yönetmeliği',
    oneri: 'Kullanıcının hesabını ve verilerini silebileceği bir yol ve saklama sürelerini gösteren bir imha politikası oluştur.' },
  K10: { seviye: 'orta', baslik: 'İlgili kişi başvuru kanalı bulunamadı',
    dayanak: 'KVKK m.11, m.13 (başvuru en geç 30 gün içinde ücretsiz sonuçlandırılır)',
    oneri: 'Aydınlatma metninde ve sitede başvuru yollarını (e-posta, KEP, posta adresi) yaz; başvuruları 30 gün içinde yanıtla.' },
  K11: { seviye: 'orta', baslik: 'Ticari elektronik ileti (bülten/kampanya) izni, İYS izi yok',
    dayanak: '6563 sayılı Kanun ve Ticari İletişim Yönetmeliği (İleti Yönetim Sistemi); KVKK m.5',
    oneri: 'Bülten/kampanya izni ayrı ve boş kutuyla alınmalı, İYS\'ye kaydedilmeli, her iletide ret yolu olmalı.' },
  K12: { seviye: 'orta', baslik: 'Çerez kullanılıyor ama çerez politikası bulunamadı',
    dayanak: 'KVKK m.10; Çerez Uygulamaları Hakkında Rehber',
    oneri: 'Hangi çerezin ne amaçla, ne kadar süre tutulduğunu ve kime aktarıldığını anlatan bir çerez politikası yayımla.' },
  K13: { seviye: 'yuksek', baslik: 'Veri şifrelenmemiş HTTP bağlantısıyla gönderiliyor',
    dayanak: 'KVKK m.12 (veri güvenliği için teknik tedbirler)',
    oneri: 'Tüm form ve API isteklerini HTTPS üzerinden yap.' },
  K14: { seviye: 'orta', baslik: 'Kişisel veri URL parametresinde taşınıyor',
    dayanak: 'KVKK m.12 (URL\'ler sunucu loglarına, tarayıcı geçmişine ve Referer başlığına düşer)',
    oneri: 'Kişisel veriyi sorgu parametresi yerine POST gövdesinde gönder.' },
  K15: { seviye: 'orta', baslik: 'Kişisel veri tarayıcı depolamasına (localStorage) yazılıyor',
    dayanak: 'KVKK m.12 (XSS ile okunabilir, cihazda süresiz kalır)',
    oneri: 'TCKN, e-posta, telefon gibi verileri localStorage/sessionStorage\'da tutma; gerekiyorsa sunucuda tut.' },
};

const IZLEME = /googletagmanager\.com|google-analytics\.com|\bgtag\(|\bfbq\(|connect\.facebook\.net|static\.hotjar\.com|clarity\.ms|mc\.yandex\.ru|analytics\.tiktok\.com|snap\.licdn\.com/i;
const RIZA_MEKANIZMASI = /gtag\(\s*['"]consent['"]|cookieconsent|cookiebot|onetrust|klaro|cerez[-_]?onay|çerez[-_ ]?onay|cookie[-_]?consent|consentGiven|rizaVerildi|izinVerildi/i;
const KISISEL_INPUT = /<input[^>]*\b(type=["'](email|tel)["']|name=["'][^"']*(e-?mail|eposta|telefon|phone|tckn|tc_?no|kimlik|ad_?soyad|full_?name|adres|address)[^"']*["'])/i;
const AYDINLATMA = /aydınlatma|aydinlatma|kvkk|gizlilik|privacy/i;
const LOG_PII = /(console\.\w+|logger\.\w+|logging\.\w+|\bprint)\s*\(.*\b(e-?mail|eposta|tckn|tc_?no|tcKimlik|telefon|phone|password|sifre|şifre|iban|card_?number|kart_?no)\b/i;
const TCKN_ALAN = /\b(tckn|tc_?kimlik(_?no)?|tc_?no|kimlik_?no|national_?id)\b/i;
const OZEL_NITELIKLI = /\b(saglik|sağlık|health(_?data|_?status)?|hastalik|hastalık|diagnosis|teshis|teşhis|kan_?grubu|blood_?type|dini?_?(inanc|bilgi)|religion|mezhep|biyometrik|biometric|parmak_?izi|fingerprint|sabika|sabıka|criminal_?record|engellilik|disability|sendika|irk|ırk|ethnicity|cinsel_?yonelim|sexual_?orientation)\b/i;
const YABANCI_PAKET = /^(@sentry\/|mixpanel|@segment\/|analytics-node|amplitude|@amplitude\/|firebase|@firebase\/|intercom|@intercom\/|hotjar|@hotjar\/|posthog|@vercel\/analytics|openai|@anthropic-ai\/|cloudinary|@mailchimp\/|@sendgrid\/|twilio|algoliasearch|@datadog\/|logrocket|@bugsnag\/|onesignal)/i;
const KAYIT = /\b(kayit|kayıt|register|signup|sign-up|signUp|createUser|uye[-_]?ol|üye ol)\b/i;
const HESAP_SIL = /hesab(ı|i)m?[-_ ]?(ı[-_ ]?)?sil|hesapSil|delete[-_]?account|deleteAccount|deleteUser|account\/delete|remove[-_]?account|veri(lerimi)?[-_ ]?sil/i;
const BASVURU = /kvkk@|basvuru|başvuru|ilgili kişi|ilgili kisi|veri sahibi|data subject/i;
const BULTEN = /bülten|bulten|newsletter|kampanya|e-?bülten|ticari ileti/i;
const IYS = /\biys\b|İYS|ileti yönetim|ticari elektronik ileti/i;
const CEREZ_KULLANIMI = /document\.cookie\s*=|res\.cookie\(|setCookie|cookies\(\)\.set|Set-Cookie/i;
const CEREZ_POLITIKASI = /çerez politikası|cerez politikasi|cookie policy|cerez-politikasi|cookie-policy/i;
const HTTP_GONDERIM = /(action\s*=\s*|fetch\(\s*|axios\.\w+\(\s*|\.open\(\s*["'](GET|POST)["']\s*,\s*)["'`]http:\/\/(?!localhost|127\.0\.0\.1|0\.0\.0\.0)/i;
const URL_PII = /[?&](email|e-?posta|tc|tckn|telefon|phone|tel|kimlik)=/i;
const STORAGE_PII = /(localStorage|sessionStorage)\.setItem\(\s*["'`][^"'`]*(tc|tckn|email|eposta|telefon|phone|kimlik|adres|address)/i;
const RIZA_KUTUSU = /rıza|riza|onay|kampanya|bülten|bulten|ileti|consent|marketing|newsletter|çerez|cerez/i;
const ISARETLI = /type=["']checkbox["'][^>]*\b(checked|defaultChecked)\b|\b(checked|defaultChecked)\b[^>]*type=["']checkbox["']/i;
const SOZLESME = /kullanım koşul|kullanim kosul|üyelik sözleşme|uyelik sozlesme|mesafeli satış|mesafeli satis|terms of (use|service)/i;
const ACIK_RIZA = /açık rıza|acik riza|rıza veriyorum|riza veriyorum|rıza gösteriyorum/i;

function dosyalar(kok) {
  const out = [];
  const gez = (d) => {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      if (e.isDirectory()) { if (!ATLA.has(e.name) && !e.name.startsWith('.')) gez(path.join(d, e.name)); }
      else if (UZANTILAR.has(path.extname(e.name).toLowerCase()) || e.name === 'package.json') out.push(path.join(d, e.name));
    }
  };
  gez(kok);
  return out.sort();
}

export function tara(kok) {
  const bulgular = [];
  const ekle = (kod, dosya, satir, kanit) =>
    bulgular.push({ kod, ...KURALLAR[kod], dosya: dosya && path.relative(kok, dosya).replace(/\\/g, '/'), satir, kanit: kanit?.trim().slice(0, 140) });

  const liste = dosyalar(kok);
  const icerik = new Map(liste.map((f) => [f, fs.readFileSync(f, 'utf8')]));
  const hepsi = [...icerik.values()].join('\n');
  const yollar = liste.join('\n');
  const rizaVar = RIZA_MEKANIZMASI.test(hepsi);
  let izlemeVar = false, kisiselVeriVar = false, kayitVar = false, bultenVar = false;

  for (const [f, metin] of icerik) {
    const satirlar = metin.split(/\r?\n/);
    const ext = path.extname(f).toLowerCase();

    if (path.basename(f) === 'package.json') {
      try {
        const p = JSON.parse(metin);
        for (const ad of Object.keys({ ...p.dependencies })) {
          // Aydınlatma metninde hizmet adı ve yurt dışı aktarım birlikte geçiyorsa belgelenmiş sayılır.
          const hizmet = ad.replace(/^@/, '').split(/[\/-]/)[0];
          const belgeli = [...icerik.values()].some((m) => /yurt ?dışı|yurtdışı|yurt ?disi/i.test(m) && new RegExp(hizmet, 'i').test(m) && AYDINLATMA.test(m) && m !== metin);
          if (YABANCI_PAKET.test(ad) && !belgeli) {
            const i = satirlar.findIndex((s) => s.includes(`"${ad}"`));
            ekle('K08', f, i + 1, satirlar[i]);
          }
        }
      } catch {}
      continue;
    }

    let formSatiri = 0;
    satirlar.forEach((s, i) => {
      const n = i + 1;
      if (/^\s*(--|\/\/|#|\/\*|\*|<!--)/.test(s)) return; // yorum satırı
      const cevre = satirlar.slice(Math.max(0, i - 2), i + 3).join(' ');
      if (IZLEME.test(s)) { izlemeVar = true; if (!rizaVar) ekle('K01', f, n, s); }
      if (ISARETLI.test(s) && RIZA_KUTUSU.test(cevre)) ekle('K02', f, n, s);
      if (SOZLESME.test(s) && ACIK_RIZA.test(s)) ekle('K03', f, n, s);
      if (KISISEL_INPUT.test(s)) { kisiselVeriVar = true; formSatiri ||= n; }
      if (LOG_PII.test(s)) ekle('K05', f, n, s);
      const semaSatiri = ext === '.sql' || ext === '.prisma' || /\b(VARCHAR|TEXT|CHAR|String|Column|z\.string|DataTypes|models\.\w+Field)\b/.test(s);
      if (semaSatiri && TCKN_ALAN.test(s) && !/encrypt|şifrel|sifrel|hash|mask|cipher/i.test(s)) ekle('K06', f, n, s);
      if ((semaSatiri || /name=["']/.test(s)) && OZEL_NITELIKLI.test(s)) ekle('K07', f, n, s);
      if (KAYIT.test(s)) kayitVar = true;
      if (BULTEN.test(s) && /<input|<form|checkbox|subscribe|abone/i.test(cevre)) bultenVar = true;
      if (HTTP_GONDERIM.test(s)) ekle('K13', f, n, s);
      if (URL_PII.test(s) && /["'`]/.test(s)) ekle('K14', f, n, s);
      if (STORAGE_PII.test(s)) ekle('K15', f, n, s);
    });
    if (formSatiri && !AYDINLATMA.test(metin)) ekle('K04', f, formSatiri, satirlar[formSatiri - 1]);
  }

  // Proje düzeyindeki kontroller.
  if (kayitVar && !HESAP_SIL.test(hepsi)) ekle('K09');
  if ((kisiselVeriVar || kayitVar) && !BASVURU.test(hepsi)) ekle('K10');
  if (bultenVar && !IYS.test(hepsi)) ekle('K11');
  if ((izlemeVar || CEREZ_KULLANIMI.test(hepsi)) && !CEREZ_POLITIKASI.test(hepsi) && !/cerez|cookie-polic/i.test(yollar)) ekle('K12');

  const sira = { yuksek: 0, orta: 1, bilgi: 2 };
  bulgular.sort((a, b) => sira[a.seviye] - sira[b.seviye] || a.kod.localeCompare(b.kod));
  return { kok, dosyaSayisi: liste.length, bulgular };
}

function grupla(bulgular) {
  const g = new Map();
  for (const b of bulgular) {
    if (!g.has(b.kod)) g.set(b.kod, { ...b, yerler: [] });
    if (b.dosya) g.get(b.kod).yerler.push(b);
  }
  return [...g.values()];
}

function ozet(bulgular) {
  const s = (k) => bulgular.filter((b) => b.seviye === k).length;
  const kodlar = new Set(bulgular.map((b) => b.kod)).size;
  return `${kodlar} kontrol maddesinde ${bulgular.length} bulgu: ${s('yuksek')} yüksek, ${s('orta')} orta${s('bilgi') ? `, ${s('bilgi')} bilgi` : ''}.`;
}

export function metinRapor({ kok, dosyaSayisi, bulgular }, renk = false) {
  const c = (kod, t) => (renk ? `\x1b[${kod}m${t}\x1b[0m` : t);
  const renkSeviye = { yuksek: '1;31', orta: '1;33', bilgi: '1;36' };
  const out = [c('1', `KVKK ön denetim — ${path.basename(path.resolve(kok))} (${dosyaSayisi} dosya)`), ''];
  for (const g of grupla(bulgular)) {
    out.push(`${c(renkSeviye[g.seviye], `[${SEVIYE[g.seviye]}]`)} ${c('1', `${g.kod} ${g.baslik}`)}`);
    for (const y of g.yerler.slice(0, 4)) out.push(`  ${c('36', `${y.dosya}:${y.satir}`)}  ${c('2', y.kanit ?? '')}`);
    if (g.yerler.length > 4) out.push(c('2', `  … ve ${g.yerler.length - 4} yer daha`));
    out.push(`  ${c('2', 'Dayanak:')} ${g.dayanak}`, `  ${c('2', 'Öneri:')}   ${g.oneri}`, '');
  }
  out.push(bulgular.length ? c('1', ozet(bulgular)) : c('1;32', 'Kodda otomatik yakalanan bir KVKK riski bulunmadı.'));
  out.push(c('2', 'Ön tarama aracıdır, hukuki danışmanlık değildir. Kod dışı yükümlülükler (VERBİS, envanter, sözleşmeler) için skill\'in kontrol listesine bakın.'));
  return out.join('\n');
}

export function kisaRapor({ kok, dosyaSayisi, bulgular }, renk = false) {
  const c = (kod, t) => (renk ? `\x1b[${kod}m${t}\x1b[0m` : t);
  const renkSeviye = { yuksek: '1;31', orta: '1;33', bilgi: '1;36' };
  const out = [c('1', `KVKK ön denetim — ${path.basename(path.resolve(kok))} (${dosyaSayisi} dosya)`), ''];
  for (const g of grupla(bulgular)) {
    const yer = g.yerler[0] ? `${g.yerler[0].dosya}:${g.yerler[0].satir}${g.yerler.length > 1 ? ` +${g.yerler.length - 1}` : ''}` : 'proje geneli';
    out.push(`${c(renkSeviye[g.seviye], SEVIYE[g.seviye].padEnd(6))} ${c('1', g.kod)} ${g.baslik.padEnd(64)} ${c('36', yer)}`);
  }
  if (bulgular.length) out.push('', c('1', ozet(bulgular)));
  else out.push(c('1;32', 'Kodda otomatik yakalanan bir KVKK riski bulunmadı.'));
  return out.join('\n');
}

export function mdRapor(sonuc) {
  const out = ['# KVKK ön denetim raporu', '', `Proje: \`${path.basename(path.resolve(sonuc.kok))}\` · ${sonuc.dosyaSayisi} dosya tarandı · ${new Date().toISOString().slice(0, 10)}`, '',
    '> Bu rapor otomatik bir ön taramadır ve hukuki danışmanlık değildir. Bulgular bir uzman tarafından değerlendirilmelidir.', '',
    sonuc.bulgular.length ? `**${ozet(sonuc.bulgular)}**` : '**Kodda otomatik yakalanan bir KVKK riski bulunmadı.**', ''];
  for (const g of grupla(sonuc.bulgular)) {
    out.push(`## ${g.kod} · ${SEVIYE[g.seviye]} · ${g.baslik}`, '');
    for (const y of g.yerler) out.push(`- \`${y.dosya}:${y.satir}\` — \`${(y.kanit ?? '').replace(/`/g, "'")}\``);
    if (g.yerler.length) out.push('');
    out.push(`**Dayanak:** ${g.dayanak}  `, `**Öneri:** ${g.oneri}`, '');
  }
  return out.join('\n');
}

const calisiyor = process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;
if (calisiyor) {
  const args = process.argv.slice(2);
  const kok = args.find((a) => !a.startsWith('--'));
  if (!kok || !fs.existsSync(kok)) {
    console.error('Kullanım: node tara.mjs <proje klasörü> [--json] [--md=KVKK-RAPOR.md]');
    process.exit(1);
  }
  const sonuc = tara(kok);
  const md = args.find((a) => a.startsWith('--md='))?.slice(5);
  if (md) fs.writeFileSync(md, mdRapor(sonuc));
  if (args.includes('--json')) console.log(JSON.stringify(sonuc, null, 2));
  else console.log((args.includes('--kisa') ? kisaRapor : metinRapor)(sonuc, process.stdout.isTTY || args.includes('--renk')));
  process.exitCode = sonuc.bulgular.some((b) => b.seviye === 'yuksek') ? 2 : 0;
}
