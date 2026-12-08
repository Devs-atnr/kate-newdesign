(function () {
  var root = window.Shopify && window.Shopify.routes ? window.Shopify.routes.root : '/';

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
      qsa('[data-ks-dot]', node).forEach(function (dot, n) { dot.classList.toggle('is-active', n === index); });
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
      track.scrollBy({ left: amount * dir, behavior: 'smooth' });
    }
    if (prev) prev.addEventListener('click', function () { step(-1); });
    if (next) next.addEventListener('click', function () { step(1); });
  });

  function openLayer(sel) {
    var el = qs(sel);
    if (!el) return;
    el.classList.add('is-open');
    document.documentElement.style.overflow = 'hidden';
  }
  function closeLayers() {
    qsa('.ks-drawer, .ks-search, .ks-cart').forEach(function (el) { el.classList.remove('is-open'); });
    document.documentElement.style.overflow = '';
  }
  document.addEventListener('click', function (event) {
    if (event.target.closest('[data-ks-open-drawer]')) { event.preventDefault(); openLayer('[data-ks-drawer]'); }
    if (event.target.closest('[data-ks-open-search]')) { event.preventDefault(); openLayer('[data-ks-search]'); }
    if (event.target.closest('[data-ks-open-cart]')) { event.preventDefault(); openLayer('[data-ks-cart]'); }
    if (event.target.closest('[data-ks-close]')) closeLayers();
  });
  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape') closeLayers();
  });

  var nav = qs('[data-ks-nav]');
  var mega = qs('[data-ks-mega]');
  if (nav && mega) {
    qsa('[data-ks-key]', nav).forEach(function (link) {
      link.addEventListener('mouseenter', function () {
        var key = link.getAttribute('data-ks-key');
        var panel = qs('[data-ks-panel="' + key + '"]', mega);
        qsa('[data-ks-panel]', mega).forEach(function (item) { item.classList.remove('is-open'); });
        if (!panel) { mega.classList.remove('is-open'); return; }
        var rect = nav.getBoundingClientRect();
        mega.style.top = (rect.bottom + window.scrollY) + 'px';
        panel.classList.add('is-open');
        mega.classList.add('is-open');
      });
    });
    nav.addEventListener('mouseleave', function (event) {
      if (event.relatedTarget && mega.contains(event.relatedTarget)) return;
      mega.classList.remove('is-open');
    });
    mega.addEventListener('mouseleave', function () { mega.classList.remove('is-open'); });
  }

  var header = qs('[data-ks-header]');
  function stick() {
    if (!header) return;
    var stuck = window.scrollY > 8;
    header.classList.toggle('is-stuck', stuck);
    if (nav && header.classList.contains('is-sticky')) {
      nav.style.setProperty('--ks-nav-top', header.offsetHeight + 'px');
    }
    var hero = qs('[data-ks-hero]');
    if (hero && hero.getAttribute('data-under-header') === 'true') {
      var offset = 0;
      qsa('[data-ks-announce], [data-ks-header], [data-ks-nav]').forEach(function (el) {
        if (el.offsetParent !== null) offset += el.offsetHeight;
      });
      hero.style.marginTop = (-offset) + 'px';
    }
  }
  window.addEventListener('scroll', stick, { passive: true });
  window.addEventListener('resize', stick);
  stick();

  function money(cents) {
    if (window.Shopify && typeof window.Shopify.formatMoney === 'function') {
      return window.Shopify.formatMoney(cents);
    }
    return (cents / 100).toFixed(2);
  }

  function renderCart(cart) {
    var count = qs('[data-ks-count]');
    if (count) count.textContent = cart.item_count;
    var list = qs('[data-ks-cart-items]');
    var sub = qs('[data-ks-subtotal]');
    if (sub) sub.textContent = money(cart.total_price);
    if (!list) return;
    if (!cart.items.length) {
      list.innerHTML = '<li class="ks-empty">Your bag is empty.</li>';
      return;
    }
    list.innerHTML = cart.items.map(function (item) {
      var img = item.image ? '<img src="' + item.image + '" alt="">' : '';
      return '<li class="ks-cart__item">' + img + '<div><a href="' + item.url + '">' + item.product_title + '</a><div>' + item.quantity + ' × ' + money(item.price) + '</div></div><div>' + money(item.final_line_price) + '</div></li>';
    }).join('');
  }

  function refreshCart() {
    return fetch(root + 'cart.js', { credentials: 'same-origin' }).then(function (res) { return res.json(); }).then(renderCart);
  }

  document.addEventListener('click', function (event) {
    var button = event.target.closest('[data-ks-add]');
    if (!button) return;
    event.preventDefault();
    var id = button.getAttribute('data-ks-add');
    button.disabled = true;
    fetch(root + 'cart/add.js', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify({ id: id, quantity: 1 })
    }).then(function (res) {
      if (!res.ok) throw new Error('Unable to add');
      return refreshCart();
    }).then(function () {
      openLayer('[data-ks-cart]');
    }).catch(function () {
      window.location.href = root + 'cart';
    }).finally(function () {
      button.disabled = false;
    });
  });
})();
