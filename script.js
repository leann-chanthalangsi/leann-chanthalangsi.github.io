// ---------- Barre de navigation : ombre au défilement + bouton actif ----------
const nav = document.querySelector('.nav');
// seuls les boutons qui pointent vers une section de la page courante changent d'état au défilement
const links = document.querySelectorAll('.nav__links a[data-section]');

window.addEventListener('scroll', () => {
  nav.classList.toggle('is-scrolled', window.scrollY > 10);
}, { passive: true });

// bouton actif = section qui occupe le milieu de l'écran (calcul au défilement, fiable sur tous les navigateurs)
const navSections = [...links].map((a) => document.getElementById(a.dataset.section)).filter(Boolean);
function updateActive() {
  const mid = window.innerHeight * 0.45;
  let current = null;
  navSections.forEach((sec) => {
    const r = sec.getBoundingClientRect();
    if (r.top <= mid && r.bottom > mid) current = sec.id;
  });
  links.forEach((a) => a.classList.toggle('is-active', a.dataset.section === current));
}
window.addEventListener('scroll', updateActive, { passive: true });
window.addEventListener('resize', updateActive);
window.addEventListener('load', updateActive);
updateActive();

// ---------- Filtres des productions ----------
const filters = document.querySelectorAll('.filter');
const cards = document.querySelectorAll('.card:not(a)'); // cartes cliquables (il n'y en a plus sur l'accueil)

filters.forEach((btn) => {
  btn.addEventListener('click', () => {
    filters.forEach((b) => b.classList.toggle('is-active', b === btn));
    const f = btn.dataset.filter;
    document.querySelectorAll('.project[data-cat]').forEach((c) => c.classList.toggle('is-hidden', f !== 'all' && c.dataset.cat !== f));
  });
});

// ---------- Fenêtre d'agrandissement d'un projet ----------
// (n'existe que sur la page d'accueil)
const box = document.querySelector('.lightbox') || document.createElement('dialog');
const media = box.querySelector('.lightbox__media') || document.createElement('div');
const info = box.querySelector('.lightbox__info') || document.createElement('div');

function openCard(card) {
  media.innerHTML = '';
  const video = (card.dataset.video || '').trim();
  if (video) {
    if (/\.(mp4|webm|mov)$/i.test(video)) {
      const v = document.createElement('video');
      v.src = video; v.controls = true; v.playsInline = true;
      media.appendChild(v);
    } else {
      const f = document.createElement('iframe');
      f.src = video; f.allow = 'autoplay; fullscreen'; f.allowFullscreen = true;
      media.appendChild(f);
    }
  }
  (card.dataset.images || '').split(',').map((s) => s.trim()).filter(Boolean).forEach((src) => {
    const img = document.createElement('img');
    img.src = src; img.alt = '';
    media.appendChild(img);
  });
  media.hidden = !media.children.length;

  // contenu détaillé (fiches) s'il existe, sinon le texte de la carte
  const body = (card.querySelector('.card__detail') || card.querySelector('.card__body')).cloneNode(true);
  info.innerHTML = body.innerHTML;
  box.showModal();
  box.scrollTop = 0;
}

cards.forEach((card) => {
  card.tabIndex = 0;
  card.setAttribute('role', 'button');
  card.addEventListener('click', () => openCard(card));
  card.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openCard(card); }
  });
});

box.querySelector('.lightbox__close')?.addEventListener('click', () => box.close());
box.addEventListener('click', (e) => { if (e.target === box) box.close(); });
box.addEventListener('close', () => { media.innerHTML = ''; });

// ---------- Effet de défilement animé au clic sur les boutons / liens internes ----------
const easeInOutCubic = (t) => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

function smoothScrollTo(targetY, duration = 900) {
  const startY = window.scrollY;
  const distance = targetY - startY;
  const start = performance.now();
  function step(now) {
    const t = Math.min((now - start) / duration, 1);
    window.scrollTo(0, startY + distance * easeInOutCubic(t));
    if (t < 1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}

document.querySelectorAll('a[href^="#"]').forEach((link) => {
  link.addEventListener('click', (e) => {
    const id = link.getAttribute('href');
    const target = id === '#' ? null : document.querySelector(id);
    if (!target) return;
    e.preventDefault();
    const navH = nav.offsetHeight;
    const y = id === '#accueil' ? 0 : target.getBoundingClientRect().top + window.scrollY - navH;
    smoothScrollTo(y);
    history.replaceState(null, '', id);
  });
});

// ---------- Fondu quand on change de page ----------
const FADE_MS = 350;
document.querySelectorAll('a[href]').forEach((link) => {
  const href = link.getAttribute('href');
  if (href.startsWith('#') || link.target === '_blank' || /^(https?:|mailto:|tel:)/.test(href)) return;
  link.addEventListener('click', (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return; // ouverture dans un nouvel onglet : pas de fondu
    e.preventDefault();
    document.body.classList.add('is-leaving');
    setTimeout(() => { window.location.href = link.href; }, FADE_MS);
  });
});
// retour avec le bouton « Précédent » : on réaffiche la page
window.addEventListener('pageshow', (e) => { if (e.persisted) document.body.classList.remove('is-leaving'); });

// ---------- Agrandissement plein écran au clic sur un visuel ----------
(function () {
  const selector = '.project__media img:not(.video-card img), .fiche-page__img';
  if (!document.querySelector(selector)) return;
  const zoom = document.createElement('dialog');
  zoom.className = 'zoom';
  zoom.setAttribute('aria-label', 'Visuel en plein écran');
  zoom.innerHTML = '<img class="zoom__img" alt="">'
    + '<button class="zoom__btn zoom__close" aria-label="Fermer">×</button>'
    + '<button class="zoom__btn zoom__prev" aria-label="Visuel précédent">‹</button>'
    + '<button class="zoom__btn zoom__next" aria-label="Visuel suivant">›</button>'
    + '<p class="zoom__count"></p>';
  document.body.appendChild(zoom);
  const big = zoom.querySelector('.zoom__img');
  const count = zoom.querySelector('.zoom__count');
  let group = [], index = 0;

  function show(i) {
    index = (i + group.length) % group.length;
    big.src = group[index].currentSrc || group[index].src;
    big.alt = group[index].alt;
    const many = group.length > 1;
    zoom.classList.toggle('zoom--many', many);
    count.textContent = many ? (index + 1) + ' / ' + group.length : '';
  }
  document.querySelectorAll(selector).forEach((img) => {
    img.addEventListener('click', () => {
      const box = img.closest('.project__media');
      group = box ? Array.from(box.querySelectorAll('img')) : [img];
      show(group.indexOf(img));
      zoom.showModal();
    });
  });
  zoom.querySelector('.zoom__close').addEventListener('click', () => zoom.close());
  zoom.querySelector('.zoom__prev').addEventListener('click', () => show(index - 1));
  zoom.querySelector('.zoom__next').addEventListener('click', () => show(index + 1));
  // clic à côté de l'image : on ferme
  zoom.addEventListener('click', (e) => { if (e.target === zoom) zoom.close(); });
  zoom.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') show(index - 1);
    if (e.key === 'ArrowRight') show(index + 1);
  });
})();
