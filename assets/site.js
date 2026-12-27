(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const wide = () => innerWidth >= 760;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mix = (a, b, t) => a + (b - a) * t;
const ease = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const top = $('.top'), box = $('.thing');
let bag = null; // everything that belongs to the page on the screen

/* ---------- top bar: contact buttons show at the top and when you scroll up ---------- */
const open = (o) => { top.classList.toggle('open', o); const m = $('.menu'); m.setAttribute('aria-expanded', String(o)); m.textContent = o ? 'Close' : 'Menu'; document.documentElement.style.overflow = o ? 'hidden' : ''; if (bag) tones(); };
$('.menu').addEventListener('click', () => open(!top.classList.contains('open')));
$$('.nav a, .reach a').forEach((a) => a.addEventListener('click', () => open(false)));
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && top.classList.contains('open')) { open(false); $('.menu').focus(); } });
let last = scrollY;
const bar = () => {
  const y = scrollY;
  top.classList.toggle('moved', y > 24);
  if (y < 90) top.classList.remove('slim'); else if (y > last + 5) top.classList.add('slim'); else if (y < last - 5) top.classList.remove('slim');
  if (Math.abs(y - last) > 5 || y < 90) last = y;
};
const toneAt = (y, all) => { if (!bag) return 'dark'; let t = 'dark'; for (const s of all ? bag.rooms : bag.tones) { const r = s.getBoundingClientRect(); if (r.top <= y && r.bottom > y) t = s.dataset.tone || s.dataset.room; } return t; };
const tones = () => { top.dataset.on = toneAt(30); };

/* ---------- the big word that changes ---------- */
const words = () => {
  const roll = $('.roll'); if (!roll) return;
  const all = $$('b', roll);
  all.forEach((b) => { b.innerHTML = Array.from(b.textContent).map((c, i) => `<i style="--i:${i}">${c}</i>`).join(''); });
  if (still) return;
  let n = 0;
  bag.clocks.push(setInterval(() => {
    if (document.hidden || scrollY > innerHeight) return;
    const old = all[n]; n = (n + 1) % all.length;
    old.classList.replace('on', 'off'); all[n].classList.remove('off'); void all[n].offsetWidth; all[n].classList.add('on');
    setTimeout(() => { old.style.visibility = 'hidden'; old.classList.remove('off'); setTimeout(() => { old.style.visibility = ''; }, 700); }, 640);
    bag.beat = 1; bag.mood = n;
  }, 2300));
};

/* ---------- the long line of words: faster when you scroll faster ---------- */
const belt = () => {
  if (still || !document.body.animate) return;
  const runs = $$('.belt div, .run div').map((el) => el.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-50%)' }], { duration: 24000, iterations: Infinity }));
  if (runs.length) bag.speed = (v) => runs.forEach((run) => { run.playbackRate = clamp(1 + v * 0.09, -9, 9); });
};

/* ---------- the 3D object: it travels from place to place and changes its shape on the way ---------- */
let art = null;
/* no graphics chip, or a very slow one: ready-made pictures of the same shapes */
const pictures = () => {
  const old = $('canvas', box); if (old) old.style.display = 'none';
  const one = () => { const i = new Image(); i.alt = ''; i.style.cssText = 'position:absolute;inset:4%;width:92%;height:92%;object-fit:contain;backface-visibility:hidden'; box.append(i); return i; };
  const A = one(), B = one(); const src = (n) => { const f = 'assets/shape/' + n + '.webp'; return (window.FILES && window.FILES[f]) || f; };
  const put = (el, n) => { if (el.dataset.n !== n) { el.dataset.n = n; el.src = src(n); } };
  return { flat: true, warm: (n) => { new Image().src = src(n); }, draw: (s) => {
    put(A, s.a); put(B, s.b); const half = s.t < 0.5;
    A.style.visibility = half ? 'visible' : 'hidden'; B.style.visibility = half ? 'hidden' : 'visible';
    A.style.transform = `perspective(900px) rotateY(${s.t * 180}deg)`; B.style.transform = `perspective(900px) rotateY(${(s.t - 1) * 180}deg)`;
  } };
};
const director = () => {
  const spots = $$('main [data-slot]');
  if (!spots.length) { box.classList.remove('on'); return; }
  const canvas = $('canvas', box), glow = $('.glow', box), shade = $('.shade', box), cards = $$('main .card');
  let S = 0, vh = 0, list = [], seq = [], q = 1, slow = 0, seen = 0, looping = false, t0 = 0;
  const page = (el) => { let y = 0; while (el) { y += el.offsetTop; el = el.offsetParent; } return y; };
  const measure = () => {
    vh = innerHeight;
    S = Math.round(wide() ? Math.min(innerWidth * 0.62, vh * 1.02, 980) : Math.min(innerWidth * 1.16, vh * 0.62));
    box.style.width = box.style.height = S + 'px';
    const px = Math.round(S * Math.min(devicePixelRatio || 1, wide() ? 1.75 : 2) * q);
    if (canvas.width !== px) canvas.width = canvas.height = px;
    list = []; seq = [];
    spots.forEach((el, i) => {
      const names = el.dataset.slot.trim().split(' '), st = el.closest('.stage');
      const spot = { el, i: seq.length, names };
      seq.push(...names);
      if (st) {
        const cs = getComputedStyle(st), pin = parseFloat(cs.top) || 0, a = page(st.parentElement), home = st.closest('.deck, .show');
        spot.a = a + (parseFloat(cs.marginTop) || 0) - pin; spot.b = a + st.parentElement.offsetHeight - st.offsetHeight - pin; spot.scenes = $$('.scene', home); spot.deck = home.classList.contains('deck');
      } else {
        const c = page(el) + el.offsetHeight / 2;
        spot.a = i ? c - vh * 0.72 : -1; spot.b = i === spots.length - 1 && i ? 1e9 : Math.max(0, c - vh * 0.42);
      }
      list.push(spot);
    });
  };
  const S0 = { m: 0, nod: 0, glad: 0, x: 0, y: 0, k: 0, light: 0, near: 0, px: 0, py: 0, yaw: 0, pitch: 0, tap: 0, tx: 0, ty: 0, intro: 0, first: true };
  const hand = { x: innerWidth * 0.7, y: innerHeight * 0.4, on: 0, d: 0 };
  const place = (r) => ({ x: r.left + r.width / 2, y: r.top + r.height / 2, k: Math.min(r.width, r.height) / (S * 0.86) });
  const frame = (now) => {
    looping = false;
    if (!bag || bag.dead) return;
    const dt = Math.min(0.05, (now - (seen || now)) / 1000 || 0.016); seen = now; if (!t0) t0 = now;
    const y = scrollY;
    let n = 0; while (n < list.length - 1 && y > list[n].b) n++;
    let from = list[n], to = list[n], t = 0, size = 1;
    if (n && y < list[n].a) {
      from = list[n - 1]; to = list[n]; const gap = to.a - from.b;
      if (n === 1 && to.scenes) t = clamp((y - from.b) / gap);
      /* a long way: it gets small, disappears, and comes back at the next place */
      else if (y - from.b < vh * 0.5) { size = 1 - ease(0.05, 1, (y - from.b) / (vh * 0.5)); to = from; }
      else { size = ease(0, 0.95, 1 - (to.a - y) / (vh * 0.5)); from = to; }
    }
    const A = place(from.el.getBoundingClientRect()), B = from === to ? A : place(to.el.getBoundingClientRect());
    /* which shape */
    const inside = (s) => {
      if (!s.scenes) return s.i;
      const line = s.deck ? A.y + vh * 0.03 : vh * (wide() ? 0.5 : 0.78), soft = vh * (s.deck ? 0.16 : 0.13); let m = s.i;
      s.scenes.forEach((c, k) => { if (k) m += ease(-soft, soft, line - c.getBoundingClientRect().top); });
      return m;
    };
    const goal = from === to ? inside(from) : mix(inside(from), inside(to), ease(0.12, 0.8, t));
    const slowly = (a, b, s) => mix(a, b, still ? 1 : 1 - Math.pow(1 - s, dt * 60));
    if (S0.first || size < 0.02) S0.m = goal; S0.m = slowly(S0.m, goal, 0.13);
    cards.forEach((c, k) => { const nx = cards[k + 1]; if (nx) { const h = c.offsetHeight, p = clamp((c.getBoundingClientRect().top + h - nx.getBoundingClientRect().top) / h); c.style.transform = p > 0 && !still ? `scale(${(1 - 0.07 * p).toFixed(4)})` : ''; } });
    const x = mix(A.x, B.x, ease(0, 1, t)), yy = mix(A.y, B.y, t) , k = mix(A.k, B.k, ease(0, 1, t));
    S0.intro = still ? 1 : Math.min(1, S0.intro + dt / 1.1);
    const pop = S0.intro >= 1 ? 1 : 1 - Math.pow(2, -9 * S0.intro) * Math.cos(S0.intro * 7.5) * 0.62;
    const hum = still ? 0 : Math.sin(now * 0.0011) * vh * 0.008;
    /* light: black room or white room */
    const lit = toneAt(clamp(yy, 0, vh - 1), true) === 'light' ? 1 : 0;
    S0.light = S0.first ? lit : slowly(S0.light, lit, 0.16);
    /* the finger or the mouse */
    hand.on = Math.max(0, hand.on - dt * (hand.d ? 0 : wide() ? 0.25 : 0.9));
    const R = S * k * 0.41 || 1, hx = (hand.x - x) / R, hy = -(hand.y - yy) / R;
    S0.near = slowly(S0.near, clamp(hand.on) * Math.exp(-Math.max(0, Math.hypot(hx, hy) - 0.7) * 2), 0.12);
    S0.px = slowly(S0.px, clamp(hx, -1.3, 1.3), 0.14); S0.py = slowly(S0.py, clamp(hy, -1.3, 1.3), 0.14);
    const wx = clamp((hand.x - x) / innerWidth, -1, 1) * clamp(hand.on * 2), wy = clamp((hand.y - yy) / vh, -1, 1) * clamp(hand.on * 2);
    const sway = still ? -0.32 : Math.sin(now * 0.0007) * 0.34 - 0.1;
    S0.yaw = slowly(S0.yaw, sway + wx * 1.1, 0.09); S0.pitch = slowly(S0.pitch, 0.13 + wy * 0.7 + (still ? 0 : Math.sin(now * 0.0009) * 0.06), 0.09);
    if (bag.beat) { bag.beat = 0; S0.nod = 0.0001; }
    if (S0.nod) { S0.nod += dt; if (S0.nod > 1.6) S0.nod = 0; }
    S0.glad = Math.max(0, S0.glad - dt);
    const nod = S0.nod ? Math.sin(S0.nod * 9) * Math.exp(-S0.nod * 3.2) * 0.2 : 0;
    if (S0.tap) { S0.tap += dt; if (S0.tap > 2) S0.tap = 0; }
    S0.first = false;
    const lo = clamp(Math.floor(S0.m), 0, seq.length - 1), hi = Math.min(seq.length - 1, lo + 1), f = S0.m - lo;
    const u = f < 0.004 ? 0 : f > 0.996 ? 1 : f;
    box.style.transform = `translate3d(${(x - S / 2).toFixed(1)}px,${(yy - S / 2 + hum).toFixed(1)}px,0) scale(${(k * pop * size).toFixed(4)})`;
    glow.style.opacity = ((1 - S0.light) * size).toFixed(3); shade.style.opacity = (S0.light * size).toFixed(3);
    const seen2 = yy > -S * k && yy < vh + S * k && size > 0.005;
    box.style.visibility = size > 0.005 ? '' : 'hidden';
    if (seen2) {
      art.draw({ a: seq[lo], b: seq[hi], t: seq[lo] === seq[hi] ? 0 : u, time: (now - t0) / 1000 + 3, light: S0.light, yaw: S0.yaw + (seq[lo] === seq[hi] ? 0 : ease(0, 1, u) * Math.PI * 2), pitch: S0.pitch + nod, mood: S0.glad > 0 ? 4 : n === 0 ? bag.mood : n === list.length - 1 ? 2 : 4, lx: clamp(S0.px * 0.9 * clamp(hand.on * 3) + (still ? 0 : Math.sin(now * 0.0006) * 0.35)), ly: clamp(S0.py * 0.8 * clamp(hand.on * 3), -1, 1),
        px: S0.px, py: S0.py, near: S0.near, tap: S0.tap, tx: S0.tx, ty: S0.ty });
      /* a slow phone gets fewer pixels, not fewer pictures */
      if (dt > 0.042) slow++; else slow = Math.max(0, slow - 0.5);
      if (slow > 14) { slow = 0; if (q > 0.5) { q *= 0.72; measure(); } else if (!art.flat) { art = pictures(); measure(); } }
    }
    const settled = (still || art.flat) && Math.abs(S0.m - goal) < 0.002 && S0.intro >= 1 && Math.abs(S0.light - lit) < 0.01;
    if (seen2 && !settled) again();
  };
  const again = () => { if (!looping && !document.hidden) { looping = true; requestAnimationFrame(frame); } };
  const on = (t, n, f, o = {}) => t.addEventListener(n, f, { signal: bag.stop.signal, passive: true, ...o });
  on(window, 'scroll', again); on(document, 'visibilitychange', () => { seen = 0; again(); });
  let w = innerWidth;
  on(window, 'resize', () => { if (innerWidth !== w || wide()) { w = innerWidth; } measure(); again(); });
  on(window, 'pointermove', (e) => { if (e.pointerType === 'mouse') { hand.x = e.clientX; hand.y = e.clientY; hand.on = 1; } });
  const touch = (e) => { const p = e.touches[0]; if (p) { hand.x = p.clientX; hand.y = p.clientY; hand.on = 1; hand.d = 1; } };
  on(window, 'touchstart', touch); on(window, 'touchmove', touch); on(window, 'touchend', () => { hand.d = 0; });
  spots.forEach((el) => on(el, 'pointerdown', (e) => {
    const r = el.getBoundingClientRect(), R = Math.min(r.width, r.height) * 0.47;
    S0.tx = clamp((e.clientX - r.left - r.width / 2) / R, -1, 1); S0.ty = clamp(-(e.clientY - r.top - r.height / 2) / R, -1, 1); S0.tap = 0.0001; S0.glad = 1.8; again();
  }));
  const ro = new ResizeObserver(() => { measure(); again(); }); ro.observe($('main')); bag.ends.push(() => ro.disconnect());
  measure(); box.classList.add('on'); again();
  /* make the other shapes ready while nothing else happens */
  const rest = seq.slice(1); const later = window.requestIdleCallback || ((f) => setTimeout(f, 120));
  const one = () => { const s = rest.shift(); if (s && !(bag && bag.dead)) { art.warm(s); later(one); } }; later(one);
};

/* ---------- small things ---------- */
const copy = () => $$('.copy').forEach((b) => b.addEventListener('click', () => {
  const say = (t) => { const o = b.dataset.t || (b.dataset.t = b.textContent); b.textContent = t; setTimeout(() => { b.textContent = o; }, 2000); };
  const hand = () => { const t = document.createElement('textarea'); t.value = b.dataset.copy; document.body.append(t); t.select(); try { say(document.execCommand('copy') ? 'Copied' : b.dataset.copy); } catch (e) { say(b.dataset.copy); } t.remove(); };
  if (navigator.clipboard) navigator.clipboard.writeText(b.dataset.copy).then(() => say('Copied'), hand); else hand();
}));
const clock = () => { const all = $$('.lhr'); if (!all.length) return; const f = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Karachi' }); const go = () => all.forEach((e) => { e.textContent = f.format(new Date()).toLowerCase(); }); go(); bag.clocks.push(setInterval(go, 20000)); };

/* ---------- the AI chat icon (EnrollAI). Its look and its answers are set in its own settings. ---------- */
const chat = () => {
  if (window.TEST_PAGE || document.getElementById('ai-chat')) return;
  const s = document.createElement('script'); s.id = 'ai-chat'; s.src = 'https://enrollai.server3.purelogics.net/static/widget.js?v=3'; s.setAttribute('data-chat-uuid', '1b1c62a6-6dba-4956-a58a-84fdd233ad41'); s.setAttribute('data-host', 'https://enrollai.server3.purelogics.net'); document.body.append(s);
};
/* it comes with the first touch, scroll or mouse move, so it never slows down the first screen */
const first = () => { ['scroll', 'pointermove', 'touchstart', 'keydown'].forEach((n) => removeEventListener(n, first)); chat(); };
addEventListener('load', () => { ['scroll', 'pointermove', 'touchstart', 'keydown'].forEach((n) => addEventListener(n, first, { passive: true })); setTimeout(first, 6000); });

/* ---------- a project's name grows into the title of its page ---------- */
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href$=".html"]'); if (!a) return;
  const n = a.getAttribute('href').replace('.html', ''); $$('.pname').forEach((x) => { x.style.viewTransitionName = x.dataset.n === n ? 'pname' : ''; });
});
if (document.querySelector('.project h1.pname')) $('.project h1.pname').style.viewTransitionName = 'pname';

const mount = () => {
  if (bag) { bag.dead = true; bag.stop.abort(); bag.clocks.forEach(clearInterval); bag.ends.forEach((f) => f()); }
  bag = { tones: $$('main [data-tone]'), rooms: $$('main [data-tone], main [data-room]'), clocks: [], ends: [], stop: new AbortController(), dead: false, beat: 0, mood: 0, speed: null };
  words(); belt(); copy(); clock(); bar(); tones();
  const mine = bag, go = () => { if (!mine.dead) director(); };
  if (art) go(); else if (window.Thing) window.Thing.make($('canvas', box), { any: window.anyChip }, (t) => { art = t || pictures(); go(); });
  else { const s = document.createElement('script'); s.src = 'assets/object.js?v=26e96d23'; s.onload = () => window.Thing.make($('canvas', box), { any: window.anyChip }, (t) => { art = t || pictures(); if (bag) director(); }); document.head.append(s); }
};
let was = scrollY, v = 0, tick = false;
const after = () => { tick = false; v = mix(v, scrollY - was, 0.4); was = scrollY; if (bag.speed) bag.speed(v); if (Math.abs(v) > 0.3) { tick = true; requestAnimationFrame(after); } };
addEventListener('scroll', () => { bar(); tones(); if (!tick) { tick = true; requestAnimationFrame(after); } }, { passive: true });
addEventListener('resize', () => { bar(); tones(); });
window.Site = { mount };
if (document.readyState === 'complete') mount(); else addEventListener('load', mount);
})();
