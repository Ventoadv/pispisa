/* ==========================================================
   Pispisa L'Ottico · Interazioni e animazioni (GSAP + ScrollTrigger + Lenis)
   In Elementor: caricare GSAP/ScrollTrigger/Lenis da CDN (Elementor > Codice personalizzato)
   e incollare questo file; le classi "pp-*" sui widget agganciano le animazioni.
   ========================================================== */
(function () {
  'use strict';

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hasGSAP = typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined';
  var root = document.documentElement;
  var header = document.querySelector('.pp-header');

  /* Anteprima della gallery alternativa (occhiali da vista still life): aggiungere ?galleria=still all'indirizzo */
  if (/[?&]galleria=still\b/.test(location.search)) {
    var gStill = document.querySelector('.pp-gallery--still'), gSole = document.querySelector('.pp-gallery--sole');
    if (gStill && gSole) { gStill.hidden = false; gSole.hidden = true; }
  }

  var yearEl = document.querySelector('[data-year]');
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  /* ---------- Smooth scroll (Lenis) ---------- */
  var lenis = null;
  if (!reduceMotion && typeof window.Lenis !== 'undefined') {
    lenis = new window.Lenis({ duration: 1.15, smoothWheel: true });
    window.ppLenis = lenis;
    if (hasGSAP) {
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
      gsap.ticker.lagSmoothing(0);
    } else {
      (function raf(t) { lenis.raf(t); requestAnimationFrame(raf); })();
    }
  }

  function scrollToTarget(target) {
    var offset = -(header ? header.offsetHeight - 1 : 0);
    if (lenis) lenis.scrollTo(target, { offset: offset, duration: 1.4 });
    else window.scrollTo({ top: target.getBoundingClientRect().top + window.scrollY + offset, behavior: reduceMotion ? 'auto' : 'smooth' });
  }

  /* ---------- Header sempre visibile: variante compatta dopo i primi 40px ---------- */
  function onScroll() {
    if (!header) return;
    header.classList.toggle('is-scrolled', window.scrollY > 40);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- Menu off-canvas ---------- */
  var burger = document.querySelector('.pp-burger');
  var menu = document.getElementById('pp-menu');
  var menuTl = null;
  /* Cerchio di apertura calcolato dal centro del burger, abbastanza grande da coprire tutto lo schermo */
  function menuCircle(open) {
    var b = burger.getBoundingClientRect();
    var cx = b.left + b.width / 2;
    var cy = b.top + b.height / 2;
    var r = open ? Math.ceil(Math.hypot(Math.max(cx, window.innerWidth - cx), Math.max(cy, window.innerHeight - cy))) : 0;
    return 'circle(' + r + 'px at ' + cx + 'px ' + cy + 'px)';
  }
  function menuFocusables() {
    return [burger].concat(Array.prototype.slice.call(menu.querySelectorAll('a[href], button')));
  }
  function setMenu(open, viaKeyboard) {
    if (!menu) return;
    var bg = menu.querySelector('.pp-menu__bg');
    var items = menu.querySelectorAll('.pp-menu__nav a, .pp-menu__aside > *, .pp-menu__cats');
    document.body.classList.toggle('is-menu-open', open);
    root.classList.toggle('is-menu-lock', open);
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Chiudi il menu' : 'Apri il menu');
    menu.setAttribute('aria-hidden', String(!open));
    if (lenis) { if (open) lenis.stop(); else lenis.start(); }
    if (menuTl) menuTl.kill();
    menuTl = null;
    if (open) {
      menu.classList.add('is-open');
      menu.querySelector('.pp-menu__inner').scrollTop = 0;
    }
    var finishClose = function () { menu.classList.remove('is-open'); bg.style.clipPath = ''; if (hasGSAP) gsap.set(items, { clearProps: 'all' }); };
    if (!hasGSAP || reduceMotion) {
      bg.style.clipPath = menuCircle(open);
      if (!open) finishClose();
    } else if (open) {
      menuTl = gsap.timeline()
        .fromTo(bg, { clipPath: menuCircle(false) }, { clipPath: menuCircle(true), duration: .9, ease: 'expo.inOut' })
        .fromTo(items, { y: 30, opacity: 0 }, { y: 0, opacity: 1, stagger: .05, duration: .7, ease: 'expo.out', clearProps: 'transform,opacity' }, '-=.45');
    } else {
      menuTl = gsap.timeline({ onComplete: finishClose })
        .to(items, { opacity: 0, duration: .2, ease: 'power2.out' })
        .to(bg, { clipPath: menuCircle(false), duration: .55, ease: 'expo.inOut' }, 0);
    }
    if (open) { var first = viaKeyboard ? menu.querySelector('a[href]') : menu; if (first) first.focus({ preventScroll: true }); }
    else if (document.activeElement && menu.contains(document.activeElement)) burger.focus({ preventScroll: true });
  }
  if (burger) burger.addEventListener('click', function (e) { setMenu(!document.body.classList.contains('is-menu-open'), e.detail === 0); });
  document.addEventListener('keydown', function (e) {
    if (!document.body.classList.contains('is-menu-open')) return;
    if (e.key === 'Escape') { setMenu(false); burger.focus({ preventScroll: true }); return; }
    if (e.key !== 'Tab') return;
    var list = menuFocusables();
    var i = list.indexOf(document.activeElement);
    var next = e.shiftKey ? (i <= 0 ? list.length - 1 : i - 1) : (i === list.length - 1 ? 0 : i + 1);
    e.preventDefault();
    list[next].focus();
  });

  /* ---------- Ancore interne ---------- */
  document.querySelectorAll('a[href^="#"]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      var id = a.getAttribute('href');
      if (id.length < 2) { e.preventDefault(); return; }
      var target = document.querySelector(id);
      if (!target) return;
      e.preventDefault();
      var wasOpen = document.body.classList.contains('is-menu-open');
      if (wasOpen) setMenu(false);
      setTimeout(function () { scrollToTarget(target); }, wasOpen ? 450 : 0);
    });
  });

  /* ---------- FAQ: apertura/chiusura animata (un solo elemento aperto) ---------- */
  var faqItems = document.querySelectorAll('.pp-faq__item');
  faqItems.forEach(function (item) {
    var summary = item.querySelector('summary');
    var answer = item.querySelector('.pp-faq__answer');
    summary.addEventListener('click', function (e) {
      if (!hasGSAP || reduceMotion) return;
      e.preventDefault();
      if (item.open) {
        gsap.to(answer, { height: 0, opacity: 0, duration: .45, ease: 'power3.inOut', onComplete: function () { item.open = false; gsap.set(answer, { clearProps: 'all' }); ScrollTrigger.refresh(); } });
      } else {
        faqItems.forEach(function (other) { if (other !== item && other.open) other.querySelector('summary').click(); });
        item.open = true;
        gsap.fromTo(answer, { height: 0, opacity: 0 }, { height: 'auto', opacity: 1, duration: .55, ease: 'power3.out', onComplete: function () { ScrollTrigger.refresh(); } });
      }
    });
  });

  if (!hasGSAP || reduceMotion) return;

  gsap.registerPlugin(ScrollTrigger);

  /* ---------- Split testo in parole ---------- */
  function splitWords(el) {
    var walk = function (node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (child) {
        if (child.nodeType === 3) {
          var frag = document.createDocumentFragment();
          child.textContent.split(/(\s+)/).forEach(function (part) {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(' ')); return; }
            var w = document.createElement('span'); w.className = 'w';
            var i = document.createElement('span'); i.textContent = part;
            w.appendChild(i); frag.appendChild(w);
          });
          node.replaceChild(frag, child);
        } else if (child.nodeType === 1 && child.tagName !== 'BR') walk(child);
      });
    };
    walk(el);
    return el.querySelectorAll('.w > span');
  }

  /* ---------- PAGINE INTERNE (approfondimenti, blog, articoli): ingressi semplici, niente hero animata ---------- */
  if (!document.querySelector('.pp-hero')) {
    var enter = function (targets, vars) {
      gsap.fromTo(targets, { y: 50, opacity: 0, transition: 'none' }, Object.assign({ y: 0, opacity: 1, duration: 1.1, ease: 'expo.out', clearProps: 'transform,opacity,transition' }, vars || {}));
    };
    enter('.pp-page-hero__text > *, .pp-blog-hero .pp-crumbs, .pp-blog-hero__grid > *, .pp-article__head > *', { stagger: .07, delay: .1 });
    if (document.querySelector('.pp-page-hero__media')) {
      gsap.from('.pp-page-hero__img', { scale: .86, opacity: 0, duration: 1.5, ease: 'expo.out', delay: .2 });
      gsap.from('.pp-page-hero__badge', { scale: 0, rotate: -90, duration: 1.2, ease: 'back.out(1.6)', delay: .7 });
    }
    if (document.querySelector('.pp-article__cover')) gsap.from('.pp-article__cover img', { y: 60, opacity: 0, duration: 1.3, ease: 'expo.out', delay: .35 });
    if (document.querySelector('.pp-post-card--big')) enter('.pp-post-card--big', { delay: .3 });
    gsap.utils.toArray('.pp-reveal, .pp-section-head > *, .pp-faq__intro > *').forEach(function (el) {
      enter(el, { scrollTrigger: { trigger: el, start: 'top 88%' } });
    });
    ScrollTrigger.batch('.pp-stagger', {
      start: 'top 90%', once: true,
      onEnter: function (els) { enter(els, { stagger: .08 }); }
    });
    gsap.set('.pp-stagger', { opacity: 0 });
    gsap.from('.pp-contact__box', { y: 80, opacity: 0, duration: 1.2, ease: 'expo.out', scrollTrigger: { trigger: '.pp-contact', start: 'top 80%' } });
    gsap.from('.pp-footer__cols > div', { y: 30, opacity: 0, duration: 1, stagger: .08, ease: 'expo.out', scrollTrigger: { trigger: '.pp-footer', start: 'top 85%' } });
    window.addEventListener('load', function () { ScrollTrigger.refresh(); });
    return;
  }

  /* ---------- HERO: intro ---------- */
  var heroWords = splitWords(document.querySelector('.pp-hero__title'));
  /* Inquadratura della foto hero: lo specchio grande quanto la O */
  var HERO_FRAME = { xPercent: 10, yPercent: 4.5, scale: 2.45 };
  gsap.set('.pp-hero__img img', { transform: 'none' });
  gsap.set('.pp-hero__img img', Object.assign({}, HERO_FRAME));
  var intro = gsap.timeline({ defaults: { ease: 'expo.out' }, delay: .15 });
  intro
    .from(header, { yPercent: -100, opacity: 0, duration: 1, clearProps: 'transform,opacity' })
    .from('.pp-hero__eyebrow', { y: 20, opacity: 0, duration: .8 }, '-=.6')
    .from(heroWords, { yPercent: 110, duration: 1.2, stagger: .07, onComplete: function () { document.querySelector('.pp-hero__title').classList.add('is-revealed'); } }, '-=.6')
    .from('.pp-hero__ctas', { y: 30, opacity: 0, duration: 1, stagger: .1 }, '-=.9')
    .from('.pp-hero__img', { scale: .6, rotate: -12, opacity: 0, duration: 1.6, ease: 'expo.out' }, .3)
    .from('.pp-hero__img img', { scale: 3.2, duration: 2, ease: 'expo.out' }, .3)
    .from('.pp-hero__ring', { scale: .7, opacity: 0, duration: 1.6 }, .5)
    ;

  /* Contatori */
  document.querySelectorAll('[data-count]').forEach(function (el) {
    var end = parseFloat(el.dataset.count), suffix = el.dataset.suffix || '', obj = { v: 0 };
    gsap.to(obj, { v: end, duration: 2, ease: 'power2.out', delay: 1, onUpdate: function () { el.textContent = Math.round(obj.v) + suffix; } });
  });

  /* HERO: navigazione immersiva.
     La sezione resta ferma (pin) e, scorrendo, la foto dentro la maschera del logo
     si allarga fino a riempire lo schermo: il riquadro cresce fino al viewport e la
     maschera "O'" si ingrandisce attorno al centro della O finché scompare. */
  var heroMM = gsap.matchMedia();
  /* Tablet e mobile: la hero è più alta dello schermo (testo sotto la foto), quindi solo parallax */
  heroMM.add('(max-width: 1024px)', function () {
    gsap.to('.pp-hero__img', { yPercent: 14, ease: 'none', scrollTrigger: { trigger: '.pp-hero', start: 'top top', end: 'bottom top', scrub: true } });
    gsap.fromTo('.pp-hero__img img', { scale: HERO_FRAME.scale }, { scale: HERO_FRAME.scale * 1.08, ease: 'none', immediateRender: false, scrollTrigger: { trigger: '.pp-hero', start: 'top top', end: 'bottom top', scrub: true } });
  });
  heroMM.add('(min-width: 1025px)', function () {
    var hero = document.querySelector('.pp-hero');
    var media = document.querySelector('.pp-hero__media');
    var fig = document.querySelector('.pp-hero__img');
    if (!hero || !media || !fig) return;
    // Centro e raggio della "O" nel viewBox di logo-mask.svg (83 -22 160 160), in frazioni del lato
    var OX = (182.545 - 83) / 160, OY = (58.425 + 22) / 160, OR = 58.4 / 160;
    // Specchio nella foto (hero-specchio, 2500×1574): centro e raggio in frazioni di larghezza/altezza
    var IMG_A = 2500 / 1574, MU = 0.699, MV = 0.4575, MR = 0.1525;
    // Tutte le foto dello slider (stessa inquadratura): si muovono insieme durante lo scroll
    var img = Array.prototype.slice.call(fig.querySelectorAll('img'));
    var g = null, state = { p: 0 };
    var lerp = function (a, b, t) { return a + (b - a) * t; };

    function reset() {
      g = null;
      media.style.minHeight = '';
      ['position', 'left', 'top', 'width', 'height', 'maxWidth', 'margin', 'aspectRatio', 'webkitMaskSize', 'maskSize', 'webkitMaskPosition', 'maskPosition', 'webkitMaskImage', 'maskImage', 'zIndex'].forEach(function (k) { fig.style[k] = ''; });
      fig.style.removeProperty('--pp-veil');
    }
    /* Centro e raggio dello specchio nella foto non trasformata, dentro un riquadro w×h
       (object-fit: cover, object-position: 100% 50%) */
    function mirror(w, h) {
      var Wi = Math.max(w, h * IMG_A), Hi = Wi / IMG_A;
      return { x: (w - Wi) + MU * Wi, y: (h - Hi) / 2 + MV * Hi, r: MR * Hi };
    }
    function measure() {
      reset();
      var m = media.getBoundingClientRect(), h = hero.getBoundingClientRect();
      var vw = document.documentElement.clientWidth, vh = window.innerHeight;
      media.style.minHeight = m.height + 'px';
      g = {
        x0: fig.offsetLeft, y0: fig.offsetTop, s0: fig.offsetWidth,
        // Il viewport, in coordinate del contenitore, quando la hero è bloccata in cima
        x1: -m.left, y1: h.top - m.top, w1: vw, h1: vh
      };
      // Rapporto tra lato della maschera e raggio dello specchio: a riposo la O coincide con il bordo dello specchio
      g.k = g.s0 / (mirror(g.s0, g.s0).r * HERO_FRAME.scale);
      // A fine corsa la O, centrata sullo specchio, deve coprire anche l'angolo più lontano dello schermo
      g.m1 = mirror(vw, vh);
      var far = Math.max(Math.hypot(g.m1.x, g.m1.y), Math.hypot(vw - g.m1.x, g.m1.y), Math.hypot(g.m1.x, vh - g.m1.y), Math.hypot(vw - g.m1.x, vh - g.m1.y));
      g.grow = (far / OR * 1.05) / (g.m1.r * g.k);
      render();
    }
    function render() {
      if (!g) return;
      var p = state.p;
      var w = lerp(g.s0, g.w1, p), hh = lerp(g.s0, g.h1, p);
      var s = lerp(HERO_FRAME.scale, 1, p);
      /* Lo specchio parte dal centro della O e scivola verso la sua posizione naturale nella foto a
         tutto schermo. L'immagine si ingrandisce attorno allo specchio stesso, così non esce mai dal riquadro. */
      var pre = mirror(w, hh);
      var dx = lerp(OX * g.s0, g.m1.x, p), dy = lerp(OY * g.s0, g.m1.y, p);
      if (p > 0 || !intro.isActive()) {
        gsap.set(img, { transformOrigin: pre.x + 'px ' + pre.y + 'px', xPercent: 0, yPercent: 0, x: dx - pre.x, y: dy - pre.y, scale: s });
      }
      var S = pre.r * s * g.k * Math.pow(g.grow, Math.pow(p, 5));
      var st = fig.style;
      st.position = 'absolute'; st.margin = '0'; st.maxWidth = 'none'; st.aspectRatio = 'auto'; st.zIndex = '0';
      st.left = lerp(g.x0, g.x1, p) + 'px'; st.top = lerp(g.y0, g.y1, p) + 'px';
      st.width = w + 'px'; st.height = hh + 'px';
      var none = p >= 0.999 ? 'none' : '';
      st.webkitMaskImage = st.maskImage = none;
      st.webkitMaskSize = st.maskSize = S + 'px ' + S + 'px';
      st.webkitMaskPosition = st.maskPosition = (dx - OX * S) + 'px ' + (dy - OY * S) + 'px';
    }

    var tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: { trigger: hero, start: 'top top', end: '+=160%', pin: true, scrub: 1, anticipatePin: 1 }
    });
    tl.to(state, { p: 1, duration: 1, ease: 'power2.inOut', onUpdate: render }, 0)
      .to(fig, { '--pp-veil': 1, duration: 1 }, 0)
      .to('.pp-scroll-hint, .pp-hero__dots', { opacity: 0, duration: .2 }, 0)
      .to('.pp-hero__ring', { yPercent: -35, duration: .35, ease: 'power2.inOut' }, .7)
      .to({}, { duration: .2 });

    ScrollTrigger.addEventListener('refreshInit', reset);
    ScrollTrigger.addEventListener('refresh', measure);
    measure();
    return function () {
      ScrollTrigger.removeEventListener('refreshInit', reset);
      ScrollTrigger.removeEventListener('refresh', measure);
      reset();
      gsap.set(img, { clearProps: 'transform,transformOrigin' });
      gsap.set(img, Object.assign({}, HERO_FRAME));
    };
  });
  gsap.fromTo('.pp-hero__ring', { y: -10 }, { y: 10, duration: 3.6, ease: 'sine.inOut', repeat: -1, yoyo: true });
  gsap.fromTo('.pp-hero__ring', { x: -6 }, { x: 6, duration: 5.2, ease: 'sine.inOut', repeat: -1, yoyo: true });

  /* Header: riflesso del vetro che segue il puntatore */
  var pill = document.querySelector('.pp-header__inner');
  if (pill && window.matchMedia('(hover: hover)').matches) {
    var mxFrame = null;
    var mxState = { v: 30 };
    var setMx = function () { pill.style.setProperty('--mx', mxState.v + '%'); };
    pill.addEventListener('pointermove', function (e) {
      if (mxFrame) return;
      var cx = e.clientX;
      mxFrame = requestAnimationFrame(function () {
        mxFrame = null;
        var r = pill.getBoundingClientRect();
        gsap.killTweensOf(mxState);
        mxState.v = (cx - r.left) / r.width * 100;
        setMx();
      });
    });
    pill.addEventListener('pointerleave', function () {
      if (mxFrame) { cancelAnimationFrame(mxFrame); mxFrame = null; }
      gsap.to(mxState, { v: 30, duration: .8, ease: 'power2.out', overwrite: true, onUpdate: setMx });
    });
  }

  /* ---------- Reveal generici ---------- */
  /* Gallery occhiali: ingresso a cascata */
  if (document.querySelector('.pp-gallery:not([hidden]) .pp-gallery__grid')) {
    gsap.from('.pp-gallery:not([hidden]) .pp-gallery__grid .pp-gallery__item', { y: 50, opacity: 0, duration: 1.1, stagger: .08, ease: 'expo.out', scrollTrigger: { trigger: '.pp-gallery:not([hidden]) .pp-gallery__grid', start: 'top 88%' } });
  }
  if (document.querySelector('.pp-gallery:not([hidden]) .pp-gallery__marquee')) {
    gsap.from('.pp-gallery__marquee', { y: 60, opacity: 0, duration: 1.3, ease: 'expo.out', scrollTrigger: { trigger: '.pp-gallery__marquee', start: 'top 90%' } });
  }
  gsap.utils.toArray('.pp-eyebrow:not(.pp-hero__eyebrow), .pp-h2, .pp-section-head__lead, .pp-about__text, .pp-services__head-right p, .pp-gallery-intro__right p, .pp-faq__intro p, .pp-faq__intro .pp-btn, .pp-about__content > .pp-btn').forEach(function (el) {
    gsap.from(el, { y: 40, opacity: 0, duration: 1.1, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 88%' } });
  });

  /* ---------- Split + reveal citazioni nelle interruzioni ---------- */
  document.querySelectorAll('.pp-break__quote.pp-split').forEach(function (q) {
    var words = splitWords(q);
    gsap.from(words, { yPercent: 110, duration: 1.1, ease: 'expo.out', stagger: .05, onComplete: function () { q.classList.add('is-revealed'); }, scrollTrigger: { trigger: q, start: 'top 82%' } });
  });

  /* ---------- Parallax sfondi delle interruzioni ---------- */
  gsap.utils.toArray('.pp-break').forEach(function (sec) {
    var bg = sec.querySelector('.pp-break__bg');
    gsap.fromTo(bg, { yPercent: -12 }, { yPercent: 12, ease: 'none', scrollTrigger: { trigger: sec, start: 'top bottom', end: 'bottom top', scrub: true } });
    gsap.from(sec.querySelectorAll('.pp-break__side > *, .pp-break__content > div > p:not(.pp-split), .pp-break__ctas'), { y: 30, opacity: 0, duration: 1, stagger: .12, ease: 'expo.out', scrollTrigger: { trigger: sec, start: 'top 70%' } });
  });

  /* ---------- SERVIZI: carosello a scroll orizzontale (pin) solo desktop con mouse ---------- */
  var mm = gsap.matchMedia();
  mm.add('(min-width: 1025px) and (hover: hover)', function () {
    var section = document.querySelector('.pp-services');
    var track = document.querySelector('.pp-services__track');
    var bar = document.querySelector('.pp-services__progress span');
    var distance = function () { return Math.max(0, track.scrollWidth - window.innerWidth); };
    var tween = gsap.to(track, {
      x: function () { return -distance(); }, ease: 'none',
      scrollTrigger: {
        trigger: section, start: 'top top', end: function () { return '+=' + distance(); },
        pin: true, scrub: 1, invalidateOnRefresh: true, anticipatePin: 1,
        onUpdate: function (self) { gsap.set(bar, { scaleX: self.progress }); }
      }
    });
    /* leggero effetto "parallax" interno delle immagini durante lo scorrimento */
    gsap.utils.toArray('.pp-card__img img').forEach(function (img) {
      gsap.fromTo(img, { xPercent: -6 }, { xPercent: 6, ease: 'none', scrollTrigger: { trigger: img.closest('.pp-card'), containerAnimation: tween, start: 'left right', end: 'right left', scrub: true } });
    });
    return function () { gsap.set(track, { clearProps: 'x' }); };
  });
  mm.add('(max-width: 1024px), (hover: none)', function () {
    var vp = document.querySelector('.pp-services__viewport');
    var bar = document.querySelector('.pp-services__progress span');
    var upd = function () { var max = vp.scrollWidth - vp.clientWidth; gsap.set(bar, { scaleX: max > 0 ? vp.scrollLeft / max : 0 }); };
    vp.addEventListener('scroll', upd, { passive: true }); upd();
    return function () { vp.removeEventListener('scroll', upd); };
  });
  gsap.fromTo('.pp-card', { y: 80, opacity: 0, transition: 'none' }, { y: 0, opacity: 1, duration: 1.1, stagger: .08, ease: 'expo.out', clearProps: 'transform,transition', scrollTrigger: { trigger: '.pp-services__viewport', start: 'top 85%' } });

  /* ---------- CHI SIAMO ---------- */
  gsap.from('.pp-about__img', { scale: .75, rotate: 10, opacity: 0, duration: 1.6, ease: 'expo.out', scrollTrigger: { trigger: '.pp-about', start: 'top 70%' } });
  gsap.fromTo('.pp-about__img img', { yPercent: -8, scale: 1.2 }, { yPercent: 8, scale: 1.2, ease: 'none', scrollTrigger: { trigger: '.pp-about', start: 'top bottom', end: 'bottom top', scrub: true } });
  gsap.from('.pp-about__stamp', { scale: 0, rotate: -120, duration: 1.4, ease: 'back.out(1.6)', scrollTrigger: { trigger: '.pp-about', start: 'top 55%' } });
  var tl = document.querySelector('.pp-timeline');
  if (tl) {
    gsap.fromTo(tl, { '--progress': 0 }, { '--progress': 1, ease: 'none', scrollTrigger: { trigger: tl, start: 'top 85%', end: 'top 45%', scrub: true } });
    gsap.from(tl.children, { y: 30, opacity: 0, duration: .9, stagger: .12, ease: 'expo.out', scrollTrigger: { trigger: tl, start: 'top 85%' } });
  }

  /* ---------- PUNTI VENDITA ---------- */
  /* transition disattivata durante l'ingresso: la transition CSS sul transform (hover) rallentava GSAP e lasciava le card sfalsate */
  gsap.fromTo('.pp-store', { y: 90, opacity: 0, transition: 'none' }, { y: 0, opacity: 1, duration: 1.2, stagger: .14, ease: 'expo.out', clearProps: 'transform,opacity,transition', scrollTrigger: { trigger: '.pp-stores__grid', start: 'top 82%' } });
  gsap.from('.pp-store__img', { scale: .5, rotate: -15, duration: 1.4, stagger: .14, ease: 'expo.out', scrollTrigger: { trigger: '.pp-stores__grid', start: 'top 82%' } });

  /* ---------- FAQ ---------- */
  gsap.from('.pp-faq__item', { y: 30, opacity: 0, duration: .9, stagger: .07, ease: 'expo.out', scrollTrigger: { trigger: '.pp-faq__list', start: 'top 85%' } });

  /* ---------- CTA contatti ---------- */
  gsap.from('.pp-contact__box', { y: 80, scale: .96, opacity: 0, duration: 1.3, ease: 'expo.out', scrollTrigger: { trigger: '.pp-contact', start: 'top 85%' } });
  gsap.to('.pp-contact__icon', { rotate: 40, ease: 'none', scrollTrigger: { trigger: '.pp-contact', start: 'top bottom', end: 'bottom top', scrub: true } });

  /* ---------- Categorie: sezione bloccata, lo scroll muove il carosello in orizzontale (desktop con mouse) ---------- */
  var catsMM = gsap.matchMedia();
  catsMM.add('(min-width: 1025px) and (hover: hover)', function () {
    var cats = document.querySelector('.pp-cats');
    var vp = document.querySelector('.pp-cats__viewport');
    if (!cats || !vp) return;
    cats.classList.add('is-scroll-linked');
    /* Posizione = avanzamento dello scroll + uno scostamento manuale aggiunto dalle frecce (la pagina non si muove) */
    var state = { offset: 0 }, prog = 0;
    var max = function () { return vp.scrollWidth - vp.clientWidth; };
    var apply = function () { vp.scrollLeft = Math.min(Math.max(prog * max() + state.offset, 0), max()); };
    /* La sezione si blocca al centro dello schermo: lo scroll muove solo il carosello finché non arriva all'ultima card */
    var st = ScrollTrigger.create({
      trigger: cats, start: 'center center', end: function () { return '+=' + Math.max(max(), 1); },
      pin: true, scrub: true, invalidateOnRefresh: true, anticipatePin: 1,
      onUpdate: function (self) { prog = self.progress; apply(); }
    });
    ScrollTrigger.sort(); ScrollTrigger.refresh();
    window.ppCatsStep = function (px) {
      var m = max(), base = prog * m;
      var target = Math.min(Math.max(vp.scrollLeft + px, 0), m) - base;
      gsap.to(state, { offset: target, duration: .7, ease: 'power3.out', overwrite: true, onUpdate: apply });
    };
    return function () { st.kill(); window.ppCatsStep = null; cats.classList.remove('is-scroll-linked'); vp.scrollLeft = 0; };
  });

  /* ---------- Footer ---------- */
  gsap.from('.pp-footer__cols > div', { y: 30, opacity: 0, duration: 1, stagger: .08, ease: 'expo.out', scrollTrigger: { trigger: '.pp-footer', start: 'top 85%' } });

  window.addEventListener('load', function () { ScrollTrigger.refresh(); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { ScrollTrigger.refresh(); });
})();

/* ---------- Categorie: frecce del carosello ---------- */
(function () {
  var vp = document.querySelector('.pp-cats__viewport');
  if (!vp) return;
  var btns = document.querySelectorAll('.pp-cats__btn');
  function step() {
    var item = vp.querySelector('.pp-cats__item');
    return item ? item.getBoundingClientRect().width + 16 : 300;
  }
  function update() {
    var max = vp.scrollWidth - vp.clientWidth - 2;
    btns.forEach(function (b) {
      b.disabled = b.dataset.dir === '-1' ? vp.scrollLeft <= 2 : vp.scrollLeft >= max;
    });
  }
  btns.forEach(function (b) {
    b.addEventListener('click', function () {
      var px = step() * Number(b.dataset.dir);
      if (window.ppCatsStep) window.ppCatsStep(px);
      else vp.scrollBy({ left: px, behavior: 'smooth' });
    });
  });
  vp.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update);
  update();
})();

/* ---------- Hero: sfondo grigio allineato alla foto nella maschera ---------- */
(function () {
  var hero = document.querySelector('.pp-hero');
  var img = document.querySelector('.pp-hero__img img');
  if (!hero || !img) return;
  var NW = 2500, NH = 1574, last = '';
  function sync() {
    var h = hero.getBoundingClientRect();
    if (h.bottom < 0 || h.top > window.innerHeight) return;
    var r = img.getBoundingClientRect();
    if (!r.width) return;
    var s = Math.max(r.width / NW, r.height / NH);
    var w = NW * s, ht = NH * s;
    var x = r.left + (r.width - w) - h.left;          /* object-position: 100% */
    var y = r.top + (r.height - ht) / 2 - h.top;      /* object-position: 50% */
    var key = [w, ht, x, y].map(function (v) { return v.toFixed(1); }).join();
    if (key === last) return;
    last = key;
    hero.style.setProperty('--pp-bg-w', w.toFixed(1) + 'px');
    hero.style.setProperty('--pp-bg-h', ht.toFixed(1) + 'px');
    hero.style.setProperty('--pp-bg-x', x.toFixed(1) + 'px');
    hero.style.setProperty('--pp-bg-y', y.toFixed(1) + 'px');
  }
  if (window.gsap) gsap.ticker.add(sync);
  else { window.addEventListener('scroll', sync, { passive: true }); window.addEventListener('resize', sync); }
  sync();
})();

/* ---------- Hero: foto in dissolvenza con pallini di navigazione ---------- */
(function () {
  var slides = Array.prototype.slice.call(document.querySelectorAll('.pp-hero__slide'));
  var dots = Array.prototype.slice.call(document.querySelectorAll('.pp-hero__dot'));
  if (slides.length < 2) { dots.forEach(function (d) { d.hidden = true; }); return; }
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var i = 0, HOLD = 5000, FADE = 1400, timer = null;
  var wrap = document.querySelector('.pp-hero__dots');
  if (wrap) wrap.style.setProperty('--pp-dot-time', reduce ? '0s' : (HOLD + FADE) / 1000 + 's');
  var setDots = function () {
    dots.forEach(function (d, k) {
      var on = k === i;
      d.classList.remove('is-active');
      if (on) { void d.offsetWidth; d.classList.add('is-active'); d.setAttribute('aria-current', 'true'); }
      else d.removeAttribute('aria-current');
    });
  };
  var go = function (n) {
    n = (n + slides.length) % slides.length;
    if (n === i) return;
    var cur = slides[i], next = slides[n];
    slides.forEach(function (s) { if (s !== cur) s.classList.remove('is-leaving'); });
    cur.classList.remove('is-active'); cur.classList.add('is-leaving');
    next.classList.add('is-active');
    setTimeout(function () { cur.classList.remove('is-leaving'); }, FADE);
    i = n; setDots();
  };
  var start = function () {
    clearInterval(timer);
    if (reduce) return;
    timer = setInterval(function () { if (!document.hidden) go(i + 1); }, HOLD + FADE);
  };
  dots.forEach(function (d, k) { d.addEventListener('click', function () { go(k); start(); }); });
  setDots(); start();
})();

/* ---------- Gallery prodotti: fascia a scorrimento lento continuo + lightbox ----------
   Elementor: widget Image Carousel a tutta larghezza (autoplay continuo, velocità lenta, Lightbox: Sì)
   oppure questo script con le classi pp-gallery__track / data-lightbox. */
(function () {
  var track = document.querySelector('.pp-gallery__track');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var links = Array.prototype.slice.call(document.querySelectorAll('[data-lightbox="rayban"]'));

  /* Scorrimento: duplico le slide per un loop senza stacchi, velocità in px al secondo */
  if (track && !reduce) {
    Array.prototype.slice.call(track.children).forEach(function (li) {
      var c = li.cloneNode(true);
      c.setAttribute('aria-hidden', 'true');
      c.querySelector('a').setAttribute('tabindex', '-1');
      track.appendChild(c);
    });
    var SPEED = 28, SLOW = 6, speed = SPEED, target = SPEED, x = 0, last = 0, half = 0, visible = true, paused = false;
    var measure = function () { half = track.scrollWidth / 2; };
    measure(); window.addEventListener('resize', measure); window.addEventListener('load', measure);
    track.addEventListener('mouseenter', function () { target = SLOW; });
    track.addEventListener('mouseleave', function () { target = SPEED; });
    track.addEventListener('focusin', function () { target = 0; });
    track.addEventListener('focusout', function () { target = SPEED; });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (e) { visible = e[0].isIntersecting; }).observe(track.parentNode);
    }
    var tick = function (now) {
      var dt = last ? Math.min((now - last) / 1000, .05) : 0; last = now;
      if (visible && !paused && half) {
        speed += (target - speed) * Math.min(dt * 4, 1);
        x -= speed * dt;
        if (-x >= half) x += half;
        track.style.transform = 'translate3d(' + x.toFixed(2) + 'px,0,0)';
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    window.ppGalleryPause = function (p) { paused = p; };
  }

  /* Lightbox */
  var lb = document.querySelector('.pp-lightbox');
  if (!lb || !links.length) return;
  var img = lb.querySelector('.pp-lightbox__img'), cap = lb.querySelector('.pp-lightbox__caption');
  var idx = 0, lastFocus = null;
  var show = function (i) {
    idx = (i + links.length) % links.length;
    var a = links[idx];
    lb.classList.remove('is-loaded');
    img.onload = function () { lb.classList.add('is-loaded'); };
    img.src = a.getAttribute('href');
    img.alt = a.querySelector('img').alt;
    cap.textContent = a.getAttribute('data-caption') || '';
  };
  var open = function (i) {
    lastFocus = document.activeElement;
    show(i);
    lb.hidden = false;
    requestAnimationFrame(function () { lb.classList.add('is-open'); });
    document.documentElement.classList.add('pp-lightbox-open');
    if (window.ppLenis) window.ppLenis.stop();
    if (window.ppGalleryPause) window.ppGalleryPause(true);
    lb.querySelector('.pp-lightbox__close').focus();
  };
  var close = function () {
    lb.classList.remove('is-open');
    document.documentElement.classList.remove('pp-lightbox-open');
    if (window.ppLenis) window.ppLenis.start();
    if (window.ppGalleryPause) window.ppGalleryPause(false);
    setTimeout(function () { lb.hidden = true; img.removeAttribute('src'); }, 350);
    if (lastFocus) lastFocus.focus();
  };
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('[data-lightbox="rayban"]');
    if (!a) return;
    e.preventDefault();
    var href = a.getAttribute('href');
    var i = links.findIndex(function (l) { return l.getAttribute('href') === href; });
    open(i < 0 ? 0 : i);
  });
  lb.addEventListener('click', function (e) { if (e.target === lb || e.target.classList.contains('pp-lightbox__figure')) close(); });
  lb.querySelector('.pp-lightbox__close').addEventListener('click', close);
  lb.querySelector('.pp-lightbox__nav--prev').addEventListener('click', function () { show(idx - 1); });
  lb.querySelector('.pp-lightbox__nav--next').addEventListener('click', function () { show(idx + 1); });
  document.addEventListener('keydown', function (e) {
    if (lb.hidden) return;
    if (e.key === 'Escape') close();
    else if (e.key === 'ArrowLeft') show(idx - 1);
    else if (e.key === 'ArrowRight') show(idx + 1);
  });
})();

/* ---------- Blog: filtro per argomento (Elementor: filtro del widget Loop Grid) ---------- */
(function () {
  var btns = Array.prototype.slice.call(document.querySelectorAll('.pp-filter'));
  if (!btns.length) return;
  var cards = Array.prototype.slice.call(document.querySelectorAll('.pp-blog .pp-post-card'));
  btns.forEach(function (b) {
    b.addEventListener('click', function () {
      var f = b.dataset.filter;
      btns.forEach(function (o) { var on = o === b; o.classList.toggle('is-active', on); o.setAttribute('aria-pressed', String(on)); });
      var shown = [];
      cards.forEach(function (c) { var ok = f === '*' || c.dataset.cat === f; c.hidden = !ok; if (ok) shown.push(c); });
      if (window.gsap && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        gsap.fromTo(shown, { y: 24, opacity: 0, transition: 'none' }, { y: 0, opacity: 1, duration: .6, stagger: .06, ease: 'expo.out', clearProps: 'transform,opacity,transition' });
      }
      if (window.ScrollTrigger) ScrollTrigger.refresh();
    });
  });
})();
