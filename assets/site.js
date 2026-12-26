(() => {
const root = document.querySelector('.site');
const html = document.documentElement;
const $ = (s, el = root) => Array.from(el.querySelectorAll(s));
const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const seen = 'IntersectionObserver' in window;

/* Sample runs: press one, or watch all three once. */
const stages = $('.stage');
const order = ['call', 'student', 'leads'];
let auto = !still;
let timer = 0;
let inView = true;
const play = (k) => {
  stages.forEach((st) => {
    st.dataset.run = k;
    $('.tab', st).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.go === k)));
    st.classList.remove('go');
    void st.offsetWidth;
    st.classList.add('go');
  });
};
const next = (i) => {
  window.clearTimeout(timer);
  if (!auto || i > 3) return;
  timer = window.setTimeout(() => {
    if (!auto) return;
    if (!inView || document.hidden) { next(i); return; }
    play(order[i % 3]);
    next(i + 1);
  }, 8600);
};
stages.forEach((st) => $('.tab', st).forEach((b) => b.addEventListener('click', () => {
  auto = false;
  window.clearTimeout(timer);
  play(b.dataset.go);
})));
if (stages.length) {
  if (seen) new IntersectionObserver((es) => { inView = es.some((e) => e.isIntersecting); }).observe($('.hero')[0]);
  next(1);
}

/* Small demos start when you reach them. Sound waves only move while you can see them. */
if (!still && seen) {
  const once = new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add('in'); once.unobserve(e.target); }
  }), { threshold: 0.35 });
  $('.pi, .chat, .call, .match, .urdu, .ros, .flow li').forEach((d) => once.observe(d));
  const waves = new IntersectionObserver((es) => es.forEach((e) => e.target.classList.toggle('live-wave', e.isIntersecting)));
  $('.bars, .wave').forEach((w) => waves.observe(w));
}

/* Phone menu */
const bar = $('.bar')[0];
const menu = $('.menu')[0];
const open = (o) => { bar.classList.toggle('open', o); menu.setAttribute('aria-expanded', String(o)); };
menu.addEventListener('click', () => open(!bar.classList.contains('open')));
$('.sheet a').forEach((a) => a.addEventListener('click', () => open(false)));
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && bar.classList.contains('open')) { open(false); menu.focus(); }
});

/* Day and night. The new colours open as a circle from the button. */
const theme = $('.theme')[0];
const mark = () => theme.setAttribute('aria-pressed', String(html.classList.contains('night')));
mark();
theme.addEventListener('click', () => {
  const flip = () => {
    const night = html.classList.toggle('night');
    mark();
    try { localStorage.setItem('theme', night ? 'night' : 'day'); } catch (e) { /* the choice is just not remembered */ }
  };
  if (still || !document.startViewTransition) { flip(); return; }
  const r = theme.getBoundingClientRect();
  const x = r.left + r.width / 2;
  const y = r.top + r.height / 2;
  const far = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
  html.classList.add('flip');
  const vt = document.startViewTransition(flip);
  vt.ready.then(() => {
    html.animate({ clipPath: ['circle(0 at ' + x + 'px ' + y + 'px)', 'circle(' + far + 'px at ' + x + 'px ' + y + 'px)'] },
      { duration: 620, easing: 'cubic-bezier(.4,0,.2,1)', pseudoElement: '::view-transition-new(root)' });
  }).catch(() => {});
  vt.finished.finally(() => html.classList.remove('flip'));
});

/* Skills: light up the projects that use the skill */
const chips = $('.chip');
const lit = $('.lit li');
chips.forEach((c) => c.addEventListener('click', () => {
  chips.forEach((x) => x.setAttribute('aria-pressed', String(x === c)));
  const keys = c.dataset.p.split(' ');
  lit.forEach((l) => l.classList.toggle('on', keys.includes(l.dataset.k)));
  $('.sk-n')[0].textContent = c.textContent;
  $('.sk-c')[0].textContent = 'used in ' + keys.length + (keys.length === 1 ? ' place' : ' places');
}));

/* Copy the email */
$('.copy').forEach((b) => b.addEventListener('click', () => {
  const status = $('[role=status]')[0];
  const ok = () => {
    b.classList.add('done');
    status.textContent = 'Email copied';
    window.setTimeout(() => { b.classList.remove('done'); status.textContent = ''; }, 2200);
  };
  const byHand = () => {
    const t = document.createElement('textarea');
    t.value = b.dataset.copy;
    document.body.appendChild(t);
    t.select();
    try { if (document.execCommand('copy')) ok(); } catch (e) { /* the address is still on the page */ }
    t.remove();
  };
  if (navigator.clipboard) navigator.clipboard.writeText(b.dataset.copy).then(ok, byHand); else byHand();
}));

/* The time in Lahore */
const clocks = $('.lhr');
if (clocks.length) {
  const tick = () => {
    const now = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Karachi' }).format(new Date()).toLowerCase();
    clocks.forEach((e) => { e.textContent = now; });
  };
  tick();
  window.setInterval(tick, 30000);
}

/* A project's name grows into the title of its page */
const grow = $('[data-go-to]');
const calm = () => $('[data-t]').forEach((t) => { t.style.viewTransitionName = ''; });
grow.forEach((a) => a.addEventListener('click', () => {
  calm();
  const t = $('[data-t]', a)[0] || $('[data-t]', a.closest('article, li') || a)[0];
  const title = $('.pname')[0];
  if (!t) return;
  if (title) title.style.viewTransitionName = 'none';
  t.style.viewTransitionName = 'pname';
}));
window.addEventListener('pageshow', () => { calm(); const title = $('.pname')[0]; if (title) title.style.viewTransitionName = ''; });
})();
