// Spanish lives in the HTML; English in data-en. Swap without reloading.
const meta = {
  es: { title: document.title, desc: document.querySelector('meta[name=description]').content },
  en: {
    title: 'Garbí Estudio Alicante · Websites for businesses in PAU 5 and Playa de San Juan',
    desc: 'Garbí Estudio, Alicante: simple bilingual websites, Google Business Profile and maintenance for businesses in PAU 5 and Playa de San Juan.'
  }
};

function setLang(lang) {
  document.querySelectorAll('[data-en]').forEach(el => {
    if (!el.dataset.es) el.dataset.es = el.textContent;
    el.textContent = el.dataset[lang];
  });
  document.documentElement.lang = lang;
  document.title = meta[lang].title;
  document.querySelector('meta[name=description]').content = meta[lang].desc;
  document.querySelectorAll('[data-lang]').forEach(b => b.setAttribute('aria-pressed', b.dataset.lang === lang));
  document.dispatchEvent(new Event('langchange'));
}
document.querySelectorAll('[data-lang]').forEach(b => b.addEventListener('click', () => setLang(b.dataset.lang)));

// Mobile menu: a native popover; only closing it after a choice needs code.
const menu = document.getElementById('menu');
menu.addEventListener('click', e => { if (e.target.closest('a') && menu.matches(':popover-open')) menu.hidePopover(); });

// Underline the link of the section that crosses the middle of the screen.
const navLinks = [...menu.querySelectorAll('a')];
const spy = new IntersectionObserver(entries => entries.forEach(e => {
  const link = navLinks.find(a => a.hash === '#' + e.target.id);
  if (e.isIntersecting) link.setAttribute('aria-current', 'true'); else link.removeAttribute('aria-current');
}), { rootMargin: '-50% 0px -50% 0px' });
navLinks.forEach(a => spy.observe(document.querySelector(a.hash)));

// Card illustrations play once, when each card comes into view.
document.documentElement.classList.add('js');
const play = new IntersectionObserver(entries => entries.forEach(e => {
  if (e.isIntersecting) { e.target.classList.add('is-in'); play.unobserve(e.target); }
}), { threshold: 0.4 });
document.querySelectorAll('.card').forEach(c => play.observe(c));

if (window.gsap && window.ScrollTrigger && window.Lenis) {
  gsap.registerPlugin(ScrollTrigger);

  // Pinned sections only where there is room for them; everywhere else the plain CSS layout stands.
  gsap.matchMedia().add('(min-width: 1000px) and (min-height: 640px) and (prefers-reduced-motion: no-preference)', () => {
    const root = document.documentElement;
    const $$ = s => gsap.utils.toArray(s);
    const off = new AbortController();
    const on = (el, ev, fn) => el.addEventListener(ev, fn, { signal: off.signal });
    root.classList.add('pinned');

    const lenis = new Lenis();
    const tick = t => lenis.raf(t * 1000);
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    // 01 · Webs: a fan of folders. `pos` runs from 0 to 5; each folder sits by its distance to it.
    const folders = $$('.folder');
    const last = folders.length - 1;
    const countN = document.querySelector('.count-n');
    const countName = document.querySelector('.count b');
    let front = 0;
    const paintCount = () => {
      countN.textContent = String(front + 1).padStart(2, '0');
      countName.textContent = folders[front].querySelector('h3').textContent;
    };
    const rest = gsap.parseEase('power2.inOut');
    const paintFan = progress => {
      const raw = progress * last;
      const i = Math.floor(raw);
      // Each folder rests at the front for part of the scroll before the next one takes over.
      const pos = i + rest(gsap.utils.clamp(0, 1, (raw - i - 0.2) / 0.6));
      folders.forEach((f, n) => {
        const d = n - pos, a = Math.abs(d);
        gsap.set(f, { xPercent: d * 27, yPercent: Math.min(a, 1) * 3 + a * a * 3.2, rotation: d * 8, scale: 1 - Math.min(a, 1) * 0.07, zIndex: 100 - Math.round(a * 10) });
      });
      gsap.set('.bar span', { scaleX: (pos + 1) / folders.length });
      if (Math.round(pos) !== front) { front = Math.round(pos); paintCount(); }
    };
    front = 0; paintCount(); paintFan(0);
    const pin = (trigger, end, vars) => ScrollTrigger.create({ trigger, pin: true, start: 'top top', end, invalidateOnRefresh: true, ...vars });
    const pins = {
      webs: pin('#webs', () => '+=' + innerHeight * 3.2, { onUpdate: s => paintFan(s.progress), onRefresh: s => paintFan(s.progress) })
    };

    // 02 · How we work: steps light up while the inbox fills.
    const steps = $$('.steps li');
    const msgs = $$('.msg');
    const inbox = gsap.timeline({ defaults: { duration: 0.6, ease: 'power2.out' } })
      .fromTo('.steps', { '--fill': 0 }, { '--fill': 1, duration: 5, ease: 'none' }, 0);
    [0.2, 1.5, 2.5, 3.7].forEach((at, i) => inbox.from(msgs[i], { autoAlpha: 0, y: 28 }, at));
    const paintSteps = s => {
      const now = s.progress < 0.28 ? 0 : s.progress < 0.7 ? 1 : 2;
      steps.forEach((li, i) => li.classList.toggle('is-on', i <= now));
    };
    pins.como = pin('#como', () => '+=' + innerHeight * 2, { animation: inbox, scrub: true, onUpdate: paintSteps, onRefresh: paintSteps });

    // 03 · What's included: the row of cards slides sideways.
    const cards = document.querySelector('.cards');
    const travel = () => cards.scrollWidth - cards.clientWidth;
    pins.incluye = pin('#incluye', () => '+=' + travel() * 1.3, { animation: gsap.to(cards, { x: () => -travel(), ease: 'none' }), scrub: true });

    // Anchors: a pinned section moves with the scroll, so jump to where its pin starts.
    const go = (hash, immediate) => {
      const el = hash.length > 1 && document.getElementById(hash.slice(1));
      if (!el) return false;
      const n = folders.indexOf(el);
      const st = n < 0 ? pins[el.id] : pins.webs;
      const y = !st ? el.getBoundingClientRect().top + scrollY - (el.id === 'contacto' ? 72 : 0)
        : n < 0 ? st.start : st.start + (st.end - st.start) * n / last;
      lenis.scrollTo(y, { immediate, force: true });
      el.tabIndex = -1;
      el.focus({ preventScroll: true });
      return true;
    };
    on(document, 'click', e => {
      const a = e.target.closest('a[href^="#"]');
      if (!a || e.metaKey || e.ctrlKey || e.shiftKey || !go(a.hash)) return;
      e.preventDefault();
      history.pushState(null, '', a.hash);
    });
    on(window, 'popstate', () => go(location.hash || '#inicio', true));
    on(window, 'load', () => { ScrollTrigger.refresh(); if (location.hash) go(location.hash, true); });
    on(document, 'langchange', () => { paintCount(); ScrollTrigger.refresh(); });

    return () => {
      off.abort();
      root.classList.remove('pinned');
      gsap.ticker.remove(tick);
      lenis.destroy();
      gsap.set([...folders, '.bar span', cards], { clearProps: 'all' });
      steps.forEach(li => li.classList.remove('is-on'));
    };
  });
}
