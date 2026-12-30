(function () {
  var strings = window.ksCartStrings || {};
  var mini = document.querySelector("[data-ks-mini]");
  var atc = document.querySelector("[data-ks-atc]");

  function root() {
    if (window.Shopify && window.Shopify.routes && window.Shopify.routes.root) {
      return window.Shopify.routes.root.replace(/\/$/, "");
    }
    return location.pathname === "/en" || location.pathname.indexOf("/en/") === 0 ? "/en" : "";
  }

  function money(cents) {
    var value = Number(cents || 0) / 100;
    var formatted = value.toLocaleString("en-US", {
      minimumFractionDigits: value % 1 ? 2 : 0,
      maximumFractionDigits: 2
    });
    return formatted + " SR";
  }

  function escapeHtml(value) {
    return String(value || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function itemColor(item) {
    var options = item.options_with_values || [];
    for (var i = 0; i < options.length; i++) {
      var name = String(options[i].name || "").toLowerCase();
      if (name.indexOf("color") !== -1 || name.indexOf("colour") !== -1 || name.indexOf("لون") !== -1) {
        return options[i].value;
      }
    }
    if (item.variant_title && item.variant_title !== "Default Title") return item.variant_title;
    return "";
  }

  function updateBubble(count) {
    document.querySelectorAll(".cart-count-bubble span[aria-hidden='true']").forEach(function (node) {
      node.textContent = count > 99 ? "99+" : count;
    });
    document.querySelectorAll(".cart-count-bubble").forEach(function (node) {
      node.classList.toggle("is-empty", !count);
    });
  }

  function fetchCart() {
    return fetch(root() + "/cart.js", { headers: { Accept: "application/json" } }).then(function (res) {
      if (!res.ok) throw new Error("Unable to load cart");
      return res.json();
    });
  }

  function renderMini(cart) {
    if (!mini) return;
    var title = mini.querySelector("[data-ks-mini-title]");
    var total = mini.querySelector("[data-ks-mini-total]");
    var list = mini.querySelector("[data-ks-mini-items]");
    if (title) title.textContent = (strings.finds || "AMAZING finds") + " (" + cart.item_count + ")";
    if (total) total.textContent = money(cart.total_price);
    if (!list) return;
    list.innerHTML = (cart.items || [])
      .map(function (item) {
        var color = itemColor(item);
        var sale = item.original_line_price > item.final_line_price;
        return (
          '<article class="ks-mini__item">' +
          '<img src="' + escapeHtml(item.image) + '" alt="">' +
          "<div>" +
          '<a class="ks-mini__name" href="' + escapeHtml(item.url) + '">' + escapeHtml(item.product_title) + "</a>" +
          '<div class="ks-mini__attrs">' +
          (color ? '<p class="ks-mini__meta">' + escapeHtml(strings.color || "COLOR") + ": " + escapeHtml(color) + "</p>" : "") +
          '<p class="ks-mini__meta">' + escapeHtml(strings.qty || "QTY") + ": " + item.quantity + "</p>" +
          "</div>" +
          '<div class="ks-mini__price' + (sale ? " is-sale" : "") + '"><span>' + money(item.final_line_price) + "</span>" +
          (sale ? "<s>" + money(item.original_line_price) + "</s>" : "") +
          "</div></div></article>"
        );
      })
      .join("");
  }

  function placeMini() {
    var panel = mini && mini.querySelector(".ks-mini__panel");
    var icon = document.querySelector("#cart-icon-bubble");
    if (!panel || !icon || window.innerWidth < 990) return;
    var rect = icon.getBoundingClientRect();
    var top = Math.round(rect.bottom + 12);
    panel.style.top = top + "px";
    panel.style.right = Math.max(16, Math.round(window.innerWidth - rect.right - 22)) + "px";
    panel.style.maxHeight = Math.max(280, window.innerHeight - top - 16) + "px";
    var panelRect = panel.getBoundingClientRect();
    var arrowRight = Math.round(panelRect.right - (rect.left + rect.width / 2));
    panel.style.setProperty("--ks-mini-arrow-right", Math.max(12, Math.min(panelRect.width - 12, arrowRight)) + "px");
  }

  var miniRequest = 0;
  var miniPending = false;

  function openMini() {
    if (!mini || miniPending || !mini.hidden) return;
    var requestId = ++miniRequest;
    miniPending = true;
    fetchCart().then(function (cart) {
      if (requestId !== miniRequest) return;
      if (!cart.item_count) return;
      renderMini(cart);
      mini.classList.add("is-hover-open");
      mini.hidden = false;
      placeMini();
    }).catch(function () {
    }).finally(function () {
      if (requestId === miniRequest) miniPending = false;
    });
  }

  function closeMini() {
    clearTimeout(hoverTimer);
    miniRequest++;
    miniPending = false;
    if (mini) mini.hidden = true;
  }

  function closeAtc() {
    if (atc) atc.hidden = true;
    document.body.style.overflow = "";
  }

  function productCard(product, inDrawer) {
    var image = (product.featured_image || (product.images && product.images[0]) || "");
    if (image && image.indexOf("//") === 0) image = "https:" + image;
    var price = product.price;
    var compare = product.compare_at_price;
    if (typeof price === "string") price = Math.round(parseFloat(price) * 100);
    if (typeof compare === "string") compare = Math.round(parseFloat(compare) * 100);
    var onSale = compare && compare > price;
    var off = onSale ? Math.round((1 - price / compare) * 100) : 0;
    var discount = onSale ? '<span class="ks-atc__card-off ks-bag__card-off">(' + off + '%)</span>' : "";
    return (
      '<article class="ks-atc__card ks-bag__card">' +
      '<button type="button" class="ks-bag__wish" data-ks-wish data-title="' + escapeHtml(product.title) + '" data-handle="' + escapeHtml(product.handle) + '" data-img="' + escapeHtml(image) + '" data-price="' + escapeHtml(String(price / 100)) + '" data-url="' + escapeHtml(product.url || "/products/" + product.handle) + '" aria-label="Save">♡</button>' +
      '<a href="' + escapeHtml(product.url || "/products/" + product.handle) + '">' +
      '<img src="' + escapeHtml(image) + '" alt="">' +
      '<span class="ks-atc__card-name ks-bag__card-name">' + escapeHtml(product.title) + "</span>" +
      "</a>" +
      '<p class="ks-atc__card-price ks-bag__card-price' + (onSale ? " is-sale" : "") + '">' + money(price) + (onSale ? "<s>" + money(compare) + "</s>" : "") + (inDrawer ? discount : "") + "</p>" +
      (inDrawer ? "" : discount) +
      '<button type="button" class="ks-atc__card-add ks-bag__card-add" data-ks-rec-add data-handle="' + escapeHtml(product.handle) + '">' +
      escapeHtml(strings.addToBag || "Add to Bag") +
      "</button></article>"
    );
  }

  function fetchRecommendations(productId, limit, intent) {
    return fetch(root() + "/recommendations/products.json?product_id=" + encodeURIComponent(productId) + "&limit=" + Math.min(limit, 10) + "&intent=" + intent)
      .then(function (res) {
        if (!res.ok) throw new Error("Unable to load recommendations");
        return res.json();
      })
      .then(function (data) { return data.products || []; })
      .catch(function () { return []; });
  }

  var drawerRecsRequest = 0;

  function loadRecs(productId, target, limit, cartItems) {
    if (!productId || !target) return Promise.resolve();
    var inDrawer = target.hasAttribute("data-ks-atc-grid");
    var requestId = inDrawer ? ++drawerRecsRequest : 0;
    var related = fetchRecommendations(productId, limit, "related");
    var recommendations = related;
    if (inDrawer) {
      recommendations = Promise.all([fetchRecommendations(productId, limit, "complementary"), related])
        .then(function (results) {
          var excluded = new Set([String(productId)]);
          (cartItems || []).forEach(function (item) { excluded.add(String(item.product_id)); });
          return results[0].concat(results[1], strings.bestSellers || []).filter(function (product) {
            var id = String(product.id);
            if (excluded.has(id) || product.available === false) return false;
            excluded.add(id);
            return true;
          }).slice(0, limit);
        });
    }
    return recommendations.then(function (products) {
        if (inDrawer && requestId !== drawerRecsRequest) return;
        if (!products.length) return;
        target.innerHTML = products.map(function (product) { return productCard(product, inDrawer); }).join("");
        var wrap = target.closest("[data-ks-recs], [data-ks-atc-recs]");
        if (wrap) wrap.hidden = false;
      })
      .catch(function () {});
  }

  function requestedQuantity(init) {
    var body = init && init.body;
    if (!body) return 1;
    try {
      if (typeof body === "string") {
        var parsed = JSON.parse(body);
        return Number(parsed.quantity) || 1;
      }
      if (typeof body.get === "function") return Number(body.get("quantity")) || 1;
    } catch (e) {}
    return 1;
  }

  function openAtc(added) {
    if (!atc) return;
    closeMini();
    var title = atc.querySelector("[data-ks-atc-title]");
    var view = atc.querySelector("[data-ks-atc-view]");
    var qty = added && added.addedQuantity ? added.addedQuantity : 1;
    if (title) title.textContent = qty + " " + (strings.added || "item(s) successfully added to bag.");
    atc.hidden = false;
    document.body.style.overflow = "hidden";
    var toast = document.getElementById("CartToastWrapper");
    if (toast) toast.classList.remove("show");
    fetchCart().then(function (cart) {
      if (view) view.textContent = (strings.viewBag || "View shopping bag") + " (" + cart.item_count + ")";
      updateBubble(cart.item_count);
      var productId = (added && added.product_id) || (cart.items[0] && cart.items[0].product_id);
      loadRecs(productId, atc.querySelector("[data-ks-atc-grid]"), 12, cart.items);
    }).catch(function () {});
  }

  window.ksOpenAddedToCart = openAtc;

  function changeLine(line, quantity) {
    return fetch(root() + "/cart/change.js", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ line: line, quantity: quantity })
    }).then(function () {
      window.location.reload();
    });
  }

  function saveForLater(button) {
    var item = {
      productTitle: button.getAttribute("data-title"),
      productTitleEn: button.getAttribute("data-title"),
      productHandle: button.getAttribute("data-handle"),
      productImg: button.getAttribute("data-img"),
      productPrice: button.getAttribute("data-price"),
      productUrl: button.getAttribute("data-url"),
      addedAt: Date.now()
    };
    var list = [];
    try { list = JSON.parse(localStorage.getItem("wishlist") || "[]"); } catch (e) { list = []; }
    var exists = list.some(function (entry) { return entry && entry.productHandle === item.productHandle; });
    if (!exists) {
      list.unshift(item);
      localStorage.setItem("wishlist", JSON.stringify(list));
    }
    var line = button.closest("[data-line]");
    if (line) changeLine(Number(line.getAttribute("data-line")), 0);
  }

  document.addEventListener("click", function (event) {
    var cartLink = event.target.closest("#cart-icon-bubble, a.header__icon--cart");
    if (cartLink) {
      closeMini();
      return;
    }
    if (event.target.closest("[data-ks-mini-close]") || (mini && !mini.hidden && !event.target.closest(".ks-mini__panel") && !event.target.closest("#cart-icon-bubble"))) {
      closeMini();
    }
    if (event.target.closest("[data-ks-atc-close]")) closeAtc();

    var remove = event.target.closest("[data-ks-remove]");
    if (remove) changeLine(Number(remove.getAttribute("data-line")), 0);

    var wish = event.target.closest("[data-ks-wish]");
    if (wish) {
      saveForLater(wish);
      wish.textContent = "♥";
      return;
    }

    var save = event.target.closest("[data-ks-save]");
    if (save) saveForLater(save);

    var giftToggle = event.target.closest("[data-ks-gift-toggle]");
    if (giftToggle) {
      var form = document.querySelector("[data-ks-gift-form]");
      if (form) form.hidden = !form.hidden;
    }

    var giftSave = event.target.closest("[data-ks-gift-save]");
    if (giftSave) {
      var note = document.querySelector("[data-ks-gift-note]");
      fetch(root() + "/cart/update.js", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ note: note ? note.value : "" })
      }).then(function () { window.location.reload(); });
    }

    var recAdd = event.target.closest("[data-ks-rec-add]");
    if (recAdd) {
      recAdd.disabled = true;
      fetch(root() + "/products/" + recAdd.getAttribute("data-handle") + ".js")
        .then(function (res) { return res.json(); })
        .then(function (product) {
          var variant = (product.variants || []).find(function (entry) { return entry.available; }) || product.variants[0];
          return fetch(root() + "/cart/add.js", {
            method: "POST",
            headers: { "Content-Type": "application/json", Accept: "application/json", "X-KS-Cart": "1" },
            body: JSON.stringify({ id: variant.id, quantity: 1 })
          }).then(function (res) { return res.json(); });
        })
        .then(function (added) {
          recAdd.disabled = false;
          if (document.querySelector("[data-ks-bag]")) window.location.reload();
          else openAtc(added);
        })
        .catch(function () { recAdd.disabled = false; });
    }
  });

  document.addEventListener("change", function (event) {
    var qty = event.target.closest("[data-ks-qty]");
    if (qty) changeLine(Number(qty.getAttribute("data-line")), Number(qty.value));
  });

  document.addEventListener("submit", function (event) {
    var promo = event.target.closest("[data-ks-promo]");
    if (!promo) return;
    event.preventDefault();
    var input = promo.querySelector("input");
    var code = input && input.value.trim();
    if (!code) return;
    window.location.href = "/discount/" + encodeURIComponent(code) + "?redirect=" + encodeURIComponent(strings.cartUrl || "/cart");
  });

  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape") {
      closeMini();
      closeAtc();
    }
  });

  var nativeFetch = window.fetch;
  window.fetch = function (input, init) {
    var url = typeof input === "string" ? input : input && input.url;
    var request = nativeFetch.apply(this, arguments);
    if (url && /\/cart\/add(\.js)?(\?|$)/.test(url) && !(init && init.headers && init.headers["X-KS-Cart"])) {
      var addedQuantity = requestedQuantity(init);
      request.then(function (response) {
        return response.clone().json();
      }).then(function (data) {
        if (data && !data.status && (data.id || data.items) && !document.querySelector("[data-ks-bag]")) {
          data.addedQuantity = addedQuantity;
          openAtc(data);
        }
      }).catch(function () {});
    }
    return request;
  };

  var hoverTimer = null;
  var canHover = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  function cartIcon(node) {
    return node && node.closest && node.closest("#cart-icon-bubble, a.header__icon--cart");
  }
  if (canHover) {
    document.addEventListener("mouseover", function (event) {
      if (!cartIcon(event.target) && !(mini && event.target.closest && event.target.closest(".ks-mini__panel"))) return;
      clearTimeout(hoverTimer);
      if (mini && mini.hidden && (!atc || atc.hidden) && !cartIcon(event.relatedTarget)) openMini();
    });
    document.addEventListener("mouseout", function (event) {
      var next = event.relatedTarget;
      if (cartIcon(event.target) || (mini && event.target.closest && event.target.closest(".ks-mini__panel"))) {
        if (cartIcon(next) || (next && next.closest && next.closest(".ks-mini__panel"))) return;
        clearTimeout(hoverTimer);
        hoverTimer = setTimeout(closeMini, 250);
      }
    });
  }

  var bag = document.querySelector("[data-ks-bag]");
  if (bag && bag.getAttribute("data-product-id")) {
    var recommendations = bag.querySelector("[data-ks-recs]");
    if (recommendations) {
      var desktopParent = recommendations.parentElement;
      var mobileParent = bag.querySelector(".ks-bag__layout");
      var mobileBag = window.matchMedia("(max-width: 989px)");
      function placeBagRecommendations() {
        var parent = mobileBag.matches ? mobileParent : desktopParent;
        if (parent && recommendations.parentElement !== parent) parent.appendChild(recommendations);
      }
      placeBagRecommendations();
      mobileBag.addEventListener("change", placeBagRecommendations);
    }
    loadRecs(bag.getAttribute("data-product-id"), bag.querySelector("[data-ks-recs-track]"), 8);
  }
})();
