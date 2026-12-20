(function () {
  'use strict';

  var THEME_KEY = 'dfd_theme_mode';
  var COOKIE_KEY = 'dfd_cookie_consent_v1';
  var DFD_EMAIL = 'info@dfd-company.eu';

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  // 1. ROK V PATIČCE
  var yearEl = $('#yearSpan');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  // 2. TŘÍSTAVOVÝ PŘEPÍNAČ MOTIVU AUTO | DEN | NOC
  var rootEl = document.documentElement;
  var themeBtns = $$('[data-theme-set]');
  var metaTheme = $('meta[name="theme-color"]');

  function isSysDark() {
    return Boolean(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
  }

  function getSavedThemeMode() {
    try {
      var saved = localStorage.getItem(THEME_KEY);
      if (saved === 'auto' || saved === 'light' || saved === 'dark') return saved;
    } catch (e) {}
    return 'auto';
  }

  function applyTheme(mode, persist) {
    var clean = (mode === 'light' || mode === 'dark') ? mode : 'auto';
    var resolved = (clean === 'light' || clean === 'dark') ? clean : (isSysDark() ? 'dark' : 'light');
    rootEl.setAttribute('data-theme-mode', clean);
    rootEl.setAttribute('data-theme', resolved);
    if (metaTheme) metaTheme.setAttribute('content', resolved === 'dark' ? '#0B0D0F' : '#F4F7F5');

    themeBtns.forEach(function (btn) {
      var active = btn.getAttribute('data-theme-set') === clean;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });

    if (persist) {
      try { localStorage.setItem(THEME_KEY, clean); } catch (e) {}
    }
  }

  applyTheme(getSavedThemeMode(), false);
  themeBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      applyTheme(btn.getAttribute('data-theme-set') || 'auto', true);
    });
  });

  if (window.matchMedia) {
    var mq = window.matchMedia('(prefers-color-scheme: dark)');
    var onSchemeChange = function () {
      if (getSavedThemeMode() === 'auto') applyTheme('auto', false);
    };
    if (typeof mq.addEventListener === 'function') mq.addEventListener('change', onSchemeChange);
    else if (typeof mq.addListener === 'function') mq.addListener(onSchemeChange);
  }

  // 3. MOBILNÍ MENU & ANIMACE PŘI SCROLLOVÁNÍ
  var burger = $('#burgerBtn');
  var drawer = $('#mobileDrawer');
  if (burger && drawer) {
    burger.addEventListener('click', function () {
      var expanded = burger.getAttribute('aria-expanded') === 'true';
      burger.setAttribute('aria-expanded', String(!expanded));
      drawer.hidden = expanded;
    });

    $$('.drawer__link, .drawer__cta a', drawer).forEach(function (link) {
      link.addEventListener('click', function () {
        burger.setAttribute('aria-expanded', 'false');
        drawer.hidden = true;
      });
    });

    window.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape') {
        burger.setAttribute('aria-expanded', 'false');
        drawer.hidden = true;
      }
    });
  }

  var revealEls = $$('.reveal');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1 });
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add('is-in'); });
  }

  // 4. KOPÍROVÁNÍ DO SCHRÁNKY & GLOBÁLNÍ TOAST
  var globalToast = $('#globalToast');
  var toastTimer = null;

  function showGlobalToast(msg) {
    if (!globalToast) return;
    globalToast.textContent = '✅ ' + msg;
    globalToast.hidden = false;
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      globalToast.hidden = true;
    }, 2500);
  }

  function fallbackCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); } catch (e) {}
    document.body.removeChild(ta);
  }

  function copyText(text, label) {
    if (!text) return;
    var done = function () { showGlobalToast(label || 'Zkopírováno do schránky'); };
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      navigator.clipboard.writeText(text).then(done).catch(function () {
        fallbackCopy(text);
        done();
      });
    } else {
      fallbackCopy(text);
      done();
    }
  }

  $$('[data-copy]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var val = btn.getAttribute('data-copy') || '';
      copyText(val, 'Zkopírováno: ' + val);
    });
  });

  // 5. AUTOMATICKÉ NAČTENÍ PLAKÁTU (assets/plakat-dfd.png), LOGA A FOTEK PŘED/PO
  function probeAssetList(candidates, onFound) {
    var idx = 0;
    function next() {
      if (idx >= candidates.length) return;
      var url = candidates[idx++];
      var img = new Image();
      img.onload = function () {
        if (img.naturalWidth > 0) onFound(url);
        else next();
      };
      img.onerror = next;
      img.src = url;
    }
    next();
  }

  // Plakát DFD-LAKOVNA + Lightbox
  var posterImg = $('#posterImg');
  var posterFallback = $('#posterFallback');
  var btnZoomPoster = $('#btnZoomPoster');
  var lightbox = $('#posterLightbox');
  var lightboxImg = $('#lightboxImg');
  var closeLightboxBtn = $('#closeLightboxBtn');

  probeAssetList([
    'assets/plakat-dfd.png',
    'assets/plakat-dfd.jpg',
    'assets/plakat-dfd.jpeg',
    'assets/plakat-dfd.webp',
    'plakat-dfd.png',
    'plakat-dfd.jpg'
  ], function (foundUrl) {
    if (posterImg) {
      posterImg.src = foundUrl;
      posterImg.classList.remove('hidden');
    }
    if (posterFallback) posterFallback.classList.add('hidden');
    if (btnZoomPoster) btnZoomPoster.classList.remove('hidden');
    if (lightboxImg) lightboxImg.src = foundUrl;
  });

  function openLightbox() {
    if (!lightbox || !posterImg || posterImg.classList.contains('hidden')) return;
    lightbox.hidden = false;
  }

  function closeLightbox() {
    if (lightbox) lightbox.hidden = true;
  }

  if (posterImg) posterImg.addEventListener('click', openLightbox);
  if (btnZoomPoster) btnZoomPoster.addEventListener('click', openLightbox);
  if (closeLightboxBtn) closeLightboxBtn.addEventListener('click', closeLightbox);
  if (lightbox) {
    lightbox.addEventListener('click', function (ev) {
      if (ev.target === lightbox) closeLightbox();
    });
  }
  window.addEventListener('keydown', function (ev) {
    if (ev.key === 'Escape') closeLightbox();
  });

  // Volitelné vlastní logo v assets/logo.png (.svg / .webp)
  var customLogo = $('#customBrandLogo');
  var vectorLogo = $('#vectorBrandLogo');
  probeAssetList(['assets/logo.png', 'assets/logo.svg', 'assets/logo.webp'], function (logoUrl) {
    if (customLogo && vectorLogo) {
      customLogo.src = logoUrl;
      customLogo.classList.remove('hidden');
      vectorLogo.classList.add('hidden');
    }
  });

  // Volitelné fotky PŘED / PO v assets/pred.* a assets/po.*
  var beforeLayer = $('#baBeforeLayer');
  var afterLayer = $('#baAfterLayer');
  probeAssetList(['assets/pred.jpg', 'assets/pred.png', 'assets/pred.webp'], function (url) {
    if (beforeLayer) {
      beforeLayer.style.backgroundImage = 'url("' + url + '")';
      beforeLayer.classList.add('has-photo');
    }
  });
  probeAssetList(['assets/po.jpg', 'assets/po.png', 'assets/po.webp'], function (url) {
    if (afterLayer) {
      afterLayer.style.backgroundImage = 'url("' + url + '")';
      afterLayer.classList.add('has-photo');
    }
  });

  // 6. INTERAKTIVNÍ POSUVNÍK PŘED / PO (BEZ DEFORMACE OBSAHU)
  var baFrame = $('#baFrame');
  var baHandle = $('#baHandle');
  if (baFrame && afterLayer && baHandle) {
    var dragging = false;

    var setSliderPos = function (pct) {
      var clamped = Math.max(4, Math.min(96, pct));
      var rightInset = (100 - clamped).toFixed(2);
      afterLayer.style.clipPath = 'inset(0 ' + rightInset + '% 0 0)';
      baHandle.style.left = clamped.toFixed(2) + '%';
      baHandle.setAttribute('aria-valuenow', String(Math.round(clamped)));
    };

    var pctFromClientX = function (clientX) {
      var rect = baFrame.getBoundingClientRect();
      if (!rect.width) return 55;
      return ((clientX - rect.left) / rect.width) * 100;
    };

    setSliderPos(55);

    baFrame.addEventListener('pointerdown', function (ev) {
      dragging = true;
      if (baFrame.setPointerCapture) {
        try { baFrame.setPointerCapture(ev.pointerId); } catch (e) {}
      }
      setSliderPos(pctFromClientX(ev.clientX));
    });

    baFrame.addEventListener('pointermove', function (ev) {
      if (!dragging) return;
      setSliderPos(pctFromClientX(ev.clientX));
    });

    var stopDrag = function () { dragging = false; };
    baFrame.addEventListener('pointerup', stopDrag);
    baFrame.addEventListener('pointercancel', stopDrag);

    baHandle.addEventListener('keydown', function (ev) {
      var now = parseInt(baHandle.getAttribute('aria-valuenow') || '55', 10);
      if (ev.key === 'ArrowLeft') {
        ev.preventDefault();
        setSliderPos(now - 4);
      } else if (ev.key === 'ArrowRight') {
        ev.preventDefault();
        setSliderPos(now + 4);
      }
    });
  }

  // 7. COOKIE LIŠTA
  var cookieBar = $('#cookies');
  var btnAccept = $('#cookieAccept');
  var btnDecline = $('#cookieDecline');
  var btnOpenCookies = $('#openCookiesBtn');

  if (cookieBar && btnAccept && btnDecline) {
    try {
      if (!localStorage.getItem(COOKIE_KEY)) cookieBar.hidden = false;
    } catch (e) {}

    btnAccept.addEventListener('click', function () {
      try { localStorage.setItem(COOKIE_KEY, 'accepted'); } catch (e) {}
      cookieBar.hidden = true;
    });
    btnDecline.addEventListener('click', function () {
      try { localStorage.setItem(COOKIE_KEY, 'essential'); } catch (e) {}
      cookieBar.hidden = true;
    });
    if (btnOpenCookies) {
      btnOpenCookies.addEventListener('click', function () {
        cookieBar.hidden = false;
      });
    }
  }

  // 8. OBA POPTÁVKOVÉ FORMULÁŘE (STATICKÝ GITHUB PAGES REŽIM S MAILTO + KOPÍROVÁNÍM)
  function wireInquiryForm(formSelector, toastSelector, requireGdpr) {
    var form = $(formSelector);
    var toast = $(toastSelector);
    if (!form || !toast) return;

    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      toast.classList.remove('is-error');
      toast.hidden = true;

      var hp = $('input[name="company"]', form);
      if (hp && String(hp.value || '').trim() !== '') return;

      var nameEl = $('[name="name"]', form);
      var phoneEl = $('[name="phone"]', form);
      var emailEl = $('[name="email"]', form);
      var serviceEl = $('[name="service"]', form);
      var msgEl = $('[name="message"]', form);
      var gdprEl = $('[name="gdpr"]', form);

      var name = String(nameEl ? nameEl.value : '').trim();
      var phone = String(phoneEl ? phoneEl.value : '').trim();
      var email = String(emailEl ? emailEl.value : '').trim();
      var service = String(serviceEl ? serviceEl.value : '').trim();
      var message = String(msgEl ? msgEl.value : '').trim();

      var showErr = function (errMsg, focusTarget) {
        toast.classList.add('is-error');
        toast.textContent = errMsg;
        toast.hidden = false;
        if (focusTarget && typeof focusTarget.focus === 'function') focusTarget.focus();
      };

      if (name.length < 2) { showErr('Vyplňte prosím své jméno nebo firmu.', nameEl); return; }
      if (phone.length < 6) { showErr('Vyplňte prosím platné telefonní číslo.', phoneEl); return; }
      if (emailEl && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        showErr('Zkontrolujte prosím e-mailovou adresu.', emailEl);
        return;
      }
      if (!service) { showErr('Vyberte prosím požadovanou službu.', serviceEl); return; }
      if (requireGdpr && gdprEl && !gdprEl.checked) {
        showErr('Potvrďte prosím souhlas se zpracováním údajů pro vyřízení poptávky.', gdprEl);
        return;
      }

      var summaryText = [
        'POPTÁVKA — DFD COMPANY - eu, s.r.o. (Autolakovna Štětí)',
        '-------------------------------------------------------',
        'Jméno / Firma: ' + name,
        'Telefon:       ' + phone,
        email ? ('E-mail:        ' + email) : null,
        'Služba:        ' + service,
        '',
        'Zpráva / popis:',
        message || '(bez doplňující zprávy)'
      ].filter(function (line) { return line !== null; }).join('\n');

      var mailtoHref =
        'mailto:' + DFD_EMAIL +
        '?subject=' + encodeURIComponent('Poptávka DFD Lakovna — ' + service + ' (' + name + ')') +
        '&body=' + encodeURIComponent(summaryText);

      toast.innerHTML = '';
      var infoLine = document.createElement('div');
      infoLine.textContent = 'Poptávka je připravena — odešlete ji jedním kliknutím přes svůj e-mail (můžete rovnou přiložit i fotky poškození) nebo si zkopírujte její text:';
      toast.appendChild(infoLine);

      var actionsRow = document.createElement('div');
      actionsRow.className = 'formToast__actions';

      var mailLink = document.createElement('a');
      mailLink.className = 'btn btn--primary btn--sm';
      mailLink.href = mailtoHref;
      mailLink.textContent = '📧 Otevřít v e-mailu a odeslat';
      actionsRow.appendChild(mailLink);

      var copyBtn = document.createElement('button');
      copyBtn.type = 'button';
      copyBtn.className = 'btn btn--ghost btn--sm';
      copyBtn.textContent = '📋 Zkopírovat text poptávky';
      copyBtn.addEventListener('click', function () {
        copyText(summaryText, 'Text poptávky zkopírován do schránky');
      });
      actionsRow.appendChild(copyBtn);

      toast.appendChild(actionsRow);
      toast.hidden = false;

      window.location.href = mailtoHref;
    });
  }

  wireInquiryForm('#quickForm', '#quickToast', false);
  wireInquiryForm('#contactForm', '#contactToast', true);
})();
