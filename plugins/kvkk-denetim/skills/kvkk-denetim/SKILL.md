---
name: kvkk-denetim
description: Bir web sitesi, uygulama ya da API projesini 6698 sayılı KVKK açısından denetler ve düzeltir. Çerez onayı ve izleme kodları, aydınlatma metni, açık rıza, önceden işaretli kutular, loglarda kişisel veri, TCKN ve özel nitelikli veri saklama, yurt dışına aktarım (m.9), hesap silme, ilgili kişi başvurusu, İYS/ticari ileti, VERBİS ve ihlal bildirimi. Kullanıcı "KVKK uyumu", "KVKK denetimi", "çerez onayı", "aydınlatma metni", "kişisel veri", "GDPR/KVKK kontrol et" dediğinde kullan.
---

# KVKK denetimi

Bir projeyi 6698 sayılı Kişisel Verilerin Korunması Kanunu (KVKK) açısından inceler, kodda düzeltilebilecek
sorunları düzeltir ve kod dışı yükümlülükler için bir kontrol listesi çıkarırım. Kullanıcıyla Türkçe konuşurum.

**Sınır:** Hukuki danışmanlık vermem. Raporun başına bunu yazarım. Hukuki sebep seçimi, metinlerin son hali,
VERBİS ve sözleşmeler gibi kararları bir hukukçunun onaylaması gerektiğini söylerim. Ceza tutarlarını rakamla
yazmam; her yıl yeniden değerleme oranıyla güncellenir, güncel tutar için kvkk.gov.tr'ye yönlendiririm.

## Süreç
1. **Tanı:** Proje türü (statik site, Next.js, Express, Django, Laravel, mobil arka uç…), hangi kişisel veriyi
   kimden topluyor (üye, müşteri, çalışan, ziyaretçi), hangi üçüncü taraf hizmetler var.
2. **Otomatik tarama:** `node <skill klasörü>/scripts/tara.mjs <proje> --md=KVKK-RAPOR.md`.
   Tarayıcı bulguları K01–K15 kodlarıyla, dosya:satır olarak verir. Her bulguyu bağlamında açıp doğrularım;
   yanlış pozitifi rapordan çıkarır, nedenini yazarım.
3. **Elle inceleme:** Aşağıdaki listenin tarayıcının göremediği kısımları (akışlar, metinlerin içeriği, sunucu konumu).
4. **Plan ve onay:** Kod değişikliklerini sade bir listeyle kullanıcıya sunarım. Metin yazmak (aydınlatma,
   çerez politikası) gerekiyorsa taslak olarak işaretlerim.
5. **Düzeltme:** Onaylananları uygularım, tarayıcıyı yeniden çalıştırıp bulgunun kapandığını gösteririm.
6. **Rapor:** `KVKK-RAPOR.md`: düzeltilenler, kalan riskler, kod dışı yapılacaklar, hukukçuya sorulacaklar.

## Kodda kontrol edilenler (tarayıcı kodları)
| Kod | Kontrol | Dayanak |
|---|---|---|
| K01 | Analitik/reklam kodu (GA, GTM, Meta Pixel, Hotjar, Clarity, Yandex, TikTok, LinkedIn) rızadan önce yükleniyor | m.5, Çerez Rehberi |
| K02 | Rıza, bülten ya da çerez kutusu önceden işaretli | m.3 |
| K03 | Açık rıza sözleşme/kullanım koşulları onayına gömülü | m.3, m.5 |
| K04 | Kişisel veri formu aydınlatma metnine bağlantı vermiyor | m.10 |
| K05 | E-posta, telefon, TCKN, şifre, IBAN loglara yazılıyor | m.4, m.12 |
| K06 | TCKN düz metin saklanıyor | m.4, m.12 |
| K07 | Özel nitelikli veri (sağlık, din, biyometrik, sabıka…) | m.6 |
| K08 | Yabancı hizmete veri gidiyor (Sentry, Mixpanel, Firebase, OpenAI…) | m.9 |
| K09 | Hesap/veri silme yolu yok | m.7, m.11 |
| K10 | İlgili kişi başvuru kanalı yok | m.11, m.13 |
| K11 | Bülten/kampanya izni var, İYS izi yok | 6563 s. Kanun |
| K12 | Çerez var, çerez politikası yok | m.10, Çerez Rehberi |
| K13 | Veri HTTP üzerinden gönderiliyor | m.12 |
| K14 | Kişisel veri URL parametresinde | m.12 |
| K15 | Kişisel veri localStorage/sessionStorage'da | m.12 |

## Elle kontrol listesi
**Aydınlatma ve rıza**
- Aydınlatma metni m.10'daki unsurları içeriyor mu: veri sorumlusu, amaç, kime ve hangi amaçla aktarılacağı,
  toplama yöntemi ve hukuki sebep, m.11 hakları. Aydınlatma metni açık rıza metninden ayrı mı?
- Açık rıza yalnızca gerçekten gerektiği yerde mi isteniyor? m.5/2'deki şartlardan biri (sözleşmenin ifası, hukuki
  yükümlülük, meşru menfaat…) varken rıza istemek yanıltıcıdır. Rıza belirli konuya ilişkin, bilgilendirilmiş ve özgür iradeyle mi?
- Rıza geri alınabiliyor mu, ve alması vermesi kadar kolay mı?

**Çerezler**
- Zorunlu çerezler dışında (analitik, reklam, kişiselleştirme) çerez kullanıcı kabul etmeden yazılmıyor mu?
- Kabul ve ret eşit kolaylıkta mı; amaç bazlı seçim var mı; seçim sonradan değiştirilebiliyor mu?
- Siteye girişi rızaya bağlayan "çerez duvarı" var mı (olmamalı)?

**Veri güvenliği (m.12)**
- Şifreler güçlü bir algoritmayla (bcrypt/argon2) hash'leniyor mu; HTTPS zorunlu mu; yönetim paneli korumalı mı?
- Kişisel verilere erişim yetkiye göre sınırlı ve loglanıyor mu? Yedekler şifreli mi?
- Veri ihlali müdahale planı var mı: ihlal öğrenildikten sonra en geç **72 saat** içinde Kurula bildirim
  (Kurul 2019/10), etkilenen kişilere makul en kısa sürede bildirim.
- Güvenlik denetimi için ayrıca `security-25` skill'i önerilebilir.

**Saklama ve imha (m.7)**
- Her veri türü için saklama süresi belirli mi? Süresi dolan veriler siliniyor ya da anonimleştiriliyor mu
  (zamanlanmış görev, TTL)? Kayıt tutma yükümlülüğü olanlar için kişisel veri saklama ve imha politikası var mı?

**Yurt dışına aktarım (m.9, 7499 sayılı Kanunla değişik, 1 Haziran 2024'ten beri)**
- Hangi hizmetler hangi ülkede veri işliyor (barındırma, e-posta, analitik, hata izleme, yapay zekâ API'leri)?
- Dayanak: yeterlilik kararı, uygun güvenceler (Kurulun ilan ettiği **standart sözleşme** — imzadan sonra
  **5 iş günü** içinde Kuruma bildirilir —, bağlayıcı şirket kuralları, taahhütname) ya da arızi istisnalar.

**İlgili kişi hakları (m.11, m.13)**
- Başvuru kanalı yayımlanmış mı? Başvurular en geç **30 gün** içinde yanıtlanıyor mu?
- Kullanıcı verisini görebiliyor, düzeltebiliyor, silebiliyor mu?

**Ticari elektronik ileti**
- Bülten/SMS/kampanya izni ayrı, boş kutuyla alınıyor ve İleti Yönetim Sistemi'ne (İYS) kaydediliyor mu?
- Her iletide kolay ret yolu var mı?

**Kurumsal yükümlülükler (kod dışı)**
- **VERBİS:** Kayıt yükümlülüğünü kullanıcıya hatırlatırım. İstisna eşikleri Kurulun 2025/1572 sayılı
  kararıyla değişti (çalışan sayısı ve yıllık mali bilanço toplamı birlikte); güncel eşiği kvkk.gov.tr'den kontrol ettiririm.
- Kişisel veri işleme envanteri, veri işleyenlerle sözleşmeler, çalışan gizlilik taahhütleri, eğitim.

## Düzeltme kalıpları
- **Çerez onayı:** İzleme kodlarını rıza sonrasına taşı. Google için Consent Mode varsayılanı
  `gtag('consent','default',{analytics_storage:'denied',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'})`,
  kabulde `gtag('consent','update',…)`. Diğer kodları (Pixel, Hotjar) yalnız kabulden sonra DOM'a ekle.
- **Form:** Formun altına "Kişisel verileriniz [Aydınlatma Metni] kapsamında işlenir." bağlantısı; rıza gerekiyorsa
  ayrı, boş bir kutu ve rızaya bağlı olmayan bir gönder düğmesi.
- **Log:** `maskele(email)` yardımcı fonksiyonu; kullanıcıyı `userId` ile logla.
- **TCKN:** Gerekli değilse toplamayı bırak. Gerekliyse uygulama düzeyinde şifrele (AES-GCM, anahtar ortam değişkeninde),
  aramalar için ayrı bir HMAC sütunu tut, ekranda `***** ***12` gibi maskele.
- **Hesap silme:** Kimliği doğrulanmış bir silme ucu; ilişkili veriler silinir ya da anonimleşir; yasal saklama
  zorunluluğu olanlar (ör. fatura) ayrılıp süre sonunda silinir.

## Rapor biçimi
`KVKK-RAPOR.md`: başta "hukuki danışmanlık değildir" notu; özet (bulgu sayısı, düzeltilen, kalan);
her bulgu için kod, dosya:satır, dayanak, yapılan/önerilen; kod dışı yapılacaklar; hukukçuya sorulacak sorular.
