// Spanish lives in the HTML; English in data-en. Swap without reloading.
const meta = {
  es: { title: document.title, desc: document.querySelector('meta[name=description]').content },
  en: {
    title: 'Garbí Estudio Alicante · Websites for businesses in PAU 5 and Playa de San Juan',
    desc: 'Garbí Estudio, Alicante: simple bilingual websites, Google Business Profile and maintenance for businesses in PAU 5 and Playa de San Juan.'
  }
};
let lang = 'es';

function setLang(next) {
  lang = next;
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

// Before / after: a native range input gives mouse, touch and keyboard for free.
const compare = document.querySelector('.compare');
const range = document.querySelector('.compare-range');
const setPos = v => compare.style.setProperty('--pos', v);
range.addEventListener('input', () => setPos(range.value));

// Examples: desktop / mobile view. `swap` is replaced by an animated version when motion is allowed.
const demos = document.querySelector('.demos');
const viewButtons = document.querySelectorAll('[data-view]');
let swap = mobile => demos.classList.toggle('is-mobile', mobile);
viewButtons.forEach(b => b.addEventListener('click', () => {
  const mobile = b.dataset.view === 'mobile';
  if (demos.classList.contains('is-mobile') === mobile) return;
  viewButtons.forEach(x => x.setAttribute('aria-pressed', x === b));
  swap(mobile);
}));

// Pause control: its label depends on both the state and the language.
const pauseBtn = document.querySelector('.pause');
const pauseLabels = { es: ['Pausar', 'Reanudar'], en: ['Pause', 'Play'] };
const paintPause = () => { pauseBtn.querySelector('span').textContent = pauseLabels[lang][pauseBtn.getAttribute('aria-pressed') === 'true' ? 1 : 0]; };
pauseBtn.setAttribute('aria-pressed', 'false');
document.addEventListener('langchange', paintPause);

if (window.gsap && window.ScrollTrigger) {
  gsap.registerPlugin(ScrollTrigger);
  document.addEventListener('langchange', () => ScrollTrigger.refresh()); // text length changes heights

  // State, not motion: header shrink and the reading bar also run under reduced motion.
  const bar = document.querySelector('.topbar');
  ScrollTrigger.create({ start: 24, end: 'max', onToggle: s => bar.classList.toggle('is-scrolled', s.isActive) });
  gsap.to('.progress span', { scaleX: 1, ease: 'none', scrollTrigger: { start: 0, end: 'max', scrub: true } });

  const mm = gsap.matchMedia();
  // Rebuilt when either condition changes, so layout-dependent motion follows the breakpoint.
  mm.add({ ok: '(prefers-reduced-motion: no-preference)', narrow: '(max-width: 767px)' }, ctx => {
    if (!ctx.conditions.ok) return;
    const cleanups = [];
    const on = (el, ev, fn) => { el.addEventListener(ev, fn); cleanups.push(() => el.removeEventListener(ev, fn)); };

    let lenis, tick;
    if (window.Lenis) {
      lenis = new Lenis({ anchors: { offset: -60 } });
      lenis.on('scroll', ScrollTrigger.update);
      tick = t => lenis.raf(t * 1000);
      gsap.ticker.add(tick);
      gsap.ticker.lagSmoothing(0);
    }

    // Every endless loop lives here, so one button pauses them all.
    const loops = [];
    pauseBtn.hidden = false;
    const togglePause = () => {
      const paused = pauseBtn.getAttribute('aria-pressed') !== 'true';
      pauseBtn.setAttribute('aria-pressed', paused);
      loops.forEach(t => t.paused(paused));
      paintPause();
    };
    on(pauseBtn, 'click', togglePause);
    const loop = t => { if (pauseBtn.getAttribute('aria-pressed') === 'true') t.pause(); loops.push(t); return t; };

    // Hero: title word by word, then the rest; the devices float once they have landed.
    const title = document.querySelector('.hero-title');
    const original = title.innerHTML;
    title.setAttribute('aria-label', title.textContent);
    title.innerHTML = title.textContent.trim().split(/\s+/).map(w => `<span class="w" aria-hidden="true"><span>${w}</span></span>`).join(' ');
    gsap.timeline({ defaults: { ease: 'expo.out', duration: 0.9 } })
      .from('.hero-title .w > span', { yPercent: 110, stagger: 0.12 })
      .from('[data-anim="hero"]', { y: 20, autoAlpha: 0, duration: 0.8, stagger: 0.08 }, 0.3)
      .from('[data-anim="device"]', { y: 40, autoAlpha: 0, stagger: 0.12 }, 0.35)
      .from('.hero-wind', { autoAlpha: 0 }, 0.5)
      .add(() => {
        loop(gsap.to('.laptop', { y: -10, duration: 3.2, ease: 'sine.inOut', yoyo: true, repeat: -1 }));
        loop(gsap.to('.phone', { y: -12, duration: 3.8, ease: 'sine.inOut', yoyo: true, repeat: -1, delay: 0.6 }));
      });

    // Wind parallax: follows the pointer a little and sinks with the scroll.
    const hero = document.querySelector('.hero');
    const wx = gsap.quickTo('.hero-wind', 'x', { duration: 0.9, ease: 'power3.out' });
    const wy = gsap.quickTo('.hero-wind', 'y', { duration: 0.9, ease: 'power3.out' });
    on(hero, 'pointermove', e => {
      if (e.pointerType !== 'mouse') return;
      const r = hero.getBoundingClientRect();
      wx(((e.clientX - r.left) / r.width - 0.5) * 36);
      wy(((e.clientY - r.top) / r.height - 0.5) * 24);
    });
    const heroScroll = { trigger: hero, start: 'top top', end: 'bottom top', scrub: true };
    gsap.to('.hero-wind', { yPercent: 18, ease: 'none', scrollTrigger: heroScroll });
    gsap.to('.laptop', { rotation: -2.5, ease: 'none', scrollTrigger: heroScroll });
    gsap.to('.phone', { rotation: 4, ease: 'none', scrollTrigger: heroScroll });

    // Sector strip and waves: slow endless loops.
    const strip = loop(gsap.to('.sectors-track', { xPercent: -50, duration: 32, ease: 'none', repeat: -1 }));
    const sectors = document.querySelector('.sectors');
    on(sectors, 'mouseenter', () => strip.timeScale(0));
    on(sectors, 'mouseleave', () => strip.timeScale(1));
    gsap.utils.toArray('.wave svg').forEach((svg, i) => loop(gsap.to(svg, { xPercent: -50, duration: 26 + i * 3, ease: 'none', repeat: -1 })));

    // Sections: a short rise, once.
    gsap.utils.toArray('[data-reveal], .service').forEach(el => {
      gsap.from(el, { y: 24, autoAlpha: 0, duration: 0.8, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 88%', once: true } });
    });

    // Service illustrations build themselves when they enter.
    const draw = els => gsap.utils.toArray(els).forEach(p => { const l = p.getTotalLength(); gsap.set(p, { strokeDasharray: l, strokeDashoffset: l }); });
    gsap.utils.toArray('.service-art').forEach(art => {
      draw(art.querySelectorAll('.draw'));
      const tl = gsap.timeline({ scrollTrigger: { trigger: art, start: 'top 85%', once: true }, defaults: { ease: 'power3.out' } });
      tl.to(art.querySelectorAll('.draw:not(.check)'), { strokeDashoffset: 0, duration: 0.8, stagger: 0.08, ease: 'power2.inOut' });
      if (art.classList.contains('art-web')) {
        tl.from(art.querySelectorAll('.pop'), { scale: 0, transformOrigin: '50% 50%', duration: 0.45, stagger: 0.07, ease: 'back.out(1.8)' }, 0.35);
      }
      if (art.classList.contains('art-map')) {
        tl.from(art.querySelector('.pin'), { y: -70, autoAlpha: 0, duration: 0.9, ease: 'bounce.out' }, 0.3)
          .from(art.querySelector('.pin-shadow'), { scale: 0.2, autoAlpha: 0, transformOrigin: '50% 50%', duration: 0.9, ease: 'bounce.out' }, 0.3);
      }
      if (art.classList.contains('art-cal')) {
        tl.from(art.querySelectorAll('.pop'), { scale: 0, transformOrigin: '50% 50%', duration: 0.4, stagger: 0.03 }, 0.3)
          .to(art.querySelector('.check'), { strokeDashoffset: 0, duration: 0.4 }, 0.8)
          .from(art.querySelector('.gear'), { rotation: -120, autoAlpha: 0, transformOrigin: '50% 50%', duration: 0.9 }, 0.4);
      }
    });

    // How we work: numbers appear in order and the line draws as the section scrolls.
    const nums = gsap.utils.toArray('.step-num');
    const lines = gsap.utils.toArray('.step-line');
    const steps = gsap.timeline({ scrollTrigger: { trigger: '.steps', start: 'top 80%', end: 'bottom 60%', scrub: 0.6 } });
    nums.forEach((n, i) => {
      steps.from(n, { scale: 0.4, autoAlpha: 0, duration: 0.4, ease: 'back.out(2)' });
      if (lines[i]) steps.from(lines[i], ctx.conditions.narrow ? { scaleY: 0, duration: 1, ease: 'none' } : { scaleX: 0, duration: 1, ease: 'none' });
    });

    // Before / after: one hint of the handle when it first shows, unless the visitor got there first.
    let touched = false;
    on(range, 'input', () => { touched = true; });
    const hint = { v: 50 };
    const nudge = () => gsap.timeline()
      .to(hint, { v: 32, duration: 0.6, ease: 'power2.inOut', onUpdate: () => { if (!touched) { range.value = hint.v; setPos(hint.v); } } })
      .to(hint, { v: 50, duration: 0.7, ease: 'power2.inOut', onUpdate: () => { if (!touched) { range.value = hint.v; setPos(hint.v); } } });
    ScrollTrigger.create({ trigger: compare, start: 'top 70%', once: true, onEnter: nudge });

    // Examples view switch: fade the screens out, swap, rise back in.
    const plainSwap = swap;
    swap = mobile => {
      const screens = gsap.utils.toArray('.screen--card');
      gsap.timeline()
        .to(screens, { autoAlpha: 0, y: 8, duration: 0.2, ease: 'power2.in' })
        .add(() => { plainSwap(mobile); ScrollTrigger.refresh(); })
        .to(screens, { autoAlpha: 1, y: 0, duration: 0.5, ease: 'expo.out', stagger: 0.06 });
    };

    // Example cards: lift and a slight tilt toward a mouse pointer.
    if (matchMedia('(hover: hover) and (pointer: fine)').matches) gsap.utils.toArray('.demo').forEach(card => {
      const mock = card.querySelector('.mock');
      const rx = gsap.quickTo(mock, 'rotationX', { duration: 0.5, ease: 'power3.out' });
      const ry = gsap.quickTo(mock, 'rotationY', { duration: 0.5, ease: 'power3.out' });
      on(card, 'mouseenter', () => gsap.to(mock, { y: -6, duration: 0.5, ease: 'power3.out' }));
      on(card, 'mousemove', e => {
        const r = card.getBoundingClientRect();
        ry(((e.clientX - r.left) / r.width - 0.5) * 6);
        rx(-((e.clientY - r.top) / r.height - 0.5) * 4);
      });
      on(card, 'mouseleave', () => { rx(0); ry(0); gsap.to(mock, { y: 0, duration: 0.5, ease: 'power3.out' }); });
    });

    // Contact: the paper plane flies along the wind line and leaves a gold trail.
    const path = document.querySelector('.plane-trail');
    const plane = document.querySelector('.plane');
    const len = path.getTotalLength();
    gsap.set(path, { strokeDasharray: len, strokeDashoffset: len });
    const flight = { p: 0 };
    const place = () => {
      const d = flight.p * len;
      const s = Math.min(d, len - 1);
      const a = path.getPointAtLength(d), p0 = path.getPointAtLength(s), b = path.getPointAtLength(s + 1);
      const angle = Math.atan2(b.y - p0.y, b.x - p0.x) * 180 / Math.PI;
      plane.setAttribute('transform', `translate(${a.x} ${a.y}) rotate(${angle})`);
      path.style.strokeDashoffset = len * (1 - flight.p);
    };
    place();
    // Trigger kept apart from the tween: a `once` trigger on a plain-object tween throws when the page loads already past it.
    ScrollTrigger.create({ trigger: '.plane-art', start: 'top 80%', once: true, onEnter: () => gsap.to(flight, { p: 1, duration: 0.9, ease: 'power2.inOut', onUpdate: place }) });

    return () => {
      cleanups.forEach(f => f());
      pauseBtn.hidden = true;
      swap = plainSwap;
      title.removeAttribute('aria-label');
      title.innerHTML = original;
      plane.setAttribute('transform', 'translate(390 70) rotate(-20.5)');
      if (lenis) { gsap.ticker.remove(tick); lenis.destroy(); }
    };
  });
}
