// Use root-relative page links on the published site. Keep the physical
// filenames for local previews in VS Code and for files opened directly.
const siteHost = window.location.hostname;
const publishedSite = ['theoaisspalagos.com.ng', 'www.theoaisspalagos.com.ng',
  'theoasisplacelagos.web.app', 'theoasisplacelagos.firebaseapp.com'].includes(siteHost)
  || siteHost.endsWith('.vercel.app');

if (publishedSite) {
  const pages = new Set(['index', 'book', 'treatments', 'experience', 'visit',
    'journal', 'journal-for-two', 'journal-prepare', 'journal-pressure', 'admin']);
  for (const link of document.querySelectorAll('a[href]')) {
    const href = link.getAttribute('href');
    const match = href.match(/^(?:\.\/|\/)?([a-z-]+)\.html([?#].*)?$/);
    if (!match || !pages.has(match[1])) continue;
    const route = match[1] === 'index' ? '/' : '/' + match[1];
    link.setAttribute('href', route + (match[2] || ''));
  }
}

const menuButton = document.querySelector('.mobile-toggle');
const menu = document.querySelector('.nav-links');

function setMenu(open) {
  menu.classList.toggle('open', open);
  menuButton.setAttribute('aria-expanded', String(open));
  menuButton.textContent = open ? 'Close' : 'Menu';
}

menuButton.addEventListener('click', () => {
  setMenu(menuButton.getAttribute('aria-expanded') !== 'true');
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && menu.classList.contains('open')) {
    setMenu(false);
    menuButton.focus();
  }
});

const pageHero = document.querySelector('.hero, .intro, .os-intro');
if (pageHero) {
  const marks = document.createElement('div');
  marks.className = 'botanical-marks';
  marks.setAttribute('aria-hidden', 'true');

  for (const botanical of ['🍃', '🌿', '🍃', '🌿']) {
    const leaf = document.createElement('span');
    leaf.className = 'leaf-deco';
    leaf.textContent = botanical;
    marks.append(leaf);
  }
  pageHero.append(marks);
}
// Oasis Spa contact tracking. Append once at the end of navigation.js.
;(() => {
  if (window.oasisContactTracking) return;
  window.oasisContactTracking = true;

  function track(event) {
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({ event });
  }

  if (document.querySelector('#booking-form')) {
    track('booking_page_view');
  }

  // Wait for the booking form to validate before counting a WhatsApp click.
  document.addEventListener('click', (click) => {
    if (click.defaultPrevented) return;
    const link = click.target.closest('a[href]');
    if (!link) return;

    if (link.protocol === 'tel:') {
      track('phone_click');
      return;
    }

    // Send only the event name. The WhatsApp URL can contain private details.
    const hosts = ['wa.me', 'api.whatsapp.com', 'web.whatsapp.com'];
    if (link.protocol === 'whatsapp:' || hosts.includes(link.hostname)) {
      track('whatsapp_click');
    }
  });
})();









