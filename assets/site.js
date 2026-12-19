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
        opt.textContent = `${beerName} — ${price} ${isRu ? 'лей/л' : 'MDL/L'}`;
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


/* ============================================================================
 * WSOD COOKIE CONSENT (LEGEA 133/2011 RM & GDPR) + GOOGLE CONSENT MODE V2 + META PIXEL
 * Implicit (până la „Acceptă”): 0 cookies de marketing, ad_storage = denied.
 * ============================================================================ */
(() => {
  const CONSENT_KEY = 'gymbeer_cookie_consent_v2';
  const isRu = document.documentElement.lang?.toLowerCase().startsWith('ru');
  const CFG = Object.assign({ metaPixelId: '', ga4Id: '', googleAdsId: '', clarityId: 'zn9u4ebhhs' }, window.WSOD_PIXEL_CONFIG || {});
  window.dataLayer = window.dataLayer || [];
  function gtag(){ window.dataLayer.push(arguments); }
  window.gtag = window.gtag || gtag;
  window.gtag('consent', 'default', {
    ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied',
    analytics_storage: 'denied', functionality_storage: 'granted', security_storage: 'granted', wait_for_update: 500
  });
  function clearMarketingCookies() {
    ['_fbp', '_fbc', '_ga', '_gid', '_gat', '_gcl_au', '_ttp', '_clck', '_clsk'].forEach(name => {
      document.cookie = `${name}=; Max-Age=0; path=/; SameSite=Lax`;
      document.cookie = `${name}=; Max-Age=0; path=/; domain=${location.hostname}; SameSite=Lax`;
    });
  }
  let pixelsBooted = false;
  function bootClarityDeferred() {
    if (!CFG.clarityId || document.getElementById('wsod-clarity-tag')) return;
    const run = () => {
      if (document.getElementById('wsod-clarity-tag')) return;
      document.querySelectorAll('form,input,textarea,select').forEach(el => el.setAttribute('data-clarity-mask', 'true'));
      window.clarity = window.clarity || function(){ (window.clarity.q = window.clarity.q || []).push(arguments); };
      window.clarity('consentv2', { ad_Storage: 'denied', analytics_Storage: 'granted' });
      const s = document.createElement('script'); s.id = 'wsod-clarity-tag'; s.async = true;
      s.src = 'https://www.clarity.ms/tag/' + encodeURIComponent(CFG.clarityId);
      document.head.appendChild(s);
    };
    setTimeout(() => {
      if (window.requestIdleCallback) window.requestIdleCallback(run, { timeout: 2500 });
      else run();
    }, 2400);
  }
  function bootConsentedPixels() {
    if (pixelsBooted) return;
    pixelsBooted = true;
    window.gtag('consent', 'update', { ad_storage: 'granted', ad_user_data: 'granted', ad_personalization: 'granted', analytics_storage: 'granted' });
    const gId = CFG.ga4Id || CFG.googleAdsId;
    if (gId) {
      const s = document.createElement('script'); s.async = true;
      s.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(gId)}`;
      document.head.appendChild(s);
      window.gtag('js', new Date());
      if (CFG.ga4Id) window.gtag('config', CFG.ga4Id, { anonymize_ip: true });
      if (CFG.googleAdsId) window.gtag('config', CFG.googleAdsId);
    }
    if (CFG.metaPixelId) {
      !function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?
      n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;
      n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;
      t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window, document,'script',
      'https://connect.facebook.net/en_US/fbevents.js');
      window.fbq('consent', 'grant');
      window.fbq('init', CFG.metaPixelId);
      window.fbq('track', 'PageView');
    }
    if (CFG.clarityId) bootClarityDeferred();
  }
  document.addEventListener('click', e => {
    try { if (localStorage.getItem(CONSENT_KEY) !== 'accepted') return; } catch { return; }
    const a = e.target.closest && e.target.closest('a'); if (!a) return;
    const href = a.getAttribute('href') || '';
    const eid = 'gb_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7);
    if (href.startsWith('tel:')) {
      window.gtag?.('event', 'contact_phone', { event_id: eid, page_path: location.pathname });
      window.fbq?.('track', 'Contact', { channel: 'phone', page_path: location.pathname }, { eventID: eid });
    } else if (href.includes('maps.app.goo.gl') || href.includes('google.com/maps')) {
      window.gtag?.('event', 'find_location', { event_id: eid, page_path: location.pathname });
      window.fbq?.('track', 'FindLocation', { page_path: location.pathname }, { eventID: eid });
    } else if (href.includes('instagram.com') || href.includes('wa.me')) {
      window.gtag?.('event', 'contact_social', { event_id: eid, page_path: location.pathname });
      window.fbq?.('track', 'Lead', { channel: 'social', page_path: location.pathname }, { eventID: eid });
    }
  }, { passive: true });
  function openPolicyModal() {
    document.getElementById('gb-cookie-policy-modal')?.remove();
    const m = document.createElement('div');
    m.id = 'gb-cookie-policy-modal';
    m.setAttribute('role', 'dialog');
    m.setAttribute('aria-modal', 'true');
    m.style.cssText = 'position:fixed;inset:0;z-index:10000;background:rgba(20,24,20,0.68);backdrop-filter:blur(6px);display:flex;align-items:center;justify-content:center;padding:16px;font-family:Inter,system-ui,sans-serif';
    m.innerHTML = isRu ? `
      <div style="max-width:620px;width:100%;max-height:86vh;overflow-y:auto;background:#fbf8f0;color:#1f2a22;border:2px solid #1f2a22;border-radius:12px;padding:22px 24px;box-shadow:6px 6px 0 #d2a557">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:12px">
          <h2 style="margin:0;font-size:19px">Политика конфиденциальности и Cookies (Закон РМ № 133/2011)</h2>
          <button type="button" data-close="1" style="border:1.5px solid #1f2a22;background:#efe2c6;border-radius:6px;padding:4px 10px;font-weight:800;cursor:pointer">✕</button>
        </div>
        <p style="font-size:13.5px;line-height:1.55;margin:0 0 10px"><strong>1. Общие сведения:</strong> Сайт <strong>gymbeermd.site</strong> (магазины GYM BEER, мун. Кишинёв, ул. Куза Водэ 1/4 и ул. Алба Юлия 23, тел. +373 69 482 293) является информационной витриной и не собирает персональные данные через онлайн-формы.</p>
        <p style="font-size:13.5px;line-height:1.55;margin:0 0 10px"><strong>2. Техническое хранение (необходимое):</strong> Ключ <code>gymbeer_cookie_consent_v2</code> в <code>localStorage</code> сохраняет ваш выбор («accepted» или «rejected») и не передаёт данные третьим лицам.</p>
        <p style="font-size:13.5px;line-height:1.55;margin:0 0 10px"><strong>3. Опциональные аналитические и рекламные cookies (только по согласию Opt-In — «Принять»):</strong> По умолчанию все рекламные модули заблокированы (Google Consent Mode v2: <code>denied</code>). Только если вы нажимаете «Принять», могут использоваться: <code>_ga</code> (Google Analytics 4 — анонимная статистика посещений, до 13–24 мес.), <code>_gcl_au</code> (Google Ads — 90 дней) и <code>_fbp</code> / <code>_fbc</code> (Meta Pixel — оценка эффективности рекламы в Instagram/Facebook и учёт звонков/переходов в карты, 90 дней) и <code>_clck</code> / <code>_clsk</code> (Microsoft Clarity — анонимизированная тепловая карта и запись навигации с маскировкой всех форм; загружается с задержкой 2.4с после согласия). При выборе «Только необходимые» эти cookies не загружаются и удаляются.</p>
        <p style="font-size:13.5px;line-height:1.55;margin:0 0 14px"><strong>4. Ваши права (Закон № 133/2011):</strong> Вы можете в любой момент изменить или отозвать согласие кнопкой ниже, а также обратиться по тел. +373 69 482 293 или в надзорный орган <strong>CNPDCP (datepersonale.md)</strong>.</p>
        <div style="display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap">
          <button type="button" data-reset="1" style="padding:7px 14px;border-radius:6px;border:1.5px solid #1f2a22;background:#efe2c6;color:#1f2a22;font-weight:700;cursor:pointer">Сбросить выбор Cookies</button>
          <button type="button" data-close="1" style="padding:7px 16px;border-radius:6px;border:1.5px solid #1f2a22;background:#1f2a22;color:#f3e6c9;font-weight:700;cursor:pointer">Понятно</button>
        </div>
      </div>` : `
      <div style="max-width:620px;width:100%;max-height:86vh;overflow-y:auto;background:#fbf8f0;color:#1f2a22;border:2px solid #1f2a22;border-radius:12px;padding:22px 24px;box-shadow:6px 6px 0 #d2a557">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:12px">
          <h2 style="margin:0;font-size:19px">Politica de Confidențialitate &amp; Cookies (Legea nr. 133/2011 RM)</h2>
          <button type="button" data-close="1" style="border:1.5px solid #1f2a22;background:#efe2c6;border-radius:6px;padding:4px 10px;font-weight:800;cursor:pointer">✕</button>
        </div>
        <p style="font-size:13.5px;line-height:1.55;margin:0 0 10px"><strong>1. Informații generale:</strong> Site-ul <strong>gymbeermd.site</strong> (magazinele GYM BEER, mun. Chișinău, Str. Cuza Vodă 1/4 și Str. Alba Iulia 23, tel. +373 69 482 293) este o pagină informativă de prezentare și nu colectează date personale prin formulare online.</p>
        <p style="font-size:13.5px;line-height:1.55;margin:0 0 10px"><strong>2. Stocare tehnică strict necesară:</strong> Cheia <code>gymbeer_cookie_consent_v2</code> din <code>localStorage</code> reține local opțiunea ta („accepted” sau „rejected”) ca să nu îți reafișăm bara la fiecare pagină.</p>
        <p style="font-size:13.5px;line-height:1.55;margin:0 0 10px"><strong>3. Cookies opționale de statistică și marketing (strict cu consimțământ Opt-In — „Acceptă”):</strong> În mod implicit, orice modul publicitar este blocat (Google Consent Mode v2: <code>denied</code>). Exclusiv dacă apeși „Acceptă”, se pot activa: <code>_ga</code> (Google Analytics 4 — statistici anonime de trafic, max. 13–24 luni), <code>_gcl_au</code> (Google Ads — 90 zile) și <code>_fbp</code> / <code>_fbc</code> (Meta Pixel — măsurarea eficienței reclamelor pe Instagram/Facebook și numărarea apelurilor sau deschiderilor locației pe hartă, 90 zile) și <code>_clck</code> / <code>_clsk</code> (Microsoft Clarity — hartă termică și reluare anonimizată a navigării, cu mascarea completă a formularelor și încărcare amânată pentru viteză maximă). Dacă alegi „Doar Necesare”, niciun cookie de marketing nu este setat.</p>
        <p style="font-size:13.5px;line-height:1.55;margin:0 0 14px"><strong>4. Drepturile tale (Legea nr. 133/2011):</strong> Îți poți retrage sau modifica oricând acordul cu butonul de mai jos, ne poți contacta la +373 69 482 293 sau te poți adresa <strong>Centrului Național pentru Protecția Datelor cu Caracter Personal (CNPDCP — datepersonale.md)</strong>.</p>
        <div style="display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap">
          <button type="button" data-reset="1" style="padding:7px 14px;border-radius:6px;border:1.5px solid #1f2a22;background:#efe2c6;color:#1f2a22;font-weight:700;cursor:pointer">Resetează / Retrage Consimțământul</button>
          <button type="button" data-close="1" style="padding:7px 16px;border-radius:6px;border:1.5px solid #1f2a22;background:#1f2a22;color:#f3e6c9;font-weight:700;cursor:pointer">Închide</button>
        </div>
      </div>`;
    m.addEventListener('click', ev => {
      if (ev.target === m || ev.target.closest('[data-close]')) m.remove();
      if (ev.target.closest('[data-reset]')) {
        try { localStorage.removeItem(CONSENT_KEY); } catch {}
        clearMarketingCookies();
        m.remove();
        renderBanner();
      }
    });
    document.body.appendChild(m);
  }
  window.openGymBeerCookiePolicy = openPolicyModal;

  // Adaugă link discret „Cookies & Confidențialitate” în subsolul tuturor paginilor
  const footerBase = document.querySelector('.footer-base');
  if (footerBase && !footerBase.querySelector('[data-cookie-link]')) {
    const lk = document.createElement('button');
    lk.type = 'button';
    lk.setAttribute('data-cookie-link', '1');
    lk.style.cssText = 'background:none;border:none;color:inherit;text-decoration:underline;cursor:pointer;font:inherit;padding:0;opacity:0.88';
    lk.textContent = isRu ? 'Cookies и конфиденциальность' : 'Cookies & Confidențialitate';
    lk.addEventListener('click', openPolicyModal);
    footerBase.appendChild(lk);
  }
  if (footerBase && !footerBase.querySelector('[data-legal-links]')) {
    const legalWrap = document.createElement('span');
    legalWrap.setAttribute('data-legal-links', '1');
    legalWrap.style.cssText = 'display:inline-flex;flex-wrap:wrap;gap:10px;align-items:center';
    const legalItems = isRu
      ? [['/ru/politika-konfidencialnosti/', 'Конфиденциальность'], ['/ru/politika-cookie/', 'Политика cookies'], ['/ru/usloviya/', 'Условия']]
      : [['/politica-de-confidentialitate/', 'Confidențialitate'], ['/politica-de-cookies/', 'Politica cookies'], ['/termeni-si-conditii/', 'Termeni']];
    legalItems.forEach(([href, label]) => {
      const a = document.createElement('a');
      a.href = href; a.textContent = label;
      a.style.cssText = 'color:inherit;text-decoration:underline;opacity:0.88';
      legalWrap.appendChild(a);
    });
    footerBase.appendChild(legalWrap);
  }

  function renderBanner() {
    document.getElementById('wsod-cookie-bar')?.remove();
    const bar = document.createElement('aside');
    bar.id = 'wsod-cookie-bar';
    bar.setAttribute('role', 'region');
    bar.setAttribute('aria-label', isRu ? 'Настройки cookie' : 'Preferințe cookies');
    bar.style.cssText = 'position:fixed;bottom:18px;left:50%;transform:translateX(-50%);width:min(740px,calc(100vw - 28px));z-index:9999;padding:13px 18px;border-radius:9px;background:#efe2c6;color:#1f2a22;border:2px solid #1f2a22;outline:1.5px solid rgba(31,42,34,0.35);outline-offset:-6px;box-shadow:4px 4px 0 #d2a557,0 14px 28px rgba(29,36,30,0.22);font-family:Inter,system-ui,sans-serif;font-size:12.5px;line-height:1.45';
    bar.innerHTML = `<div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px"><div style="flex:1 1 390px"><span style="display:inline-block;background:#f0b43c;color:#1f2a22;border:1.5px solid #1f2a22;border-radius:999px;padding:2px 9px;font-size:10.5px;font-weight:800;letter-spacing:.08em;margin-right:7px">COOKIES</span>${isRu ? 'Мы используем технически необходимые файлы cookie и, только с вашего согласия, статистику и оценку рекламы (Google / Meta).' : 'Folosim cookies strict necesare funcționării site-ului și, doar cu acordul tău, statistici și măsurarea reclamelor (Google / Meta).'} <button type="button" data-policy="1" style="background:none;border:none;padding:0;color:#1f2a22;font-weight:800;text-decoration:underline;cursor:pointer;font-size:12.5px">${isRu ? 'Политика Cookies' : 'Politica Cookies'}</button>.</div><div style="display:flex;gap:8px;align-items:center;margin-left:auto"><button type="button" data-consent="rejected" style="padding:7px 13px;border-radius:5px;border:1.5px solid #1f2a22;background:#fbf8f0;color:#1f2a22;font-size:12px;font-weight:700;cursor:pointer">${isRu ? 'Только необходимые' : 'Doar Necesare'}</button><button type="button" data-consent="accepted" style="padding:7px 15px;border-radius:5px;border:1.5px solid #1f2a22;background:#1f2a22;color:#f3e6c9;box-shadow:3px 3px 0 #d2a557;font-size:12px;font-weight:700;cursor:pointer">${isRu ? 'Принять' : 'Acceptă'}</button></div></div>`;
    bar.addEventListener('click', ev => {
      if (ev.target.closest('[data-policy]')) { openPolicyModal(); return; }
      const btn = ev.target.closest('button[data-consent]'); if (!btn) return;
      const choice = btn.dataset.consent;
      try { localStorage.setItem(CONSENT_KEY, choice); } catch {}
      bar.remove();
      if (choice === 'accepted') bootConsentedPixels(); else clearMarketingCookies();
    });
    document.body.appendChild(bar);
  }
  window.openWsodCookieSettings = renderBanner;
  let saved = null; try { saved = localStorage.getItem(CONSENT_KEY); } catch {}
  if (saved === 'accepted') bootConsentedPixels();
  else if (saved !== 'rejected') renderBanner();

  // 100% cookieless, zero-IP aggregate counter (Pulse v2: vizite, scroll, UTM, ecran, limbă, apeluri, click-uri)
  const _t0 = Date.now();
  const _sid = Math.random().toString(36).slice(2, 10);
  const _qs = new URLSearchParams(location.search);
  const _utm = [_qs.get('utm_source'), _qs.get('utm_campaign'), _qs.get('utm_content')].filter(Boolean).join(' / ').slice(0, 60);
  const _vw = (screen.width || innerWidth) + 'x' + (screen.height || innerHeight);
  const _lg = navigator.language || '';
  let _maxScroll = 0;
  const _measureScroll = () => {
    const h = document.documentElement.scrollHeight - innerHeight;
    if (h > 0) {
      const p = Math.min(100, Math.round((scrollY / h) * 100));
      if (p > _maxScroll) _maxScroll = p;
    }
  };
  const _sendPulse = (ev, dur, lb) => {
    try {
      const body = JSON.stringify({
        s: 'gymbeer',
        e: ev,
        p: location.pathname || '/',
        r: ev === 'view' ? (document.referrer || '') : '',
        d: dur || 0,
        sc: ev === 'leave' ? _maxScroll : 0,
        lg: _lg,
        vw: _vw,
        utm: ev === 'view' ? _utm : '',
        lb: lb || '',
        sid: _sid
      });
      if (navigator.sendBeacon) {
        navigator.sendBeacon('https://wsod.cloud/api/public/pulse-hit', new Blob([body], { type: 'text/plain' }));
      } else {
        fetch('https://wsod.cloud/api/public/pulse-hit', { method: 'POST', body, keepalive: true, mode: 'cors' });
      }
    } catch {}
  };
  _sendPulse('view', 0, '');
  addEventListener('scroll', _measureScroll, { passive: true });
  let _left = false;
  const _onLeave = () => {
    if (_left) return;
    _left = true;
    _measureScroll();
    const s = Math.round((Date.now() - _t0) / 1000);
    if (s >= 1) _sendPulse('leave', s, '');
  };
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') _onLeave(); });
  window.addEventListener('pagehide', _onLeave);
  document.addEventListener('click', e => {
    const el = e.target.closest && e.target.closest('a,button'); if (!el) return;
    const h = el.getAttribute('href') || '';
    const txt = (el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 36);
    if (h.startsWith('tel:')) _sendPulse('call', 0, 'Telefon');
    else if (h.includes('maps.app.goo.gl')) _sendPulse('lead', 0, 'Google Maps');
    else if (h.includes('wa.me')) _sendPulse('lead', 0, 'WhatsApp');
    else if (h.includes('instagram.com')) _sendPulse('lead', 0, 'Instagram');
    else if (txt && el.tagName === 'BUTTON') _sendPulse('click', 0, txt);
  }, { passive: true });
})();
