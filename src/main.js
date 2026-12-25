import '@fontsource/cormorant-garamond/300.css';
import '@fontsource/cormorant-garamond/300-italic.css';
import '@fontsource/cormorant-garamond/400.css';
import '@fontsource/cormorant-garamond/400-italic.css';
import '@fontsource-variable/manrope';
import './style.css';

import Lenis from 'lenis';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import photos from './photos.json';
import { createHero } from './webgl.js';
import { initBooking } from './booking.js';

gsap.registerPlugin(ScrollTrigger, SplitText);

const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const img = (id, size = 'lg') => `img/${id}-${size}.webp`;
const LABELS = { couples: 'Couples', portraits: 'Portraits', family: 'Family', milestones: 'Milestones', creative: 'Creative' };

document.body.classList.add('is-loading');
$('.year').textContent = new Date().getFullYear();

/* ----------------------------------------------------------- smooth scroll */
const lenis = new Lenis({ duration: 1.25, smoothWheel: !reduced, easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)) });
lenis.stop();
lenis.on('scroll', ScrollTrigger.update);
gsap.ticker.add((t) => lenis.raf(t * 1000));
gsap.ticker.lagSmoothing(0);

$$('a[href^="#"]').forEach((a) =>
  a.addEventListener('click', (e) => {
    const id = a.getAttribute('href');
    if (id.length < 2) return;
    e.preventDefault();
    closeMenu();
    lenis.scrollTo(id === '#top' ? 0 : id, { offset: id === '#book' ? -40 : 0, duration: 1.6 });
  })
);

/* ----------------------------------------------------------- gallery data */
const order = ['couples', 'portraits', 'family', 'milestones', 'creative'];
// interleave categories so "All" feels curated rather than grouped
const byCat = Object.fromEntries(order.map((c) => [c, photos.filter((p) => p.cat === c).sort((a, b) => b.date.localeCompare(a.date))]));
const curated = [];
for (let i = 0; curated.length < photos.length; i++) order.forEach((c) => byCat[c][i] && curated.push(byCat[c][i]));

const grid = $('.gallery__grid');
grid.innerHTML = curated
  .map(
    (p, i) => `<figure class="tile" data-cat="${p.cat}" data-i="${i}" data-cursor="View">
      <img src="${img(p.id, 'sm')}" width="${p.w}" height="${p.h}" alt="${p.series} — ${LABELS[p.cat]} photography by Expressions by Ati in ${p.place}" loading="lazy" decoding="async" />
      <figcaption class="tile__cap"><b>${p.series}</b><span>${p.place}</span></figcaption>
    </figure>`
  )
  .join('');

$$('.filter').forEach((f) => {
  const k = f.dataset.filter;
  $('sup', f).textContent = k === 'all' ? photos.length : photos.filter((p) => p.cat === k).length;
  f.addEventListener('click', () => {
    $$('.filter').forEach((x) => { x.classList.toggle('is-active', x === f); x.setAttribute('aria-selected', x === f); });
    const tiles = $$('.tile');
    gsap.to(tiles, {
      opacity: 0, y: 20, duration: 0.3, stagger: 0.004,
      onComplete: () => {
        tiles.forEach((t) => t.classList.toggle('is-hidden', k !== 'all' && t.dataset.cat !== k));
        const shown = tiles.filter((t) => !t.classList.contains('is-hidden'));
        gsap.fromTo(shown, { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: 0.8, stagger: 0.03, ease: 'expo.out' });
        ScrollTrigger.refresh();
      },
    });
  });
});

/* ----------------------------------------------------------- lightbox */
const lb = $('.lightbox');
let lbIndex = 0;
const visibleList = () => $$('.tile:not(.is-hidden)').map((t) => curated[+t.dataset.i]);
function openLightbox(photo) {
  const list = visibleList();
  lbIndex = Math.max(0, list.indexOf(photo));
  showLightbox(list, 0);
  lb.classList.add('is-open');
  lb.setAttribute('aria-hidden', 'false');
  lenis.stop();
}
function showLightbox(list, dir) {
  const p = list[lbIndex];
  const el = $('img', lb);
  gsap.fromTo(el, { opacity: 0, x: dir * 60 }, { opacity: 1, x: 0, duration: 0.7, ease: 'expo.out' });
  el.src = img(p.id, 'lg');
  el.alt = `${p.series} — ${p.place}`;
  $('figcaption', lb).textContent = `${p.series} · ${p.place} · ${lbIndex + 1} / ${list.length}`;
}
function stepLightbox(d) {
  const list = visibleList();
  lbIndex = (lbIndex + d + list.length) % list.length;
  showLightbox(list, d);
}
function closeLightbox() {
  lb.classList.remove('is-open');
  lb.setAttribute('aria-hidden', 'true');
  lenis.start();
}
grid.addEventListener('click', (e) => {
  const t = e.target.closest('.tile');
  if (t) openLightbox(curated[+t.dataset.i]);
});
$('.lightbox__close').addEventListener('click', closeLightbox);
$('.lightbox__prev').addEventListener('click', () => stepLightbox(-1));
$('.lightbox__next').addEventListener('click', () => stepLightbox(1));
lb.addEventListener('click', (e) => e.target === lb && closeLightbox());
window.addEventListener('keydown', (e) => {
  if (!lb.classList.contains('is-open')) return;
  if (e.key === 'Escape') closeLightbox();
  if (e.key === 'ArrowRight') stepLightbox(1);
  if (e.key === 'ArrowLeft') stepLightbox(-1);
});

/* ----------------------------------------------------------- selected stories */
const STORIES = [
  { id: 'family-dhroe6vjo4n-7', title: 'Golden Autumn', meta: 'Finland · Autumn', cap: 'Three hands, one path, and a carpet of golden leaves.' },
  { id: 'family-dhrqr29jfb6-5', title: 'A Walk Through the Leaves', meta: 'Finland · Autumn', cap: 'A family wrapped up close beside the water, in the last warm light of the season.' },
  { id: 'couples-dd9p15jlth-3', title: 'A Little Sunshine', meta: 'Finland · Oct 2026', cap: 'A little sunshine, a lot of love. Sometimes the simplest moments — walking together, holding hands — make the most beautiful memories.' },
  { id: 'couples-dc7f9dejicf-6', title: 'A Sunflower Evening', meta: 'Helsinki · Sep 2026', cap: 'Just a look, a laugh, a quiet moment, and the connection in between.', wide: true },
  { id: 'creative-ddvsx4idkej-1', title: 'Forest Fairy, Fox Edition', meta: 'Uusimaa · Sep 2026', cap: 'A little playful, a little magical, and perfectly at home in the woods.' },
  { id: 'portraits-ddg8atfdejz-1', title: 'Framed by Flowers', meta: 'Espoo · Sep 2026', cap: 'Surrounded by sunshine — a soft summer portrait session among the sunflowers in Espoo.' },
  { id: 'family-ddswiigdgtl-1', title: 'Autumn Through Little Eyes', meta: 'Helsinki region · Sep 2026', cap: 'Tiny smiles, curious moments, and all the warm colours of the season.' },
  { id: 'couples-dc7f9dejicf-8', title: 'The Connection', meta: 'Helsinki · Sep 2026', cap: 'A beautiful evening to capture, and an even more beautiful story to remember.', wide: true },
  { id: 'milestones-dckhbl9dknk-1', title: 'Almost One', meta: 'Finland · Aug 2026', cap: 'Because they grow up — but the memories we capture don’t.' },
  { id: 'family-dcvgt4rde6k-2', title: 'Springtime Magic', meta: 'Finland · Aug 2026', cap: 'Little eyes full of wonder, surrounded by springtime magic.' },
];
$('.work__track').innerHTML = STORIES.map(
  (s, i) => `<article class="story${s.wide ? ' story--wide' : ''}" data-cursor="View" data-id="${s.id}">
    <div class="story__media"><span class="story__num">${String(i + 1).padStart(2, '0')} / ${String(STORIES.length).padStart(2, '0')}</span><img src="${img(s.id)}" alt="${s.title}" loading="lazy" /></div>
    <div class="story__info"><h3 class="story__title">${s.title}</h3><span class="story__meta">${s.meta}</span></div>
    <p class="story__cap">${s.cap}</p>
  </article>`
).join('');
$$('.story').forEach((s) =>
  s.addEventListener('click', () => {
    const p = photos.find((x) => x.id === s.dataset.id);
    $$('.tile').forEach((t) => t.classList.remove('is-hidden'));
    $$('.filter').forEach((x) => x.classList.toggle('is-active', x.dataset.filter === 'all'));
    openLightbox(p);
  })
);

/* ----------------------------------------------------------- WebGL hero */
const HERO_IDS = [
  'couples-dd9p15jlth-3', 'creative-ddvsx4idkej-1', 'family-ddsld4tjffq-1', 'portraits-ddg8atfdejz-10',
  'couples-dc7f9dejicf-1', 'family-dcvgt4rde6k-2', 'milestones-dckhbl9dknk-1', 'portraits-ddxldjwdpwu-1',
  'family-dhrqr29jfb6-5', 'family-ddswiigdgtl-1', 'portraits-ddg8atfdejz-5', 'creative-ddvsx4idkej-3',
  'couples-dc7f9dejicf-4', 'family-dhroe6vjo4n-2', 'portraits-ddxldjwdpwu-5', 'couples-dd9p15jlth-9',
];
const heroPhotos = HERO_IDS.map((id) => ({ id, src: img(id, 'sm') }));
let progress = 0;
let hero = null;
try {
  hero = createHero($('.hero__canvas'), heroPhotos, {
    reduced,
    onProgress: (p) => (progress = p),
    onSelect: (i) => {
      const p = photos.find((x) => x.id === HERO_IDS[i]);
      if (p) openLightbox(p);
    },
  });
} catch (e) {
  console.warn('WebGL unavailable, falling back', e);
  const c = $('.hero__canvas');
  c.outerHTML = `<img class="hero__canvas" src="${img(HERO_IDS[0])}" alt="" style="object-fit:cover;opacity:.55" />`;
  progress = 1;
}

/* ----------------------------------------------------------- preloader */
const heroWord = new SplitText('.hero__word', { type: 'chars', charsClass: 'char' });
gsap.set(heroWord.chars, { yPercent: 115 });
gsap.set(['.hero__by', '.hero__eyebrow', '.hero__tag', '.hero__meta', '.hero__scroll', '.hero__hint', '.nav'], { autoAlpha: 0 });
gsap.from('.loader__title > *', { yPercent: 120, duration: 1.2, stagger: 0.12, ease: 'expo.out' });

const counter = { v: 0 };
const minTime = new Promise((r) => setTimeout(r, reduced ? 200 : 1600));
const fontsReady = document.fonts ? document.fonts.ready : Promise.resolve();
const loadTicker = gsap.ticker.add(() => {
  counter.v += (progress * 100 - counter.v) * 0.08;
  $('.loader__num').textContent = Math.round(counter.v);
  $('.loader__bar span').style.width = `${counter.v}%`;
});
Promise.all([minTime, fontsReady, hero ? Promise.race([hero.ready, new Promise((r) => setTimeout(r, 7000))]) : 1]).then(() => {
  progress = 1;
  gsap.to(counter, {
    v: 100, duration: 0.5, onUpdate: () => ($('.loader__num').textContent = Math.round(counter.v)),
    onComplete: () => { gsap.ticker.remove(loadTicker); intro(); },
  });
});

function intro() {
  const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
  tl.to('.loader__inner, .loader__count, .loader__bar', { yPercent: -40, autoAlpha: 0, duration: 0.8, ease: 'expo.in' })
    .to('.loader', { clipPath: 'inset(0 0 100% 0)', duration: 1.2, ease: 'expo.inOut' }, '-=0.2')
    .set('.loader', { display: 'none' })
    .add(() => { document.body.classList.remove('is-loading'); lenis.start(); }, '-=0.6');
  if (hero) tl.to(hero.state, { intro: 0, duration: 2.6, ease: 'expo.out' }, '-=1.1').add(() => hero.nudge(1.4), '<');
  tl.to(heroWord.chars, { yPercent: 0, duration: 1.6, stagger: 0.045 }, '-=2.3')
    .to('.hero__by', { autoAlpha: 1, duration: 1.4 }, '-=1.2')
    .fromTo('.hero__by', { y: 30 }, { y: 0, duration: 1.4 }, '<')
    .to(['.hero__eyebrow', '.hero__tag', '.nav', '.hero__meta', '.hero__scroll', '.hero__hint'], { autoAlpha: 1, duration: 1.2, stagger: 0.08 }, '-=1.2');
  initScroll();
}

/* ----------------------------------------------------------- scroll animations */
function initScroll() {
  // hero exit
  gsap.to('.hero__content', {
    yPercent: -30, autoAlpha: 0, ease: 'none',
    scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true },
  });
  if (hero) {
    ScrollTrigger.create({
      trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true,
      onUpdate: (st) => hero.setScroll(st.progress),
    });
  }

  // nav state
  let lastY = 0;
  lenis.on('scroll', ({ scroll }) => {
    const nav = $('.nav');
    nav.classList.toggle('is-scrolled', scroll > 60);
    nav.classList.toggle('is-hidden', scroll > lastY && scroll > window.innerHeight * 0.8 && !$('.menu').classList.contains('is-open'));
    lastY = scroll;
  });

  // section titles: masked line reveal
  $$('.section-title').forEach((el) => {
    const split = new SplitText(el, { type: 'lines,words', mask: 'lines' });
    gsap.from(split.words, {
      yPercent: 110, duration: 1.4, stagger: 0.06, ease: 'expo.out',
      scrollTrigger: { trigger: el, start: 'top 85%' },
    });
  });
  $$('.label').forEach((el) =>
    gsap.from(el, { autoAlpha: 0, x: -20, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 90%' } })
  );

  // manifesto words light up while scrolling
  const ms = new SplitText('.manifesto__text', { type: 'words', wordsClass: 'word' });
  gsap.to(ms.words, {
    opacity: 1, stagger: 0.1, ease: 'none',
    scrollTrigger: { trigger: '.manifesto__text', start: 'top 80%', end: 'bottom 45%', scrub: true },
  });
  gsap.from('.manifesto__stack img', {
    y: 80, rotate: 0, autoAlpha: 0, stagger: 0.12, duration: 1.4, ease: 'expo.out',
    scrollTrigger: { trigger: '.manifesto__foot', start: 'top 85%' },
  });

  // selected work — pinned horizontal scroll on desktop
  const mm = gsap.matchMedia();
  mm.add('(min-width: 761px)', () => {
    const track = $('.work__track');
    const dist = () => track.scrollWidth - window.innerWidth;
    const tween = gsap.to(track, {
      x: () => -dist(), ease: 'none',
      scrollTrigger: {
        trigger: '.work', start: 'top top', end: () => `+=${dist()}`, pin: true, scrub: 1, invalidateOnRefresh: true, anticipatePin: 1,
        onUpdate: (st) => gsap.set('.work__progress span', { scaleX: st.progress }),
      },
    });
    $$('.story').forEach((s) => {
      gsap.fromTo($('img', s), { xPercent: -6 }, {
        xPercent: 6, ease: 'none',
        scrollTrigger: { trigger: s, containerAnimation: tween, start: 'left right', end: 'right left', scrub: true },
      });
      gsap.from($('.story__media', s), {
        clipPath: 'inset(12% 12% 12% 12%)', duration: 1.4, ease: 'expo.out',
        scrollTrigger: { trigger: s, containerAnimation: tween, start: 'left 95%' },
      });
    });
  });
  mm.add('(max-width: 760px)', () => {
    $$('.story').forEach((s) =>
      gsap.from(s, { y: 60, autoAlpha: 0, duration: 1.2, ease: 'expo.out', scrollTrigger: { trigger: s, start: 'top 88%' } })
    );
  });

  // marquee driven by scroll direction
  const row = $('.marquee__row');
  row.innerHTML += row.innerHTML;
  const loop = gsap.to(row, { xPercent: -50, duration: 38, ease: 'none', repeat: -1 });
  let dir = 1;
  lenis.on('scroll', ({ velocity }) => {
    if (velocity) dir = velocity > 0 ? 1 : -1;
    gsap.to(loop, { timeScale: dir * (1 + Math.min(Math.abs(velocity) * 0.25, 5)), duration: 0.4, overwrite: true });
  });

  // services list rows
  gsap.from('.service', {
    y: 50, autoAlpha: 0, stagger: 0.08, duration: 1.2, ease: 'expo.out',
    scrollTrigger: { trigger: '.services__list', start: 'top 80%' },
  });

  // gallery tiles
  ScrollTrigger.batch('.tile', {
    start: 'top 92%',
    onEnter: (els) => gsap.fromTo(els, { y: 80, autoAlpha: 0, rotateX: -12 }, { y: 0, autoAlpha: 1, rotateX: 0, stagger: 0.07, duration: 1.3, ease: 'expo.out', overwrite: true }),
  });

  // about
  gsap.fromTo('.about__frame img', { yPercent: -8 }, { yPercent: 0, ease: 'none', scrollTrigger: { trigger: '.about', start: 'top bottom', end: 'bottom top', scrub: true } });
  gsap.from('.about__frame--small', { y: 120, ease: 'none', scrollTrigger: { trigger: '.about', start: 'top bottom', end: 'bottom top', scrub: true } });
  gsap.from('.about__frame:not(.about__frame--small)', { clipPath: 'inset(100% 0 0 0)', duration: 1.6, ease: 'expo.inOut', scrollTrigger: { trigger: '.about', start: 'top 75%' } });
  $$('[data-count]').forEach((el) => {
    const o = { v: 0 };
    gsap.to(o, { v: +el.dataset.count, duration: 2, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 90%' }, onUpdate: () => (el.textContent = Math.round(o.v)) });
  });

  // process
  $$('.process__list li').forEach((li, i) => {
    gsap.from(li, { y: 40, autoAlpha: 0, duration: 1.2, delay: i * 0.1, ease: 'expo.out', scrollTrigger: { trigger: '.process__list', start: 'top 85%' } });
    gsap.to(li, { '--p': 1, duration: 1.4, delay: 0.3 + i * 0.15, ease: 'expo.inOut', scrollTrigger: { trigger: '.process__list', start: 'top 85%' } });
  });

  // booking card
  gsap.from('.booker', { y: 80, autoAlpha: 0, duration: 1.4, ease: 'expo.out', scrollTrigger: { trigger: '.book', start: 'top 75%' } });

  // footer
  gsap.from('.footer__word', { yPercent: 40, autoAlpha: 0, ease: 'none', scrollTrigger: { trigger: '.footer', start: 'top bottom', end: 'bottom bottom', scrub: true } });

  ScrollTrigger.refresh();
}

/* ----------------------------------------------------------- services hover image */
const float = $('.service-float');
if (fine && float) {
  const fx = gsap.quickTo(float, 'x', { duration: 0.6, ease: 'power3' });
  const fy = gsap.quickTo(float, 'y', { duration: 0.6, ease: 'power3' });
  const fr = gsap.quickTo(float, 'rotate', { duration: 0.8, ease: 'power3' });
  let lastX = 0;
  window.addEventListener('mousemove', (e) => {
    fx(e.clientX - 140);
    fy(e.clientY - 175);
    fr(gsap.utils.clamp(-12, 12, (e.clientX - lastX) * 0.6));
    lastX = e.clientX;
  });
  $$('.service').forEach((s) => {
    s.addEventListener('mouseenter', () => {
      $('img', float).src = s.dataset.img;
      gsap.to(float, { autoAlpha: 1, scale: 1, duration: 0.6, ease: 'expo.out' });
    });
    s.addEventListener('mouseleave', () => gsap.to(float, { autoAlpha: 0, scale: 0.6, duration: 0.5, ease: 'expo.out' }));
    s.addEventListener('click', () => lenis.scrollTo('#book', { offset: -40, duration: 1.6 }));
  });
} else {
  $$('.service').forEach((s) => s.addEventListener('click', () => lenis.scrollTo('#book', { offset: -40 })));
}

/* ----------------------------------------------------------- 3D tilt on gallery tiles */
if (fine && !reduced) {
  grid.addEventListener('mousemove', (e) => {
    const t = e.target.closest('.tile');
    if (!t) return;
    const r = t.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    gsap.to(t, { rotateY: x * 10, rotateX: -y * 10, transformPerspective: 900, duration: 0.6, ease: 'power3' });
  });
  grid.addEventListener('mouseout', (e) => {
    const t = e.target.closest('.tile');
    if (t && !t.contains(e.relatedTarget)) gsap.to(t, { rotateX: 0, rotateY: 0, duration: 1, ease: 'elastic.out(1, 0.5)' });
  });
}

/* ----------------------------------------------------------- custom cursor */
if (fine) {
  const cur = $('.cursor');
  const dot = $('.cursor-dot');
  const label = $('.cursor__label');
  const cx = gsap.quickTo(cur, 'x', { duration: 0.5, ease: 'power3' });
  const cy = gsap.quickTo(cur, 'y', { duration: 0.5, ease: 'power3' });
  const dx = gsap.quickTo(dot, 'x', { duration: 0.1 });
  const dy = gsap.quickTo(dot, 'y', { duration: 0.1 });
  window.addEventListener('mousemove', (e) => {
    document.body.classList.add('has-cursor');
    cx(e.clientX); cy(e.clientY); dx(e.clientX); dy(e.clientY);
    const target = e.target.closest('[data-cursor]');
    let text = target ? target.dataset.cursor : '';
    if (target && target.classList.contains('hero')) text = target.classList.contains('is-over-photo') ? 'Open' : 'Drag';
    label.textContent = text;
    cur.classList.toggle('is-label', !!text);
    cur.classList.toggle('is-hover', !text && !!e.target.closest('a, button, .service'));
  });
}

/* ----------------------------------------------------------- magnetic elements */
if (fine && !reduced) {
  $$('[data-magnetic]').forEach((el) => {
    const mx = gsap.quickTo(el, 'x', { duration: 0.6, ease: 'power3' });
    const my = gsap.quickTo(el, 'y', { duration: 0.6, ease: 'power3' });
    el.addEventListener('mousemove', (e) => {
      const r = el.getBoundingClientRect();
      mx((e.clientX - r.left - r.width / 2) * 0.3);
      my((e.clientY - r.top - r.height / 2) * 0.4);
    });
    el.addEventListener('mouseleave', () => { mx(0); my(0); });
  });
}

/* ----------------------------------------------------------- mobile menu */
const burger = $('.nav__burger');
const menu = $('.menu');
function closeMenu() {
  menu.classList.remove('is-open');
  burger.setAttribute('aria-expanded', 'false');
  menu.setAttribute('aria-hidden', 'true');
}
burger.addEventListener('click', () => {
  const open = !menu.classList.contains('is-open');
  menu.classList.toggle('is-open', open);
  burger.setAttribute('aria-expanded', open);
  menu.setAttribute('aria-hidden', !open);
  if (open) gsap.from('.menu nav a', { yPercent: 100, autoAlpha: 0, stagger: 0.06, duration: 1, ease: 'expo.out', delay: 0.2 });
});

/* ----------------------------------------------------------- booking */
initBooking($('.booker'));

window.addEventListener('load', () => ScrollTrigger.refresh());
