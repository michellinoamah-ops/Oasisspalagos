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
