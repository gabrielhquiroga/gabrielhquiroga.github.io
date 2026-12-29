/**
 * Hero diorama (scroll-world) — enhances the static hero inside the site.
 * Without JS the fallback hero stays visible; with JS the diorama takes over.
 */
(function () {
  'use strict';

  var world = document.getElementById('world');
  if (!world || typeof window.mountScrollWorld !== 'function') return;

  var dict = window.translations || { es: {}, en: {} };
  var lang = document.documentElement.getAttribute('lang') === 'en' ? 'en' : 'es';

  function t(key) {
    var d = dict[lang] || dict.es;
    return d[key] !== undefined ? d[key] : '';
  }

  var SECTIONS = [
    { id: 'llega', k: 'dior-1', still: 'assets/diorama/poster-1.webp', stillMobile: 'assets/diorama/poster-1-mobile.webp', clip: 'assets/diorama/dive-1.mp4', clipMobile: 'assets/diorama/dive-1-mobile.mp4', scroll: 1.4, linger: 0.5 },
    { id: 'pipeline', k: 'dior-2', still: 'assets/diorama/poster-2.webp', stillMobile: 'assets/diorama/poster-2-mobile.webp', clip: 'assets/diorama/dive-2.mp4', clipMobile: 'assets/diorama/dive-2-mobile.mp4', scroll: 1.4, linger: 0.5 },
    { id: 'orden', k: 'dior-3', still: 'assets/diorama/poster-3.webp', stillMobile: 'assets/diorama/poster-3-mobile.webp', clip: 'assets/diorama/dive-3.mp4', clipMobile: 'assets/diorama/dive-3-mobile.mp4', scroll: 1.6, linger: 0.6, cta: true }
  ];

  function buildSections() {
    return SECTIONS.map(function (s, i) {
      var o = {
        id: s.id,
        label: t('dior-nav-' + (i + 1)),
        still: s.still,
        stillMobile: s.stillMobile,
        clip: s.clip,
        clipMobile: s.clipMobile,
        scroll: s.scroll,
        linger: s.linger,
        eyebrow: t(s.k + '-eyebrow'),
        title: t(s.k + '-title'),
        body: t(s.k + '-body'),
        tags: [t(s.k + '-tag1'), t(s.k + '-tag2')]
      };
      if (s.cta) {
        o.cta = {
          primary: { label: t('dior-cta'), href: '#contacto' },
          secondary: { label: t('dior-cta-2'), href: 'cv.html' }
        };
      }
      return o;
    });
  }

  window.mountScrollWorld(world, {
    brand: { name: 'Gabriel Quiroga', href: '#hero' },
    hint: t('dior-hint'),
    nav: false,
    atmosphere: true,
    sections: buildSections()
  });

  document.documentElement.classList.add('diorama-on');

  var track = world.querySelector('.sw-track');
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var mobile = window.matchMedia('(max-width: 860px), (hover: none) and (pointer: coarse)');

  function releaseY() {
    if (!track) return Infinity;
    return Math.max(0, track.offsetHeight - window.innerHeight);
  }

  // --- Release: once the scrub is over, hide the fixed diorama and let the page continue ---
  function onScrollRelease() {
    var vh = window.innerHeight;
    world.classList.toggle('sw-released', window.scrollY >= releaseY() + 0.25 * vh);
  }
  window.addEventListener('scroll', onScrollRelease, { passive: true });
  window.addEventListener('resize', onScrollRelease);
  window.addEventListener('orientationchange', onScrollRelease);
  onScrollRelease();

  // --- Mobile: scene snapping (a small scroll slides on to the next scene) ---
  var THRESH = 0.10; // fracción de viewport para avanzar/retroceder
  var idx = 0, animating = false, timer = null;
  var animRaf = null, animFrom = 0, animTo = 0, animDur = 0, animStart = 0, animPrevBehavior = null;

  // paradas: 0 · centro de "El pipeline" · final de la escena 3 · entrada al contenido
  function stops() {
    var exitY = releaseY(), vh = window.innerHeight;
    return [
      0,
      Math.round(0.4772727 * exitY),
      exitY,
      Math.round(exitY + 0.85 * vh)
    ];
  }
  function nearestFrom(list, y, from, to) {
    var best = from, bd = Infinity;
    for (var i = from; i <= to; i++) {
      var d = Math.abs(list[i] - y);
      if (d < bd) { bd = d; best = i; }
    }
    return best;
  }
  function stopAnim() {
    if (animRaf) { cancelAnimationFrame(animRaf); animRaf = null; }
    if (animPrevBehavior !== null) {
      document.documentElement.style.scrollBehavior = animPrevBehavior;
      animPrevBehavior = null;
    }
    animating = false;
  }
  function animateTo(toY) {
    stopAnim();
    var fromY = window.scrollY;
    var delta = toY - fromY;
    if (Math.abs(delta) < 2) return;
    animFrom = fromY; animTo = toY; animStart = 0;
    animDur = Math.min(650, Math.max(260, Math.abs(delta) * 0.45));
    animPrevBehavior = document.documentElement.style.scrollBehavior;
    document.documentElement.style.scrollBehavior = 'auto';
    animating = true;
    function step(now) {
      if (!animStart) animStart = now;
      var k = Math.min(1, (now - animStart) / animDur);
      var e = 1 - Math.pow(1 - k, 3);
      window.scrollTo(0, Math.round(animFrom + delta * e));
      if (k < 1) {
        animRaf = requestAnimationFrame(step);
      } else {
        animRaf = null;
        stopAnim();
      }
    }
    animRaf = requestAnimationFrame(step);
  }
  function go(i) {
    var s = stops();
    idx = Math.max(0, Math.min(s.length - 1, i));
    animateTo(s[idx]);
  }
  function settle() {
    if (animating || !mobile.matches || reduce) return;
    var y = window.scrollY, vh = window.innerHeight;
    var s = stops(), last = s.length - 1, th = vh * THRESH;
    if (y >= s[last] - th) idx = last; // ya está en el contenido
    if (idx === last) { // en el contenido: scroll libre; si sube, vuelve a la última escena
      if (y < s[idx] - th) go(nearestFrom(s, y, 0, idx - 1));
      return;
    }
    var stop = s[idx];
    if (y > stop + th) {
      go(Math.min(last, Math.max(idx + 1, nearestFrom(s, y, idx + 1, last))));
    } else if (y < stop - th) {
      go(Math.max(0, idx - 1));
    } else if (Math.abs(y - stop) > 1) {
      go(idx);
    }
  }
  window.addEventListener('scroll', function () {
    if (!mobile.matches || reduce) return;
    if (timer) clearTimeout(timer);
    timer = setTimeout(settle, 150);
  }, { passive: true });
  window.addEventListener('touchstart', function () {
    if (timer) clearTimeout(timer);
    stopAnim();
  }, { passive: true });

  // Los puntos laterales aterrizan en el punto de reposo de cada escena.
  world.querySelectorAll('.sw-route__dot').forEach(function (dot) {
    dot.addEventListener('click', function (e) {
      var k = Array.prototype.indexOf.call(dot.parentElement.children, dot);
      if (k < 0) return;
      e.stopImmediatePropagation();
      e.preventDefault();
      go(k);
    }, true);
  });

  // --- i18n: update the diorama DOM in place on languagechange ---
  function updateTexts() {
    var hint = world.querySelector('.sw-hint span');
    if (hint) hint.textContent = t('dior-hint');

    var copies = world.querySelectorAll('.sw-copy');
    SECTIONS.forEach(function (s, i) {
      var c = copies[i];
      if (!c) return;
      var eyebrow = c.querySelector('.sw-copy__eyebrow');
      var title = c.querySelector('.sw-copy__title');
      var body = c.querySelector('.sw-copy__body');
      var tags = c.querySelectorAll('.sw-copy__tags li');
      if (eyebrow) eyebrow.textContent = t(s.k + '-eyebrow');
      if (title) title.textContent = t(s.k + '-title');
      if (body) body.textContent = t(s.k + '-body');
      if (tags[0]) tags[0].textContent = t(s.k + '-tag1');
      if (tags[1]) tags[1].textContent = t(s.k + '-tag2');
    });

    var ctas = world.querySelectorAll('.sw-copy__cta .sw-btn');
    if (ctas[0]) ctas[0].textContent = t('dior-cta');
    if (ctas[1]) ctas[1].textContent = t('dior-cta-2');

    world.querySelectorAll('.sw-route__dot').forEach(function (dot, i) {
      var label = dot.querySelector('.sw-route__label');
      if (label) label.textContent = t('dior-nav-' + (i + 1));
    });
  }

  document.addEventListener('languagechange', function (e) {
    lang = (e && e.detail && e.detail.lang) || (document.documentElement.getAttribute('lang') === 'en' ? 'en' : 'es');
    updateTexts();
  });
})();
