/**
 * Gabriel H. Quiroga — Portfolio Scripts
 * KISS: every feature is an enhancement. Without JS the site is fully readable.
 */

(function () {
  'use strict';

  var dict = window.translations || { es: {}, en: {} };
  var currentLang = 'es';

  function store() {
    try { return window.localStorage || null; } catch (e) { return null; }
  }

  function reducedMotion() {
    return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  // --- i18n ---
  function applyLang(lang) {
    currentLang = lang === 'en' ? 'en' : 'es';
    var d = dict[currentLang] || dict.es;

    document.querySelectorAll('[data-i18n]').forEach(function (el) {
      var key = el.getAttribute('data-i18n');
      if (d[key] !== undefined) el.innerHTML = d[key];
    });

    // Native tooltips for stack chips (no custom JS tooltips)
    document.querySelectorAll('[data-desc-es]').forEach(function (el) {
      el.title = currentLang === 'en'
        ? (el.getAttribute('data-desc-en') || '')
        : (el.getAttribute('data-desc-es') || '');
    });

    document.documentElement.lang = currentLang;

    var langBtn = document.getElementById('lang-toggle');
    if (langBtn) {
      langBtn.setAttribute('aria-label', currentLang === 'es' ? 'Switch to English' : 'Cambiar a español');
    }
    var themeBtn = document.getElementById('theme-toggle');
    if (themeBtn) {
      themeBtn.setAttribute('aria-label', currentLang === 'es' ? 'Cambiar tema' : 'Toggle theme');
    }

    document.dispatchEvent(new CustomEvent('languagechange', { detail: { lang: currentLang } }));
  }

  function initLangToggle() {
    var btn = document.getElementById('lang-toggle');
    if (!btn) return;
    btn.addEventListener('click', function () {
      applyLang(currentLang === 'es' ? 'en' : 'es');
      var s = store();
      if (s) { try { s.setItem('lang', currentLang); } catch (e) { /* ignore */ } }
    });
  }

  // --- Theme ---
  function initThemeToggle() {
    var btn = document.getElementById('theme-toggle');
    if (!btn) return;
    btn.addEventListener('click', function () {
      var root = document.documentElement;
      var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      var s = store();
      if (s) { try { s.setItem('theme', next); } catch (e) { /* ignore */ } }
    });
  }

  // --- Typewriter (hero) ---
  var typeTimer = null;
  function runTypewriter() {
    var tw = document.querySelector('.typewriter');
    if (!tw) return;
    var text = tw.getAttribute('data-text') || '';
    if (typeTimer) { clearInterval(typeTimer); typeTimer = null; }
    if (reducedMotion()) { tw.textContent = text; tw.classList.add('done'); return; }
    tw.textContent = '';
    tw.classList.remove('done');
    var i = 0;
    typeTimer = setInterval(function () {
      tw.textContent += text.charAt(i);
      i += 1;
      if (i >= text.length) {
        clearInterval(typeTimer);
        typeTimer = null;
        tw.classList.add('done');
      }
    }, 65);
  }

  // --- Reveal on scroll (enhancement only) ---
  function initReveals() {
    var els = document.querySelectorAll('.reveal');
    if (!els.length) return;
    if (reducedMotion() || !('IntersectionObserver' in window)) {
      els.forEach(function (el) { el.classList.add('visible'); });
      return;
    }
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });
    els.forEach(function (el) { observer.observe(el); });
  }

  // --- Boot ---
  function init() {
    initThemeToggle();
    initLangToggle();

    var s = store();
    var savedLang = null;
    if (s) { try { savedLang = s.getItem('lang'); } catch (e) { /* ignore */ } }
    if (savedLang === 'en' || savedLang === 'es') {
      applyLang(savedLang); // also dispatches languagechange -> typewriter starts
    } else {
      document.dispatchEvent(new CustomEvent('languagechange', { detail: { lang: 'es' } }));
    }

    initReveals();
  }

  document.addEventListener('languagechange', runTypewriter);

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();