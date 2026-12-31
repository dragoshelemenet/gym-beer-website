'use strict';
/* Etichete în limba paginii (RO sau RU). */
const T = document.documentElement.lang === 'ru'
  ? { open: 'Открыть меню', close: 'Закрыть меню', photo: 'Фото', photoAlt: 'Фото GYM BEER', closePhoto: 'Закрыть фото' }
  : { open: 'Deschide meniul', close: 'Închide meniul', photo: 'Fotografie', photoAlt: 'Fotografie GYM BEER', closePhoto: 'Închide fotografia' };
(() => {
  const menu = document.querySelector('.menu-trigger');
  const mobile = document.querySelector('#mobile-menu');
  if (menu && mobile) {
    const close = () => {
      menu.setAttribute('aria-expanded', 'false');
      menu.setAttribute('aria-label', T.open);
      mobile.hidden = true;
      document.body.classList.remove('menu-open');
    };
    menu.addEventListener('click', () => {
      if (menu.getAttribute('aria-expanded') === 'true') { close(); return; }
      menu.setAttribute('aria-expanded', 'true');
      menu.setAttribute('aria-label', T.close);
      mobile.hidden = false;
      document.body.classList.add('menu-open');
    });
    mobile.querySelectorAll('a').forEach(a => a.addEventListener('click', close));
    document.addEventListener('keydown', e => { if(e.key === 'Escape') close(); });
    document.addEventListener('click', e => {if(!menu.contains(e.target) && !mobile.contains(e.target)) close();});
    window.matchMedia('(min-width: 761px)').addEventListener('change', e => {if(e.matches) close();});
  }
})();

/* Lightbox: produse din meniu, gustări și galerie se deschid în pagină. */
(() => {
  const box = document.createElement('div');
  box.className = 'lightbox'; box.hidden = true;
  box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', T.photo);
  box.innerHTML = '<div class="lightbox-frame"><div class="lightbox-img" role="img"></div><div class="lightbox-shield"></div>' +
    '<p class="lightbox-cap"></p><button class="lightbox-close" type="button" aria-label="' + T.closePhoto + '">×</button></div>';
  document.body.appendChild(box);
  const img = box.querySelector('.lightbox-img'), cap = box.querySelector('.lightbox-cap');
  let last = null;
  const open = (src, text) => {
    last = document.activeElement;
    img.style.backgroundImage = `url("${src}")`;
    img.setAttribute('aria-label', text || T.photoAlt);
    cap.textContent = text || '';
    box.hidden = false; document.body.classList.add('menu-open');
    box.querySelector('.lightbox-close').focus();
  };
  const close = () => { box.hidden = true; img.style.backgroundImage = ''; document.body.classList.remove('menu-open'); if (last) last.focus(); };
  box.addEventListener('click', e => { if (e.target === box || e.target.closest('.lightbox-close')) close(); });
  document.addEventListener('keydown', e => {
    if (!box.hidden && e.key === 'Escape') close();
    if (e.target.closest && e.target.closest('a, button')) return;
    const t = e.target.closest && e.target.closest('[data-photo][role=button]');
    if (t && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); open(t.dataset.photo, t.dataset.caption); }
  });
  document.addEventListener('click', e => {
    const tile = e.target.closest('.gallery-tile');
    if (tile) { e.preventDefault(); open(tile.getAttribute('href'), tile.querySelector('span')?.textContent); return; }
    const directLink = e.target.closest('a[href]');
    if (directLink) { return; }
    const priceBtn = e.target.closest('.price-info-btn');
    if (priceBtn) {
      e.preventDefault();
      e.stopPropagation();
      const wasOpen = priceBtn.classList.contains('is-open');
      document.querySelectorAll('.price-info-btn.is-open').forEach(b => b.classList.remove('is-open'));
      if (!wasOpen) priceBtn.classList.add('is-open');
      return;
    }
    if (e.target.closest('.mc-calc-btn')) { return; }
    document.querySelectorAll('.price-info-btn.is-open').forEach(b => b.classList.remove('is-open'));
    const p = e.target.closest('[data-photo], .mc-item');
    if (p) {
      const prodLink = p.querySelector('a[href]');
      if (prodLink && !e.target.closest('.mc-chip, .mc-thumb')) {
        window.location.href = prodLink.getAttribute('href');
        return;
      }
      if (p.dataset.photo) {
        e.preventDefault();
        open(p.dataset.photo, p.dataset.caption);
      }
    }
  });
})();

/* Protecție de bază pentru fotografii: fără click-dreapta, tragere sau salvare prin apăsare lungă. */
(() => {
  const isPhoto = el => el && el.closest && el.closest('img, .gallery-tile, .lightbox, .snack-photo, .stamp, .feature-photo, .hero-collage, .editorial-photo, .subhero-photo, .gallery-preview, [data-photo]');
  document.addEventListener('contextmenu', e => { if (isPhoto(e.target)) e.preventDefault(); });
  document.addEventListener('dragstart', e => { if (isPhoto(e.target)) e.preventDefault(); });
})();

/* Carte meniu: buton de printare. */
document.querySelector('.mc-print')?.addEventListener('click', () => window.print());

/* Meniu: filtru Tot / Băuturi / Pește & vitrină / Snackuri raft + brand filter + căutare live + Calculator Pegas. */
(() => {
  const card = document.querySelector('.menu-card');
  const tabs = document.querySelectorAll('.mc-filter [data-show]');
  if (!card || !tabs.length) return;

  const searchInput = document.getElementById('mc-search');
  const clearBtn = document.querySelector('.mc-search-clear');
  const countBadge = document.querySelector('.mc-search-count');
  const emptyBox = document.querySelector('.mc-empty');
  const emptyReset = document.querySelector('.mc-empty-reset');
  const floatTopBtn = card.querySelector('.mc-float-top');
  const parts = Array.from(card.querySelectorAll('.mc-part'));
  const sections = Array.from(card.querySelectorAll('.mc-section'));
  const brandBtns = Array.from(card.querySelectorAll('.mc-brand-bar .mc-brand-pill'));
  const isRu = document.documentElement.lang === 'ru';
  let activeBrand = 'all';

  const norm = s => (s || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/ё/g, 'е');

  const CYR_MAP = {
    'а':'a','б':'b','в':'v','г':'g','ґ':'g','д':'d','е':'e','є':'e','ж':'zh',
    'з':'z','и':'i','і':'i','ї':'yi','й':'i','к':'k','л':'l','м':'m','н':'n',
    'о':'o','п':'p','р':'r','с':'s','т':'t','у':'u','ф':'f','х':'h','ц':'c',
    'ч':'ch','ш':'sh','щ':'shch','ъ':'','ы':'y','ь':'','э':'e','ю':'yu','я':'ya'
  };
  const cyrlToLat = s => norm(s).replace(/[\u0400-\u04ff]/g, ch => CYR_MAP[ch] ?? ch);

  const MOLDOVA_SYNONYMS = {
    razliv: ['draft', 'lager', 'pils', 'helles', 'ipa', 'weissbier'],
    rozliv: ['draft', 'lager', 'pils', 'helles', 'ipa', 'weissbier'],
    razlivnoe: ['draft', 'lager', 'pils', 'helles', 'ipa', 'weissbier'],
    razlivnaia: ['draft', 'lager', 'pils', 'helles', 'ipa', 'weissbier'],
    jivoe: ['draft', 'lager', 'pils', 'helles', 'nefiltrata'],
    zhivoe: ['draft', 'lager', 'pils', 'helles', 'nefiltrata'],
    robinet: ['draft', 'lager', 'pils', 'helles', 'ipa'],
    butoi: ['draft', 'lager', 'pils', 'helles', 'ipa'],
    varsat: ['draft', 'lager', 'pils', 'helles', 'ipa'],
    draf: ['draft'],
    pegas: ['draft', 'pet', 'lager', 'pils', 'ipa'],
    nefiltr: ['nefiltrata', 'weissbier', 'weizen', 'blanc'],
    nefiltrat: ['nefiltrata', 'weissbier', 'weizen', 'blanc'],
    nefiltrata: ['nefiltrata', 'weissbier', 'weizen', 'blanc'],
    nefiltrovannoe: ['nefiltrata', 'weissbier', 'weizen', 'blanc'],
    mutnoe: ['nefiltrata', 'weissbier', 'weizen', 'blanc'],
    tulbure: ['nefiltrata', 'weissbier', 'weizen', 'blanc'],
    temnoe: ['cerny', 'porter', 'guinness', 'bock'],
    tyomnoe: ['cerny', 'porter', 'guinness', 'bock'],
    chernoe: ['cerny', 'porter', 'guinness', 'bock'],
    neagra: ['cerny', 'porter', 'guinness', 'bock'],
    bruna: ['cerny', 'porter', 'guinness', 'bock', 'munchen'],
    taranka: ['peste', 'somon', 'balik', 'stavrid', 'tolstolob', 'pestisori'],
    taranca: ['peste', 'somon', 'balik', 'stavrid', 'tolstolob', 'pestisori'],
    taranche: ['peste', 'somon', 'balik', 'stavrid', 'tolstolob', 'pestisori'],
    vobla: ['peste', 'pestisori', 'stavrid', 'balik'],
    leshch: ['peste', 'tolstolob', 'balik'],
    riba: ['peste', 'somon', 'balik', 'stavrid', 'tolstolob', 'pestisori'],
    ryba: ['peste', 'somon', 'balik', 'stavrid', 'tolstolob', 'pestisori'],
    vyalenaya: ['peste', 'uscat', 'pestisori', 'balik'],
    sushenaya: ['peste', 'uscat', 'pestisori'],
    uscat: ['peste', 'uscat', 'pestisori', 'calmar'],
    kalmar: ['calmar'],
    calamar: ['calmar'],
    krevet: ['creveti'],
    krevetki: ['creveti'],
    crevet: ['creveti'],
    raki: ['raci'],
    rak: ['raci'],
    grenki: ['flint', 'grinki', 'crutoane', 'crouton', 'bruschette', 'baguette'],
    grinki: ['flint', 'grinki', 'crutoane', 'crouton', 'bruschette', 'baguette'],
    hrinki: ['flint', 'grinki', 'crutoane'],
    suhariki: ['flint', 'grinki', 'crutoane', 'crouton', 'bruschette', 'baguette'],
    suhari: ['flint', 'grinki', 'crutoane', 'crouton'],
    arahis: ['arahide', 'big', 'banzai'],
    alune: ['arahide', 'nuci', 'caju', 'migdale', 'fistic'],
    orehi: ['arahide', 'caju', 'migdale', 'fistic'],
    semechki: ['seminte', 'banzai'],
    semintze: ['seminte', 'banzai'],
    chips: ['chipsters', 'lays', 'leodor'],
    cipsuri: ['chipsters', 'lays', 'leodor'],
    leis: ['lays'],
    basturma: ['basturma'],
    pastrama: ['basturma'],
    urechi: ['porc', 'urechiuse'],
    holts: ['holz'],
    hols: ['holz'],
    goter: ['gotter'],
    geter: ['gotter'],
    birmaster: ['beermaster'],
    gines: ['guinness'],
    guines: ['guinness'],
    jiguli: ['jigulevskoe'],
    zhiguli: ['jigulevskoe'],
    estrela: ['estrella'],
    krombaher: ['krombacher'],
    zero: ['zero', '0.0', 'alkoholfrei', 'cvas', 'mojito'],
    '0.0': ['zero', '0.0', 'alkoholfrei'],
    '0%': ['zero', '0.0', 'alkoholfrei'],
    bezalkogolnoe: ['zero', '0.0', 'alkoholfrei', 'cvas', 'mojito'],
    kvas: ['cvas'],
    sidr: ['cider', 'cidru'],
    cidru: ['cider'],
    mohito: ['mojito']
  };

  const nearWordMatch = (tok, words) => {
    if (tok.length < 4) return false;
    for (let k = 0; k < words.length; k++) {
      const w = words[k];
      if (Math.abs(w.length - tok.length) > 1 || w.length < 4) continue;
      if (w === tok || w.indexOf(tok) !== -1) return true;
      if (w.length === tok.length) {
        let diff = 0, p1 = -1, p2 = -1;
        for (let i = 0; i < w.length; i++) {
          if (w[i] !== tok[i]) { diff++; if (p1 < 0) p1 = i; else p2 = i; if (diff > 2) break; }
        }
        if (diff === 1 || (diff === 2 && p2 === p1 + 1 && w[p1] === tok[p2] && w[p2] === tok[p1])) return true;
      } else {
        const sh = w.length < tok.length ? w : tok;
        const lg = w.length < tok.length ? tok : w;
        let i = 0, j = 0, sk = 0;
        while (i < sh.length && j < lg.length) {
          if (sh[i] === lg[j]) { i++; j++; }
          else { sk++; j++; if (sk > 1) break; }
        }
        if (sk <= 1) return true;
      }
    }
    return false;
  };

  const SYN_KEYS = Object.keys(MOLDOVA_SYNONYMS);
  const expandTok = t => {
    const set = new Set([t]);
    if (MOLDOVA_SYNONYMS[t]) {
      MOLDOVA_SYNONYMS[t].forEach(x => set.add(x));
    } else if (t.length >= 4) {
      for (let i = 0; i < SYN_KEYS.length; i++) {
        const sk = SYN_KEYS[i];
        if (nearWordMatch(t, [sk])) {
          MOLDOVA_SYNONYMS[sk].forEach(x => set.add(x));
        }
      }
    }
    return [...set];
  };

  // Cache normalized + transliterated text and word tokens once
  sections.forEach(sec => {
    const countEl = sec.querySelector('.mc-count');
    if (countEl && !countEl.dataset.orig) countEl.dataset.orig = countEl.textContent;
    const h2 = sec.querySelector('summary h2');
    const headRaw = h2 ? h2.textContent : '';
    sec.dataset.normHead = norm(headRaw);
    sec.dataset.latHead = cyrlToLat(headRaw);
    sec.querySelectorAll('.mc-item').forEach(li => {
      const rawText = li.textContent + ' ' + (li.dataset.keywords || '');
      const nText = norm(rawText);
      const lText = cyrlToLat(rawText);
      li.dataset.normText = nText + ' ' + lText;
      li._words = [...new Set((nText + ' ' + lText).split(/[^a-z0-9\u0400-\u04ff.]+/).filter(Boolean))];
    });
  });

  const applySearch = () => {
    const raw = searchInput ? searchInput.value.trim() : '';
    const q = norm(raw);
    const qLat = cyrlToLat(raw);
    const tokens = (qLat || q).split(/\s+/).filter(Boolean);
    const expandedTokens = q ? tokens.map(expandTok) : [];
    const activeTab = card.dataset.show || 'tot';
    const isFiltering = !!q || activeBrand !== 'all';

    card.classList.toggle('is-searching', !!q);
    if (clearBtn) clearBtn.hidden = !raw;

    let totalMatches = 0;

    parts.forEach(part => {
      const partName = part.dataset.part;
      const tabAllows = activeTab === 'tot' || activeTab === partName;
      const checkBrand = partName === 'snackuri' && activeBrand !== 'all';
      let partVisible = 0;

      part.querySelectorAll('.mc-section').forEach(sec => {
        const headMatch = q && (sec.dataset.normHead.indexOf(q) !== -1 || sec.dataset.latHead.indexOf(qLat) !== -1);
        let secMatches = 0;
        sec.querySelectorAll('.mc-item').forEach(li => {
          const brandOk = !checkBrand || li.dataset.brand === activeBrand;
          let searchOk = !q || headMatch || li.dataset.normText.indexOf(q) !== -1 || li.dataset.normText.indexOf(qLat) !== -1;
          if (!searchOk && expandedTokens.length) {
            searchOk = expandedTokens.every(alts =>
              alts.some(a => li.dataset.normText.indexOf(a) !== -1 || nearWordMatch(a, li._words || []))
            );
          }
          const hit = brandOk && searchOk;
          li.hidden = !hit;
          if (hit) secMatches++;
        });

        const countEl = sec.querySelector('.mc-count');
        if (countEl) {
          countEl.textContent = (q || checkBrand) ? String(secMatches) : (countEl.dataset.orig || String(secMatches));
        }

        sec.hidden = (!!q || checkBrand) && secMatches === 0;
        if ((q || checkBrand) && secMatches > 0) sec.open = true;
        if (tabAllows) partVisible += secMatches;
      });

      part.hidden = !!q && partVisible === 0;
      if (tabAllows) totalMatches += partVisible;
    });

    if (countBadge) {
      countBadge.hidden = !q;
      if (q) countBadge.textContent = `${totalMatches}`;
    }
    if (emptyBox) {
      emptyBox.hidden = !isFiltering || totalMatches > 0;
    }
    card.querySelectorAll('.mc-jump a').forEach(a => {
      const sec = document.querySelector(a.getAttribute('href'));
      const tabHidden = activeTab !== 'tot' && sec && !sec.closest(`[data-part="${activeTab}"]`);
      a.hidden = !!tabHidden || (!!sec && sec.hidden);
      const vCnt = a.querySelector('.mc-v-cnt');
      const secCnt = sec?.querySelector('.mc-count');
      if (vCnt && secCnt) vCnt.textContent = secCnt.textContent;
    });
  };

  const set = v => {
    card.dataset.show = v;
    if (v !== 'snackuri' && activeBrand !== 'all') {
      activeBrand = 'all';
      brandBtns.forEach(b => b.classList.toggle('is-active', b.dataset.brand === 'all'));
    }
    tabs.forEach(t => t.setAttribute('aria-selected', String(t.dataset.show === v)));
    applySearch();
  };

  tabs.forEach(t => t.addEventListener('click', () => {
    set(t.dataset.show);
    history.replaceState(null, '', t.dataset.show === 'tot' ? location.pathname : '#' + t.dataset.show);
  }));

  brandBtns.forEach(btn => btn.addEventListener('click', () => {
    activeBrand = btn.dataset.brand || 'all';
    brandBtns.forEach(b => b.classList.toggle('is-active', b === btn));
    applySearch();
  }));

  if (searchInput) {
    searchInput.addEventListener('input', applySearch);
    searchInput.addEventListener('keydown', e => {
      if (e.key === 'Escape' && searchInput.value) {
        searchInput.value = '';
        applySearch();
      }
    });
  }
  const resetSearch = () => {
    if (!searchInput) return;
    searchInput.value = '';
    activeBrand = 'all';
    brandBtns.forEach(b => b.classList.toggle('is-active', b.dataset.brand === 'all'));
    applySearch();
    searchInput.focus();
  };
  clearBtn?.addEventListener('click', resetSearch);
  emptyReset?.addEventListener('click', () => {
    set('tot');
    resetSearch();
  });

  const h = location.hash.slice(1);
  if (h === 'bauturi' || h === 'gustari' || h === 'snackuri') {
    set(h);
    requestAnimationFrame(() => card.scrollIntoView({ block: 'start' }));
  }

  /* Salt la categorie (.mc-jump): evidențiază clar secțiunea țintă + cardul activ. */
  const jumpLinks = Array.from(card.querySelectorAll('.mc-jump a[href^="#"]'));
  let hiTimer = 0;
  const highlightSection = (sec, link) => {
    if (!sec) return;
    const part = sec.closest('.mc-part');
    if (part && card.dataset.show && card.dataset.show !== 'tot' && card.dataset.show !== part.dataset.part) {
      set('tot');
    }
    if (part && part.dataset.part === 'snackuri' && activeBrand !== 'all') {
      activeBrand = 'all';
      brandBtns.forEach(b => b.classList.toggle('is-active', b.dataset.brand === 'all'));
      applySearch();
    }
    if (searchInput && searchInput.value.trim()) {
      searchInput.value = '';
      applySearch();
    }
    sec.open = true;
    jumpLinks.forEach(a => a.classList.toggle('is-active', a === link));
    sections.forEach(s => s.classList.remove('is-highlighted'));
    void sec.offsetWidth;
    sec.classList.add('is-highlighted');
    clearTimeout(hiTimer);
    hiTimer = setTimeout(() => {
      sec.classList.remove('is-highlighted');
    }, 3200);
  };

  jumpLinks.forEach(a => a.addEventListener('click', e => {
    const target = document.querySelector(a.getAttribute('href'));
    if (!target) return;
    e.preventDefault();
    highlightSection(target, a);
    target.scrollIntoView({ behavior: 'smooth', block: 'center' });
    history.replaceState(null, '', a.getAttribute('href'));
  }));

  if (h.startsWith('cat-')) {
    const initSec = document.getElementById(h);
    const initLink = jumpLinks.find(a => a.getAttribute('href') === '#' + h);
    if (initSec) requestAnimationFrame(() => highlightSection(initSec, initLink));
  }

  /* Floating Înapoi sus la categorii */
  if (floatTopBtn) {
    const controlsEl = card.querySelector('.mc-controls') || card;
    const syncFloat = () => { floatTopBtn.hidden = window.scrollY < 720; };
    addEventListener('scroll', syncFloat, { passive: true });
    syncFloat();
    floatTopBtn.addEventListener('click', () => {
      controlsEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }

  /* Calculator interactiv Draft Pegas în timp real */
  const calc = document.getElementById('draft-calculator');
  if (calc) {
    const sel = document.getElementById('dc-beer-select');
    const range = document.getElementById('dc-vol-range');
    const volOut = document.getElementById('dc-vol-display');
    const totalEl = document.getElementById('dc-total-mdl');
    const rateEl = document.getElementById('dc-per-liter');
    const hintEl = document.getElementById('dc-bottle-hint');
    const stageName = document.getElementById('dc-stage-beer');
    const plaqueRate = document.getElementById('dc-plaque-rate');
    const liquidRect = document.getElementById('dc-liquid-rect');
    const foamCrest = document.getElementById('dc-foam-crest');
    const streamEl = document.getElementById('dc-stream');
    const svgVol = document.getElementById('dc-svg-vol');
    const quickChips = Array.from(calc.querySelectorAll('.dc-quick-chip'));
    const volPills = Array.from(calc.querySelectorAll('.dc-vol-pill'));
    const stepBtns = Array.from(calc.querySelectorAll('.dc-step-btn'));

    const TONES = {
      gold: { fill: '#e7a828', stream: '#f7cf6a' },
      amber: { fill: '#cc681d', stream: '#e89548' },
      dark: { fill: '#3d1e14', stream: '#7a4932' },
      wheat: { fill: '#ecd166', stream: '#faf0a6' },
      berry: { fill: '#b83244', stream: '#e66c7a' },
      mint: { fill: '#79b45d', stream: '#aad98f' }
    };

    const curWord = n => {
      if (!isRu) return 'MDL';
      const rounded = Math.round(n);
      if (Math.abs(n - rounded) > 0.05) return 'лей';
      const m100 = rounded % 100, m10 = rounded % 10;
      if (m100 >= 11 && m100 <= 14) return 'лей';
      if (m10 === 2 || m10 === 3 || m10 === 4) return 'лея';
      return 'лей';
    };

    const fmtNum = v => {
      const r = Math.round(v * 10) / 10;
      return Number.isInteger(r) ? String(r) : r.toFixed(1).replace('.', ',');
    };

    const renderCalc = () => {
      const opt = sel.options[sel.selectedIndex] || sel.options[0];
      const name = opt ? opt.value : 'HOLZ Munich Helles';
      const price = opt ? Number(opt.dataset.price || 58) : 58;
      const tone = (opt && opt.dataset.tone) || 'gold';
      const pal = TONES[tone] || TONES.gold;
      const vol = Math.min(6, Math.max(0.3, Number(range.value) || 1.5));
      const total = Math.round(price * vol * 10) / 10;
      const unitLbl = isRu ? 'лей' : 'MDL';

      const volTxt = `${(Math.round(vol * 10) / 10).toFixed(1).replace('.', ',')} L`;
      if (volOut) volOut.textContent = volTxt;
      if (totalEl) totalEl.textContent = `${fmtNum(total)} ${curWord(total)}`;
      if (rateEl) rateEl.textContent = `${price} ${isRu ? 'лей / л' : 'MDL / L'}`;
      if (stageName) stageName.textContent = name;
      if (plaqueRate) plaqueRate.textContent = `${price} ${unitLbl}`;

      // Smart PET bottle breakdown
      const halbe = Math.max(1, Math.round(vol / 0.5));
      if (hintEl) {
        if (vol < 0.95) {
          hintEl.textContent = isRu
            ? `≈ ${Math.round(vol * 1000)} мл · на 1 дегустацию`
            : `≈ ${Math.round(vol * 1000)} ml · porție individuală`;
        } else if (vol <= 1.55) {
          const petSize = vol <= 1.05 ? '1,0' : '1,5';
          hintEl.textContent = isRu
            ? `1 бутылка ПЭТ × ${petSize} л · ≈ ${halbe} ${halbe === 1 ? 'кружка' : halbe < 5 ? 'кружки' : 'кружек'} по 500 мл`
            : `1 sticlă PET × ${petSize} L · ≈ ${halbe} halbe de 500 ml`;
        } else {
          const pets = Math.ceil(vol / 1.5);
          hintEl.textContent = isRu
            ? `${pets} ${pets < 5 ? 'бутылки' : 'бутылок'} ПЭТ × 1,5 л · ≈ ${halbe} кружек по 500 мл`
            : `${pets} sticle PET × 1,5 L · ≈ ${halbe} halbe de 500 ml`;
        }
      }

      // Update SVG Pegas PET bottle liquid height & foam
      const yTop = Math.round(264 - (vol <= 1.75 ? (vol / 1.5) * 90 : Math.min(110, 90 + (vol - 1.5) * 16)));
      if (liquidRect) {
        liquidRect.setAttribute('y', String(yTop));
        liquidRect.setAttribute('height', String(268 - yTop));
        liquidRect.setAttribute('fill', pal.fill);
      }
      if (foamCrest) {
        foamCrest.setAttribute('transform', `translate(0 ${yTop - 176})`);
      }
      if (streamEl) streamEl.setAttribute('stroke', pal.stream);
      if (svgVol) {
        const pets = Math.ceil(vol / 1.5);
        svgVol.textContent = vol > 2.0 ? `${fmtNum(vol)}L ×${pets}` : volTxt;
      }

      quickChips.forEach(c => c.classList.toggle('is-active', c.dataset.beer === name));
      volPills.forEach(p => p.classList.toggle('is-active', Math.abs(Number(p.dataset.vol) - vol) < 0.05));
    };

    const selectBeerByName = (beerName, price, tone) => {
      const idx = Array.from(sel.options).findIndex(o => o.value === beerName);
      if (idx !== -1) {
        sel.selectedIndex = idx;
      } else if (price) {
        const opt = document.createElement('option');
        opt.value = beerName;
        opt.dataset.price = String(price);
        opt.dataset.tone = tone || 'gold';
        opt.textContent = `${beerName} - ${price} ${isRu ? 'лей/л' : 'MDL/L'}`;
        sel.appendChild(opt);
        sel.selectedIndex = sel.options.length - 1;
      }
      renderCalc();
    };

    sel.addEventListener('change', renderCalc);
    range.addEventListener('input', renderCalc);
    quickChips.forEach(c => c.addEventListener('click', () => selectBeerByName(c.dataset.beer, c.dataset.price, c.dataset.tone)));
    volPills.forEach(p => p.addEventListener('click', () => { range.value = p.dataset.vol; renderCalc(); }));
    stepBtns.forEach(b => b.addEventListener('click', () => {
      const next = Math.min(6, Math.max(0.3, Math.round((Number(range.value) + Number(b.dataset.step)) * 10) / 10));
      range.value = String(next);
      renderCalc();
    }));

    card.addEventListener('click', e => {
      const btn = e.target.closest('.mc-calc-btn');
      if (!btn) return;
      e.preventDefault();
      e.stopPropagation();
      const calcWrap = calc.closest('details');
      if (calcWrap) calcWrap.open = true;
      selectBeerByName(btn.dataset.calcName, btn.dataset.calcPrice, btn.dataset.calcTone);
      calc.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });

    renderCalc();
  }
})();

/* Galerie: deschisă cu #magazine / #bere / #gustari, sare la secțiunea respectivă după încărcare. */
(() => {
  const safeHash = /^#[A-Za-z0-9_-]+$/.test(location.hash) ? location.hash : '';
  const t = safeHash && document.querySelector('.gallery-category' + safeHash);
  if (!t) return;
  const go = () => t.scrollIntoView({ block: 'start', behavior: 'instant' });
  if (document.readyState === 'complete') go(); else addEventListener('load', go, { once: true });
})();

/* Paralax pe fotografia arcuită: se mișcă la scroll și urmărește mouse-ul. */
(() => {
  const img = document.querySelector('.editorial-photo .arch-img img');
  if (!img || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const band = img.closest('.editorial-band') || img.parentElement;
  let sy = 0, mx = 0, my = 0, raf = 0;
  const draw = () => { raf = 0; img.style.transform = `scale(1.14) translate3d(${mx}px, ${sy + my}px, 0)`; };
  const queue = () => { if (!raf) raf = requestAnimationFrame(draw); };
  const onScroll = () => {
    const r = band.getBoundingClientRect(), vh = innerHeight;
    if (r.bottom < 0 || r.top > vh) return;
    const p = (r.top + r.height / 2 - vh / 2) / (vh / 2 + r.height / 2); // -1..1
    sy = Math.max(-1, Math.min(1, p)) * 28; queue();
  };
  addEventListener('scroll', onScroll, { passive: true }); onScroll();
  if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
    band.addEventListener('mousemove', e => {
      const r = band.getBoundingClientRect();
      mx = ((e.clientX - r.left) / r.width - .5) * -26;
      my = ((e.clientY - r.top) / r.height - .5) * -18; queue();
    });
    band.addEventListener('mouseleave', () => { mx = my = 0; queue(); });
  }
})();

/* Comutatorul RO/RU păstrează secțiunea deschisă (#bauturi, #gustari, #bere...). */
document.querySelectorAll('.lang-switch a').forEach(a => a.addEventListener('click', () => {
  if (location.hash) a.href = a.href.split('#')[0] + location.hash;
}));


// Analytics and session replay are off until a visitor chooses each purpose.
(() => {
  const {site, clarityId, policy} = {site:'gymbeer', clarityId:'zn9u4ebhhs', policy:document.documentElement.lang.startsWith("ru") ? "/ru/politika-cookie/" : "/politica-de-cookies/"};
  const ru = document.documentElement.lang.toLowerCase().startsWith('ru');
  const en = site === 'killy';
  const key = site + '_privacy_v3';
  const legacy = site + '_cookie_consent_v2';
  const age = 180 * 86400000;
  const off = {stats:false, replay:false};
  const text = en ? {
    title:'Cookies and privacy', details:'Details', settings:'Cookie settings', reject:'Reject', accept:'Accept', save:'Save choices', withdraw:'Withdraw consent',
    body:'With your consent, we use cookies to measure visits and record interactions.',
    replay:'Session replay (Microsoft Clarity)'
  } : ru ? {
    title:'Файлы cookie и конфиденциальность', details:'Подробнее', settings:'Настройки cookie', reject:'Отклонить', accept:'Принять', save:'Сохранить выбор', withdraw:'Отозвать согласие',
    body:'С вашего согласия мы используем cookie для статистики и записи действий на сайте.',
    stats:'Статистика посещений (Pulse)', replay:'Запись сеансов (Microsoft Clarity)'
  } : {
    title:'Cookie-uri și confidențialitate', details:'Detalii', settings:'Setări cookie-uri', reject:'Refuz', accept:'Accept', save:'Salvez selecția', withdraw:'Retrag acordul',
    body:'Cu acordul dvs., folosim cookie-uri pentru statistici și înregistrarea interacțiunilor.',
    stats:'Statistici de vizitare (Pulse)', replay:'Reluarea sesiunilor (Microsoft Clarity)'
  };
  function read() {
    try {
      const v = JSON.parse(localStorage.getItem(key) || 'null');
      if (v && typeof v.at === 'number' && Date.now() >= v.at && Date.now()-v.at < age &&
          typeof v.stats === 'boolean' && typeof v.replay === 'boolean') return v;
    } catch {}
    return null;
  }
  function clean() {
    try {
      for (const pair of document.cookie.split(';')) {
        const name = pair.split('=')[0].trim();
        if (!/^(_clck|_clsk|_ga(_.*)?|_gid|_gat|_gcl_au|_fb[pc]|_ttp)$/.test(name)) continue;
        for (const domain of ['', '; Domain='+location.hostname.replace(/^www\./,'')])
          document.cookie = name+'=; Max-Age=0; Path=/; SameSite=Lax'+domain;
      }
    } catch {}
  }
  function startStats() {
    const t = Date.now();
    let left = false, scroll = 0;
    function send(e,lb='') {
      if (!read()?.stats) return;
      let r = '';
      try { if (e==='view' && document.referrer) r=new URL(document.referrer).origin; } catch {}
      const body=JSON.stringify({s:site,consent:true,e,p:location.pathname,r,lb,
        d:e==='leave'?Math.round((Date.now()-t)/1000):0,sc:e==='leave'?scroll:0});
      fetch('https://wsod.cloud/api/public/pulse-hit',{method:'POST',body,credentials:'omit',referrerPolicy:'no-referrer',keepalive:true}).catch(()=>{});
    }
    send('view');
    window.addEventListener('scroll',()=>{
      const height=document.documentElement.scrollHeight-innerHeight;
      if(height>0) scroll=Math.max(scroll,Math.min(100,Math.round(scrollY/height*100)));
    },{passive:true});
    function leave(){if(!left && Date.now()-t>=1000){left=true;send('leave');}}
    document.addEventListener('visibilitychange',()=>{if(document.hidden)leave();});
    window.addEventListener('pagehide',leave);
    document.addEventListener('click',e=>{
      const href=e.target.closest?.('a')?.getAttribute('href') || '';
      if(href.startsWith('tel:'))send('call','Telefon');
      else if(/wa\.me|whatsapp\.com/.test(href))send('lead','WhatsApp');
      else if(href.includes('instagram.com'))send('lead','Instagram');
      else if(href.includes('t.me/'))send('lead','Telegram');
    });
  }
  function startReplay() {
    if(!read()?.replay || !clarityId) return;
    document.querySelectorAll('form,input,textarea,select,[contenteditable], [class*="checkout"], [class*="cart"]').forEach(el=>el.setAttribute('data-clarity-mask','true'));
    window.clarity=window.clarity||function(){(window.clarity.q=window.clarity.q||[]).push(arguments);};
    window.clarity('consentv2',{ad_Storage:'denied',analytics_Storage:'granted'});
    const s=document.createElement('script');
    s.async=true;s.referrerPolicy='no-referrer';
    s.src='https://www.clarity.ms/tag/'+encodeURIComponent(clarityId);
    document.head.append(s);
  }
  try {
    if(!localStorage.getItem(key) && localStorage.getItem(legacy)==='rejected')
      localStorage.setItem(key,JSON.stringify({...off,at:Date.now()}));
    localStorage.removeItem(legacy);
    if (!read()) localStorage.removeItem(key);
  } catch {}
  const footer = document.querySelector('.footer-legal,.footer-base') || document.querySelector('footer') || document.body;
  const settings = document.createElement('div');
  settings.style.cssText='display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:8px;margin:6px auto;position:relative;font-size:14px';
  const btn = (label, action, flat=false) => {
    const b=document.createElement('button');
    b.type='button'; b.textContent=label;
    b.style.cssText=flat?'background:none;border:0;text-decoration:underline;font:inherit;color:inherit;cursor:pointer;padding:6px':'min-height:40px;padding:8px 13px;border-radius:22px;border:1px solid currentColor;background:transparent;color:inherit;cursor:pointer;font:inherit;font-weight:600;white-space:normal';
    b.onclick=action;return b;
  };
  const openButton=btn(text.settings,openPanel,true);
  openButton.dataset.privacyOpen='';
  settings.append(openButton);
  const withdraw=btn(text.withdraw,()=>save(off),true);
  withdraw.dataset.withdraw='';
  settings.append(withdraw);
  footer.append(settings);
  const box=document.createElement('aside');
  box.setAttribute('aria-label',text.title);
  box.dataset.privacyPanel='';
  box.style.cssText='position:fixed;inset:auto 0 max(14px,env(safe-area-inset-bottom));box-sizing:border-box;margin:auto;width:min(690px,calc(100% - 24px));max-height:74dvh;overflow:auto;z-index:2147483640;padding:9px 10px 9px 20px;font-family:inherit;font-size:12.5px;line-height:1.4;letter-spacing:normal;text-align:left;background:rgba(246,243,234,.92);backdrop-filter:blur(20px) saturate(145%);-webkit-backdrop-filter:blur(20px) saturate(145%);color:#1f2a22;border:1px solid rgba(201,167,116,.55);border-radius:999px;box-shadow:0 14px 36px rgba(15,24,18,.18),inset 0 1px 0 rgba(255,255,255,.75);display:flex;align-items:center;justify-content:space-between;gap:10px 14px;flex-wrap:wrap';
  const copy=document.createElement('div');
  copy.style.cssText='flex:1 1 280px;min-width:0;color:inherit;font:inherit';
  const more=document.createElement('a');more.href=policy;more.textContent=text.details;
  more.style.cssText='color:#2c4029;text-decoration:underline;text-underline-offset:2px;font:inherit;font-weight:600';
  copy.append(text.body+' ',more);
  box.append(copy);
  const controls=document.createElement('div');
  controls.style.cssText='display:flex;align-items:center;flex-wrap:wrap;gap:6px 16px;margin:4px 0';
  const fields={};
  if(!en) for(const name of ['stats','replay']){
    const label=document.createElement('label');
    label.style.cssText='display:flex;align-items:center;gap:7px;cursor:pointer;color:inherit;font:inherit';
    const input=document.createElement('input'); input.type='checkbox';input.name=name;
    input.style.cssText='margin:0;width:16px;height:16px;appearance:auto;flex:none;accent-color:#32452f';
    fields[name]=input;label.append(input,text[name]);controls.append(label);
  }
  const actions=document.createElement('div');
  actions.style.cssText='display:flex;flex-shrink:0;gap:6px;align-items:center;flex-wrap:wrap;margin-left:auto';
  const makeChoice=(label,action,kind)=>{
    const choice=btn(label,action);
    choice.dataset.choice=kind;
    const isAcc = kind === 'accept';
    choice.style.cssText='display:inline-flex;align-items:center;justify-content:center;min-height:36px;padding:0 15px;white-space:nowrap;letter-spacing:normal;text-transform:none;border-radius:999px;cursor:pointer;font:inherit;font-size:12.5px;line-height:1;'+(isAcc?'background:linear-gradient(180deg,#3f593b,#283a25);color:#f6f3ea;border:1px solid transparent;font-weight:700':'background:rgba(50,69,47,.08);color:#283a25;border:1px solid rgba(50,69,47,.28);font-weight:600');
    actions.append(choice);
    return choice;
  };
  makeChoice(text.reject,()=>save(off),'reject');
  makeChoice(text.accept,()=>save({stats:!en,replay:true}),'accept');
  const custom=Object.keys(fields).length>0;
  const toggle=btn(en?'Settings':ru?'Настройки':'Setări',()=>expand(controls.hidden),true);
  toggle.style.cssText+=';font-size:12.5px;font-weight:600;line-height:1.35;letter-spacing:normal;color:#2c4029;text-underline-offset:2px;padding:2px 4px;text-transform:none';
  toggle.setAttribute('aria-controls','privacy-options');
  controls.id='privacy-options';
  controls.style.cssText='width:100%;gap:8px;margin:2px 0';
  if(custom)copy.append(' ',toggle);
  const apply=custom?makeChoice(text.save,()=>save({stats:fields.stats.checked,replay:fields.replay.checked}),'save'):null;
  function expand(show){
    toggle.setAttribute('aria-expanded',String(show));
    controls.hidden=!show;controls.style.display=show?'grid':'none';
    box.style.borderRadius=show||window.innerWidth<=680?'18px':'999px';
    box.style.padding=show||window.innerWidth<=680?'12px 16px':'9px 10px 9px 20px';
    if(apply){apply.hidden=!show;apply.style.display=show?'inline-flex':'none';}
  }
  box.append(controls,actions);
  function openPanel(detailed=true){
    const saved=read()||off;
    for(const name in fields) fields[name].checked=saved[name];
    expand(custom && Boolean(detailed));
    document.body.append(box);
    if(detailed)(fields.stats || actions.firstElementChild).focus({preventScroll:true});
  }
  let timer;
  function refresh(){
    const v=read();
    if (!v) {clean(); location.reload();return;}
    clearTimeout(timer);
    timer=setTimeout(refresh, Math.min(86400000,Math.max(30,v.at+age-Date.now())));
  }
  function activate(v){
    withdraw.hidden=!(v?.stats || v?.replay);
    withdraw.style.display=withdraw.hidden?'none':'inline-block';
    if (!v?.replay) clean();
    if (!v) {openPanel(false);return;}
    refresh();
    if (v.stats && !en) startStats();
    if (v.replay) startReplay();
  }
  function save(v){
    const was=read();
    box.remove();
    try {localStorage.setItem(key,JSON.stringify({...v,at:Date.now()}));}
    catch {try{localStorage.removeItem(key);}catch{} clean();if(was)location.reload();return;}
    if(was?.stats || was?.replay) {
      if(was.replay && !v.replay) window.clarity?.('consentv2',{ad_Storage:'denied',analytics_Storage:'denied'});
      clean();location.reload();return;
    }
    activate(read());
  }
  window.addEventListener('storage',e=>{if(e.key===key || e.key===null){clean();location.reload();}});
  window.addEventListener('pageshow',e=>{if(e.persisted)location.reload();});
  document.querySelectorAll('[data-privacy-settings]').forEach(b=>b.addEventListener('click',openPanel));
  document.querySelectorAll('iframe[data-google-map]').forEach(frame=>{
    const alt=btn(ru?'Загрузить карту Google и передать IP-адрес Google':'Încarcă harta și transmite adresa IP către Google',()=>{
      frame.referrerPolicy='no-referrer';frame.src=frame.dataset.googleMap;alt.remove();
    });
    alt.style.cssText+=';position:absolute;inset:0;z-index:2;max-width:90%;height:max-content;margin:auto;background:#18231c;color:#fff';
    frame.after(alt);
  });
  activate(read());
})();
