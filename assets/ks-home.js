(function () {
  var root = (window.Shopify && window.Shopify.routes && window.Shopify.routes.root) || '/';

  function qs(sel, ctx) { return (ctx || document).querySelector(sel); }
  function qsa(sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); }

  function rotator(node, slideSel, prevSel, nextSel) {
    if (!node) return;
    var slides = qsa(slideSel, node);
    if (!slides.length) return;
    var index = 0;
    var timer;
    function show(i) {
      index = (i + slides.length) % slides.length;
      slides.forEach(function (slide, n) { slide.classList.toggle('is-active', n === index); });
      qsa('[data-ks-dot]', node).forEach(function (dot, n) {
        dot.classList.toggle('is-active', n === index);
        dot.setAttribute('aria-current', n === index ? 'true' : 'false');
      });
    }
    function start() {
      var auto = node.getAttribute('data-autoplay') === 'true';
      var speed = parseInt(node.getAttribute('data-speed') || '5000', 10);
      if (!auto || slides.length < 2) return;
      clearInterval(timer);
      timer = setInterval(function () { show(index + 1); }, speed);
    }
    var prev = qs(prevSel, node);
    var next = qs(nextSel, node);
    if (prev) prev.addEventListener('click', function () { show(index - 1); start(); });
    if (next) next.addEventListener('click', function () { show(index + 1); start(); });
    qsa('[data-ks-dot]', node).forEach(function (dot) {
      dot.addEventListener('click', function () { show(parseInt(dot.getAttribute('data-ks-dot'), 10)); start(); });
    });
    show(0);
    start();
  }

  qsa('[data-ks-announce]').forEach(function (node) {
    rotator(node, '[data-ks-slide]', '[data-ks-prev]', '[data-ks-next]');
  });
  qsa('[data-ks-hero]').forEach(function (node) {
    rotator(node, '[data-ks-slide]', '[data-ks-prev]', '[data-ks-next]');
  });

  qsa('[data-ks-carousel]').forEach(function (frame) {
    var track = qs('[data-ks-track]', frame);
    if (!track) return;
    var prev = qs('[data-ks-prev]', frame);
    var next = qs('[data-ks-next]', frame);
    function step(dir) {
      var card = track.querySelector('.ks-card');
      var amount = card ? card.getBoundingClientRect().width + 18 : track.clientWidth * 0.8;
      var rtl = document.documentElement.getAttribute('dir') === 'rtl' ? -1 : 1;
      track.scrollBy({ left: amount * dir * rtl, behavior: 'smooth' });
    }
    if (prev) prev.addEventListener('click', function () { step(-1); });
    if (next) next.addEventListener('click', function () { step(1); });
  });

  function lock(on) {
    document.documentElement.classList.toggle('ks-lock', on);
  }
  function anyOpen() {
    return !!qs('.ks-drawer.is-open, .ks-search.is-open, .ks-cart.is-open');
  }
  function openLayer(sel) {
    var el = qs(sel);
    if (!el) return;
    el.classList.add('is-open');
    lock(true);
    var focus = qs('[data-ks-close], input', el);
    if (focus) focus.focus();
  }
  function closeLayers() {
    qsa('.ks-drawer, .ks-search, .ks-cart').forEach(function (el) { el.classList.remove('is-open'); });
    qsa('[data-ks-open-drawer]').forEach(function (btn) { btn.setAttribute('aria-expanded', 'false'); });
    if (header) header.classList.remove('is-searching');
    lock(false);
  }
  function openSearch() {
    var el = qs('[data-ks-search]');
    if (!el) return;
    qsa('.ks-drawer, .ks-cart').forEach(function (node) { node.classList.remove('is-open'); });
    if (mega) mega.classList.remove('is-open');
    el.classList.add('is-open');
    if (header) header.classList.add('is-searching');
    lock(true);
  }

  var drawer = qs('[data-ks-drawer]');
  var drawerStack = ['root'];
  function showDrawerView(id) {
    if (!drawer) return;
    qsa('[data-ks-view]', drawer).forEach(function (view) {
      var on = view.getAttribute('data-ks-view') === id;
      view.classList.toggle('is-current', on);
      if (on) view.removeAttribute('hidden');
      else view.setAttribute('hidden', '');
    });
    var current = qs('[data-ks-view="' + id + '"]', drawer);
    var title = qs('[data-ks-drawer-title]', drawer);
    var back = qs('[data-ks-back]', drawer);
    if (title && current) title.textContent = current.getAttribute('data-ks-title') || 'Menu';
    if (back) {
      if (drawerStack.length > 1) back.removeAttribute('hidden');
      else back.setAttribute('hidden', '');
    }
    var scroller = qs('.ks-drawer__scroller', drawer);
    if (scroller) scroller.scrollTop = 0;
  }

  document.addEventListener('click', function (event) {
    if (event.target.closest('[data-ks-open-drawer]')) {
      event.preventDefault();
      var trigger = event.target.closest('[data-ks-open-drawer]');
      trigger.setAttribute('aria-expanded', 'true');
      drawerStack = ['root'];
      showDrawerView('root');
      openLayer('[data-ks-drawer]');
    }
    if (event.target.closest('[data-ks-open-search]')) {
      event.preventDefault();
      openSearch();
      var mobileInput = qs('.ks-search__mobile-form [data-ks-search-input]');
      if (mobileInput && window.matchMedia('(max-width: 989px)').matches) mobileInput.focus();
    }
    if (event.target.closest('[data-ks-popular]')) {
      event.preventDefault();
      var term = event.target.closest('[data-ks-popular]').getAttribute('data-ks-popular') || '';
      qsa('[data-ks-search-input]').forEach(function (field) { field.value = term; });
      var desktop = qs('.ks-search-form [data-ks-search-input]');
      runSearch(desktop || qs('[data-ks-search-input]'));
    }
    if (event.target.closest('[data-ks-search-clear]')) {
      event.preventDefault();
      qsa('[data-ks-search-input]').forEach(function (field) { field.value = ''; });
      var cleared = qs('.ks-search-form [data-ks-search-input]') || qs('[data-ks-search-input]');
      if (cleared) {
        cleared.focus();
        runSearch(cleared);
      }
    }
    if (event.target.closest('[data-ks-open-cart]')) {
      if (document.querySelector('[data-ks-mini]')) return;
      var native = document.querySelector('cart-drawer');
      var mobile = window.matchMedia('(max-width: 749px)').matches;
      if (native && !mobile && typeof native.open === 'function') {
        event.preventDefault();
        native.open(event.target.closest('[data-ks-open-cart]'));
        return;
      }
      event.preventDefault();
      openLayer('[data-ks-cart]');
    }
    if (event.target.closest('[data-ks-close]')) closeLayers();

    var forward = event.target.closest('[data-ks-forward]');
    if (forward && drawer) {
      event.preventDefault();
      var nextId = forward.getAttribute('data-ks-forward');
      drawerStack.push(nextId);
      showDrawerView(nextId);
    }
    if (event.target.closest('[data-ks-back]') && drawer) {
      event.preventDefault();
      if (drawerStack.length > 1) drawerStack.pop();
      showDrawerView(drawerStack[drawerStack.length - 1]);
    }
  });

  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape' && anyOpen()) closeLayers();
  });

  var nav = qs('[data-ks-nav]');
  var mega = qs('[data-ks-mega]');
  if (nav && mega) {
    var closeTimer;
    function openMega(key) {
      clearTimeout(closeTimer);
      var panel = qs('[data-ks-panel="' + key + '"]', mega);
      qsa('[data-ks-panel]', mega).forEach(function (item) { item.classList.remove('is-open'); });
      qsa('[data-ks-key]', nav).forEach(function (link) {
        link.setAttribute('aria-expanded', 'false');
      });
      if (!panel) { mega.classList.remove('is-open'); return; }
      var searchLayer = qs('[data-ks-search]');
      if (searchLayer) searchLayer.classList.remove('is-open');
      if (header) header.classList.remove('is-searching');
      if (!qs('.ks-drawer.is-open, .ks-cart.is-open')) lock(false);
      if (!nav.contains(mega)) {
        var rect = nav.getBoundingClientRect();
        mega.style.top = (rect.bottom + window.scrollY) + 'px';
      }
      panel.classList.add('is-open');
      mega.classList.add('is-open');
      var trigger = qs('[data-ks-key="' + key + '"]', nav);
      if (trigger) trigger.setAttribute('aria-expanded', 'true');
    }
    function scheduleClose() {
      clearTimeout(closeTimer);
      closeTimer = setTimeout(function () {
        mega.classList.remove('is-open');
        qsa('[data-ks-key]', nav).forEach(function (link) { link.setAttribute('aria-expanded', 'false'); });
      }, 160);
    }
    qsa('[data-ks-key]', nav).forEach(function (link) {
      link.addEventListener('mouseenter', function () { openMega(link.getAttribute('data-ks-key')); });
      link.addEventListener('focus', function () { openMega(link.getAttribute('data-ks-key')); });
    });
    nav.addEventListener('mouseleave', function (event) {
      if (event.relatedTarget && (nav.contains(event.relatedTarget) || mega.contains(event.relatedTarget))) return;
      scheduleClose();
    });
    mega.addEventListener('mouseenter', function () { clearTimeout(closeTimer); });
    mega.addEventListener('mouseleave', scheduleClose);
  }

  var header = qs('[data-ks-header]');
  function stick() {
    if (!header) return;
    header.classList.toggle('is-stuck', window.scrollY > 8);
  }
  window.addEventListener('scroll', stick, { passive: true });
  stick();

  function esc(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function money(cents) {
    if (window.Shopify && typeof window.Shopify.formatMoney === 'function') {
      return window.Shopify.formatMoney(cents);
    }
    return (cents / 100).toFixed(2);
  }

  function renderCart(cart) {
    var count = qs('[data-ks-count]');
    if (count) count.textContent = cart.item_count;
    var bag = qs('#cart-icon-bubble');
    if (bag) bag.setAttribute('aria-label', 'Bag, ' + cart.item_count + ' items');
    var list = qs('[data-ks-cart-items]');
    var sub = qs('[data-ks-subtotal]');
    if (sub) sub.textContent = money(cart.total_price);
    if (!list) return;
    if (!cart.items.length) {
      list.innerHTML = '<li class="ks-empty">Your bag is empty.</li>';
      return;
    }
    list.innerHTML = cart.items.map(function (item) {
      var img = item.image ? '<img src="' + esc(item.image) + '" alt="">' : '';
      var title = esc(item.product_title || '');
      return '<li class="ks-cart__item">' + img + '<div><a href="' + esc(item.url) + '">' + title + '</a><div>' + item.quantity + ' × ' + money(item.price) + '</div></div><div>' + money(item.final_line_price) + '</div></li>';
    }).join('');
  }

  function refreshCart() {
    return fetch(root + 'cart.js', { credentials: 'same-origin' })
      .then(function (res) { return res.json(); })
      .then(renderCart);
  }

  function paintDrawer(response) {
    var native = document.querySelector('cart-drawer');
    if (!native || !response || !response.sections || !response.sections['cart-drawer']) return;
    var html = response.sections['cart-drawer'];
    var parsed = new DOMParser().parseFromString(html, 'text/html');
    var next = parsed.querySelector('#CartDrawer');
    var current = document.querySelector('#CartDrawer');
    if (next && current) current.innerHTML = next.innerHTML;
    native.classList.remove('is-empty');
    if (window.matchMedia('(min-width: 750px)').matches && typeof native.open === 'function') native.open();
  }

  function productImage(product) {
    if (!product) return '';
    if (typeof product.image === 'string') return product.image;
    if (product.image && product.image.src) return product.image.src;
    if (product.featured_image && product.featured_image.url) return product.featured_image.url;
    if (typeof product.featured_image === 'string') return product.featured_image;
    return '';
  }

  function formatPrice(value) {
    if (value == null || value === '') return '';
    if (typeof value === 'string' && /[^0-9.,]/.test(value)) return value;
    var num = parseFloat(value);
    if (isNaN(num)) return '';
    return money(Math.round(num * 100));
  }

  function paintSearch(term, products, count) {
    var box = qs('[data-ks-suggest]');
    var before = qs('[data-ks-search-before]');
    var layer = qs('[data-ks-search]');
    if (!box) return;
    if (!term || term.length < 2) {
      box.innerHTML = '';
      box.setAttribute('hidden', '');
      if (before) before.removeAttribute('hidden');
      return;
    }
    if (before) before.setAttribute('hidden', '');
    box.removeAttribute('hidden');
    var label = (layer && layer.getAttribute('data-results-label')) || 'Top products';
    var searchBase = (layer && layer.getAttribute('data-search-url')) || (root + 'search');
    var viewUrl = searchBase + (searchBase.indexOf('?') === -1 ? '?' : '&') + 'q=' + encodeURIComponent(term) + '&type=product';
    var countText = count ? ' (' + count + ')' : '';
    var cards = products.map(function (product) {
      var image = productImage(product);
      var img = image ? '<span class="ks-search__thumb"><img src="' + esc(image) + '" alt=""></span>' : '<span class="ks-search__thumb"></span>';
      return '<a class="ks-search__card" href="' + esc(product.url) + '">' + img + '<strong>' + esc(product.title) + '</strong><em>' + esc(formatPrice(product.price)) + '</em></a>';
    }).join('');
    if (!products.length) {
      box.innerHTML = '<div class="ks-search__layout"><p class="ks-empty">No products found.</p></div>';
      return;
    }
    box.innerHTML = '<div class="ks-search__layout"><div><div class="ks-search__headrow"><p class="ks-search__label">' + esc(label) + '</p><a href="' + esc(viewUrl) + '" data-ks-view-all>View all' + countText + '</a></div><div class="ks-search__products">' + cards + '</div></div></div>';
  }

  var searchTimer;
  function runSearch(input) {
    if (!input) return;
    var term = input.value.trim();
    qsa('[data-ks-search-input]').forEach(function (field) {
      if (field !== input) field.value = input.value;
    });
    var clearBtn = qs('[data-ks-search-clear]');
    if (clearBtn) {
      if (term) clearBtn.removeAttribute('hidden');
      else clearBtn.setAttribute('hidden', '');
    }
    openSearch();
    clearTimeout(searchTimer);
    if (term.length < 2) {
      paintSearch('', [], 0);
      return;
    }
    searchTimer = setTimeout(function () {
      var predictive = (window.routes && window.routes.predictive_search_url) || (root + 'search/suggest');
      var url = predictive + (predictive.indexOf('?') === -1 ? '?' : '&') + 'q=' + encodeURIComponent(term) + '&resources[type]=product&resources[limit]=4&resources[options][unavailable_products]=last&resources[options][fields]=title,product_type,variants.title,vendor';
      if (url.indexOf('.json') === -1 && url.indexOf('/suggest') !== -1) url = url.replace('/suggest', '/suggest.json');
      fetch(url, { credentials: 'same-origin' })
        .then(function (res) { return res.json(); })
        .then(function (data) {
          var products = (((data || {}).resources || {}).results || {}).products || [];
          paintSearch(term, products, 0);
          var layer = qs('[data-ks-search]');
          var searchBase = (layer && layer.getAttribute('data-search-url')) || (root + 'search');
          return fetch(searchBase + '?q=' + encodeURIComponent(term) + '&type=product&section_id=main', { credentials: 'same-origin' })
            .then(function (res) { return res.text(); })
            .then(function (html) {
              var parsed = new DOMParser().parseFromString(html, 'text/html');
              var node = parsed.querySelector('#ProductCountDesktop, #ProductCount');
              var match = node && node.textContent.match(/(\d[\d,]*)/);
              if (!match) return;
              var link = qs('[data-ks-view-all]');
              if (link) link.textContent = 'View all (' + match[1].replace(/,/g, '') + ')';
            })
            .catch(function () {});
        })
        .catch(function () { paintSearch(term, [], 0); });
    }, 220);
  }

  document.addEventListener('input', function (event) {
    var input = event.target.closest('[data-ks-search-input]');
    if (!input) return;
    runSearch(input);
  });
  document.addEventListener('focusin', function (event) {
    var input = event.target.closest('.ks-search-form [data-ks-search-input]');
    if (!input) return;
    var active = input.getAttribute('data-placeholder-active');
    if (active) input.setAttribute('placeholder', active);
    openSearch();
    if (input.value.trim().length < 2) paintSearch('', [], 0);
    else runSearch(input);
  });
  document.addEventListener('focusout', function (event) {
    var input = event.target.closest('.ks-search-form [data-ks-search-input]');
    if (!input) return;
    var idle = input.getAttribute('data-placeholder');
    if (idle && !input.value) input.setAttribute('placeholder', idle);
  });

  document.addEventListener('click', function (event) {
    var button = event.target.closest('[data-ks-add]');
    if (!button) return;
    event.preventDefault();
    var id = button.getAttribute('data-ks-add');
    var formData = new FormData();
    formData.append('id', id);
    formData.append('quantity', '1');
    formData.append('sections', 'cart-drawer');
    formData.append('sections_url', window.location.pathname);
    var addUrl = (window.routes && window.routes.cart_add_url) || (root + 'cart/add.js');
    button.disabled = true;
    fetch(addUrl, {
      method: 'POST',
      headers: { Accept: 'application/json' },
      credentials: 'same-origin',
      body: formData
    }).then(function (res) { return res.json(); }).then(function (response) {
      if (response.status) throw new Error(response.description || 'Unable to add');
      if (typeof publish === 'function' && typeof PUB_SUB_EVENTS !== 'undefined') {
        publish(PUB_SUB_EVENTS.cartUpdate, { source: 'ks-quick-add', productVariantId: id, cartData: response });
      }
      paintDrawer(response);
      return refreshCart();
    }).then(function () {
      if (window.matchMedia('(max-width: 749px)').matches || !document.querySelector('cart-drawer')) {
        openLayer('[data-ks-cart]');
      }
    }).catch(function () {
      window.location.href = root + 'cart';
    }).finally(function () {
      button.disabled = false;
    });
  });
})();
