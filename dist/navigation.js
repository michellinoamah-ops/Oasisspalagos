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




