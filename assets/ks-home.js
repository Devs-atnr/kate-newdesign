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
    lock(false);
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
      openLayer('[data-ks-search]');
      var input = qs('[data-ks-search-input]');
      if (input) input.focus();
    }
    if (event.target.closest('[data-ks-open-cart]')) {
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

  var searchTimer;
  document.addEventListener('input', function (event) {
    var input = event.target.closest('[data-ks-search-input]');
    if (!input) return;
    clearTimeout(searchTimer);
    searchTimer = setTimeout(function () {
      var box = qs('[data-ks-suggest]');
      if (!box) return;
      var term = input.value.trim();
      if (term.length < 2) { box.innerHTML = ''; return; }
      var url = root + 'search/suggest.json?q=' + encodeURIComponent(term) + '&resources[type]=product&resources[limit]=6&resources[options][unavailable_products]=last';
      fetch(url, { credentials: 'same-origin' })
        .then(function (res) { return res.json(); })
        .then(function (data) {
          var products = (((data || {}).resources || {}).results || {}).products || [];
          if (!products.length) { box.innerHTML = '<p class="ks-empty">No products found.</p>'; return; }
          box.innerHTML = products.map(function (product) {
            var image = product.image || product.featured_image || '';
            var img = image ? '<img src="' + esc(image) + '" alt="">' : '<span></span>';
            return '<a href="' + esc(product.url) + '">' + img + '<span>' + esc(product.title) + '</span></a>';
          }).join('');
        })
        .catch(function () { box.innerHTML = ''; });
    }, 220);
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
