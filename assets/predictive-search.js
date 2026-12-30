class PredictiveSearch extends SearchForm {
  constructor() {
    super();
    this.cachedResults = {};
    this.predictiveSearchResults = this.querySelector('[data-predictive-search]');
    this.recentSearchesContainer = this.querySelector('[data-recent-searches]');
    this.beforeOpenContainer = this.querySelector('[data-before-open]');
    this.allPredictiveSearchInstances = document.querySelectorAll('predictive-search');
    this.isOpen = false;
    this.abortController = new AbortController();
    this.searchTerm = '';

    this.setupEventListeners();
  }

setupEventListeners() {
  this.pointerInside = false;
  this.openedAt = 0;
  this.input.form.addEventListener('submit', this.onFormSubmit.bind(this));
  this.input.addEventListener('focus', this.onFocus.bind(this));
  this.input.addEventListener('pointerdown', () => {
    this.pointerInside = true;
    this.openedAt = Date.now();
    // A second click in the open field keeps the panel open so the user can type.
    if (this.hasAttribute('beforeopen') || this.hasAttribute('open')) return;
    this.showPanel();
  });
  this.addEventListener('focusout', this.onFocusOut.bind(this));
  this.addEventListener('mouseenter', () => {
    this.pointerInside = true;
    clearTimeout(this.closeTimer);
  });
  this.addEventListener('mouseleave', () => {
    this.pointerInside = false;
  });
  this.addEventListener('keyup', this.onKeyup.bind(this));
  this.addEventListener('keydown', this.onKeydown.bind(this));
  const searchBtn = this.querySelector('.search__button');
  if (searchBtn) {
    searchBtn.addEventListener('click', (event) => {
      if (window.matchMedia('(max-width: 989px)').matches) return;
      if (!this.getQuery().length) {
        event.preventDefault();
        if (!(this.hasAttribute('beforeopen') || this.hasAttribute('open'))) this.showPanel();
      }
    });
  }
  document.addEventListener('pointerdown', (event) => {
    if (this.closest('.menu-drawer') && window.matchMedia('(max-width: 989px)').matches) return;
    if (!this.hasAttribute('beforeopen') && !this.hasAttribute('open')) return;
    if (this.contains(event.target)) return;
    if (event.target.closest('[data-open-mobile-search], .ks-mobile-search, .ks-search-close')) return;
    // Ignore scrollbars / non-primary buttons; never close from scroll itself.
    if (event.button != null && event.button !== 0) return;
    const root = document.documentElement;
    if (event.clientX >= root.clientWidth || event.clientY >= root.clientHeight) return;
    this.hidePanel(true);
  });
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    if (!this.hasAttribute('beforeopen') && !this.hasAttribute('open')) return;
    this.hidePanel(true);
  });

  this.input.form.addEventListener('reset', () => {
    requestAnimationFrame(() => {
      this.input.value = '';
      this.searchTerm = '';
      if (window.matchMedia('(max-width: 989px)').matches && document.querySelector('.header.is-mobile-search')) {
        this.toggleResetButton();
        this.close(true);
        this.renderRecentSearches();
        this.input.focus({ preventScroll: true });
        return;
      }
      this.hidePanel(true);
    });
  });
}


  getQuery() {
    return this.input.value.trim();
  }

  showPanel() {
    const currentSearchTerm = this.getQuery();
    if (!currentSearchTerm.length) {
      this.renderRecentSearches();
      return;
    }
    this.removeAttribute('beforeopen');
    if (this.beforeOpenContainer) this.beforeOpenContainer.setAttribute('hidden', true);
    if (this.searchTerm !== currentSearchTerm) {
      this.onChange();
    } else if (this.getAttribute('results') === 'true') {
      this.open();
    } else {
      this.getSearchResults(this.searchTerm);
    }
  }

  lockDesktopScroll() {
    if (window.matchMedia('(max-width: 989px)').matches || this._scrollLocked) return;
    this._scrollLocked = true;
    this._savedScroll = window.scrollY || window.pageYOffset || 0;
    const section = this.closest('.section-header');
    if (section) {
      const rect = section.getBoundingClientRect();
      this._pinnedHeader = section;
      this._headerWasScrolled = section.classList.contains('scrolled-past-header');
      this._headerSpacer = document.createElement('div');
      this._headerSpacer.setAttribute('aria-hidden', 'true');
      this._headerSpacer.style.display = 'block';
      this._headerSpacer.style.height = `${rect.height}px`;
      section.after(this._headerSpacer);
      section.style.setProperty('--ks-search-header-top', `${Math.max(0, rect.top)}px`);
      section.classList.add('ks-search-header-pinned');
    }
    document.body.style.position = 'fixed';
    document.body.style.top = `-${this._savedScroll}px`;
    document.body.style.left = '0';
    document.body.style.right = '0';
    document.body.style.width = '100%';
  }

  unlockDesktopScroll() {
    if (!this._scrollLocked) return;
    const y = this._savedScroll || 0;
    this._scrollLocked = false;
    if (this._pinnedHeader) {
      this._pinnedHeader.classList.remove('ks-search-header-pinned');
      this._pinnedHeader.classList.toggle('scrolled-past-header', this._headerWasScrolled);
      this._pinnedHeader.style.removeProperty('--ks-search-header-top');
      this._headerSpacer?.remove();
      this._pinnedHeader = null;
      this._headerSpacer = null;
    }
    document.body.style.position = '';
    document.body.style.top = '';
    document.body.style.left = '';
    document.body.style.right = '';
    document.body.style.width = '';
    window.scrollTo(0, y);
  }

  setDesktopPlaceholder(active) {
    if (window.matchMedia('(max-width: 989px)').matches) return;
    const idle = this.input.getAttribute('data-placeholder') || this.input.getAttribute('placeholder') || 'Search';
    const next = active ? (this.input.getAttribute('data-placeholder-active') || idle) : idle;
    this.input.setAttribute('placeholder', next);
  }

  hidePanel(clearResults = false) {
    if (window.__ksOpeningSearch) return;
    if (this.closest('.menu-drawer') && window.matchMedia('(max-width: 989px)').matches) {
      this.removeAttribute('beforeopen');
      this.removeAttribute('open');
      this.isOpen = false;
      if (this.beforeOpenContainer) this.beforeOpenContainer.setAttribute('hidden', true);
      return;
    }
    clearTimeout(this.closeTimer);
    this.setDesktopPlaceholder(false);
    this.removeAttribute('beforeopen');
    if (this.beforeOpenContainer) {
      this.beforeOpenContainer.setAttribute('hidden', true);
      this.beforeOpenContainer.style.top = '';
    }
    const results = this.querySelector('.predictive-search--header');
    if (results) results.style.top = '';
    document.documentElement.style.removeProperty('--ks-search-panel-top');
    this.close(clearResults);
    this.isOpen = false;
    document.documentElement.classList.remove('ks-search-open');
    document.body.classList.remove('ks-search-open');
    this.unlockDesktopScroll();
    const header = document.querySelector('.header');
    if (header) header.classList.remove('is-mobile-search');
  }

  scheduleClose() {
    clearTimeout(this.closeTimer);
    this.closeTimer = setTimeout(() => {
      if (this.pointerInside || this.matches(':hover')) return;
      if (this.contains(document.activeElement)) return;
      if (Date.now() - this.openedAt < 450) {
        this.scheduleClose();
        return;
      }
      this.hidePanel();
    }, 320);
  }

  onFocus() {
    this.openedAt = Date.now();
    const currentSearchTerm = this.getQuery();
    if (!currentSearchTerm.length) {
      this.renderRecentSearches();
      return;
    }

    if (this.searchTerm !== currentSearchTerm) {
      this.onChange();
    } else if (this.getAttribute('results') === 'true') {
      this.open();
    } else {
      this.getSearchResults(this.searchTerm);
    }
  }

  onChange() {
    super.onChange();
    this.removeAttribute('beforeopen');

    if (this.beforeOpenContainer) this.beforeOpenContainer.setAttribute('hidden', true);

    const newSearchTerm = this.getQuery();
    if (!this.searchTerm || !newSearchTerm.startsWith(this.searchTerm)) {
      this.querySelector('#predictive-search-results-groups-wrapper')?.remove();
    }

    this.updateSearchForTerm(this.searchTerm, newSearchTerm);
    this.searchTerm = newSearchTerm;

    if (!this.searchTerm.length) {
      this.close(true);
      this.renderRecentSearches();
      return;
    }

    this.getSearchResults(this.searchTerm);
  }

  onFormSubmit(event) {
    const term = this.getQuery();
    if (!term || this.querySelector('[aria-selected="true"] a')) {
      event.preventDefault();
      return;
    }

    let recent = JSON.parse(localStorage.getItem('recentSearches')) || [];
    recent = recent.filter(t => t !== term);
    recent.unshift(term);
    if (recent.length > 5) recent = recent.slice(0, 5);
    localStorage.setItem('recentSearches', JSON.stringify(recent));
  }

  onFocusOut(event) {
    // Keep the desktop panel open while scrolling / clicking inside it.
    // Closing is intentional only: Escape, outside click, reset, or search toggle.
    if (this.hasAttribute('beforeopen') || this.hasAttribute('open')) return;
    if (event.relatedTarget && this.contains(event.relatedTarget)) return;
  }

  formatStoredMoney(cents) {
    const amount = Math.round(Number(cents) / 100);
    return amount.toLocaleString('en-US') + ' SR';
  }

  toSar(value) {
    let text = String(value == null ? '' : value);
    text = text.replace(/\.00(?!\d)/g, '');
    text = text.replace(/sar|ر\.?\s*س\.?|﷼/ig, '');
    text = text.replace(/\bsr\b/ig, '');
    text = text.replace(/[$€£]/g, '').replace(/,/g, '').replace(/\s+/g, ' ').trim();
    if (!text) return '';
    const num = Number(text);
    if (!Number.isNaN(num)) {
      text = Math.round(num).toLocaleString('en-US');
    }
    return text + ' SR';
  }

  normalizeImageUrl(src) {
    if (!src) return '';
    let url = String(src).trim();
    if (!url) return '';
    if (url.indexOf('//') === 0) url = window.location.protocol + url;
    else if (url.indexOf('/') === 0) url = window.location.origin + url;
    return url;
  }

  viewedCard(item) {
    const title = this.escapeHtml(item.productTitle || '');
    const url = this.escapeHtml(item.productUrl || '#');
    const frames = (Array.isArray(item.productImages) && item.productImages.length
      ? item.productImages
      : (item.productImg ? [item.productImg] : []))
      .map((src) => this.normalizeImageUrl(src))
      .filter(Boolean);
    const img = '<span class="ks-search-card__media">'
      + (frames[0]
        ? '<img src="' + this.escapeHtml(frames[0]) + '" alt="" loading="lazy" width="182" height="230" onerror="this.style.opacity=0">'
        : '')
      + '</span>';
    let price = '<span>' + this.escapeHtml(this.toSar(item.productPrice)) + '</span>';
    if (item.productCompare) {
      price = '<span class="ks-search-card__sale">' + this.escapeHtml(this.toSar(item.productPrice)) + '</span>'
        + '<s>' + this.escapeHtml(this.toSar(item.productCompare)) + '</s>';
    }
    return '<a class="ks-search-card" data-ks-images="' + this.escapeHtml(JSON.stringify(frames)) + '" href="' + url + '">' + img
      + '<span class="ks-search-card__title">' + title + '</span>'
      + '<span class="ks-search-card__price">' + price + '</span></a>';
  }

  escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  renderRecentProducts() {
    const root = this.beforeOpenContainer;
    const grid = root?.querySelector('[data-ks-viewed-grid]');
    const wrap = root?.querySelector('[data-ks-viewed]');
    const mobileGrid = root?.querySelector('[data-ks-viewed-grid-mobile]');
    const mobileWrap = root?.querySelector('[data-ks-viewed-mobile]');
    if (!grid && !mobileGrid) return;

    let stored = [];
    try { stored = JSON.parse(localStorage.getItem('recently_viewed')) || []; } catch (e) { stored = []; }
    if (!Array.isArray(stored) || !stored.length) {
      if (wrap) { wrap.setAttribute('hidden', ''); if (grid) grid.innerHTML = ''; }
      if (mobileWrap && mobileGrid && !mobileGrid.querySelector('[data-ks-fallback-card]')) {
        mobileWrap.setAttribute('hidden', '');
      }
      return;
    }

    const items = stored.slice(-9).reverse();
    const paint = () => {
      if (grid && wrap) {
        grid.innerHTML = items.slice(0, 4).map((item) => this.viewedCard(item)).join('');
        wrap.removeAttribute('hidden');
        this.bindGalleries(grid);
      }
      if (mobileGrid && mobileWrap) {
        mobileGrid.innerHTML = items.slice(0, 9).map((item) => this.viewedCard(item)).join('');
        mobileWrap.removeAttribute('hidden');
        this.bindGalleries(mobileGrid);
      }
    };
    const missing = items.filter((item) => item && item.productHandle && (!item.productPrice || !item.productImg || !item.productImages));
    if (!missing.length) {
      paint();
      return;
    }

    Promise.all(missing.map((item) => fetch('/products/' + encodeURIComponent(item.productHandle) + '.js')
      .then((response) => response.json())
      .then((product) => {
        item.productTitle = item.productTitle || product.title;
        item.productUrl = item.productUrl || product.url;
        const urls = (product.images || []).slice(0, 6)
          .map((src) => this.normalizeImageUrl(src))
          .filter(Boolean);
        item.productImages = urls;
        item.productImg = this.normalizeImageUrl(item.productImg || product.featured_image || urls[0] || '');
        item.productPrice = this.formatStoredMoney(product.price);
        if (product.compare_at_price && product.compare_at_price > product.price) {
          item.productCompare = this.formatStoredMoney(product.compare_at_price);
          item.productPercent = Math.round(((product.compare_at_price - product.price) * 100) / product.compare_at_price);
        }
      })
      .catch(() => {}))).then(() => {
        try { localStorage.setItem('recently_viewed', JSON.stringify(stored)); } catch (e) {}
        paint();
      });
  }

  placePanel() {
    if (window.matchMedia('(max-width: 989px)').matches) {
      if (this.beforeOpenContainer) {
        this.beforeOpenContainer.style.top = '';
        document.documentElement.style.removeProperty('--ks-search-panel-top');
        document.documentElement.style.removeProperty('--ks-search-inset-left');
        document.documentElement.style.removeProperty('--ks-search-inset-right');
        const emptyMobile = this.beforeOpenContainer.querySelector('.ks-search-empty');
        if (emptyMobile) emptyMobile.style.removeProperty('--ks-side-left');
      }
      return;
    }
    const section = this.closest('.section-header') || document.querySelector('.section-header');
    const bar = section?.querySelector('sticky-header, .header-wrapper, .header');
    if (!this.beforeOpenContainer) return;
    // The pinned header follows the viewport even while the page scroll is locked.
    const header = bar || section;
    const top = header ? Math.max(0, Math.round(header.getBoundingClientRect().bottom)) : 0;
    this.beforeOpenContainer.style.top = top + 'px';
    document.documentElement.style.setProperty('--ks-search-panel-top', top + 'px');
    const results = this.querySelector('.predictive-search--header');
    if (results) results.style.top = top + 'px';

    const flag = document.querySelector('.header .header-flag') || document.querySelector('.header_Left_data');
    const headerBox = document.querySelector('.header.page-width') || document.querySelector('.header');
    if (flag && headerBox) {
      const flagRect = flag.getBoundingClientRect();
      const headerRect = headerBox.getBoundingClientRect();
      const headerStyle = getComputedStyle(headerBox);
      const rtl = headerStyle.direction === 'rtl';
      const padLeft = parseFloat(headerStyle.paddingLeft) || 40;
      const padRight = parseFloat(headerStyle.paddingRight) || 40;
      const insetLeft = rtl ? Math.max(24, Math.round(headerRect.left + padLeft)) : Math.round(flagRect.left);
      const insetRight = Math.max(24, Math.round(window.innerWidth - (rtl ? flagRect.right : headerRect.right - padRight)));
      document.documentElement.style.setProperty('--ks-search-inset-left', insetLeft + 'px');
      document.documentElement.style.setProperty('--ks-search-inset-right', insetRight + 'px');
    }

    const empty = this.beforeOpenContainer.querySelector('.ks-search-empty');
    if (empty && this.input && getComputedStyle(empty).direction !== 'rtl') {
      const emptyLeft = empty.getBoundingClientRect().left;
      const sideLeft = Math.round(this.input.getBoundingClientRect().left - emptyLeft);
      if (sideLeft > 80) empty.style.setProperty('--ks-side-left', sideLeft + 'px');
    }
  }

  bindPanelScroll() {
    if (this._panelScrollBound) return;
    this._panelScrollBound = true;
    // Keep the header in place if the page moves. Mouse wheel closes the panel.
    this._onPanelScroll = () => {
      if (!this.hasAttribute('beforeopen') && !this.hasAttribute('open')) return;
      const section = document.querySelector('.section-header');
      if (section) {
        section.classList.add('shopify-section-header-sticky', 'scrolled-past-header');
        section.classList.remove('shopify-section-header-hidden');
      }
      this.placePanel();
    };
    this._onPanelWheel = (event) => {
      if (!this.hasAttribute('beforeopen') && !this.hasAttribute('open')) return;
      if (window.matchMedia('(max-width: 989px)').matches) return;
      if (Math.abs(event.deltaY) < 1 && Math.abs(event.deltaX) < 1) return;
      const panel = this.beforeOpenContainer;
      const results = this.querySelector('.predictive-search--header');
      const scrollable = [panel, results].find((el) => el && !el.hasAttribute('hidden') && el.contains(event.target) && el.scrollHeight > el.clientHeight + 2);
      if (scrollable) {
        const atTop = scrollable.scrollTop <= 0;
        const atBottom = scrollable.scrollTop + scrollable.clientHeight >= scrollable.scrollHeight - 2;
        if ((event.deltaY < 0 && !atTop) || (event.deltaY > 0 && !atBottom)) return;
      }
      this.hidePanel(true);
    };
    window.addEventListener('scroll', this._onPanelScroll, { passive: true });
    window.addEventListener('resize', this._onPanelScroll, { passive: true });
    window.addEventListener('wheel', this._onPanelWheel, { passive: false });
  }

  runTerm(term) {
    if (!term) return;
    this.input.value = term;
    this.toggleResetButton?.();
    this.removeAttribute('beforeopen');
    this.beforeOpenContainer?.setAttribute('hidden', true);
    this.searchTerm = term;
    this.getSearchResults(term);
  }

  fillMobilePills(terms) {
    const pills = this.beforeOpenContainer?.querySelector('[data-ks-mobile-pills]');
    if (!pills || !terms.length) return;
    const clock = '<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><circle cx="8" cy="8" r="6.1" fill="none" stroke="currentColor" stroke-width="1.2"/><path d="M8 4.7V8l2.3 1.5" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/></svg>';
    pills.innerHTML = terms.map((term) =>
      '<button type="button" class="ks-search-mobile__pill" data-popular-term="' + this.escapeHtml(term) + '">' + clock + '<span>' + this.escapeHtml(term) + '</span></button>'
    ).join('');
  }

  fillRecentList() {
    const list = this.beforeOpenContainer?.querySelector('[data-ks-recent-list]');
    const clearBtn = this.beforeOpenContainer?.querySelector('[data-ks-clear-recent]');
    if (!list) return;
    let recent = [];
    let fallback = [];
    try { recent = JSON.parse(localStorage.getItem('recentSearches')) || []; } catch (e) { recent = []; }
    try { fallback = JSON.parse(list.getAttribute('data-ks-fallback') || '[]'); } catch (e) { fallback = []; }
    recent = (Array.isArray(recent) ? recent : []).filter(Boolean).slice(0, 5);
    const terms = recent.length ? recent : (Array.isArray(fallback) ? fallback : []);
    list.innerHTML = terms.map((term) =>
      '<li><button type="button" data-popular-term="' + this.escapeHtml(term) + '">' + this.escapeHtml(term) + '</button></li>'
    ).join('');
    list.querySelectorAll('[data-popular-term]').forEach((btn) => {
      btn.dataset.bound = 'true';
      btn.addEventListener('click', (event) => {
        this.runTerm(event.currentTarget.getAttribute('data-popular-term'));
      });
    });
    this.fillMobilePills(terms);
    if (clearBtn) {
      if (recent.length) clearBtn.removeAttribute('hidden');
      else clearBtn.setAttribute('hidden', '');
    }
  }

  renderRecentSearches() {
    this.setAttribute('beforeopen', 'true');
    this.isOpen = true;
    this.lockDesktopScroll();
    document.documentElement.classList.add('ks-search-open');
    document.body.classList.add('ks-search-open');
    const section = document.querySelector('.section-header');
    if (section) {
      section.classList.add('shopify-section-header-sticky', 'scrolled-past-header');
      section.classList.remove('shopify-section-header-hidden');
    }
    this.bindPanelScroll();
    this.setDesktopPlaceholder(true);
    if (this.beforeOpenContainer) this.beforeOpenContainer.removeAttribute('hidden');
    // Measure after the solid header styles apply so the panel sits under the search field.
    requestAnimationFrame(() => {
      this.placePanel();
      requestAnimationFrame(() => this.placePanel());
    });
    this.renderRecentProducts();
    this.fillRecentList();
    this.beforeOpenContainer?.querySelectorAll('[data-popular-term]').forEach((btn) => {
      if (btn.dataset.bound) return;
      btn.dataset.bound = 'true';
      btn.addEventListener('click', (event) => {
        this.runTerm(event.currentTarget.getAttribute('data-popular-term'));
      });
    });
    const clearBtn = this.beforeOpenContainer?.querySelector('[data-ks-clear-recent]');
    if (clearBtn && !clearBtn.dataset.bound) {
      clearBtn.dataset.bound = 'true';
      clearBtn.addEventListener('click', () => {
        localStorage.removeItem('recentSearches');
        this.fillRecentList();
      });
    }
  }

  onKeyup(event) {
    if (!this.getQuery().length) {
      this.close(true);
      this.renderRecentSearches();
      return;
    }
    event.preventDefault();

    switch (event.code) {
      case 'ArrowUp': this.switchOption('up'); break;
      case 'ArrowDown': this.switchOption('down'); break;
      case 'Enter': this.selectOption(); break;
    }
  }

  onKeydown(event) {
    if (event.code === 'ArrowUp' || event.code === 'ArrowDown') {
      event.preventDefault();
    }
  }

  updateSearchForTerm(previousTerm, newTerm) {
    const el = this.querySelector('[data-predictive-search-search-for-text]');
    const txt = el?.innerText;
    if (txt && txt.match(new RegExp(previousTerm, 'g'))?.length <= 1) {
      el.innerText = txt.replace(previousTerm, newTerm);
    }
  }

  switchOption(direction) {
    if (!this.getAttribute('open')) return;
    const moveUp = direction === 'up';
    const selected = this.querySelector('[aria-selected="true"]');
    const options = Array.from(this.querySelectorAll('li, button.predictive-search__item')).filter(e => e.offsetParent !== null);

    let selectedIndex = options.indexOf(selected);
    if (moveUp && !selected) return;

    let newIndex = moveUp
      ? (selectedIndex === 0 ? options.length - 1 : selectedIndex - 1)
      : (selectedIndex === options.length - 1 ? 0 : selectedIndex + 1);

    if (newIndex === selectedIndex) return;

    if (selected) selected.setAttribute('aria-selected', false);
    const active = options[newIndex];
    active.setAttribute('aria-selected', true);
    this.input.setAttribute('aria-activedescendant', active.id);
  }

  selectOption() {
    const selected = this.querySelector('[aria-selected="true"] a, button[aria-selected="true"]');
    if (selected) selected.click();
  }

  async getSearchResults(searchTerm) {
    const key = searchTerm.replace(' ', '-').toLowerCase();
    this.setLiveRegionLoadingState();

    if (this.cachedResults[key]) {
      this.renderSearchResults(this.cachedResults[key]);
      return;
    }

    const signal = this.abortController.signal;
    const isArabic = document.documentElement.lang === 'ar';
    const endpoint = `${routes.predictive_search_url}?q=${encodeURIComponent(searchTerm)}&resources[type]=product&resources[limit]=10&section_id=predictive-search`;
    let html;
    try {
      const response = await fetch(endpoint, { signal });
      if (!response.ok) throw new Error(response.status);
      const doc = new DOMParser().parseFromString(await response.text(), 'text/html');
      const section = doc.querySelector('#shopify-section-predictive-search');
      if (section) html = section.innerHTML;
      if (isArabic && !doc.querySelector('#predictive-search-results-products-list')) html = null;
    } catch (error) {
      if (signal.aborted) return;
    }

    if (!html && isArabic && !signal.aborted) {
      try {
        html = await this.getArabicSearchFallback(searchTerm, signal);
      } catch (error) {
        if (signal.aborted) return;
      }
    }

    if (signal.aborted || this.getQuery() !== searchTerm) return;
    if (!html) return this.hidePanel();
    this.allPredictiveSearchInstances.forEach(inst => inst.cachedResults[key] = html);
    this.renderSearchResults(html);
  }

  async getArabicSearchFallback(term, signal) {
    const url = new URL(routes.search_url, window.location.origin);
    url.search = new URLSearchParams({ q: term, type: 'product', 'options[prefix]': 'last' });
    const response = await fetch(url, { signal });
    if (!response.ok) throw new Error(response.status);
    const doc = new DOMParser().parseFromString(await response.text(), 'text/html');
    const cards = this.readSearchProductCards(doc).slice(0, 10);
    if (!cards.length) return '<p class="ks-search-none">لم يتم العثور على نتائج</p>';
    return '<div id="predictive-search-results" role="listbox">'
      + '<div class="page-width predictive-search__results-groups-wrapper predictive-search__results-groups-wrapper--no-suggestions">'
      + '<div class="predictive-search__result-group moreproductive"><div>'
      + '<div class="ks-search-results__head"><h2 class="predictive-search__heading">أهم النتائج</h2>'
      + '<a class="ks-search-results__all" href="' + this.escapeHtml(url.href) + '">عرض كل النتائج</a></div>'
      + '<ul id="predictive-search-results-products-list" class="predictive-search__results-list list-unstyled" role="group">'
      + cards.map((product, index) => this.mobileResultCard(product, 'ks-fallback-result-' + index)).join('')
      + '</ul></div></div></div></div>';
  }

  setLiveRegionLoadingState() {
    this.statusElement = this.statusElement || this.querySelector('.predictive-search-status');
    this.loadingText = this.loadingText || this.getAttribute('data-loading-text');
    this.setLiveRegionText(this.loadingText);
    this.setAttribute('loading', true);
    if (!window.matchMedia('(max-width: 989px)').matches) {
      this.lockDesktopScroll();
      document.documentElement.classList.add('ks-search-open');
      document.body.classList.add('ks-search-open');
      this.placePanel();
    }
  }

  setLiveRegionText(text) {
    this.statusElement = this.statusElement || this.querySelector('.predictive-search-status');
    if (!this.statusElement) return;
    this.statusElement.setAttribute('aria-hidden', 'false');
    this.statusElement.textContent = text || '';
    setTimeout(() => this.statusElement && this.statusElement.setAttribute('aria-hidden', 'true'), 1000);
  }

  renderSearchResults(markup) {
    this.predictiveSearchResults = this.predictiveSearchResults || this.querySelector('[data-predictive-search]');
    if (!this.predictiveSearchResults) return;
    this.predictiveSearchResults.innerHTML = markup;
    this.bindGalleries(this.predictiveSearchResults);
    this.setAttribute('results', true);
    const noResults = this.predictiveSearchResults.querySelector('.ks-search-none');
    const mobile = window.matchMedia('(max-width: 989px)').matches;
    if (noResults && mobile && this.beforeOpenContainer) {
      this.beforeOpenContainer.hidden = false;
      this.beforeOpenContainer.querySelectorAll('.ks-ask, .ks-ask--mobile').forEach((card) => {
        card.hidden = true;
      });
    } else if (this.beforeOpenContainer) {
      this.beforeOpenContainer.querySelectorAll('.ks-ask, .ks-ask--mobile').forEach((card) => {
        card.hidden = false;
      });
    }
    this.setLiveRegionResults();
    this.open();
    this.bootMobileSearchResults();
  }

  bootMobileSearchResults() {
    if (!window.matchMedia('(max-width: 989px)').matches) return;
    if (!this.closest('.desktop-search')) return;
    const term = this.getQuery();
    if (!term) return;
    this.mobileSearchState = { term: term, page: 0, loading: false, done: false };
    this.bindMobileSearchScroll();
    this.loadMoreMobileResults();
  }

  bindMobileSearchScroll() {
    const scroller = this.querySelector('.search');
    if (!scroller || scroller.dataset.ksMoreBound === 'true') return;
    scroller.dataset.ksMoreBound = 'true';
    scroller.addEventListener('scroll', () => {
      if (!this.mobileSearchState || this.mobileSearchState.done || this.mobileSearchState.loading) return;
      if (scroller.scrollTop + scroller.clientHeight < scroller.scrollHeight - 240) return;
      this.loadMoreMobileResults();
    }, { passive: true });
  }

  productHandlesInResults() {
    return Array.from(this.querySelectorAll('#predictive-search-results-products-list a[href*="/products/"]')).map((link) => {
      const match = link.getAttribute('href').match(/\/products\/([^/?#]+)/);
      return match ? match[1] : '';
    }).filter(Boolean);
  }

  mobileResultCard(product, id) {
    const title = this.escapeHtml(product.title);
    const url = this.escapeHtml(product.url);
    const image = product.image
      ? '<img src="' + this.escapeHtml(product.image) + '" alt="" class="predictive-search__image" loading="lazy" width="600" height="600">'
      : '';
    return '<li' + (id ? ' id="' + id + '"' : '') + ' class="predictive-search__list-item" role="option" aria-selected="false">'
      + '<a href="' + url + '" class="predictive-search__item predictive-search__item--link-with-thumbnail link link--text" tabindex="-1">'
      + '<span class="ks-result-card__media">' + image + '</span>'
      + '<div class="predictive-search__item-content ks-result-card__copy">'
      + '<p class="predictive-search__item-heading ks-result-card__title">' + title + '</p>'
      + '<p class="ks-result-card__price"><span>' + this.escapeHtml(product.price) + '</span></p>'
      + '</div></a></li>';
  }

  readSearchProductCards(doc) {
    return Array.from(doc.querySelectorAll('#product-grid .card-product-wrapper')).map((card) => {
      const link = card.querySelector('a[href*="/products/"]');
      const href = link ? link.getAttribute('href').split('?')[0] : '';
      const handleMatch = href.match(/\/products\/([^/?#]+)/);
      const handle = card.getAttribute('data-product-handle') || (handleMatch && handleMatch[1]) || '';
      const img = card.querySelector('img');
      const title = card.querySelector('.card__heading, h3')?.textContent || img?.getAttribute('alt') || '';
      const priceNode = card.querySelector('.price-item--sale, .price-item--regular, .price-item');
      const price = priceNode ? priceNode.textContent.replace(/\.00(?=\s|$)/g, '').replace(/\s+/g, ' ').trim() : '';
      return { handle, url: href, title: title.replace(/\s+/g, ' ').trim(), image: img ? img.getAttribute('src') : '', price };
    }).filter((product) => product.handle && product.url);
  }

  showMobileViewAll(term) {
    const host = this.querySelector('.moreproductive > div') || this.querySelector('[data-predictive-search]');
    if (!host || host.querySelector('.ks-search-results__more')) return;
    const searchUrl = (window.routes && routes.search_url) || '/search';
    const wrap = document.createElement('div');
    wrap.className = 'ks-search-results__more';
    wrap.innerHTML = '<a href="' + searchUrl + '?q=' + encodeURIComponent(term) + '&type=product&options%5Bprefix%5D=last">View all results</a>';
    host.appendChild(wrap);
  }

  loadMoreMobileResults() {
    const state = this.mobileSearchState;
    if (!state || state.loading || state.done) return;
    const list = this.querySelector('#predictive-search-results-products-list');
    if (!list) {
      state.done = true;
      return;
    }
    state.loading = true;
    const nextPage = state.page + 1;
    const root = (window.Shopify && Shopify.routes && Shopify.routes.root) || '/';
    fetch(root + 'search?q=' + encodeURIComponent(state.term) + '&type=product&options%5Bprefix%5D=last&page=' + nextPage)
      .then((res) => res.text())
      .then((html) => {
        if (!this.mobileSearchState || this.mobileSearchState.term !== state.term) return;
        const doc = new DOMParser().parseFromString(html, 'text/html');
        const seen = this.productHandlesInResults();
        this.readSearchProductCards(doc).forEach((product) => {
          if (seen.includes(product.handle)) return;
          seen.push(product.handle);
          list.insertAdjacentHTML('beforeend', this.mobileResultCard(product));
        });
        state.page = nextPage;
        const hasNext = !!doc.querySelector('a[href*="page=' + (nextPage + 1) + '"]');
        if (!hasNext) {
          state.done = true;
          this.showMobileViewAll(state.term);
        }
      })
      .catch(() => {
        state.done = true;
        this.showMobileViewAll(state.term);
      })
      .finally(() => {
        state.loading = false;
        const scroller = this.querySelector('.search');
        if (!state.done && scroller && scroller.scrollHeight <= scroller.clientHeight + 80) {
          this.loadMoreMobileResults();
        }
      });
  }

  bindGalleries(root) {
    if (!root) return;
    root.querySelectorAll('[data-ks-images]').forEach((card) => {
      if (card.dataset.ksGalleryBound) return;
      card.dataset.ksGalleryBound = '1';
      let frames = [];
      try { frames = JSON.parse(card.getAttribute('data-ks-images') || '[]'); } catch (e) { frames = []; }
      frames = (frames || []).filter(Boolean);
      const img = card.querySelector('img');
      if (!img || frames.length < 2) return;
      let index = 0;
      let timer;
      let showingFirst = true;
      const nextImg = img.cloneNode(false);
      nextImg.style.opacity = '0';
      nextImg.removeAttribute('src');
      img.parentElement.appendChild(nextImg);
      const layers = [img, nextImg];
      card.addEventListener('mouseenter', () => {
        clearInterval(timer);
        timer = setInterval(() => {
          index = (index + 1) % frames.length;
          const incoming = layers[showingFirst ? 1 : 0];
          const outgoing = layers[showingFirst ? 0 : 1];
          const reveal = () => {
            incoming.style.opacity = '1';
            outgoing.style.opacity = '0';
            showingFirst = !showingFirst;
          };
          if (incoming.getAttribute('src') === frames[index]) {
            reveal();
            return;
          }
          incoming.onload = () => {
            incoming.onload = null;
            reveal();
          };
          incoming.src = frames[index];
        }, 900);
      });
      card.addEventListener('mouseleave', () => {
        clearInterval(timer);
        index = 0;
        showingFirst = true;
        img.src = frames[0];
        img.style.opacity = '1';
        nextImg.style.opacity = '0';
      });
    });
  }

  setLiveRegionResults() {
    this.removeAttribute('loading');
    this.setLiveRegionText(this.querySelector('[data-predictive-search-live-region-count-value]')?.textContent);
  }

  getResultsMaxHeight() {
    this.resultsMaxHeight = window.innerHeight - document.querySelector('.section-header')?.getBoundingClientRect().bottom;
    return this.resultsMaxHeight;
  }

  open() {
    this.lockDesktopScroll();
    document.documentElement.classList.add('ks-search-open');
    document.body.classList.add('ks-search-open');
    const section = document.querySelector('.section-header');
    if (section) {
      section.classList.add('shopify-section-header-sticky', 'scrolled-past-header');
      section.classList.remove('shopify-section-header-hidden');
    }
    this.bindPanelScroll();
    this.setDesktopPlaceholder(true);
    this.predictiveSearchResults = this.predictiveSearchResults || this.querySelector('[data-predictive-search]');
    if (window.matchMedia('(max-width: 989px)').matches) {
      if (this.predictiveSearchResults) this.predictiveSearchResults.style.maxHeight = 'none';
    } else {
      this.placePanel();
      if (this.predictiveSearchResults) this.predictiveSearchResults.style.maxHeight = this.resultsMaxHeight || `${this.getResultsMaxHeight()}px`;
    }
    this.setAttribute('open', true);
    this.input.setAttribute('aria-expanded', true);
    this.isOpen = true;
  }

  close(clear = false) {
    this.closeResults(clear);
    this.isOpen = false;
  }

  closeResults(clear = false) {
    if (clear) {
      this.input.value = '';
      this.removeAttribute('results');
    }
    this.querySelector('[aria-selected="true"]')?.setAttribute('aria-selected', false);
    this.input.setAttribute('aria-activedescendant', '');
    this.removeAttribute('loading');
    this.removeAttribute('open');
    this.input.setAttribute('aria-expanded', false);
    this.resultsMaxHeight = false;
    this.predictiveSearchResults.removeAttribute('style');
  }
}

customElements.define('predictive-search', PredictiveSearch);
