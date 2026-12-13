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

if (window.gsap && window.ScrollTrigger) {
  gsap.registerPlugin(ScrollTrigger);
  document.addEventListener('langchange', () => ScrollTrigger.refresh()); // text length changes heights

  // Header shrinks and gains a blurred ground once the page moves (also under reduced motion: no travel, just state).
  const bar = document.querySelector('.topbar');
  ScrollTrigger.create({ start: 24, end: 'max', onToggle: s => bar.classList.toggle('is-scrolled', s.isActive) });

  const mm = gsap.matchMedia();

  // Content is visible by default; GSAP hides it only right before animating it in.
  // Rebuilt when either condition changes, so the step line follows the layout (vertical on phones).
  mm.add({ ok: '(prefers-reduced-motion: no-preference)', narrow: '(max-width: 767px)' }, ctx => {
    if (!ctx.conditions.ok) return;
    let lenis, tick;
    if (window.Lenis) {
      lenis = new Lenis({ anchors: { offset: -60 } });
      lenis.on('scroll', ScrollTrigger.update);
      tick = t => lenis.raf(t * 1000);
      gsap.ticker.add(tick);
      gsap.ticker.lagSmoothing(0);
    }

    // Hero: the title rises word by word, then the rest follows.
    const title = document.querySelector('.hero-title');
    const original = title.innerHTML;
    title.setAttribute('aria-label', title.textContent);
    title.innerHTML = title.textContent.trim().split(/\s+/).map(w => `<span class="w" aria-hidden="true"><span>${w}</span></span>`).join(' ');
    gsap.timeline({ defaults: { ease: 'expo.out', duration: 0.9 } })
      .from('.hero-title .w > span', { yPercent: 110, stagger: 0.12 })
      .from('[data-anim="hero"]', { y: 20, autoAlpha: 0, duration: 0.8, stagger: 0.08 }, 0.3)
      .from('[data-anim="device"]', { y: 40, autoAlpha: 0, stagger: 0.12 }, 0.35)
      .from('.hero-wind', { autoAlpha: 0, duration: 0.9 }, 0.5);

    // The wind behind the devices drifts slowly, and only while the hero is on screen.
    const drift = gsap.to('.hero-wind', { x: 28, duration: 6, ease: 'sine.inOut', yoyo: true, repeat: -1 });
    ScrollTrigger.create({ trigger: '.hero', start: 'top bottom', end: 'bottom top', onToggle: s => s.isActive ? drift.play() : drift.pause() });

    // Sector strip: an endless slow loop; hover pauses it.
    const strip = document.querySelector('.sectors');
    const loop = gsap.to('.sectors-track', { xPercent: -50, duration: 32, ease: 'none', repeat: -1 });
    strip.addEventListener('mouseenter', () => loop.timeScale(0));
    strip.addEventListener('mouseleave', () => loop.timeScale(1));

    // Sections: a short rise, once.
    gsap.utils.toArray('[data-reveal]').forEach(el => {
      gsap.from(el, { y: 24, autoAlpha: 0, duration: 0.8, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 88%', once: true } });
    });

    // How we work: numbers appear in order and the line draws as the section scrolls.
    const nums = gsap.utils.toArray('.step-num');
    const lines = gsap.utils.toArray('.step-line');
    const vertical = ctx.conditions.narrow;
    const steps = gsap.timeline({ scrollTrigger: { trigger: '.steps', start: 'top 80%', end: 'bottom 60%', scrub: 0.6 } });
    nums.forEach((n, i) => {
      steps.from(n, { scale: 0.4, autoAlpha: 0, duration: 0.4, ease: 'back.out(2)' });
      if (lines[i]) steps.from(lines[i], vertical ? { scaleY: 0, duration: 1, ease: 'none' } : { scaleX: 0, duration: 1, ease: 'none' });
    });

    // Example cards: lift and a slight tilt toward the pointer; the mini-site scrolls down a little.
    const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
    const cleanups = [];
    if (fine) gsap.utils.toArray('.demo').forEach(card => {
      const mock = card.querySelector('.mock');
      const site = card.querySelector('.site');
      const screen = card.querySelector('.screen');
      const rx = gsap.quickTo(mock, 'rotationX', { duration: 0.5, ease: 'power3.out' });
      const ry = gsap.quickTo(mock, 'rotationY', { duration: 0.5, ease: 'power3.out' });
      const enter = () => {
        gsap.to(mock, { y: -6, duration: 0.5, ease: 'power3.out' });
        gsap.to(site, { y: -Math.max(0, site.offsetHeight - screen.clientHeight), duration: 0.9, ease: 'power2.inOut' });
      };
      const move = e => {
        const r = card.getBoundingClientRect();
        ry(((e.clientX - r.left) / r.width - 0.5) * 6);
        rx(-((e.clientY - r.top) / r.height - 0.5) * 4);
      };
      const leave = () => {
        rx(0); ry(0);
        gsap.to(mock, { y: 0, duration: 0.5, ease: 'power3.out' });
        gsap.to(site, { y: 0, duration: 0.7, ease: 'power2.inOut' });
      };
      card.addEventListener('mouseenter', enter);
      card.addEventListener('mousemove', move);
      card.addEventListener('mouseleave', leave);
      cleanups.push(() => { card.removeEventListener('mouseenter', enter); card.removeEventListener('mousemove', move); card.removeEventListener('mouseleave', leave); });
    });

    return () => {
      cleanups.forEach(f => f());
      title.removeAttribute('aria-label');
      title.innerHTML = original;
      if (lenis) { gsap.ticker.remove(tick); lenis.destroy(); }
    };
  });
}
