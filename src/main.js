import './style.css';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = document.documentElement;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = matchMedia('(pointer: fine)').matches;
const rand = (a, b) => a + Math.random() * (b - a);
root.classList.add('js');

/* ------------------------------------------------------------------ *
 * Stage scale. Same maths as the inline <head> script; re-run on resize.
 * ------------------------------------------------------------------ */
let lastW = innerWidth;
function layout() {
  const w = innerWidth, h = innerHeight;
  const m = w < 900 || w / h < 0.8;
  // on phones, ignore height-only resizes (URL bar show/hide) so nothing jumps
  if (m && w === lastW && root.dataset.layout === 'm') return;
  lastW = w;
  const u = m ? Math.min(w / 390, 1.45) : Math.max(Math.min(w / 1440, h / 980), (w / 1440) * 0.72);
  root.style.setProperty('--u', u.toFixed(4));
  root.dataset.layout = m ? 'm' : 'd';
}
let rz;
addEventListener('resize', () => { cancelAnimationFrame(rz); rz = requestAnimationFrame(layout); });

/* ------------------------------------------------------------------ *
 * Image loader (decode before swapping so a glitch never shows a blank)
 * ------------------------------------------------------------------ */
const cache = new Map();
function load(url) {
  if (!cache.has(url)) {
    const im = new Image();
    im.decoding = 'async';
    im.src = url;
    cache.set(url, im.decode().then(() => im, () => im));
  }
  return cache.get(url);
}

/* ------------------------------------------------------------------ *
 * ZOOP glitch — every glyph cycles through its 5 materials
 * ------------------------------------------------------------------ */
const SETS = {
  z: ['z-1-jelly', 'z-2-pixel', 'z-3-chrome', 'z-4-basketball', 'z-5-block'],
  o: ['o-1-puffy', 'o-2-glass-beads', 'o-3-chrome', 'o-4-pixel', 'o-5-iridescent'],
  p: ['p-1-block', 'p-2-jelly', 'p-3-basketball', 'p-4-glass-beads', 'p-5-chrome'],
};
const letterUrl = (set, i) => `img/l-${SETS[set][i - 1]}.webp`;

class Glyph {
  constructor(el) {
    this.el = el;
    this.img = $('img', el);
    this.slices = $$('i', el);
    this.set = el.dataset.set;
    this.cur = +el.dataset.cur;
    this.busy = false;
    el.addEventListener('pointerenter', () => this.glitch());
    el.addEventListener('pointerdown', () => this.glitch());
  }
  async glitch() {
    if (this.busy || reduce) return;
    this.busy = true;
    let next;
    do next = 1 + Math.floor(Math.random() * 5); while (next === this.cur);
    const nextUrl = letterUrl(this.set, next);
    const curUrl = letterUrl(this.set, this.cur);
    await load(nextUrl);
    this.slices[0].style.backgroundImage = `url(${nextUrl})`;
    this.slices[1].style.backgroundImage = `url(${curUrl})`;
    this.el.classList.remove('is-glitch');
    void this.el.offsetWidth; // restart keyframes
    this.el.classList.add('is-glitch');
    setTimeout(() => { this.img.src = nextUrl; this.cur = next; }, 170);
    setTimeout(() => { this.el.classList.remove('is-glitch'); this.busy = false; }, 450);
  }
}

function glitchWord(container, { min = 1.6, max = 4.2, burstEvery = 4 } = {}) {
  const glyphs = $$('.glyph', container).map((el) => new Glyph(el));
  let visible = false, timers = [], n = 0;
  const schedule = (g) => {
    timers.push(setTimeout(() => {
      if (!visible || document.hidden) return;
      g.glitch();
      // sometimes a double-hit, like a bad signal
      if (Math.random() < 0.25) setTimeout(() => g.glitch(), 480);
      schedule(g);
    }, rand(min, max) * 1000));
  };
  const wordBurst = () => {
    timers.push(setTimeout(() => {
      if (!visible || document.hidden) return;
      if (++n % burstEvery === 0) glyphs.forEach((g, i) => setTimeout(() => g.glitch(), i * 70));
      wordBurst();
    }, 2600));
  };
  const start = () => { stop(); glyphs.forEach(schedule); wordBurst(); };
  const stop = () => { timers.forEach(clearTimeout); timers = []; };
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    visible && !reduce ? start() : stop();
  }).observe(container);
  return glyphs;
}

/* ------------------------------------------------------------------ *
 * Products — each one recolours the sky ("mood") from the phone out
 * ------------------------------------------------------------------ */
const PRODUCTS = [
  { mood: 'cobalt', meta: '#0651fc', lot: 3, name: 'Denim jacket · M', mrp: 3499, cur: 520, src: 'img/p-jacket.webp', cx: 150.8, cy: 200.7, w: 225.7, r: -2.4 },
  { mood: 'bubblegum', meta: '#ff2f92', lot: 4, name: 'Red velvet low-tops · 9', mrp: 7999, cur: 760, src: 'img/p-sneaker.webp', cx: 146, cy: 214, w: 312, r: -11 },
  { mood: 'marigold', meta: '#ff6a00', lot: 5, name: 'Eau de parfum · 100 ml', mrp: 4250, cur: 340, src: 'img/p-perfume.webp', cx: 144, cy: 205, w: 168, r: 6 },
  { mood: 'lime', meta: '#36c800', lot: 6, name: 'Cat-eye sunglasses', mrp: 2199, cur: 210, src: 'img/p-shades.webp', cx: 145, cy: 212, w: 272, r: -9 },
];
const ROUND = 7000; // ms per lot — the 7-second clock
const inr = (n) => n.toLocaleString('en-IN');

const sky = $('#sky');
const device = $('#device');
const productsEl = $('#products');
const lotcard = $('#lotcard');
const storiesEl = $('.stories');
const burst = $('.burst');
const timerEl = $('.timer');
const timerNum = $('.timer span');
const metaTheme = $('meta[name="theme-color"]');
const fields = Object.fromEntries($$('[data-f]').map((el) => [el.dataset.f, el]));

const prodImgs = PRODUCTS.map((p, i) => {
  const im = document.createElement('img');
  im.className = 'prod';
  im.alt = p.name;
  im.decoding = 'async';
  if (i === 0) { im.src = p.src; im.fetchPriority = 'high'; im.classList.add('is-on'); im.style.animation = 'none'; }
  im.style.cssText += `--cx:${p.cx};--cy:${p.cy};--w:${p.w};--r:${p.r}deg`;
  productsEl.append(im);
  return im;
});
const bars = PRODUCTS.map((p, i) => {
  const b = document.createElement('button');
  b.type = 'button';
  b.setAttribute('role', 'tab');
  b.setAttribute('aria-label', `Lot ${p.lot}: ${p.name}`);
  b.addEventListener('click', () => go(i, true));
  storiesEl.append(b);
  return b;
});

let idx = 0, elapsed = 0, cur = PRODUCTS[0].cur, nextBidAt = 900, zTop = 1;
const paused = new Set();

function setText(key, value) {
  const el = fields[key];
  if (!el || el.textContent === String(value)) return;
  el.textContent = value;
  if (el.closest('.swipe')) return; // background-clip:text parent — a composited child would vanish
  el.classList.remove('bump');
  void el.offsetWidth;
  el.classList.add('bump');
}

function paintSky(mood) {
  const layer = document.createElement('div');
  layer.className = 'sky__base';
  layer.dataset.mood = mood;
  layer.style.zIndex = ++zTop;
  sky.prepend(layer);
  const done = () => $$('.sky__base', sky).forEach((l) => l !== layer && l.remove());
  if (reduce || !layer.animate) return done();
  const s = sky.getBoundingClientRect(), d = $('.phone').getBoundingClientRect();
  const x = d.left + d.width / 2 - s.left, y = d.top + d.height * 0.36 - s.top;
  const r = Math.hypot(Math.max(x, s.width - x), Math.max(y, s.height - y));
  layer.animate(
    [{ clipPath: `circle(0px at ${x}px ${y}px)` }, { clipPath: `circle(${r}px at ${x}px ${y}px)` }],
    { duration: 1100, easing: 'cubic-bezier(.65,0,.25,1)' },
  ).finished.then(done, done);
}

function go(i, user = false) {
  i = (i + PRODUCTS.length) % PRODUCTS.length;
  if (i === idx && !user) return;
  const prev = prodImgs[idx], next = prodImgs[i], p = PRODUCTS[i];
  idx = i;
  elapsed = 0;
  cur = p.cur;
  nextBidAt = rand(700, 1300);
  lotcard.classList.remove('is-sold');

  const show = () => {
    prev.style.animation = next.style.animation = '';
    prev.classList.remove('is-on');
    if (prev !== next) {
      prev.classList.add('is-off');
      setTimeout(() => prev.classList.remove('is-off'), 340);
    }
    next.classList.remove('is-off');
    next.classList.add('is-on');
  };
  if (!next.src) next.src = p.src;
  next.decode ? next.decode().then(show, show) : show();

  burst.classList.remove('is-pop'); void burst.offsetWidth; burst.classList.add('is-pop');
  setText('lot', p.lot);
  setText('name', p.name);
  setText('mrp', inr(p.mrp));
  setText('mrpRaw', p.mrp);
  setText('cur', inr(cur));
  setText('bid', inr(cur + 20));

  if (root.dataset.mood !== p.mood) {
    root.dataset.mood = p.mood;
    metaTheme.setAttribute('content', p.meta);
    paintSky(p.mood);
  }
  bars.forEach((b, j) => { b.style.setProperty('--p', j < i ? 1 : 0); b.setAttribute('aria-selected', j === i); });
}

/* The auction clock: one rAF loop drives the story bar, the 7s ring and live bids. */
let raf = 0, last = 0;
function tick(t) {
  raf = requestAnimationFrame(tick);
  const dt = Math.min(64, t - (last || t));
  last = t;
  waveStep(dt);
  if (paused.size || reduce) return;
  elapsed += dt;
  const k = Math.min(1, elapsed / ROUND);
  bars[idx].style.setProperty('--p', k.toFixed(4));
  const secs = Math.max(1, Math.ceil(7 - k * 7));
  if (timerNum.textContent !== String(secs)) timerNum.textContent = secs;
  timerEl.style.setProperty('--t', (97.4 * k).toFixed(2));
  timerEl.classList.toggle('is-hot', secs <= 2);
  // other bidders
  if (elapsed > nextBidAt && k < 0.86) {
    cur += [10, 10, 20, 20, 30, 50][Math.floor(Math.random() * 6)];
    nextBidAt = elapsed + rand(700, 1500);
    setText('cur', inr(cur));
    setText('bid', inr(cur + 20));
  }
  if (k >= 1 && !lotcard.classList.contains('is-sold')) {
    lotcard.classList.add('is-sold');
    paused.add('sold');
    setTimeout(() => { paused.delete('sold'); go(idx + 1); }, 750);
  }
}
const startLoop = () => { if (!raf) { last = 0; raf = requestAnimationFrame(tick); } };
const stopLoop = () => { cancelAnimationFrame(raf); raf = 0; };

$('.tap--prev').addEventListener('click', () => go(idx - 1, true));
$('.tap--next').addEventListener('click', () => go(idx + 1, true));
if (finePointer) {
  device.addEventListener('pointerenter', () => paused.add('hover'));
  device.addEventListener('pointerleave', () => paused.delete('hover'));
}
addEventListener('keydown', (e) => {
  if (!heroVisible || e.target.closest('input,textarea,summary')) return;
  if (e.key === 'ArrowRight') go(idx + 1, true);
  if (e.key === 'ArrowLeft') go(idx - 1, true);
});

/* ------------------------------------------------------------------ *
 * Swipe to bid — drag the knob; past 80% the bid is placed
 * ------------------------------------------------------------------ */
const swipe = $('#swipe');
const knob = $('.swipe__knob', swipe);
const label = $('.swipe__label', swipe);
const swipeText = $('.swipe__text', swipe);
let drag = null;

const knobMax = () => swipe.offsetWidth - knob.offsetWidth - 2 * knob.offsetLeft;
const setKnob = (x) => {
  knob.style.transform = `translateX(${x}px)`;
  label.style.opacity = String(Math.max(0, 1 - (x / knobMax()) * 1.6));
};

function placeBid() {
  const amount = cur + 20;
  swipe.classList.add('is-done');
  paused.add('bid');
  setKnob(knobMax());
  swipeText.textContent = `You’re winning at ₹${inr(amount)}`;
  cur = amount;
  setText('cur', inr(cur));
  confetti();
  setTimeout(() => {
    swipe.classList.add('is-back');
    swipe.classList.remove('is-done');
    setKnob(0);
    swipeText.innerHTML = 'Swipe to bid ₹<span data-f="bid"></span>';
    fields.bid = $('[data-f="bid"]', swipe);
    paused.delete('bid');
    go(idx + 1, true);
  }, 1500);
}

knob.addEventListener('pointerdown', (e) => {
  if (swipe.classList.contains('is-done')) return;
  knob.setPointerCapture(e.pointerId);
  const scale = swipe.getBoundingClientRect().width / swipe.offsetWidth;
  drag = { x0: e.clientX, scale, moved: false, x: 0 };
  swipe.classList.add('is-drag');
  swipe.classList.remove('is-back');
  paused.add('drag');
});
knob.addEventListener('pointermove', (e) => {
  if (!drag) return;
  const dx = (e.clientX - drag.x0) / drag.scale;
  if (Math.abs(dx) > 4) drag.moved = true;
  drag.x = Math.max(0, Math.min(knobMax(), dx));
  setKnob(drag.x);
});
const endDrag = () => {
  if (!drag) return;
  const { moved, x } = drag;
  drag = null;
  swipe.classList.remove('is-drag');
  paused.delete('drag');
  if (!moved || x > knobMax() * 0.8) {
    if (!moved) swipe.classList.add('is-back'); // animate the knob across on a tap
    requestAnimationFrame(placeBid);
  } else {
    swipe.classList.add('is-back');
    setKnob(0);
  }
};
knob.addEventListener('pointerup', endDrag);
knob.addEventListener('pointercancel', endDrag);
knob.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); placeBid(); } });
knob.addEventListener('click', (e) => { if (e.detail === 0) placeBid(); }); // keyboard-initiated click

const CONFETTI = {
  cobalt: ['#ffd23f', '#fff', '#00e5ff', '#ff2f92'],
  bubblegum: ['#fff', '#3a2bff', '#ffd23f', '#ff2f92'],
  marigold: ['#fff', '#12182a', '#ff2f92', '#fff6c9'],
  lime: ['#7c2cff', '#0b1220', '#fff', '#ff2f92'],
};
function confetti() {
  if (reduce) return;
  const cols = CONFETTI[root.dataset.mood] || CONFETTI.cobalt;
  const ox = swipe.offsetLeft + swipe.offsetWidth - 40, oy = swipe.offsetTop + 30;
  for (let i = 0; i < 22; i++) {
    const s = document.createElement('i');
    s.className = 'confetti';
    const round = i % 3 === 0;
    s.style.cssText = `left:${ox}px;top:${oy}px;background:${cols[i % cols.length]};border-radius:${round ? '50%' : '3px'};width:${round ? 10 : 8}px;height:${round ? 10 : 16}px`;
    device.append(s);
    const a = rand(-Math.PI * 0.95, -Math.PI * 0.05), v = rand(120, 260);
    s.animate(
      [
        { transform: 'translate(0,0) rotate(0)', opacity: 1 },
        { transform: `translate(${Math.cos(a) * v}px, ${Math.sin(a) * v + 160}px) rotate(${rand(-540, 540)}deg)`, opacity: 0 },
      ],
      { duration: rand(900, 1400), easing: 'cubic-bezier(.2,.7,.4,1)' },
    ).finished.then(() => s.remove());
  }
}

/* ------------------------------------------------------------------ *
 * "bid small win big," along the wave
 * ------------------------------------------------------------------ */
const waveText = $('#wave-text');
const PHRASE = 'bid small win big, ';
let waveLen = 0, waveOffset = 0;
function initWave() {
  const probe = document.createElementNS('http://www.w3.org/2000/svg', 'text');
  probe.textContent = PHRASE.repeat(4);
  waveText.closest('text').after(probe);
  probe.setAttribute('class', 'probe');
  probe.style.font = getComputedStyle(waveText.closest('text')).font;
  waveLen = probe.getComputedTextLength() / 4;
  probe.remove();
  waveText.textContent = PHRASE.repeat(Math.ceil(4000 / (waveLen || 180)) + 2);
}
function waveStep(dt) {
  if (!waveLen || reduce) return;
  waveOffset = (waveOffset - dt * 0.045) % waveLen;
  waveText.setAttribute('startOffset', (waveOffset - waveLen).toFixed(1));
}

/* ------------------------------------------------------------------ *
 * Cloud parallax (pointer on desktop, scroll everywhere)
 * ------------------------------------------------------------------ */
const clouds = $$('.cloud').map((el) => ({ el, d: +el.dataset.depth }));
let px = 0, py = 0, sy = 0, pq = 0;
function paintParallax() {
  pq = 0;
  for (const c of clouds) c.el.style.transform = `translate3d(${(px * 18 * c.d).toFixed(1)}px, ${(py * 10 * c.d - sy * 0.12 * c.d).toFixed(1)}px, 0)`;
}
const queue = () => { if (!pq) pq = requestAnimationFrame(paintParallax); };
if (!reduce) {
  if (finePointer) {
    $('#hero').addEventListener('pointermove', (e) => {
      px = e.clientX / innerWidth - 0.5;
      py = e.clientY / innerHeight - 0.5;
      queue();
    }, { passive: true });
  }
  addEventListener('scroll', () => { if (heroVisible) { sy = scrollY; queue(); } }, { passive: true });
}

/* ------------------------------------------------------------------ *
 * Visibility: run the hero loop only while it's on screen
 * ------------------------------------------------------------------ */
let heroVisible = true;
new IntersectionObserver(([e]) => {
  heroVisible = e.isIntersecting;
  heroVisible && !document.hidden ? startLoop() : stopLoop();
}).observe($('#hero'));
document.addEventListener('visibilitychange', () => (document.hidden ? stopLoop() : heroVisible && startLoop()));

/* Hide the nav while scrolling down past the hero; bring it back on scroll up. */
const nav = $('#nav');
let lastY = scrollY;
addEventListener('scroll', () => {
  const y = scrollY;
  nav.classList.toggle('is-hidden', y > lastY && y > innerHeight * 0.9);
  lastY = y;
}, { passive: true });

/* ------------------------------------------------------------------ *
 * Below the fold
 * ------------------------------------------------------------------ */
const revealIO = new IntersectionObserver((entries) => {
  for (const e of entries) if (e.isIntersecting) { e.target.classList.add('is-in'); revealIO.unobserve(e.target); }
}, { rootMargin: '0px 0px -8% 0px' });
$$('.reveal').forEach((el) => {
  const sib = [...el.parentElement.children].filter((c) => c.classList.contains('reveal'));
  el.style.setProperty('--rd', `${Math.min(sib.indexOf(el), 6) * 0.07}s`);
  revealIO.observe(el);
});

// brand tape: duplicate the run so the loop is seamless
const track = $('.tape__track');
track.innerHTML += track.innerHTML;
[...track.children].slice(track.children.length / 2).forEach((s) => s.setAttribute('aria-hidden', 'true'));

// mela string lights
(function lights() {
  const host = $('.lights');
  const W = 1200, H = 120, n = 26;
  let path = '', dots = '';
  for (let s = 0; s < 3; s++) {
    const x0 = (s * W) / 3, x1 = ((s + 1) * W) / 3, sag = 52 + s * 6;
    path += `M${x0} 8 Q ${(x0 + x1) / 2} ${8 + sag * 2} ${x1} 8 `;
    for (let i = 1; i < n / 3; i++) {
      const t = i / (n / 3);
      const x = (1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * ((x0 + x1) / 2) + t * t * x1;
      const y = (1 - t) * (1 - t) * 8 + 2 * (1 - t) * t * (8 + sag * 2) + t * t * 8;
      dots += `<circle cx="${x.toFixed(1)}" cy="${(y + 7).toFixed(1)}" r="5" style="--t:${rand(2, 4).toFixed(2)}s;--d:-${rand(0, 3).toFixed(2)}s"/>`;
    }
  }
  host.innerHTML = `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"><path d="${path}" fill="none" stroke="rgba(255,255,255,.35)" stroke-width="1.5"/>${dots}</svg>`;
})();

// receipt: shadow wrapper (mask would clip a box-shadow)
const receipt = $('.receipt');
const rw = document.createElement('div');
rw.className = 'receipt-shadow';
receipt.replaceWith(rw);
rw.append(receipt);

/* ------------------------------------------------------------------ *
 * Boot
 * ------------------------------------------------------------------ */
layout();
glitchWord($('#word'));
glitchWord($('#foot-word'), { min: 2.4, max: 5.5, burstEvery: 5 });
bars.forEach((b, j) => b.setAttribute('aria-selected', j === 0));
if (document.fonts) document.fonts.ready.then(initWave); else initWave();
startLoop();

// warm the cache for everything the hero will need next, once the page is idle
const idle = window.requestIdleCallback || ((f) => setTimeout(f, 1200));
addEventListener('load', () => idle(() => {
  PRODUCTS.slice(1).forEach((p) => load(p.src));
  Object.entries(SETS).forEach(([set, list]) => list.forEach((_, i) => load(letterUrl(set, i + 1))));
}));
