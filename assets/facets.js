class FacetFiltersForm extends HTMLElement {
  constructor() {
    super();
    this.onActiveFilterClick = this.onActiveFilterClick.bind(this);

    this.debouncedOnSubmit = debounce((detail) => {
      this.onSubmitHandler(detail);
    }, 800);

    const facetForm = this.querySelector('form');
    const queueSubmit = (event) => {
      const target = event.target;
      const form = (target && target.closest && target.closest('form')) || facetForm;
      const filterEl = target && target.closest ? target.closest('.js-filter') : null;
      this.debouncedOnSubmit({
        form: form,
        formId: form && form.id,
        isMobileCheckbox: !!(target && target.classList && target.classList.contains('mobile-facets__checkbox')),
        filterId: filterEl && filterEl.id,
        inputType: target && target.getAttribute ? target.getAttribute('type') : '',
      });
    };
    facetForm.addEventListener('input', queueSubmit);
    facetForm.addEventListener('change', queueSubmit);

    const facetWrapper = this.querySelector('#FacetsWrapperDesktop');
    if (facetWrapper) facetWrapper.addEventListener('keyup', onKeyUpEscape);
  }

  static setListeners() {
    const onHistoryChange = (event) => {
      const searchParams = event.state ? event.state.searchParams : FacetFiltersForm.searchParamsInitial;
      if (searchParams === FacetFiltersForm.searchParamsPrev) return;
      FacetFiltersForm.renderPage(searchParams, null, false);
    };
    window.addEventListener('popstate', onHistoryChange);
  }

  static toggleActiveFacets(disable = true) {
    document.querySelectorAll('.js-facet-remove').forEach((element) => {
      element.classList.toggle('disabled', disable);
    });
  }

  static renderPage(searchParams, event, updateURLHash = true) {
    FacetFiltersForm.searchParamsPrev = searchParams;
    const sections = FacetFiltersForm.getSections();
    const countContainer = document.getElementById('ProductCount');
    const countContainerDesktop = document.getElementById('ProductCountDesktop');
    const loadingSpinners = document.querySelectorAll(
      '.facets-container .loading__spinner, facet-filters-form .loading__spinner'
    );
    loadingSpinners.forEach((spinner) => spinner.classList.remove('hidden'));
    document.getElementById('ProductGridContainer').querySelector('.collection').classList.add('loading');
    if (countContainer) {
      countContainer.classList.add('loading');
    }
    if (countContainerDesktop) {
      countContainerDesktop.classList.add('loading');
    }

    sections.forEach((section) => {
      const url = `${window.location.pathname}?section_id=${section.section}&${searchParams}`;
      const filterDataUrl = (element) => element.url === url;

      FacetFiltersForm.filterData.some(filterDataUrl)
        ? FacetFiltersForm.renderSectionFromCache(filterDataUrl, event)
        : FacetFiltersForm.renderSectionFromFetch(url, event);
    });

    if (updateURLHash) FacetFiltersForm.updateURLHash(searchParams);
  }

  static renderSectionFromFetch(url, event) {
    fetch(url)
      .then((response) => response.text())
      .then((responseText) => {
        const html = responseText;
        FacetFiltersForm.filterData = [...FacetFiltersForm.filterData, { html, url }];
        FacetFiltersForm.renderFilters(html, event);
        FacetFiltersForm.renderProductGridContainer(html);
        FacetFiltersForm.renderProductCount(html);
        if (typeof initializeScrollAnimationTrigger === 'function') initializeScrollAnimationTrigger(html.innerHTML);
      });
  }

  static renderSectionFromCache(filterDataUrl, event) {
    const html = FacetFiltersForm.filterData.find(filterDataUrl).html;
    FacetFiltersForm.renderFilters(html, event);
    FacetFiltersForm.renderProductGridContainer(html);
    FacetFiltersForm.renderProductCount(html);
    if (typeof initializeScrollAnimationTrigger === 'function') initializeScrollAnimationTrigger(html.innerHTML);
  }

  static renderProductGridContainer(html) {
    document.getElementById('ProductGridContainer').innerHTML = new DOMParser()
      .parseFromString(html, 'text/html')
      .getElementById('ProductGridContainer').innerHTML;

    document
      .getElementById('ProductGridContainer')
      .querySelectorAll('.scroll-trigger')
      .forEach((element) => {
        element.classList.add('scroll-trigger--cancel');
      });
  }

  static renderProductCount(html) {
    const parsedHtml = new DOMParser().parseFromString(html, 'text/html');
    const sourceCount = parsedHtml.getElementById('ProductCount');
    if (!sourceCount) return;
    
    const count = sourceCount.innerHTML;
    const container = document.getElementById('ProductCount');
    const containerDesktop = document.getElementById('ProductCountDesktop');

  container.innerHTML = count;
  container.classList.remove('loading');

  if (containerDesktop) {
    containerDesktop.innerHTML = count;
    containerDesktop.classList.remove('loading');
  }

  const loadingSpinners = document.querySelectorAll(
    '.facets-container .loading__spinner, facet-filters-form .loading__spinner'
  );
  loadingSpinners.forEach((spinner) => spinner.classList.add('hidden'));
}


  static renderFilters(html, event) {
    const parsedHTML = new DOMParser().parseFromString(html, 'text/html');
    const facetDetailsElementsFromFetch = parsedHTML.querySelectorAll(
      '#FacetFiltersForm .js-filter, #FacetFiltersFormMobile .js-filter, #FacetFiltersPillsForm .js-filter'
    );
    const facetDetailsElementsFromDom = document.querySelectorAll(
      '#FacetFiltersForm .js-filter, #FacetFiltersFormMobile .js-filter, #FacetFiltersPillsForm .js-filter'
    );

    // Remove facets that are no longer returned from the server
    Array.from(facetDetailsElementsFromDom).forEach((currentElement) => {
      if (!Array.from(facetDetailsElementsFromFetch).some(({ id }) => currentElement.id === id)) {
        currentElement.remove();
      }
    });

    const matchesId = (element) => {
      const jsFilter = event && event.target && event.target.closest ? event.target.closest('.js-filter') : undefined;
      return jsFilter ? element.id === jsFilter.id : false;
    };

    const facetsToRender = Array.from(facetDetailsElementsFromFetch).filter((element) => !matchesId(element));
    const countsToRender = Array.from(facetDetailsElementsFromFetch).find(matchesId);

    facetsToRender.forEach((elementToRender, index) => {
      const currentElement = document.getElementById(elementToRender.id);
      // Element already rendered in the DOM so just update the innerHTML
      if (currentElement) {
        document.getElementById(elementToRender.id).innerHTML = elementToRender.innerHTML;
      } else {
        if (index > 0) {
          const { className: previousElementClassName, id: previousElementId } = facetsToRender[index - 1];
          // Same facet type (eg horizontal/vertical or drawer/mobile)
          if (elementToRender.className === previousElementClassName) {
            document.getElementById(previousElementId).after(elementToRender);
            return;
          }
        }

        if (elementToRender.parentElement) {
          document.querySelector(`#${elementToRender.parentElement.id} .js-filter`).before(elementToRender);
        }
      }
    });

    FacetFiltersForm.renderActiveFacets(parsedHTML);
    FacetFiltersForm.renderAdditionalElements(parsedHTML);
    FacetFiltersForm.normalizeFacetLayouts();

    if (countsToRender && event && event.target && event.target.closest) {
      const closestFilter = event.target.closest('.js-filter');
      const closestJSFilterID = closestFilter && closestFilter.id;

      if (closestJSFilterID) {
        FacetFiltersForm.renderCounts(countsToRender, event.target.closest('.js-filter'));
        FacetFiltersForm.renderMobileCounts(countsToRender, document.getElementById(closestJSFilterID));

        const newFacetDetailsElement = document.getElementById(closestJSFilterID);
        const newElementSelector = newFacetDetailsElement.classList.contains('mobile-facets__details')
          ? `.mobile-facets__close-button`
          : `.facets__summary`;
        const newElementToActivate = newFacetDetailsElement.querySelector(newElementSelector);

        const isTextInput = event.target.getAttribute('type') === 'text';

        if (newElementToActivate && !isTextInput) newElementToActivate.focus();
      }
    }
  }

  static renderActiveFacets(html) {
    const activeFacetElementSelectors = ['.active-facets-mobile', '.active-facets-desktop'];

    activeFacetElementSelectors.forEach((selector) => {
      const activeFacetsElement = html.querySelector(selector);
      if (!activeFacetsElement) return;
      document.querySelector(selector).innerHTML = activeFacetsElement.innerHTML;
    });

    FacetFiltersForm.toggleActiveFacets(false);
  }

  static renderAdditionalElements(html) {
    const mobileElementSelectors = ['.mobile-facets__open', '.mobile-facets__count', '.sorting'];

    mobileElementSelectors.forEach((selector) => {
      if (!html.querySelector(selector)) return;
      document.querySelector(selector).innerHTML = html.querySelector(selector).innerHTML;
    });

    document.getElementById('FacetFiltersFormMobile').closest('menu-drawer').bindEvents();

    if (typeof window.initializeCustomDropdowns === 'function') {
      window.initializeCustomDropdowns();
    }
  }

  static renderCounts(source, target) {
    const targetSummary = target.querySelector('.facets__summary');
    const sourceSummary = source.querySelector('.facets__summary');

    if (sourceSummary && targetSummary) {
      targetSummary.outerHTML = sourceSummary.outerHTML;
    }

    const targetHeaderElement = target.querySelector('.facets__header');
    const sourceHeaderElement = source.querySelector('.facets__header');

    if (sourceHeaderElement && targetHeaderElement) {
      targetHeaderElement.outerHTML = sourceHeaderElement.outerHTML;
    }

    const targetWrapElement = target.querySelector('.facets-wrap');
    const sourceWrapElement = source.querySelector('.facets-wrap');

    if (sourceWrapElement && targetWrapElement) {
      const isShowingMore = Boolean(target.querySelector('show-more-button .label-show-more.hidden'));
      if (isShowingMore) {
        sourceWrapElement
          .querySelectorAll('.facets__item.hidden')
          .forEach((hiddenItem) => hiddenItem.classList.replace('hidden', 'show-more-item'));
      }

      targetWrapElement.outerHTML = sourceWrapElement.outerHTML;
    }
  }

  static renderMobileCounts(source, target) {
    const targetFacetsList = target.querySelector('.mobile-facets__list');
    const sourceFacetsList = source.querySelector('.mobile-facets__list');

    if (sourceFacetsList && targetFacetsList) {
      targetFacetsList.outerHTML = sourceFacetsList.outerHTML;
    }
  }

  static updateURLHash(searchParams) {
    history.pushState({ searchParams }, '', `${window.location.pathname}${searchParams && '?'.concat(searchParams)}`);
  }

  static getSections() {
    return [
      {
        section: document.getElementById('product-grid').dataset.id,
      },
    ];
  }

  createSearchParams(form) {
    const formData = new FormData(form);
    return new URLSearchParams(formData).toString();
  }

  onSubmitForm(searchParams, event) {
    FacetFiltersForm.renderPage(searchParams, event);
  }

  onSubmitHandler(detail) {
    if (detail && typeof detail.preventDefault === 'function') {
      const target = detail.target;
      const form = (target && target.closest && target.closest('form')) || this.querySelector('form');
      const filterEl = target && target.closest ? target.closest('.js-filter') : null;
      detail = {
        form: form,
        formId: form && form.id,
        isMobileCheckbox: !!(target && target.classList && target.classList.contains('mobile-facets__checkbox')),
        filterId: filterEl && filterEl.id,
        inputType: target && target.getAttribute ? target.getAttribute('type') : '',
      };
    }

    const activeForm = (detail && detail.form) || this.querySelector('form');
    const sortFilterForms = document.querySelectorAll('facet-filters-form form');
    const facetEvent = {
      target: {
        closest: (selector) => {
          if (selector === '.js-filter') return detail && detail.filterId ? document.getElementById(detail.filterId) : null;
          if (selector === 'form') return activeForm;
          return null;
        },
        getAttribute: (name) => (name === 'type' && detail ? detail.inputType : null),
      },
      preventDefault() {},
    };

    if (detail && detail.isMobileCheckbox) {
      this.onSubmitForm(this.createSearchParams(activeForm), facetEvent);
    } else {
      const forms = [];
      const isMobile = detail && detail.formId === 'FacetFiltersFormMobile';

      sortFilterForms.forEach((form) => {
        if (!isMobile) {
          if (form.id === 'FacetSortForm' || form.id === 'FacetFiltersForm' || form.id === 'FacetSortDrawerForm') {
            forms.push(this.createSearchParams(form));
          }
        } else if (form.id === 'FacetFiltersFormMobile') {
          forms.push(this.createSearchParams(form));
        }
      });
      this.onSubmitForm(forms.join('&'), facetEvent);
    }
  }

  onActiveFilterClick(event) {
    event.preventDefault();
    FacetFiltersForm.toggleActiveFacets();
    const url =
      event.currentTarget.href.indexOf('?') == -1
        ? ''
        : event.currentTarget.href.slice(event.currentTarget.href.indexOf('?') + 1);
    FacetFiltersForm.renderPage(url);
  }
}

document.addEventListener('click', function (event) {
  var apply = event.target.closest('.mobile-facets__apply');
  if (!apply) return;
  var form = document.getElementById('FacetFiltersFormMobile');
  if (form) {
    FacetFiltersForm.renderPage(new URLSearchParams(new FormData(form)).toString());
  }
  var summary = apply.closest('.mobile-facets__wrapper') && apply.closest('.mobile-facets__wrapper').querySelector('summary');
  if (summary) summary.click();
});
// ========== FINAL FILTER SUMMARY SCRIPT ==========
(function () {
  // 1. Robust URL decoding & fallback logic
  function getDecodedFilterValues(key) {
    const params = new URLSearchParams(window.location.search);
    let values = params.getAll(key);

    // Fallback if getAll returns empty but one exists
    if (values.length === 0) {
      const single = params.get(key);
      if (single) values = [single];
    }

    return values.map((v) => decodeURIComponent(v.replace(/\+/g, ' ')));
  }

  // 2. Render filter summary only when 1 value for each
  function updateFilterSummary() {
    const categories = getDecodedFilterValues('filter.p.m.custom.category');
    const materials = getDecodedFilterValues('filter.p.m.custom.material');
    const summaryBox = document.getElementById('filter-summary');
    if (!summaryBox) return;

    const showCategory = categories.length === 1;
    const showMaterial = materials.length === 1;

    if (!showCategory && !showMaterial) {
      summaryBox.innerHTML = '';
      summaryBox.style.display = 'none';
      return;
    }

    let html = '';
    if (showCategory) html += `<span>${categories[0]}</span>`;
    if (showMaterial) html += `<span> ${materials[0]}</span>`;

summaryBox.innerHTML = html;
    summaryBox.style.display = 'block';
  }

  // 3. Shopify AJAX hook — safest place: after grid replacement
  const originalRenderProductGridContainer = FacetFiltersForm.renderProductGridContainer;
  FacetFiltersForm.renderProductGridContainer = function (html) {
    document.getElementById('ProductGridContainer').innerHTML = new DOMParser()
      .parseFromString(html, 'text/html')
      .getElementById('ProductGridContainer').innerHTML;

    document
      .getElementById('ProductGridContainer')
      .querySelectorAll('.scroll-trigger')
      .forEach((element) => {
        element.classList.add('scroll-trigger--cancel');
      });

    // Run reInitAll first, then keep re-applying variant selection
    // multiple times to beat reInitAll's async resets
    if (typeof reInitAll === 'function') reInitAll();
    setTimeout(autoSelectVariants, 500);
    setTimeout(autoSelectVariants, 1200);
    setTimeout(autoSelectVariants, 2500);
    setTimeout(() => {
      if (typeof syncPriceSortCards === 'function') syncPriceSortCards();
    }, 600);
    setTimeout(() => {
      if (typeof syncPriceSortCards === 'function') syncPriceSortCards();
    }, 1400);
  };

  // ============================================================
  // Price sort: select highest/lowest available variant, then
  // reorder cards so displayed prices match high-to-low / low-to-high.
  // Shopify sorts by product price (often min); cards may show another
  // variant — without a DOM reorder the sequence looks wrong.
  // ============================================================
  function getActiveCollectionSort() {
    const urlSort = new URLSearchParams(window.location.search).get('sort_by');
    if (urlSort) return urlSort;
    const input = document.querySelector(
      '#FacetFiltersForm input[name="sort_by"], #FacetSortForm [name="sort_by"], #FacetFiltersFormMobile [name="sort_by"], [data-dropdown] input[name="sort_by"]'
    );
    return input && input.value ? input.value : null;
  }

  function formatMoneyFromCents(cents) {
    const amount = (Number(cents) || 0) / 100;
    const formatted = amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    // Keep storefront currency label if present on existing price nodes
    return 'AED ' + formatted;
  }

  function syncPriceSortCards() {
    const sortBy = getActiveCollectionSort();
    if (sortBy !== 'price-descending' && sortBy !== 'price-ascending') return;

    const grid = document.querySelector('#product-grid');
    if (!grid) return;

    // Prevent MutationObserver ↔ reInit loop when we move cards / update DOM
    window.__syncingPriceSort = true;
    try {
    document.querySelectorAll('#product-grid .card-product-wrapper').forEach((card) => {
      const gridItem = card.closest('.grid__item');
      const swatches = Array.from(card.querySelectorAll('.js-variant-swatch'));
      if (!swatches.length) return;

      let variants = [];
      const jsonEl = card.querySelector('.variant-options-json');
      if (jsonEl) {
        try {
          variants = JSON.parse(jsonEl.textContent);
        } catch (e) {}
      }

      let best = null; // { swatch, variant, priceCents }

      const consider = (swatch, variant, priceCents) => {
        const price = Number(priceCents);
        if (!swatch || isNaN(price)) return;
        if (!best) {
          best = { swatch, variant, priceCents: price };
          return;
        }
        if (sortBy === 'price-descending' && price > best.priceCents) {
          best = { swatch, variant, priceCents: price };
        } else if (sortBy === 'price-ascending' && price < best.priceCents) {
          best = { swatch, variant, priceCents: price };
        }
      };

      if (variants.length) {
        const available = variants.filter((v) => v && v.available);
        if (available.length) {
          const pick =
            sortBy === 'price-descending'
              ? available.reduce((a, b) => (a.price >= b.price ? a : b))
              : available.reduce((a, b) => (a.price <= b.price ? a : b));
          const swatch =
            swatches.find((s) => String(s.getAttribute('data-variant-id')) === String(pick.id)) ||
            swatches.find((s) => s.getAttribute('data-image-group') === pick.color) ||
            swatches[0];
          if (swatch) {
            swatch.dataset.variantId = pick.id;
            swatch.dataset.variantPrice = pick.price;
            swatch.dataset.variantComparePrice = pick.compare_at_price || 0;
            consider(swatch, pick, pick.price);
          }
        }
      }

      if (!best) {
        swatches.forEach((swatch) => {
          if (swatch.getAttribute('data-available') === 'false') return;
          consider(swatch, null, swatch.getAttribute('data-variant-price'));
        });
      }

      if (!best) return;

      const vId = String(best.variant ? best.variant.id : best.swatch.getAttribute('data-variant-id'));
      const priceCents = best.priceCents;

      swatches.forEach((s) => {
        s.classList.remove('active');
        s.setAttribute('aria-pressed', 'false');
      });
      best.swatch.classList.add('active');
      best.swatch.setAttribute('aria-pressed', 'true');

      card.querySelectorAll('input[name="id"], input.product-variant-id').forEach((inp) => {
        inp.value = vId;
        inp.setAttribute('value', vId);
      });

      if (gridItem) {
        gridItem.setAttribute('data-variant-id', vId);
        gridItem.setAttribute('data-sort-price', String(priceCents));
      }

      const priceBox = card.querySelector('.card-product-price, [data-price-container]');
      if (priceBox) {
        const regular = priceBox.querySelector('.price-item--regular, .price-item');
        if (regular) regular.textContent = formatMoneyFromCents(priceCents);
        const compareCents = best.variant
          ? best.variant.compare_at_price || 0
          : parseFloat(best.swatch.getAttribute('data-variant-compare-price') || '0');
        let saleEl = priceBox.querySelector('.price-item--sale');
        if (compareCents > priceCents) {
          if (!saleEl && regular && regular.parentElement) {
            saleEl = document.createElement('span');
            saleEl.className = 'price-item price-item--sale';
            regular.parentElement.appendChild(saleEl);
          }
          if (saleEl) saleEl.textContent = formatMoneyFromCents(compareCents);
        } else if (saleEl) {
          saleEl.remove();
        }
      }

      // Sync product media to the selected color group when possible
      const colorGroup = best.swatch.getAttribute('data-image-group');
      const swiperEl = card.querySelector('.product-media-slider.swiper');
      if (swiperEl && swiperEl.swiper && colorGroup) {
        const slides = swiperEl.querySelectorAll('.swiper-slide');
        for (let i = 0; i < slides.length; i++) {
          if (slides[i].getAttribute('data-image-group') === colorGroup) {
            swiperEl.swiper.slideTo(i, 0);
            break;
          }
        }
      }

      card.querySelectorAll('a[href*="/products/"]').forEach((a) => {
        try {
          const url = new URL(a.href, window.location.origin);
          url.searchParams.set('variant', vId);
          a.setAttribute('href', url.pathname + url.search);
        } catch (e) {}
      });

      if (window.jQuery && typeof updateVariantPriceWithSelectors === 'function') {
        try {
          updateVariantPriceWithSelectors(jQuery(card), jQuery(best.swatch), 0, vId);
        } catch (e) {}
      }
    });

    const items = Array.from(grid.querySelectorAll(':scope > li.grid__item, :scope > .grid__item'));
    if (items.length >= 2) {
      items.sort((a, b) => {
        const priceA = parseFloat(a.getAttribute('data-sort-price') || '0') || 0;
        const priceB = parseFloat(b.getAttribute('data-sort-price') || '0') || 0;
        return sortBy === 'price-descending' ? priceB - priceA : priceA - priceB;
      });
      items.forEach((item) => grid.appendChild(item));
    }
    } finally {
      requestAnimationFrame(() => {
        window.__syncingPriceSort = false;
      });
    }
  }

  window.syncPriceSortCards = syncPriceSortCards;

  // ============================================================
  // Global Auto-Selector for Price + Color Filters
  // FIXED: price always in cents from data-attrs → divide by 100
  // FIXED: direct DOM update instead of .click() to avoid reInit loop
  // ============================================================
  function autoSelectVariants() {
    try {
      const params = new URLSearchParams(window.location.search);

      // 1. Parse price filter from URL
      // URL params are in real SAR (e.g. 2000, 3920)
      let minPrice = null;
      let maxPrice = null;
      [
        ['filter.v.price.gte', 'filter.v.price.lte'],
        ['filter.p.price.gte', 'filter.p.price.lte'],
        ['filter.min_price',   'filter.max_price'],
        ['price_min',          'price_max']
      ].forEach(([minKey, maxKey]) => {
        if (minPrice === null) { const v = parseFloat(params.get(minKey)); if (!isNaN(v)) minPrice = v; }
        if (maxPrice === null) { const v = parseFloat(params.get(maxKey)); if (!isNaN(v)) maxPrice = v; }
      });
      const hasPriceFilter = minPrice !== null || maxPrice !== null;
      minPrice = (minPrice === null) ? 0 : minPrice;
      maxPrice = (maxPrice === null) ? Infinity : maxPrice;

      // Color synonym dictionary
      const colorDict = {
        'blue':   ['blue','navy','denim','indigo','sapphire','cobalt','teal','ocean','midnight','chambray','cadet','dark indigo','light denim','aqua','ازرق','أزرق','كحلي'],
        'red':    ['red','burgundy','crimson','ruby','maroon','wine','brick','cherry','poppy signature','poppy','merlot','scarlet','brick red','احمر','أحمر','عنابي'],
        'brown':  ['brown','tan','cognac','saddle','mahogany','taupe','camel','chocolate','oak','rust','cinnamon','maple','dark brown','burnished amber','honey brown','warm brown','clay','toffee','dark chocolate','amber brown','espresso','walnut','بني','جملي'],
        'green':  ['green','olive','emerald','mint','sage','forest','pine','jade','pale pistachio','pistachio','light citron','kelly green','muted olive','aquamarine','اخضر','أخضر','زيتي','فستقي'],
        'white':  ['white','ivory','bone','chalk','snow','off-white','cloud','chalk multi','ابيض','أبيض'],
        'black':  ['black','charcoal','obsidian','onyx','coal','ebony','black natural','اسود','أسود'],
        'grey':   ['grey','gray','silver','slate','ash','smoke','pewter','dark stone','stone','رمادي','رصاصي'],
        'pink':   ['pink','blush','rose','fuchsia','magenta','salmon','coral','dark fuchsia','light pink','وردي','زهري'],
        'yellow': ['yellow','gold','mustard','lemon','honey','canary','marigold','اصفر','أصفر','ذهبي'],
        'purple': ['purple','violet','plum','lavender','lilac','amethyst','grape','black currant','بنفسجي'],
        'orange': ['orange','tangerine','apricot','peach','برتقالي'],
        'gold':   ['gold','metallic gold','brass','ذهب','ذهبي'],
        'silver': ['silver','metallic silver','فضة','فضي'],
        'beige':  ['beige','nude','sand','tan multi','soul','vanilla','mushroom','tan brown','natural','biscuit','cream','nuage','khaki','oat','بيج','رملي','كريمي'],
        'multi':  ['multi','multicolor','colorblock','print','pattern','khaki light peach','tan caramel','white multicolor','black multicolor','brown multicolor','متعدد الألوان']
      };

      // 2. Parse active color pills from DOM
      const activeColors = [];
      
      // Build a flat array of all known colors to search for
      const allKnownColors = [];
      for (const base in colorDict) {
        allKnownColors.push(base);
        colorDict[base].forEach(s => allKnownColors.push(s));
      }

      // A) Parse from checked checkboxes in the sidebar/dropdowns
      document.querySelectorAll('input[type="checkbox"]:checked').forEach(cb => {
        const label = cb.closest('label');
        if (label) {
          const txt = label.textContent.toLowerCase();
          for (const c of allKnownColors) {
            if (txt.includes(c) && !activeColors.includes(c)) {
              activeColors.push(c);
            }
          }
        }
      });

      // B) Parse from active pills (fallback)
      document.querySelectorAll('.active-facets__button, .filter__active-pill, .facets__selected').forEach(pill => {
        const txt = pill.textContent.toLowerCase();
        for (const c of allKnownColors) {
          if (txt.includes(c) && !activeColors.includes(c)) {
            activeColors.push(c);
          }
        }
      });
      // Fallback: URL params
      if (activeColors.length === 0) {
        for (const [key, value] of params.entries()) {
          if (['section_id','sort_by','page','q'].includes(key) || key.includes('price')) continue;
          const t = value.toLowerCase().trim();
          if (t && !/\d/.test(t) && !activeColors.includes(t)) activeColors.push(t);
        }
      }

      if (!hasPriceFilter && activeColors.length === 0) {
        syncPriceSortCards();
        return;
      }




      function isColorMatch(label, filters) {
        if (!label) return false;
        label = label.toLowerCase();
        
        let isMulti = label.includes('multi');
        let parsedLabel = label;

        if (label.includes('/')) {
          const parts = label.split('/').map(p => p.trim());
          if (parts.length >= 3) {
            isMulti = true;
            parts.shift(); // Drop hardware prefix e.g. Im/Tan/Brown -> Tan Brown
            parsedLabel = parts.join(' ');
          } else if (parts.length === 2) {
            const p1 = parts[0];
            let p1IsColor = false;
            for (const base in colorDict) {
              if (p1.includes(base) || colorDict[base].some(s => p1.includes(s))) {
                p1IsColor = true; break;
              }
            }
            if (p1IsColor) {
              isMulti = true;
              parsedLabel = parts.join(' '); // Keep both colors e.g. Chalk/Stone -> Chalk Stone
            } else {
              parsedLabel = parts[1]; // Drop hardware prefix e.g. B4/Black -> Black
            }
          }
        }

        for (const f of filters) {
          // Multi filter matches anything that is multi-color
          if (isMulti && (f === 'multi' || colorDict['multi']?.includes(f))) {
            return true;
          }

          if (parsedLabel.includes(f) || f.includes(parsedLabel)) return true;
          
          for (const base in colorDict) {
            const syns = colorDict[base];
            if ((f === base || syns.some(s => f.includes(s))) &&
                (parsedLabel.includes(base) || syns.some(s => parsedLabel.includes(s)))) {
              return true;
            }
          }
        }
        return false;
      }

      // Get price in SAR — data-variant-price is ALWAYS in cents
      function getPriceSAR(swatch, variantJson) {
        if (variantJson && variantJson.price) return variantJson.price / 100;
        const raw = parseFloat(swatch.getAttribute('data-variant-price') || swatch.getAttribute('data-price') || '0');
        return isNaN(raw) ? 0 : raw / 100;
      }

      function formatSAR(amount) {
        return amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' ر.س';
      }

      // =====================
      // PROCESS EACH CARD
      // =====================
      document.querySelectorAll('.card-product-wrapper').forEach(card => {
        const gridItem = card.closest('.grid__item');
        const swatches = card.querySelectorAll('.js-variant-swatch');
        if (!swatches.length) return;

        let variants = [];
        const jsonEl = card.querySelector('.variant-options-json');
        if (jsonEl) { try { variants = JSON.parse(jsonEl.textContent); } catch(e) {} }

        // Color filter: hide only when the filtered color exists on the product
        // but every matching variant is sold out. If we can't map the filter label
        // to an option name (color-family filters), keep the card.
        if (activeColors.length > 0) {
          let colorExists = false;
          let colorAvailable = false;

          swatches.forEach((swatch) => {
            if (!isColorMatch(swatch.getAttribute('aria-label') || '', activeColors)) return;
            colorExists = true;
            if (swatch.getAttribute('data-available') !== 'false') colorAvailable = true;
          });

          if (variants.length) {
            variants.forEach((v) => {
              if (!v) return;
              const colorLabel = String(v.color || '').replace(/-/g, ' ');
              if (!isColorMatch(colorLabel, activeColors)) return;
              colorExists = true;
              if (v.available) colorAvailable = true;
            });
          }

          if (colorExists && !colorAvailable) {
            if (gridItem) gridItem.style.display = 'none';
            return;
          }
          if (gridItem) gridItem.style.display = '';
        } else if (gridItem && gridItem.style.display === 'none') {
          gridItem.style.display = '';
        }

        let matchedSwatch = null;
        let fallbackSwatch = null;

        for (const swatch of swatches) {
          const label = swatch.getAttribute('aria-label') || '';
          const vId   = parseInt(swatch.getAttribute('data-variant-id'));
          const vJson = variants.find(v => v.id === vId);

          let priceOk = false;
          if (hasPriceFilter) {
            const p = getPriceSAR(swatch, vJson);
            if (p > 0 && p >= minPrice && p <= maxPrice) {
              priceOk = true;
            } else {
              try {
                const variantsJson = card.querySelector('.variant-options-json');
                if (variantsJson) {
                  const allVariants = JSON.parse(variantsJson.textContent);
                  const colorHandle = swatch.getAttribute('data-image-group');
                  const matchingVariant = allVariants.find(v => {
                     const vPriceSAR = v.price / 100;
                     return v.available !== false && v.color === colorHandle && vPriceSAR >= minPrice && vPriceSAR <= maxPrice;
                  });
                  if (matchingVariant) {
                    priceOk = true;
                    swatch.dataset.variantId = matchingVariant.id;
                    swatch.dataset.variantPrice = matchingVariant.price;
                    swatch.dataset.variantComparePrice = matchingVariant.compare_at_price;
                  }
                }
              } catch(e) {}
            }
          }

          let colorOk = false;
          if (activeColors.length > 0) colorOk = isColorMatch(label, activeColors);

          if (hasPriceFilter && activeColors.length > 0) {
            if (priceOk && colorOk)              { matchedSwatch = swatch; break; }
            else if (colorOk  && !fallbackSwatch) fallbackSwatch = swatch;
            else if (priceOk  && !fallbackSwatch) fallbackSwatch = swatch;
          } else if (hasPriceFilter) {
            if (priceOk)  { matchedSwatch = swatch; break; }
          } else {
            if (colorOk)  { matchedSwatch = swatch; break; }
          }
        }

        // Prefer a color match; if none mapped, leave card as Shopify rendered it
        const colorFinal =
          activeColors.length > 0
            ? matchedSwatch ||
              (fallbackSwatch &&
              isColorMatch(fallbackSwatch.getAttribute('aria-label') || '', activeColors)
                ? fallbackSwatch
                : null)
            : null;
        const final = colorFinal || matchedSwatch || fallbackSwatch;
        if (!final) return;

        const vId    = final.getAttribute('data-variant-id');
        const vIdInt = parseInt(vId);
        const vJson  = variants.find(v => v.id === vIdInt);

        // A) Active swatch
        card.querySelectorAll('.js-variant-swatch').forEach(s => s.classList.remove('active'));
        final.classList.add('active');

        // B) Hidden form inputs
        if (vId) {
          card.querySelectorAll('input[name="id"], input.product-variant-id').forEach(inp => {
            inp.value = vId;
            inp.setAttribute('value', vId);
          });
        }

        // C) Price display — DIRECT TEXT UPDATE (no .click() to avoid reInit loop)
        const priceSAR   = getPriceSAR(final, vJson);
        const compareCents = vJson
          ? (vJson.compare_at_price || 0)
          : parseFloat(final.getAttribute('data-variant-compare-price') || '0');
        const compareSAR = compareCents / 100;

        if (priceSAR > 0) {
          // Update via our custom.js helper if available
          if (window.jQuery && typeof updateVariantPriceWithSelectors === 'function') {
            try { updateVariantPriceWithSelectors(jQuery(card), jQuery(final), 0, vId); } catch(e) {}
          }

          // Also force-update price text directly for reliability
          const priceBox = card.querySelector('.card-product-price, [data-price-container]');
          if (priceBox) {
            const regEl = priceBox.querySelector('.price-item--regular, .price-item');
            if (regEl && !regEl.children.length) regEl.textContent = formatSAR(priceSAR);

            const regWrap  = priceBox.querySelector('.price__regular');
            const saleWrap = priceBox.querySelector('.price__sale');
            if (compareSAR > priceSAR) {
              const compEl = priceBox.querySelector('s, .compare-price');
              if (compEl && !compEl.children.length) compEl.textContent = formatSAR(compareSAR);
              if (regWrap)  regWrap.style.display  = 'none';
              if (saleWrap) saleWrap.style.display = '';
            } else {
              if (regWrap)  regWrap.style.display  = '';
              if (saleWrap) saleWrap.style.display = 'none';
            }
          }
        }

        // D) Product links
        const handle = card.getAttribute('data-product-handle');
        if (handle && vId) {
          card.querySelectorAll('a[href*="/products/"]:not(.wishlist_button)').forEach(a => {
            a.setAttribute('href', `/products/${handle}?variant=${vId}`);
          });
        }

        // E) Swiper image slide
        const colorGroup = final.getAttribute('data-image-group');
        const swiperEl   = card.querySelector('.product-media-slider.swiper');
        if (swiperEl && swiperEl.swiper && colorGroup) {
          const slides = swiperEl.querySelectorAll('.swiper-slide');
          for (let i = 0; i < slides.length; i++) {
            if (slides[i].getAttribute('data-image-group') === colorGroup) {
              swiperEl.swiper.slideTo(i);
              break;
            }
          }
        }
      }); // end cards.forEach

      // After color/price-filter selection, still apply price-sort extremes + reorder
      syncPriceSortCards();

    } catch (err) {
      console.error('AutoSelect Error:', err);
    }
  } // end autoSelectVariants

  window.autoSelectVariants = autoSelectVariants;


  // 4. Run on load and browser back/forward
  document.addEventListener('DOMContentLoaded', () => { 
    updateFilterSummary(); 
    setTimeout(autoSelectVariants, 500);
    setTimeout(syncPriceSortCards, 700);
    setTimeout(syncPriceSortCards, 1600); 
    
    // Watch for Infinite Scroll / Load More globally
    const observer = new MutationObserver((mutations) => {
      if (window.__syncingPriceSort) return;
      let added = false;
      mutations.forEach(m => {
        if (m.addedNodes.length > 0) {
          m.addedNodes.forEach(node => {
            if (node.nodeType === 1) { // ELEMENT_NODE
              if (node.classList.contains('card-product-wrapper') || node.querySelector('.card-product-wrapper') || node.classList.contains('product-card-wrapper') || node.querySelector('.product-card-wrapper')) {
                added = true;
              }
            }
          });
        }
      });
      if (added) {
        clearTimeout(window.autoSelectTimeout);
        window.autoSelectTimeout = setTimeout(() => {
          if (typeof reInitAll === 'function') {
            try { reInitAll(); } catch(e) { console.error('reInitAll error:', e); }
          }
          autoSelectVariants();
          syncPriceSortCards();
        }, 300);
      }
    });
    observer.observe(document.body, { childList: true, subtree: true });
  });
  window.addEventListener('popstate', updateFilterSummary);

  // 5. Also trigger after any "Clear" or "Remove Filter" click
  document.addEventListener('click', (e) => {
    const el = e.target.closest('.js-facet-remove, .active-facets__button-remove');
    if (el) {
      setTimeout(updateFilterSummary, 150); // slight delay ensures state has updated
    }
  });
})();

FacetFiltersForm.filterData = [];
FacetFiltersForm.searchParamsInitial = window.location.search.slice(1);
FacetFiltersForm.searchParamsPrev = window.location.search.slice(1);
customElements.define('facet-filters-form', FacetFiltersForm);
FacetFiltersForm.setListeners();

class PriceRange extends HTMLElement {
  constructor() {
    super();
    const textInputs = this.querySelectorAll('.price_ranger');
    this.minInput = textInputs[0];
    this.maxInput = textInputs[1];
    this.minRange = this.querySelector('.facets__price-range--min');
    this.maxRange = this.querySelector('.facets__price-range--max');
    this.fill = this.querySelector('.facets__price-track-fill');

    this.querySelectorAll('.price_ranger').forEach((element) => {
      element.addEventListener('change', this.onRangeChange.bind(this));
      element.addEventListener('input', this.onTextInput.bind(this));
      element.addEventListener('keydown', this.onKeyDown.bind(this));
    });

    if (this.minRange && this.maxRange) {
      this.minRange.addEventListener('input', this.onSliderInput.bind(this));
      this.maxRange.addEventListener('input', this.onSliderInput.bind(this));
      this.minRange.addEventListener('change', this.onSliderChange.bind(this));
      this.maxRange.addEventListener('change', this.onSliderChange.bind(this));
    }

    this.setMinAndMaxValues();
    this.syncSliderFromInputs();
  }

  onRangeChange(event) {
    this.adjustToValidValues(event.currentTarget);
    this.setMinAndMaxValues();
    this.syncSliderFromInputs();
  }

  onTextInput() {
    this.syncSliderFromInputs();
  }

  onSliderInput(event) {
    const minVal = Number(this.minRange.value);
    const maxVal = Number(this.maxRange.value);
    if (minVal > maxVal) {
      if (event.currentTarget === this.minRange) this.minRange.value = maxVal;
      else this.maxRange.value = minVal;
    }
    if (this.minInput) this.minInput.value = this.minRange.value;
    if (this.maxInput) this.maxInput.value = this.maxRange.value;
    this.updateFill();
  }

  onSliderChange() {
    this.setMinAndMaxValues();
    this.minInput?.dispatchEvent(new Event('change', { bubbles: true }));
  }

  onKeyDown(event) {
    if (event.metaKey) return;

    const pattern = /[0-9]|\.|,|'| |Tab|Backspace|Enter|ArrowUp|ArrowDown|ArrowLeft|ArrowRight|Delete|Escape/;
    if (!event.key.match(pattern)) event.preventDefault();
  }

  setMinAndMaxValues() {
    const inputs = this.querySelectorAll('.price_ranger');
    const minInput = inputs[0];
    const maxInput = inputs[1];
    if (!minInput || !maxInput) return;
    if (maxInput.value) minInput.setAttribute('data-max', maxInput.value);
    if (minInput.value) maxInput.setAttribute('data-min', minInput.value);
    if (minInput.value === '') maxInput.setAttribute('data-min', 0);
    if (maxInput.value === '') minInput.setAttribute('data-max', maxInput.getAttribute('data-max'));
  }

  syncSliderFromInputs() {
    if (!this.minRange || !this.maxRange) return;
    const min = Number(String(this.minInput?.value || 0).replace(/[^\d.]/g, '')) || 0;
    const maxAttr = Number(this.maxRange.max) || 0;
    const max = Number(String(this.maxInput?.value || maxAttr).replace(/[^\d.]/g, '')) || maxAttr;
    this.minRange.value = Math.min(min, max);
    this.maxRange.value = Math.max(min, max);
    this.updateFill();
  }

  updateFill() {
    if (!this.fill || !this.minRange || !this.maxRange) return;
    const max = Number(this.maxRange.max) || 1;
    const minVal = Number(this.minRange.value) || 0;
    const maxVal = Number(this.maxRange.value) || max;
    const start = (minVal / max) * 100;
    const end = (maxVal / max) * 100;
    this.fill.style.marginLeft = `${start}%`;
    this.fill.style.width = `${Math.max(end - start, 0)}%`;
  }

  adjustToValidValues(input) {
    const value = Number(input.value);
    const min = Number(input.getAttribute('data-min'));
    const max = Number(input.getAttribute('data-max'));

    if (value < min) input.value = min;
    if (value > max) input.value = max;
  }
}

customElements.define('price-range', PriceRange);

class FacetRemove extends HTMLElement {
  constructor() {
    super();
    const facetLink = this.querySelector('a');
    facetLink.setAttribute('role', 'button');
    facetLink.addEventListener('click', this.closeFilter.bind(this));
    facetLink.addEventListener('keyup', (event) => {
      event.preventDefault();
      if (event.code.toUpperCase() === 'SPACE') this.closeFilter(event);
    });
  }

  closeFilter(event) {
    event.preventDefault();
    const form = this.closest('facet-filters-form') || document.querySelector('facet-filters-form');
    form.onActiveFilterClick(event);
  }
}

customElements.define('facet-remove', FacetRemove);

FacetFiltersForm.normalizeFacetLayouts = function normalizeFacetLayouts() {
  document.querySelectorAll('.facets__disclosure.js-filter').forEach((details) => {
    const summaryText = (details.querySelector('.facets__summary')?.textContent || '').toLowerCase();
    const display = details.querySelector('.facets__display');
    const list = details.querySelector('.facets__list, .facets-layout');
    if (!display || !list) return;

    const isSize = summaryText.includes('size');
    const isColor =
      summaryText.includes('color') ||
      summaryText.includes('colour') ||
      list.classList.contains('facets-layout-list--swatch');
    const isPrice = summaryText.includes('price') || details.querySelector('price-range');

    display.classList.remove('facets__display--list', 'facets__display--color', 'facets__display--size', 'facets__display--price');
    list.classList.remove('facets-layout--list', 'facets-layout--color', 'facets-layout--size');

    if (isPrice) {
      display.classList.add('facets__display--price');
    } else if (isSize) {
      display.classList.add('facets__display--size');
      list.classList.add('facets-layout--size');
    } else if (isColor) {
      display.classList.add('facets__display--color');
      list.classList.add('facets-layout--color');
    } else {
      display.classList.add('facets__display--list');
      list.classList.add('facets-layout--list');
    }
  });
};

document.addEventListener('DOMContentLoaded', () => {
  FacetFiltersForm.normalizeFacetLayouts();
});

if (document.readyState !== 'loading') {
  FacetFiltersForm.normalizeFacetLayouts();
}
