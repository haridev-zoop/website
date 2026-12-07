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
  const m = w < 760;
  // on phones, ignore height-only resizes (URL bar show/hide) so nothing jumps
  if (m && w === lastW && root.dataset.layout === 'm') return;
  lastW = w;
  const c = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const u = m ? c(w / 390, 0.82, 1.12) : c(Math.min(w / 1440, h / 900), 0.76, 1.2); // keep in step with index.html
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
  { mood: 'cobalt', meta: '#0651fc', lot: 3, name: 'Denim jacket · M', mrp: 3499, cur: 520, src: 'img/p-jacket.webp', h: 319.6, ax: 0.13, ay: 0.13, cx: 150.8, cy: 200.7, w: 225.7, r: -2.4 },
  { mood: 'bubblegum', meta: '#ff2f92', lot: 4, name: 'Red velvet low-tops · 9', mrp: 7999, cur: 760, src: 'img/p-sneaker.webp', h: 125.3, ax: 0.16, ay: 0.3, cx: 146, cy: 214, w: 312, r: -11 },
  { mood: 'marigold', meta: '#ff6a00', lot: 5, name: 'Eau de parfum · 100 ml', mrp: 4250, cur: 340, src: 'img/p-perfume.webp', h: 238.6, ax: 0.22, ay: 0.3, cx: 144, cy: 205, w: 168, r: 6 },
  { mood: 'lime', meta: '#ffb300', lot: 6, name: 'Cat-eye sunglasses', mrp: 2199, cur: 210, src: 'img/p-shades.webp', h: 129.8, ax: 0.05, ay: 0.42, cx: 145, cy: 212, w: 272, r: -9 },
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
  if (i === 0) { im.src = p.src; im.fetchPriority = 'high'; im.classList.add('is-on', 'is-first'); }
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
  // only ever retire layers *older* than this one. (Retiring "everything else" let a cancelled
  // wipe take out its newer sibling, leaving no sky layer at all: a grey, unpainted hero.)
  const done = () => { if (layer.isConnected) $$('.sky__base', sky).forEach((l) => l !== layer && +l.style.zIndex < +layer.style.zIndex && l.remove()); };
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
    prev.classList.remove('is-first');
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

  burst.classList.remove('is-on');
  rig.attach(i);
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
  rig.step(dt);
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
  if (k >= 1 && !paused.has('sold')) {
    paused.add('sold');
    slam('SOLD');
    setTimeout(() => { paused.delete('sold'); go(idx + 1); }, reduce ? 900 : 1750);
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
 * The MRP tag. A verlet thread is tied to a point on whichever lot is
 * showing; the tag hangs off its end. The lot floats and gets hit, and
 * the sky has a steady breeze with gusts, so the thread sags, whips and
 * settles on its own.
 * ------------------------------------------------------------------ */
const thread = $('.thread', device);
const tagEl = $('.tag', device);
const [tBase, tTwist] = $$('.thread__base, .thread__twist', thread);
const knot = $('.thread__knot', thread);
const RN = 10; // thread nodes
// The tag floats where it always did (left of the phone, text near-level) and just rides the air:
// no gravity. The thread is slack between the lot and the tag's eyelet and ripples in the wind.
const TAG_AT = { d: [-33.6, 163], m: [-6, 150] }; // tag centre, design px inside the device
const TAG_TILT = 82.4 * Math.PI / 180;             // tag axis points toward the lot, text reads ~level
const TAG_MID = [25.8, 63.5];                      // tag centre relative to its eyelet (unrotated)
const rig = (() => {
  const x = new Float32Array(RN), y = new Float32Array(RN), px = new Float32Array(RN), py = new Float32Array(RN);
  const A = { x: 0, y: 0 }, E = { x: 0, y: 0 };
  let t = 0, fresh = true, hideT = 0, cs = null, started = false;
  const anchor = () => {
    const p = PRODUCTS[idx], el = prodImgs[idx];
    cs = cs && cs.el === el ? cs : { el, st: getComputedStyle(el) };
    const st = cs.st, m = new DOMMatrix(st.transform === 'none' ? undefined : st.transform);
    const r = (parseFloat(st.rotate) || 0) * Math.PI / 180, sc = parseFloat(st.scale) || 1;
    const lx = (p.ax - 0.5) * p.w, ly = (p.ay - 0.5) * p.h;
    const qx = (m.a * lx + m.c * ly) * sc, qy = (m.b * lx + m.d * ly) * sc;
    A.x = p.cx + qx * Math.cos(r) - qy * Math.sin(r) + m.e;
    A.y = p.cy + qx * Math.sin(r) + qy * Math.cos(r) + m.f;
  };
  // where the tag is this instant: its resting spot, drifting and tilting a little with the breeze
  const tag = (gust) => {
    const mob = root.dataset.layout === 'm', k = mob ? 0.82 : 1, c = TAG_AT[mob ? 'm' : 'd'];
    const sw = reduce ? 0 : 1;
    const cx = c[0] + sw * (7 * Math.sin(t * 0.9) + 4 * Math.sin(t * 1.7 + 1) * gust);
    const cy = c[1] + sw * (6 * Math.sin(t * 1.1 + 2) + 3 * Math.sin(t * 2.1) * gust);
    const al = TAG_TILT + sw * (0.09 * Math.sin(t * 1.3 + 0.5) + 0.045 * Math.sin(t * 2.7) * gust);
    const co = Math.cos(al), si = Math.sin(al);
    E.x = cx - k * (TAG_MID[0] * co - TAG_MID[1] * si);
    E.y = cy - k * (TAG_MID[0] * si + TAG_MID[1] * co);
    return { al, k };
  };
  const place = () => {
    anchor(); tag(0.6);
    for (let i = 0; i < RN; i++) { const f = i / (RN - 1); x[i] = px[i] = A.x + (E.x - A.x) * f; y[i] = py[i] = A.y + (E.y - A.y) * f; }
  };
  return {
    attach() {
      device.classList.remove('is-rig');
      clearTimeout(hideT);
      fresh = true;
      hideT = setTimeout(() => { place(); fresh = false; device.classList.add('is-rig'); }, started ? 560 : 0);
      started = true;
    },
    step(dt) {
      if (fresh) return;
      dt = Math.min(dt / 1000, 1 / 30); t += dt;
      anchor();
      const gust = 0.62 + 0.38 * Math.sin(t * 0.7) * Math.sin(t * 0.31 + 1.3) + 0.22 * Math.sin(t * 1.9);
      const { al, k } = tag(gust);
      const dist = Math.hypot(E.x - A.x, E.y - A.y);
      const RL = Math.max(4, (dist * 1.16) / (RN - 1)); // a little slack, so the thread can ripple
      x[0] = A.x; y[0] = A.y; x[RN - 1] = E.x; y[RN - 1] = E.y;
      const steps = 2, h = dt / steps;
      for (let s = 0; s < steps; s++) {
        for (let i = 1; i < RN - 1; i++) {
          const vx = (x[i] - px[i]) * 0.985, vy = (y[i] - py[i]) * 0.985;
          px[i] = x[i]; py[i] = y[i];
          // air: a slow travelling wave pushes the thread sideways, no gravity at all
          const w = reduce ? 0 : Math.sin(t * 3.1 - i * 0.9) * 260 * gust, w2 = reduce ? 0 : Math.sin(t * 2.3 - i * 0.7 + 1) * 140;
          x[i] += vx + w2 * h * h;
          y[i] += vy + w * h * h;
        }
        for (let it = 0; it < 6; it++) {
          x[0] = A.x; y[0] = A.y; x[RN - 1] = E.x; y[RN - 1] = E.y;
          for (let i = 0; i < RN - 1; i++) {
            const dx = x[i + 1] - x[i], dy = y[i + 1] - y[i], d = Math.hypot(dx, dy) || 1e-3, e = (d - RL) / d;
            const a0 = i === 0 ? 0 : i === RN - 2 ? 1 : 0.5, a1 = i === RN - 2 ? 0 : i === 0 ? 1 : 0.5;
            x[i] += dx * e * a0; y[i] += dy * e * a0;
            x[i + 1] -= dx * e * a1; y[i + 1] -= dy * e * a1;
          }
        }
      }
      tagEl.style.translate = `${E.x.toFixed(2)}px ${E.y.toFixed(2)}px`;
      tagEl.style.rotate = `${al.toFixed(4)}rad`;
      tagEl.style.scale = String(k);
      let d = `M${x[0].toFixed(1)} ${y[0].toFixed(1)}`;
      for (let i = 1; i < RN - 1; i++) d += `Q${x[i].toFixed(1)} ${y[i].toFixed(1)} ${((x[i] + x[i + 1]) / 2).toFixed(1)} ${((y[i] + y[i + 1]) / 2).toFixed(1)}`;
      d += `L${x[RN - 1].toFixed(1)} ${y[RN - 1].toFixed(1)}`;
      tBase.setAttribute('d', d); tTwist.setAttribute('d', d);
      knot.setAttribute('cx', A.x.toFixed(1)); knot.setAttribute('cy', A.y.toFixed(1));
    },
  };
})();

/* ------------------------------------------------------------------ *
 * The gavel. Flies in, winds up, comes down on the lot: the phone takes
 * the hit, the stamp lands, then it swings back out.
 * ------------------------------------------------------------------ */
const hammer = $('.hammer');
const impact = $('.impact svg');
const HIT = 600; // ms from start to contact
function slam(stamp, onHit) {
  const hit = () => {
    lotcard.dataset.stamp = stamp;
    lotcard.classList.add('is-sold');
    burst.classList.remove('is-on'); void burst.offsetWidth; burst.classList.add('is-on');
    const pr = $('.prod.is-on', device);
    if (pr) { pr.classList.remove('is-hit'); void pr.offsetWidth; pr.classList.add('is-hit'); setTimeout(() => pr.classList.remove('is-hit'), 640); }
    onHit && onHit();
  };
  if (reduce) { hit(); return; }
  hammer.getAnimations().forEach((a) => a.cancel());
  hammer.animate(
    [
      { opacity: 0, translate: '-260px -230px', rotate: '-75deg', scale: 0.55, easing: 'cubic-bezier(.2,.8,.3,1.15)' },
      { opacity: 1, translate: '0 0', rotate: '-14deg', scale: 1, offset: 0.24, easing: 'cubic-bezier(.45,0,.55,1)' },
      { opacity: 1, translate: '-6px -10px', rotate: '-34deg', scale: 1.04, offset: 0.36, easing: 'cubic-bezier(.7,0,.95,.6)' }, // wind-up
      { opacity: 1, translate: '0 0', rotate: '52deg', scale: 1, offset: HIT / 1500, easing: 'cubic-bezier(.2,.9,.3,1)' }, // contact
      { opacity: 1, translate: '0 -4px', rotate: '30deg', scale: 1, offset: 0.48, easing: 'cubic-bezier(.5,0,.6,1)' }, // rebound
      { opacity: 1, translate: '0 0', rotate: '50deg', scale: 1, offset: 0.56 },
      { opacity: 1, translate: '0 0', rotate: '48deg', scale: 1, offset: 0.78, easing: 'cubic-bezier(.5,0,.9,.5)' },
      { opacity: 0, translate: '-220px -260px', rotate: '-50deg', scale: 0.7 },
    ],
    { duration: 1500, fill: 'none' },
  );
  setTimeout(() => {
    hit();
    buzz([45, 30, 90]);
    impact.animate(
      [{ opacity: 1, scale: 0.35 }, { opacity: 1, scale: 1, offset: 0.35 }, { opacity: 0, scale: 1.5 }],
      { duration: 480, easing: 'cubic-bezier(.15,.7,.3,1)' },
    );
    device.animate(
      [
        { translate: '0 0', rotate: '0deg' },
        { translate: '-9px 7px', rotate: '-2.2deg' },
        { translate: '8px -5px', rotate: '1.8deg' },
        { translate: '-6px 3px', rotate: '-1.1deg' },
        { translate: '4px -2px', rotate: '.6deg' },
        { translate: '-2px 1px', rotate: '-.2deg' },
        { translate: '0 0', rotate: '0deg' },
      ],
      { duration: 520, easing: 'cubic-bezier(.2,.6,.3,1)' },
    );
    $('.phone', device).animate([{ scale: '1 1' }, { scale: '1.03 .95' }, { scale: '1 1' }], { duration: 260, easing: 'ease-out' });
  }, HIT);
}

/* ------------------------------------------------------------------ *
 * Swipe to bid — a liquid-glass puck on a spring. It sticks for the
 * first few px, then tears free; heat builds behind it as fire, the puck
 * swells and trembles, and past 80% (or on a tap) the bid lands.
 * ------------------------------------------------------------------ */
const swipe = $('#swipe');
const knob = $('.swipe__knob', swipe);
const puck = $('.puck', swipe);
const label = $('.swipe__label', swipe);
const swipeText = $('.swipe__text', swipe);
const heatBar = $('.swipe__heat i', swipe);
const ring = $('.swipe__ring', swipe);
const fireCv = $('.swipe__fire', swipe);

const STICK = 22; // px of drag before the glass lets go
const S = { x: 0, v: 0, target: 0, k: 900, c: 45, heat: 0, stretch: 1, held: false, busy: false, auto: null, tick: 0, raf: 0, last: 0 };
let drag = null;

const knobMax = () => swipe.offsetWidth - knob.offsetWidth - 2 * knob.offsetLeft;
const spring = (k, zeta) => { S.k = k; S.c = 2 * Math.sqrt(k) * zeta; };
const buzz = (p) => { try { navigator.vibrate && navigator.vibrate(p); } catch {} };

/* fire sprites, rendered once */
const sprite = (stops, r = 32) => {
  const c = document.createElement('canvas');
  c.width = c.height = r * 2;
  const g = c.getContext('2d'), grad = g.createRadialGradient(r, r, 0, r, r, r);
  stops.forEach(([o, col]) => grad.addColorStop(o, col));
  g.fillStyle = grad; g.fillRect(0, 0, r * 2, r * 2);
  return c;
};
const SPR = reduce ? null : {
  core: sprite([[0, 'rgba(255,255,235,1)'], [0.3, 'rgba(255,236,150,.9)'], [0.65, 'rgba(255,170,40,.35)'], [1, 'rgba(255,120,0,0)']]),
  hot: sprite([[0, 'rgba(255,214,90,.95)'], [0.4, 'rgba(255,140,20,.7)'], [1, 'rgba(255,60,0,0)']]),
  flame: sprite([[0, 'rgba(255,120,10,.9)'], [0.45, 'rgba(255,60,0,.55)'], [1, 'rgba(220,20,0,0)']]),
  ember: sprite([[0, 'rgba(255,250,210,1)'], [0.35, 'rgba(255,190,60,.9)'], [1, 'rgba(255,90,0,0)']], 8),
};

/* A fire layer: a canvas that overhangs its host by (padL, padT) css px.
 * Particles live in the host's own coordinates; `m` scales flame size. */
function makeFire(cv, host, padL, padT, m = 1) {
  const fx = cv.getContext('2d');
  const parts = [];
  let k = 0;
  return {
    parts,
    size() {
      const s = host.getBoundingClientRect().width / host.offsetWidth || 1;
      const r = Math.min(2, devicePixelRatio || 1) * s;
      if (r === k && cv.width) return;
      k = r;
      cv.width = Math.round(cv.offsetWidth * r);
      cv.height = Math.round(cv.offsetHeight * r);
    },
    spawn(x, y, kind, heat, vx0 = 0) {
      if (!SPR || parts.length > 900) return;
      const ember = kind === 'ember';
      parts.push({
        x, y, kind,
        vx: vx0 + rand(-26, 26) * (ember ? 2.4 : 1) * m,
        vy: -rand(50, 120) * (0.6 + heat) * (ember ? 1.5 : 1) * m,
        life: 0, max: ember ? rand(0.6, 1.1) : rand(0.3, 0.55) * (0.8 + heat * 0.5),
        size: (ember ? rand(1.4, 3) : rand(6, 12) * (0.6 + heat * 0.8)) * m,
        seed: Math.random() * 6.28,
      });
    },
    draw(dt) {
      fx.setTransform(1, 0, 0, 1, 0, 0);
      fx.clearRect(0, 0, cv.width, cv.height);
      if (!parts.length) return;
      fx.setTransform(k, 0, 0, k, padL * k, padT * k);
      fx.globalCompositeOperation = 'lighter';
      for (let i = parts.length - 1; i >= 0; i--) {
        const p = parts[i];
        p.life += dt;
        const t = p.life / p.max;
        if (t >= 1) { parts.splice(i, 1); continue; }
        p.vy -= 160 * m * dt; // buoyancy
        p.vx *= 1 - 2.2 * dt;
        p.x += (p.vx + Math.sin(p.seed + p.life * 14) * 18 * m) * dt;
        p.y += p.vy * dt;
        if (p.kind === 'ember') {
          const r = p.size * (1 - t * 0.5);
          fx.globalAlpha = (1 - t) * (0.6 + 0.4 * Math.sin(p.seed + p.life * 40));
          fx.drawImage(SPR.ember, p.x - r * 3, p.y - r * 3, r * 6, r * 6);
          continue;
        }
        const spr = t < 0.22 ? SPR.core : t < 0.55 ? SPR.hot : SPR.flame;
        const r = p.size * (t < 0.2 ? 0.6 + t * 2 : 1 - (t - 0.2) * 0.85);
        const body = r * 2.6; // soft body: neighbours melt into one flame
        fx.globalAlpha = (1 - t) * 0.22;
        fx.drawImage(SPR.flame, p.x - body, p.y - body * 1.3, body * 2, body * 2.6);
        fx.globalAlpha = Math.min(0.7, (1 - t) * 1.1);
        fx.drawImage(spr, p.x - r, p.y - r * 1.6, r * 2, r * 3.2); // tall, tapered tongues
      }
      fx.globalAlpha = 1;
      fx.globalCompositeOperation = 'source-over';
    },
  };
}
const fire = makeFire(fireCv, swipe, 20, 110);
const spawn = fire.spawn;

function render(dt) {
  const max = knobMax(), R = knob.offsetWidth / 2, x0 = knob.offsetLeft;
  const p = Math.max(0, Math.min(1, S.x / max));
  const speed = Math.abs(S.v);

  // heat chases progress, quick up, slow to cool
  const want = swipe.classList.contains('is-done') ? 1 : p;
  S.heat += (want - S.heat) * Math.min(1, dt * (want > S.heat ? 9 : 3.2));
  const h = S.heat;

  // fire: from the puck's tail, thicker with heat and speed
  if (SPR && (S.held || S.auto || S.busy) && h > 0.04) {
    const cx = x0 + S.x + R, cy = knob.offsetTop + R;
    const n = (h * 170 + speed * 0.09) * dt * (S.busy ? 0.5 : 1);
    for (let i = 0; i < n || Math.random() < n - i; i++) {
      const back = Math.pow(Math.random(), 1.8) * Math.min(cx - x0, 30 + h * 130);
      spawn(cx - R * 0.5 - back, cy + rand(-R * 0.7, R * 0.3), 'flame', h * (1 - back / 300), -S.v * 0.12);
    }
    if (Math.random() < h * dt * 22) spawn(cx - R * 0.4, cy, 'ember', h, -S.v * 0.2);
  }

  // puck: grow, squash with speed, tremble with heat
  const grow = 1 + h * 0.3;
  const sq = Math.min(0.22, speed / 3600);
  const amp = reduce ? 0 : Math.pow(Math.max(0, h - 0.1), 1.4) * 3.6;
  const jx = amp ? rand(-amp, amp) : 0, jy = amp ? rand(-amp, amp) * 0.8 : 0, jr = amp ? rand(-amp, amp) * 1.6 : 0;
  const sx = grow * (1 + sq) * S.stretch, sy = grow * (1 - sq * 0.6) / Math.sqrt(S.stretch);
  const shift = (S.stretch - 1) * R; // stretch grows to the right, anchored at the left
  knob.style.transform = `translateX(${S.x}px)`;
  puck.style.transform = `translate(${jx + shift}px, ${jy}px) rotate(${jr}deg) scale(${sx}, ${sy})`;
  puck.style.setProperty('--heat', h.toFixed(3));
  heatBar.style.transform = `scaleX(${((x0 + S.x + R * 2.2) / swipe.offsetWidth).toFixed(4)})`;
  heatBar.style.opacity = Math.min(1, h * 1.8).toFixed(3);
  if (!swipe.classList.contains('is-done')) label.style.opacity = String(Math.max(0, 1 - p * 1.7));

  // haptic ticks every ~9% while you push
  if (S.held) {
    const tick = Math.floor(p * 11);
    if (tick > S.tick) buzz(Math.round(6 + p * 18));
    S.tick = tick;
  }
}

function frame(now) {
  const dt = Math.min(0.033, (now - S.last) / 1000 || 0.016);
  S.last = now;
  if (S.auto) { // tap / keyboard: the bid drives itself across
    const t = Math.min(1, (now - S.auto.t0) / 520);
    S.target = knobMax() * (t * t * (3 - 2 * t));
    if (t === 1) { S.auto = null; commit(); }
  }
  // spring integration (semi-implicit Euler, 2 substeps)
  for (let i = 0; i < 2; i++) {
    const h = dt / 2;
    S.v += (S.k * (S.target - S.x) - S.c * S.v) * h;
    S.x += S.v * h;
  }
  if (!S.held) S.stretch += (1 - S.stretch) * Math.min(1, dt * 18);
  render(dt);
  fire.draw(dt);
  const settled = !S.held && !S.auto && !S.busy && Math.abs(S.target - S.x) < 0.3 && Math.abs(S.v) < 4 && S.heat < 0.01 && !fire.parts.length;
  if (settled) {
    S.raf = 0; S.x = S.target; S.v = 0; S.heat = 0;
    render(0);
    swipe.classList.remove('is-live');
    return;
  }
  S.raf = requestAnimationFrame(frame);
}
function wake() {
  swipe.classList.add('is-live');
  fire.size();
  if (!S.raf) { S.last = performance.now(); S.raf = requestAnimationFrame(frame); }
}

function commit() {
  if (S.busy) return;
  S.busy = true; S.held = false;
  spring(1400, 0.5);
  S.target = knobMax();
  paused.add('bid');
  const amount = cur + 20;
  swipe.classList.add('is-done');
  swipeText.textContent = `You’re winning at ₹${inr(amount)}`;
  cur = amount;
  setText('cur', inr(cur));
  buzz([30, 40, 60]);
  if (!reduce) {
    // flash-over along the whole track
    const W = swipe.offsetWidth, cy = knob.offsetTop + knob.offsetHeight / 2;
    for (let i = 0; i < 110; i++) spawn(rand(16, W - 16), cy - rand(14, 30), 'flame', 0.8, rand(-30, 30)); // flash-over licks up off the track
    for (let i = 0; i < 26; i++) spawn(W - 40 + rand(-20, 20), cy, 'ember', 1.3, rand(-160, 120));
    ring.animate(
      [{ opacity: 1, transform: 'scale(.9)', borderWidth: '4px' }, { opacity: 0, transform: 'scale(2.3)', borderWidth: '1px' }],
      { duration: 620, easing: 'cubic-bezier(.15,.7,.3,1)' },
    );
  }
  slam('YOURS!');
  setTimeout(() => {
    swipe.classList.remove('is-done');
    spring(380, 0.42); // wobble home
    S.target = 0;
    S.busy = false;
    swipeText.innerHTML = 'Swipe to bid ₹<span data-f="bid"></span>';
    fields.bid = $('[data-f="bid"]', swipe);
    paused.delete('bid');
    go(idx + 1, true);
    wake();
  }, reduce ? 1500 : 2300);
  wake();
}

function autoBid() {
  if (S.busy || S.auto || drag) return;
  spring(900, 0.75);
  S.auto = { t0: performance.now() };
  wake();
}

knob.addEventListener('pointerdown', (e) => {
  if (S.busy || S.auto) return;
  knob.setPointerCapture(e.pointerId);
  const scale = swipe.getBoundingClientRect().width / swipe.offsetWidth;
  drag = { x0: e.clientX, scale, moved: false, free: false, from: S.x };
  S.held = true; S.tick = 0;
  spring(900, 0.75);
  paused.add('drag');
  buzz(8);
  wake();
});
knob.addEventListener('pointermove', (e) => {
  if (!drag) return;
  const max = knobMax();
  const dx = (e.clientX - drag.x0) / drag.scale + drag.from;
  if (Math.abs(dx - drag.from) > 4) drag.moved = true;
  if (!drag.free && dx < STICK) {
    // glued: the puck barely moves, the glass stretches toward your finger
    const k = Math.max(0, dx) / STICK;
    S.target = Math.max(0, dx) * 0.22;
    S.stretch = 1 + k * k * 0.32;
    return;
  }
  if (!drag.free) { drag.free = true; S.v += 900; buzz(14); } // tears free
  S.stretch += (1 - S.stretch) * 0.5;
  S.target = dx > max * 0.9 ? max : Math.max(0, Math.min(max, dx)); // magnet near the end
});
const endDrag = () => {
  if (!drag) return;
  const { moved } = drag;
  drag = null;
  S.held = false;
  paused.delete('drag');
  if (!moved) { autoBid(); return; }
  if (S.target > knobMax() * 0.8 || S.x > knobMax() * 0.8) commit();
  else { spring(380, 0.45); S.target = 0; wake(); }
};
knob.addEventListener('pointerup', endDrag);
knob.addEventListener('pointercancel', endDrag);
knob.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); autoBid(); } });
knob.addEventListener('click', (e) => { if (e.detail === 0) autoBid(); }); // keyboard-initiated click

/* ------------------------------------------------------------------ *
 * The little "swipe" pill in the manifesto: it nudges, you swipe.
 * Never moves on its own; same glass puck and fire as the hero.
 * ------------------------------------------------------------------ */
const mini = $('.mini-swipe');
if (mini) {
  const mPuck = $('i', mini), mText = $('b', mini), mHeat = $('.mini-swipe__heat', mini);
  const mf = makeFire($('canvas', mini), mini, 0, 0, 1);
  const M = { x: 0, v: 0, target: 0, k: 900, c: 45, heat: 0, held: false, done: false, raf: 0, last: 0 };
  let mDrag = null, mOverL = 0, mOverT = 0, mPad = 0;
  const mSpring = (k, z) => { M.k = k; M.c = 2 * Math.sqrt(k) * z; };
  const span = () => mini.offsetWidth - mPuck.offsetWidth - 2 * mPad;
  const geo = () => {
    const cs = getComputedStyle($('canvas', mini));
    mOverL = -parseFloat(cs.left); mOverT = -parseFloat(cs.top);
    mPad = mPuck.offsetLeft;
    mf.size();
  };
  function mFrame(now) {
    const dt = Math.min(0.033, (now - M.last) / 1000 || 0.016);
    M.last = now;
    const max = span(), R = mPuck.offsetWidth / 2, m = R / 29;
    for (let i = 0; i < 2; i++) { const h = dt / 2; M.v += (M.k * (M.target - M.x) - M.c * M.v) * h; M.x += M.v * h; }
    const p = Math.max(0, Math.min(1, M.x / max));
    const want = M.done ? 1 : p;
    M.heat += (want - M.heat) * Math.min(1, dt * (want > M.heat ? 10 : 3));
    const h = M.heat;
    if (SPR && M.held && h > 0.04) {
      const cx = mOverL + mPad + M.x + R, cy = mOverT + mPuck.offsetTop + R;
      const n = (h * 150 + Math.abs(M.v) * 0.08 * m) * dt;
      for (let i = 0; i < n || Math.random() < n - i; i++) {
        const back = Math.pow(Math.random(), 1.8) * Math.min(M.x + R * 0.4, R * (1 + h * 4));
        mf.spawn(cx - R * 0.5 - back, cy + rand(-R * 0.7, R * 0.3), 'flame', h * 0.9, -M.v * 0.12);
      }
      if (Math.random() < h * dt * 14) mf.spawn(cx - R * 0.4, cy, 'ember', h);
    }
    const amp = reduce ? 0 : Math.pow(Math.max(0, h - 0.1), 1.4) * 2.6 * m;
    const sq = Math.min(0.2, Math.abs(M.v) / (3600 * m));
    const g = 1 + h * 0.26;
    mPuck.style.transform = `translate(${M.x + (amp ? rand(-amp, amp) : 0)}px, ${amp ? rand(-amp, amp) * 0.8 : 0}px) rotate(${amp ? rand(-amp, amp) * 1.6 : 0}deg) scale(${g * (1 + sq)}, ${g * (1 - sq * 0.6)})`;
    mPuck.style.setProperty('--heat', h.toFixed(3));
    mHeat.style.transform = `scaleX(${((mPad + M.x + R * 2.2) / mini.offsetWidth).toFixed(4)})`;
    mHeat.style.opacity = Math.min(1, h * 1.8).toFixed(3);
    mText.style.opacity = String(Math.max(0, 1 - p * 1.5));
    mf.draw(dt);
    const settled = !M.held && !M.done && Math.abs(M.x - M.target) < 0.3 && Math.abs(M.v) < 4 && h < 0.01 && !mf.parts.length;
    if (settled) { M.raf = 0; M.x = M.target; M.heat = 0; mini.classList.remove('is-live'); return; }
    M.raf = requestAnimationFrame(mFrame);
  }
  const mWake = () => { mini.classList.add('is-live'); if (!M.raf) { geo(); M.last = performance.now(); M.raf = requestAnimationFrame(mFrame); } };
  function mCommit() {
    M.done = true; M.held = false;
    mSpring(1400, 0.5); M.target = span();
    mini.classList.add('is-hot');
    buzz([20, 30, 40]);
    if (SPR) {
      const R = mPuck.offsetWidth / 2, cy = mOverT + mPuck.offsetTop + R;
      for (let i = 0; i < 22; i++) mf.spawn(mOverL + rand(R * 2, mini.offsetWidth - R * 0.6), cy - rand(0, R * 0.5), 'flame', 0.45, rand(-20, 20));
      for (let i = 0; i < 10; i++) mf.spawn(mOverL + span() + R * 1.6, cy, 'ember', 1.2, rand(-120, 90));
    }
    setTimeout(() => { M.done = false; mini.classList.remove('is-hot'); mSpring(380, 0.42); M.target = 0; mWake(); }, 700);
  }
  mini.addEventListener('pointerdown', (e) => {
    if (M.done) return;
    e.preventDefault();
    mini.setPointerCapture(e.pointerId);
    geo();
    mDrag = { x0: e.clientX, from: M.x };
    M.held = true; mSpring(900, 0.75);
    mWake();
  });
  mini.addEventListener('pointermove', (e) => {
    if (!mDrag) return;
    const max = span(), dx = e.clientX - mDrag.x0 + mDrag.from;
    M.target = dx > max * 0.9 ? max : Math.max(0, Math.min(max, dx));
  });
  const mEnd = () => {
    if (!mDrag) return;
    mDrag = null;
    if (M.x > span() * 0.8 || M.target >= span()) mCommit();
    else { M.held = false; mSpring(380, 0.45); M.target = 0; mWake(); }
  };
  mini.addEventListener('pointerup', mEnd);
  mini.addEventListener('pointercancel', mEnd);
  addEventListener('resize', geo);
}

/* ------------------------------------------------------------------ *
 * Nav links: a slime blob that flows to whatever you hover. Each edge is
 * its own spring, so it stretches toward the target (lead edge fast, trail
 * edge dragging), thins out while stretched, wobbles, and throws a
 * droplet that pinches off and is reabsorbed.
 * ------------------------------------------------------------------ */
{
  const box = $('.nav__links');
  const goo = box && $('.nav__goo', box);
  const links = box ? $$('a', box) : [];
  if (goo && links.length && !reduce) {
    const bm = $('.blob--main', goo), bd = $('.blob--drop', goo);
    const B = { L: 0, R: 0, vL: 0, vR: 0, tL: 0, tR: 0, lead: 1, y: 0, h: 0, dx: 0, dv: 0, on: false, raf: 0, last: 0, t: 0, cur: null, off: 0 };
    const spring = (v, x, tgt, k, c, dt) => { v += (k * (tgt - x) - c * v) * dt; return [v, x + v * dt]; };
    const aim = (a) => { B.tL = a.offsetLeft; B.tR = a.offsetLeft + a.offsetWidth; B.y = a.offsetTop; B.h = a.offsetHeight; };
    function frame(now) {
      const dt = Math.min(0.032, (now - B.last) / 1000 || 0.016);
      B.last = now; B.t += dt;
      const right = B.lead > 0;
      [B.vR, B.R] = spring(B.vR, B.R, B.tR, right ? 560 : 190, right ? 27 : 15, dt);
      [B.vL, B.L] = spring(B.vL, B.L, B.tL, right ? 190 : 560, right ? 15 : 27, dt);
      const w = Math.max(6, B.R - B.L), tw = Math.max(6, B.tR - B.tL);
      const stretch = (w - tw) / tw;
      const sy = Math.max(0.74, Math.min(1.14, 1 - stretch * 0.32)); // volume-ish: long = thin
      const h = B.h * sy, top = B.y + (B.h - h) / 2;
      const t = B.t, wob = B.on ? 1 : 0.4;
      const r = (a, f, p) => (50 + a * wob * Math.sin(t * f + p)).toFixed(1);
      bm.style.cssText = `width:${w.toFixed(1)}px;height:${h.toFixed(1)}px;transform:translate(${B.L.toFixed(1)}px,${top.toFixed(1)}px);` +
        `border-radius:${r(9, 2.3, 0)}% ${r(9, 1.9, 1.7)}% ${r(9, 2.7, 3.1)}% ${r(9, 2.1, 4.4)}% / ${r(14, 1.7, 2)}% ${r(14, 2.4, 0.5)}% ${r(14, 2.0, 3.6)}% ${r(14, 1.5, 5)}%`;
      // droplet: lags the blob's centre, sags below it, only swells while things are moving
      const cx = (B.L + B.R) / 2;
      [B.dv, B.dx] = spring(B.dv, B.dx, cx, 70, 7.5, dt);
      const speed = Math.min(1, (Math.abs(B.vL) + Math.abs(B.vR)) / 900);
      const ds = 7 + speed * 10 + (B.on ? 2 : 0);
      bd.style.cssText = `width:${ds.toFixed(1)}px;height:${(ds * 1.1).toFixed(1)}px;border-radius:50%;transform:translate(${(B.dx - ds / 2).toFixed(1)}px,${(B.y + B.h * 0.72 + speed * 6).toFixed(1)}px);opacity:${B.on ? 1 : 0.0}`;
      const idle = !B.on && Math.abs(B.vL) + Math.abs(B.vR) < 4 && Math.abs(B.dv) < 4 && Math.abs(B.R - B.L) < tw + 2;
      if (idle && B.off && now > B.off) { B.raf = 0; goo.classList.remove('is-on'); return; }
      B.raf = requestAnimationFrame(frame);
    }
    const wake = () => { if (!B.raf) { B.last = performance.now(); B.raf = requestAnimationFrame(frame); } };
    function enter(a, px) {
      const first = !goo.classList.contains('is-on') || !B.cur;
      if (first) { // splat out of the pointer
        const x = Math.max(a.offsetLeft, Math.min(a.offsetLeft + a.offsetWidth, px ?? a.offsetLeft + a.offsetWidth / 2));
        B.L = x - 6; B.R = x + 6; B.vL = B.vR = 0; B.dx = x; B.dv = 0;
        aim(a); B.y = a.offsetTop; B.h = a.offsetHeight;
      }
      const prevC = (B.tL + B.tR) / 2;
      aim(a);
      if (!first) B.lead = (B.tL + B.tR) / 2 >= prevC ? 1 : -1;
      else B.lead = 1;
      B.cur = a; B.on = true; B.off = 0;
      links.forEach((l) => l.classList.toggle('is-hot', l === a));
      goo.classList.add('is-on');
      wake();
    }
    function leave() {
      B.on = false;
      links.forEach((l) => l.classList.remove('is-hot'));
      if (B.cur) { const c = (B.tL + B.tR) / 2; B.tL = c - 6; B.tR = c + 6; } // pull in to a droplet, then fade
      B.off = performance.now() + 260;
      goo.classList.remove('is-on');
      wake();
    }
    let lt = 0;
    links.forEach((a) => {
      a.addEventListener('pointerenter', (e) => { clearTimeout(lt); if (e.pointerType === 'touch') return; enter(a, e.clientX - box.getBoundingClientRect().left); });
      a.addEventListener('pointerleave', () => { lt = setTimeout(leave, 70); });
      a.addEventListener('focus', () => { clearTimeout(lt); enter(a); });
      a.addEventListener('blur', () => { lt = setTimeout(leave, 70); });
    });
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
glitchWord($('#word'), { min: 6, max: 13, burstEvery: 5 });
glitchWord($('#foot-word'), { min: 2.4, max: 5.5, burstEvery: 5 });
bars.forEach((b, j) => b.setAttribute('aria-selected', j === 0));
if (document.fonts) document.fonts.ready.then(initWave); else initWave();
rig.attach(0);
startLoop();

// warm the cache for everything the hero will need next, once the page is idle
const idle = window.requestIdleCallback || ((f) => setTimeout(f, 1200));
addEventListener('load', () => idle(() => {
  PRODUCTS.slice(1).forEach((p) => load(p.src));
  Object.entries(SETS).forEach(([set, list]) => list.forEach((_, i) => load(letterUrl(set, i + 1))));
}));
