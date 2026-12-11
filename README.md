# 🛡️ kvkk-audit

**Web projeni 6698 sayılı KVKK açısından yapay zekâ ajanıyla tara ve düzelt.**

`kvkk-denetim`, Claude Code (ve diğer kodlama ajanları) için Türkçe bir skill ile bağımlılıksız bir
tarayıcıdır. Çerez onayı, aydınlatma metni, açık rıza, loglarda kişisel veri, TCKN saklama, yurt dışına
aktarım, hesap silme, İYS gibi 15 konuyu kodda bulur; ajan bulguları senin onayınla düzeltir ve
kod dışı yükümlülükler (VERBİS, envanter, sözleşmeler) için kontrol listesi çıkarır.

![kvkk-denetim demo: örnek mağazada 21 bulgu, düzeltilmiş halinde sıfır](assets/demo.gif)

<sub>GIF'teki çıktılar repodaki tarayıcının gerçek çıktısıdır: [`examples/ornek-magaza`](examples/ornek-magaza)
(kasıtlı hatalı) ve [`examples/ornek-magaza-duzeltilmis`](examples/ornek-magaza-duzeltilmis) (düzeltmeler uygulanmış).
Yeniden üretmek için: `uv run --with pillow python demo/terminal-gif.py demo/senaryo.json assets/demo.gif`</sub>

> ⚠️ **Hukuki danışmanlık değildir.** Bu araç kodda yaygın riskleri işaretleyen bir ön taramadır.
> Hukuki sebep seçimi, metinlerin son hali, VERBİS ve sözleşmeler için bir hukukçuya danışın.

[English](#english)

## Neleri kontrol eder?

| Kod | Kontrol | Dayanak |
|---|---|---|
| K01 | Analitik/reklam kodu (GA, GTM, Meta Pixel, Hotjar, Clarity, Yandex, TikTok, LinkedIn) rıza alınmadan yükleniyor | m.5, Çerez Rehberi |
| K02 | Rıza, bülten ya da çerez kutusu önceden işaretli | m.3 |
| K03 | Açık rıza üyelik sözleşmesi/kullanım koşulları onayına gömülü | m.3, m.5 |
| K04 | Kişisel veri toplayan form aydınlatma metnine bağlantı vermiyor | m.10 |
| K05 | E-posta, telefon, TCKN, şifre, IBAN loglara yazılıyor | m.4, m.12 |
| K06 | TC kimlik numarası düz metin saklanıyor | m.4, m.12 |
| K07 | Özel nitelikli veri (sağlık, din, biyometrik, sabıka…) | m.6 |
| K08 | Yabancı hizmete veri gidiyor (Sentry, Mixpanel, Firebase, OpenAI…) ve aydınlatmada belgelenmemiş | m.9 |
| K09 | Hesap / veri silme yolu yok | m.7, m.11 |
| K10 | İlgili kişi başvuru kanalı yok | m.11, m.13 |
| K11 | Bülten/kampanya izni var, İYS izi yok | 6563 s. Kanun |
| K12 | Çerez var, çerez politikası yok | m.10, Çerez Rehberi |
| K13 | Veri HTTP üzerinden gönderiliyor | m.12 |
| K14 | Kişisel veri URL parametresinde | m.12 |
| K15 | Kişisel veri localStorage/sessionStorage'da | m.12 |

Skill ayrıca tarayıcının göremediklerini elle inceler: aydınlatma metninin içeriği, rızanın geri alınabilmesi,
çerez duvarı, saklama süreleri, 72 saatlik ihlal bildirimi planı (Kurul 2019/10), yurt dışı aktarımda standart
sözleşme ve 5 iş günü bildirim (m.9, 7499 sayılı Kanunla değişik), 30 günlük başvuru süresi, VERBİS
(2025/1572 sayılı kararla değişen eşikler).

## Kurulum

### Claude Code

```
/plugin marketplace add zeusgromx/kvkk-audit
/plugin install kvkk-denetim@kvkk-denetim
```

> **Not:** `@` işaretinden sonraki ad repo adı (`kvkk-audit`) değil, eklenti kataloğunun adıdır (`kvkk-denetim`). Bu ad `.claude-plugin/marketplace.json` dosyasındaki `name` alanından gelir. Kurulu katalogları `/plugin marketplace list` ile görebilirsin ([#1](https://github.com/zeusgromx/kvkk-audit/issues/1)).

Sonra projende: **"Bu projeyi KVKK açısından denetle"**.

### Diğer ajanlar (Codex, Cursor, Gemini CLI…)

[`SKILL.md`](plugins/kvkk-denetim/skills/kvkk-denetim/SKILL.md) dosyasını ajanının skill/kurallar klasörüne koy.

### Yalnız tarayıcı (ajansız, CI'da)

Node.js 20+ yeterli, bağımlılık yok:

```bash
git clone https://github.com/zeusgromx/kvkk-audit
node kvkk-audit/plugins/kvkk-denetim/skills/kvkk-denetim/scripts/tara.mjs ./projem
```

| Seçenek | |
|---|---|
| `--kisa` | Her bulgu tek satır |
| `--md=KVKK-RAPOR.md` | Markdown rapor yaz |
| `--json` | Makinece okunur çıktı |

Yüksek seviyeli bulgu varsa çıkış kodu `2` olur; CI'da adım olarak kullanılabilir.

## Nasıl çalışır?

1. **Tanı:** Proje türü, hangi kişisel veri kimden toplanıyor, hangi üçüncü taraf hizmetler var.
2. **Tarama:** `tara.mjs` bulguları dosya:satır olarak verir; ajan her birini bağlamında doğrular, yanlış pozitifi ayıklar.
3. **Elle inceleme:** Akışlar, metinlerin içeriği, sunucu konumları.
4. **Plan ve onay:** Değişiklikleri sade bir listeyle sunar; metin taslaklarını "taslak" olarak işaretler.
5. **Düzeltme ve yeniden tarama:** Bulgunun kapandığını gösterir.
6. **Rapor:** `KVKK-RAPOR.md`: düzeltilenler, kalanlar, kod dışı yapılacaklar, hukukçuya sorulacaklar.

## Sınırlar

- Sezgisel (regex tabanlı) bir tarayıcıdır: yanlış pozitif ve gözden kaçan olabilir. Temiz bir sonuç
  "KVKK'ya uyumlu" demek değildir; yalnız kodda yaygın hataların bulunmadığı anlamına gelir.
- Ceza tutarları her yıl yeniden değerleme oranıyla güncellendiği için rakam verilmez; güncel tutar için kvkk.gov.tr.
- Güvenlik açıkları için kardeş proje: [security-25](https://github.com/zeusgromx/security-25).

## Katkı

Yanlış pozitif/gözden kaçan örnekleri, yeni kontrol önerilerini ve mevzuat güncellemelerini
[issue](https://github.com/zeusgromx/kvkk-audit/issues) olarak aç. Değişiklikten sonra `npm test`.

## Lisans

[MIT](LICENSE). İşine yaradıysa bir ⭐ başka geliştiricilerin de bulmasına yardım eder.

---

## English

**kvkk-denetim** is a Claude Code skill plus a zero-dependency scanner that audits web projects against
Turkey's personal data protection law (KVKK, Law No. 6698 — Turkey's GDPR counterpart). It flags 15 code-level
issues (tracking before consent, pre-ticked boxes, consent bundled with terms, missing privacy notice links,
PII in logs, plaintext national ID numbers, special-category data, cross-border transfers, missing account
deletion, missing data subject request channel, commercial messaging without İYS, missing cookie policy,
plain HTTP, PII in URLs and in localStorage), lets the agent fix them with your approval, and produces a
Turkish report. Not legal advice.
