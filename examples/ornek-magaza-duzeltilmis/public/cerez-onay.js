// Çerez onayı: Consent Mode varsayılanı "reddedildi"; izleme kodları yalnız kabulden sonra eklenir.
window.dataLayer = window.dataLayer || [];
function gtag() { dataLayer.push(arguments); }
gtag('consent', 'default', { analytics_storage: 'denied', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' });

function kabulEt(secimler) {
  if (secimler.analitik) {
    gtag('consent', 'update', { analytics_storage: 'granted' });
    const s = document.createElement('script');
    s.src = 'https://www.googletagmanager.com/gtag/js?id=G-XXXXXXX';
    document.head.append(s);
  }
  localStorage.setItem('cerez-secimi', JSON.stringify(secimler));
}

const kayitli = localStorage.getItem('cerez-secimi');
if (kayitli) kabulEt(JSON.parse(kayitli));
else document.body.insertAdjacentHTML('beforeend', `
  <div id="cerez-bandi">
    Sitemizde zorunlu çerezler ve izninizle analitik çerezler kullanılır. <a href="/cerez-politikasi.html">Ayrıntılar</a>
    <button id="reddet">Reddet</button> <button id="kabul">Kabul et</button>
  </div>`);
document.addEventListener('click', (e) => {
  if (e.target.id === 'kabul') kabulEt({ analitik: true });
  if (e.target.id === 'reddet') kabulEt({ analitik: false });
  if (['kabul', 'reddet'].includes(e.target.id)) document.getElementById('cerez-bandi').remove();
});
