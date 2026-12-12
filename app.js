(function () {
  'use strict';

  var THEME_KEY = 'dfd_theme_mode';
  var DFD_EMAIL = 'info@dfd-company.eu';

  // 1. PŘEPÍNAČ MOTIVU AUTO | DEN | NOC
  var rootEl = document.documentElement;
  var segBtns = document.querySelectorAll('[data-theme-set]');
  var metaTheme = document.querySelector('meta[name="theme-color"]');

  function isSysDark() {
    return Boolean(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
  }

  function getSavedMode() {
    try {
      var s = localStorage.getItem(THEME_KEY);
      if (s === 'auto' || s === 'light' || s === 'dark') return s;
    } catch (e) {}
    return 'auto';
  }

  function applyTheme(mode, persist) {
    var clean = (mode === 'light' || mode === 'dark') ? mode : 'auto';
    var eff = (clean === 'light' || clean === 'dark') ? clean : (isSysDark() ? 'dark' : 'light');
    rootEl.setAttribute('data-theme-mode', clean);
    rootEl.setAttribute('data-theme', eff);
    if (metaTheme) metaTheme.setAttribute('content', eff === 'dark' ? '#050912' : '#0891b2');

    segBtns.forEach(function (btn) {
      var active = btn.getAttribute('data-theme-set') === clean;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });

    if (persist) {
      try { localStorage.setItem(THEME_KEY, clean); } catch (e) {}
    }
  }

  applyTheme(getSavedMode(), false);
  segBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      applyTheme(btn.getAttribute('data-theme-set') || 'auto', true);
    });
  });

  if (window.matchMedia) {
    var mq = window.matchMedia('(prefers-color-scheme: dark)');
    var onMq = function () { if (getSavedMode() === 'auto') applyTheme('auto', false); };
    if (typeof mq.addEventListener === 'function') mq.addEventListener('change', onMq);
    else if (typeof mq.addListener === 'function') mq.addListener(onMq);
  }

  // 2. MOBILNÍ NAVIGACE, ZVÝRAZNĚNÍ SEKCE & TOAST SCHRÁNKA
  var menuBtn = document.getElementById('mobileMenuBtn');
  var mainNav = document.getElementById('mainNav');
  var toastEl = document.getElementById('copyToast');
  var toastTimer = null;

  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = '✅ ' + msg;
    toastEl.classList.add('is-visible');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('is-visible'); }, 2400);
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

  function copyToClipboard(text, msg) {
    if (!text) return;
    var finish = function () { showToast(msg || 'Zkopírováno do schránky'); };
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      navigator.clipboard.writeText(text).then(finish).catch(function () { fallbackCopy(text); finish(); });
    } else {
      fallbackCopy(text);
      finish();
    }
  }

  if (menuBtn && mainNav) {
    menuBtn.addEventListener('click', function (ev) {
      ev.stopPropagation();
      var open = mainNav.classList.toggle('is-open');
      menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    mainNav.querySelectorAll('a').forEach(function (a) {
      a.addEventListener('click', function () {
        mainNav.classList.remove('is-open');
        menuBtn.setAttribute('aria-expanded', 'false');
      });
    });
    document.addEventListener('click', function (ev) {
      if (!mainNav.contains(ev.target) && !menuBtn.contains(ev.target)) {
        mainNav.classList.remove('is-open');
        menuBtn.setAttribute('aria-expanded', 'false');
      }
    });
  }

  document.querySelectorAll('[data-copy-value]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      copyToClipboard(btn.getAttribute('data-copy-value'), btn.getAttribute('data-copy-msg'));
    });
  });

  // 3. AUTOMATICKÉ NAČTENÍ NAHRANÉHO PLAKÁTU Z ASSETS/ + LIGHTBOX
  var posterImg = document.getElementById('posterImg');
  var posterFallback = document.getElementById('posterFallback');
  var btnZoomPoster = document.getElementById('btnZoomPoster');
  var lightbox = document.getElementById('posterLightbox');
  var lightboxImg = document.getElementById('lightboxImg');
  var closeLightboxBtn = document.getElementById('closeLightboxBtn');

  var posterCandidates = [
    'assets/plakat-dfd.jpg',
    'assets/plakat-dfd.jpeg',
    'assets/plakat-dfd.png',
    'assets/plakat-dfd.webp',
    'plakat-dfd.jpg',
    'plakat-dfd.png'
  ];

  function probePosterCandidate(index) {
    if (!posterImg || index >= posterCandidates.length) return;
    var candidateUrl = posterCandidates[index];
    var probe = new Image();
    probe.onload = function () {
      if (probe.naturalWidth > 0) {
        posterImg.src = candidateUrl;
        posterImg.classList.remove('hidden');
        if (posterFallback) posterFallback.classList.add('hidden');
        if (btnZoomPoster) btnZoomPoster.classList.remove('hidden');
        if (lightboxImg) lightboxImg.src = candidateUrl;
      } else {
        probePosterCandidate(index + 1);
      }
    };
    probe.onerror = function () {
      probePosterCandidate(index + 1);
    };
    probe.src = candidateUrl;
  }

  probePosterCandidate(0);

  function openPosterLightbox() {
    if (!lightbox || !posterImg || posterImg.classList.contains('hidden')) return;
    lightbox.classList.remove('hidden');
  }

  function closePosterLightbox() {
    if (lightbox) lightbox.classList.add('hidden');
  }

  if (posterImg) posterImg.addEventListener('click', openPosterLightbox);
  if (btnZoomPoster) btnZoomPoster.addEventListener('click', openPosterLightbox);
  if (closeLightboxBtn) closeLightboxBtn.addEventListener('click', closePosterLightbox);
  if (lightbox) {
    lightbox.addEventListener('click', function (ev) {
      if (ev.target === lightbox) closePosterLightbox();
    });
  }
  document.addEventListener('keydown', function (ev) {
    if (ev.key === 'Escape') closePosterLightbox();
  });

  // 4. INTERAKTIVNÍ KONFIGURÁTOR DÍLŮ KAROSERIE A POPTÁVKY
  var selectedVehicle = 'Osobní vůz';
  var selectedParts = [];
  var vehBtns = document.querySelectorAll('#vehicleTabs .veh-btn');
  var partChips = document.querySelectorAll('#partsGrid .part-chip');
  var partsCountEl = document.getElementById('selectedPartsCount');
  var btnClearParts = document.getElementById('btnClearParts');
  var serviceScopeEl = document.getElementById('serviceScope');

  function updatePartsSummaryText() {
    if (!partsCountEl) return;
    if (selectedParts.length === 0) {
      partsCountEl.textContent = 'zatím nic nevybráno';
    } else {
      partsCountEl.textContent = selectedParts.join(', ') + ' (' + selectedParts.length + ')';
    }
  }

  vehBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      selectedVehicle = btn.getAttribute('data-vehicle') || 'Osobní vůz';
      vehBtns.forEach(function (b) { b.classList.toggle('is-active', b === btn); });
      if (selectedVehicle.indexOf('návěs') !== -1 && serviceScopeEl) {
        serviceScopeEl.selectedIndex = 3;
      }
    });
  });

  partChips.forEach(function (chip) {
    chip.addEventListener('click', function () {
      var partName = chip.getAttribute('data-part') || '';
      if (!partName) return;
      var idx = selectedParts.indexOf(partName);
      if (idx === -1) {
        selectedParts.push(partName);
        chip.classList.add('is-selected');
        chip.setAttribute('aria-pressed', 'true');
      } else {
        selectedParts.splice(idx, 1);
        chip.classList.remove('is-selected');
        chip.setAttribute('aria-pressed', 'false');
      }
      updatePartsSummaryText();
    });
  });

  if (btnClearParts) {
    btnClearParts.addEventListener('click', function () {
      selectedParts = [];
      partChips.forEach(function (c) {
        c.classList.remove('is-selected');
        c.setAttribute('aria-pressed', 'false');
      });
      updatePartsSummaryText();
    });
  }

  document.querySelectorAll('[data-preset-trailer]').forEach(function (link) {
    link.addEventListener('click', function () {
      vehBtns.forEach(function (b) {
        var isTr = (b.getAttribute('data-vehicle') || '').indexOf('návěs') !== -1;
        b.classList.toggle('is-active', isTr);
        if (isTr) selectedVehicle = b.getAttribute('data-vehicle');
      });
      partChips.forEach(function (c) {
        var p = c.getAttribute('data-part') || '';
        if (p.indexOf('rozkládací návěs') !== -1 && selectedParts.indexOf(p) === -1) {
          selectedParts.push(p);
          c.classList.add('is-selected');
        }
      });
      if (serviceScopeEl) serviceScopeEl.selectedIndex = 3;
      updatePartsSummaryText();
      setTimeout(function () {
        var modelInp = document.getElementById('carModel');
        if (modelInp) modelInp.focus();
      }, 450);
    });
  });

  var inquiryForm = document.getElementById('inquiryForm');
  var inquiryAlert = document.getElementById('inquiryAlert');
  var resultBox = document.getElementById('inquiryResultBox');
  var summaryPre = document.getElementById('inquirySummaryPre');
  var btnMail = document.getElementById('btnMailInquiry');
  var btnCopyInq = document.getElementById('btnCopyInquiry');
  var btnResetInq = document.getElementById('btnResetInquiry');
  var lastInquiryText = '';

  function setAlert(msg) {
    if (!inquiryAlert) return;
    if (!msg) {
      inquiryAlert.classList.add('hidden');
      inquiryAlert.textContent = '';
    } else {
      inquiryAlert.textContent = msg;
      inquiryAlert.classList.remove('hidden');
    }
  }

  if (inquiryForm) {
    inquiryForm.addEventListener('submit', function (ev) {
      ev.preventDefault();
      setAlert('');

      var scope = serviceScopeEl ? serviceScopeEl.value : '';
      var carModel = String(document.getElementById('carModel').value || '').trim();
      var name = String(document.getElementById('clientName').value || '').trim();
      var phone = String(document.getElementById('clientPhone').value || '').trim();
      var email = String(document.getElementById('clientEmail').value || '').trim();
      var note = String(document.getElementById('clientNote').value || '').trim();

      if (carModel.length < 2) {
        setAlert('Uveďte prosím značku a model vozu (případně specifikaci návěsu).');
        return;
      }
      if (name.length < 2) {
        setAlert('Vyplňte prosím své jméno nebo název firmy.');
        return;
      }
      if (phone.length < 6) {
        setAlert('Vyplňte prosím platné telefonní číslo.');
        return;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        setAlert('Vyplňte prosím platnou e-mailovou adresu.');
        return;
      }

      var partsLine = selectedParts.length > 0
        ? selectedParts.join(', ')
        : 'Dle popisu v poznámce';

      lastInquiryText = [
        'NEZÁVAZNÁ POPTÁVKA — DFD-LAKOVNA (Štětí)',
        '--------------------------------------------',
        'Kategorie:   ' + selectedVehicle,
        'Rozsah:      ' + scope,
        'Vozidlo:     ' + carModel,
        'Díly / část: ' + partsLine,
        'Jméno/Firma: ' + name,
        'Telefon:     ' + phone,
        'E-mail:      ' + email,
        note ? ('Poznámka:    ' + note) : ''
      ].filter(Boolean).join('\n');

      if (summaryPre) summaryPre.textContent = lastInquiryText;
      if (btnMail) {
        var subject = encodeURIComponent('Poptávka DFD-LAKOVNA: ' + carModel + ' (' + name + ')');
        btnMail.href = 'mailto:' + DFD_EMAIL + '?subject=' + subject + '&body=' + encodeURIComponent(lastInquiryText);
      }

      inquiryForm.classList.add('hidden');
      if (resultBox) resultBox.classList.remove('hidden');
      showToast('Poptávka je připravena k odeslání!');
    });
  }

  if (btnCopyInq) {
    btnCopyInq.addEventListener('click', function () {
      copyToClipboard(lastInquiryText, 'Text poptávky zkopírován do schránky');
    });
  }

  if (btnResetInq) {
    btnResetInq.addEventListener('click', function () {
      if (resultBox) resultBox.classList.add('hidden');
      if (inquiryForm) inquiryForm.classList.remove('hidden');
    });
  }
})();
