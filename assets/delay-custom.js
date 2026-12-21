class StickyHeader extends HTMLElement {
    constructor() {
        super();
    }
    connectedCallback() {
        this.header = document.querySelector(".section-header");
        this.headerIsAlwaysSticky = this.getAttribute("data-sticky-type") === "always" || this.getAttribute("data-sticky-type") === "reduce-logo-size";
        this.headerBounds = {};
        this.mobileAlwaysStickyMq = window.matchMedia("(max-width: 989px)");

        this.setHeaderHeight();

        this.mobileAlwaysStickyMq.addEventListener("change", this.setHeaderHeight.bind(this));
        window.matchMedia("(max-width: 990px)").addEventListener("change", this.setHeaderHeight.bind(this));

        if (this.headerIsAlwaysSticky || this.isMobileAlwaysSticky()) {
            this.header.classList.add("shopify-section-header-sticky");
        }

        this.currentScrollTop = 0;
        this.preventReveal = false;
        this.predictiveSearch = this.querySelector("predictive-search");

        this.onScrollHandler = this.onScroll.bind(this);
        this.hideHeaderOnScrollUp = () => (this.preventReveal = true);

        this.addEventListener("preventHeaderReveal", this.hideHeaderOnScrollUp);
        window.addEventListener("scroll", this.onScrollHandler, false);

        this.createObserver();
    }

    isMobileAlwaysSticky() {
        return this.mobileAlwaysStickyMq ? this.mobileAlwaysStickyMq.matches : window.matchMedia("(max-width: 989px)").matches;
    }

    setHeaderHeight() {
        document.documentElement.style.setProperty("--header-height", `${this.header.offsetHeight}px`);
        const group = document.querySelector(".shopify-section-group-header-group");
        const offset = group ? group.offsetHeight : this.header.offsetHeight;
        document.documentElement.style.setProperty("--ks-header-offset", `${offset}px`);
        if (this.isMobileAlwaysSticky() && this.header) {
            this.header.classList.add("shopify-section-header-sticky");
            this.header.classList.remove("shopify-section-header-hidden");
        }
    }

    disconnectedCallback() {
        this.removeEventListener("preventHeaderReveal", this.hideHeaderOnScrollUp);
        window.removeEventListener("scroll", this.onScrollHandler);
    }

    createObserver() {
        let observer = new IntersectionObserver((entries, observer) => {
            this.headerBounds = entries[0].intersectionRect;
            observer.disconnect();
        });

        observer.observe(this.header);
    }

    isSearchPanelOpen() {
        if (document.documentElement.classList.contains("ks-search-open")) return true;
        const search = this.predictiveSearch || this.querySelector("predictive-search");
        if (!search) return false;
        return search.isOpen || search.hasAttribute("beforeopen") || search.hasAttribute("open");
    }

    onScroll() {
        const scrollTop = window.pageYOffset || document.documentElement.scrollTop;

        // Keep header + desktop search panel visible while the panel is open.
        // Scrolling must not hide the header or close the search bar.
        if (this.isSearchPanelOpen()) {
            this.header.classList.add("scrolled-past-header", "shopify-section-header-sticky");
            this.header.classList.remove("shopify-section-header-hidden");
            this.currentScrollTop = scrollTop;
            return;
        }

        if (scrollTop > this.currentScrollTop && scrollTop > this.headerBounds.bottom) {
            this.header.classList.add("scrolled-past-header");
            if (this.preventHide) return;
            requestAnimationFrame(this.hide.bind(this));
        } else if (scrollTop < this.currentScrollTop && scrollTop > this.headerBounds.bottom) {
            this.header.classList.add("scrolled-past-header");
            if (!this.preventReveal) {
                requestAnimationFrame(this.reveal.bind(this));
            } else {
                window.clearTimeout(this.isScrolling);

                this.isScrolling = setTimeout(() => {
                    this.preventReveal = false;
                }, 66);

                requestAnimationFrame(this.hide.bind(this));
            }
        } else if (scrollTop <= this.headerBounds.top) {
            this.header.classList.remove("scrolled-past-header");
            requestAnimationFrame(this.reset.bind(this));
        }

        this.currentScrollTop = scrollTop;
    }

    hide() {
        if (this.headerIsAlwaysSticky || this.isMobileAlwaysSticky()) return;
        if (this.isSearchPanelOpen()) return;
        this.header.classList.add("shopify-section-header-hidden", "shopify-section-header-sticky");
        this.closeMenuDisclosure();
        this.closeSearchModal();
    }

    reveal() {
        if (this.headerIsAlwaysSticky || this.isMobileAlwaysSticky()) return;
        this.header.classList.add("shopify-section-header-sticky", "animate");
        this.header.classList.remove("shopify-section-header-hidden");
    }

    reset() {
        if (this.headerIsAlwaysSticky || this.isMobileAlwaysSticky()) return;
        this.header.classList.remove("shopify-section-header-hidden", "shopify-section-header-sticky", "animate");
    }

    closeMenuDisclosure() {
        this.disclosures = this.disclosures || this.header.querySelectorAll("header-menu");
        this.disclosures.forEach((disclosure) => disclosure.close());
    }

    closeSearchModal() {
  this.searchModal = this.searchModal || this.header.querySelector("details-modal");

  if (this.searchModal && typeof this.searchModal.close === "function") {
    this.searchModal.close(false);
  }
}

}

customElements.define("sticky-header", StickyHeader);

// Hover Mega menu opening function
function closeHeaderSearch() {
    document.querySelectorAll("predictive-search").forEach((search) => {
        if (typeof search.hidePanel === "function") {
            search.hidePanel(true);
            return;
        }
        search.removeAttribute("beforeopen");
        const input = search.querySelector('input[type="search"]');
        if (input) input.blur();
        if (typeof search.close === "function") search.close(true);
    });
    document.querySelectorAll("[data-before-open]").forEach((panel) => panel.setAttribute("hidden", ""));
    document.documentElement.classList.remove("ks-search-open");
    document.body.classList.remove("ks-search-open");
}

function bindMegaMenuHover(item) {
    let timeout;

    item.addEventListener("mouseenter", () => {
        clearTimeout(timeout);
        closeHeaderSearch();
        const wasOpen = item.hasAttribute("open");
        item.setAttribute("open", true);
        if (!wasOpen) {
            item.querySelectorAll(".mega-menu__image").forEach((img) => img.classList.remove("active"));
            item.querySelectorAll("[data-mega-sale]").forEach((img) => img.classList.add("active"));
        }
    });

    item.addEventListener("mouseleave", () => {
        timeout = setTimeout(() => {
            item.removeAttribute("open");
        }, 280);
    });
}

document.querySelectorAll(".header__inline-menu").forEach((nav) => {
  nav.addEventListener("mouseenter", closeHeaderSearch);
});

document.querySelectorAll("details.mega-menu").forEach((menu) => {
  bindMegaMenuHover(menu);

  const tabs = menu.querySelectorAll(".mega-menu__tab");
  const panels = menu.querySelectorAll(".mega-menu__tab-panel");
  const allImages = menu.querySelectorAll(".mega-menu__image");

  const stage = menu.querySelector("[data-mega-stage]");
  const productSlot = stage && stage.querySelector("[data-mega-product]");

  const showSaleBanner = () => {
    allImages.forEach((img) => img.classList.remove("active"));
    if (productSlot) {
      productSlot.classList.remove("active");
      productSlot.innerHTML = "";
    }
    menu.querySelectorAll("[data-mega-sale]").forEach((img) => img.classList.add("active"));
  };

  const showFromPreview = (el) => {
    const src = el && el.getAttribute("data-preview-src");
    if (!src || !productSlot) return false;
    const href = el.getAttribute("data-preview-href");
    const alt = el.getAttribute("data-preview-alt") || "";
    const img = document.createElement("img");
    img.src = src;
    img.alt = alt;
    productSlot.innerHTML = "";
    const wrap = document.createElement(href ? "a" : "div");
    if (href) wrap.href = href;
    wrap.appendChild(img);
    productSlot.appendChild(wrap);
    allImages.forEach((image) => image.classList.remove("active"));
    productSlot.classList.add("active");
    return true;
  };

  const showProduct = (source) => {
    const picture = source && source.querySelector("img, video");
    if (!picture || !productSlot) {
      showSaleBanner();
      return;
    }
    const link = source.querySelector("a");
    productSlot.innerHTML = "";
    const wrap = document.createElement(link ? "a" : "div");
    if (link) wrap.href = link.href;
    wrap.appendChild(picture.cloneNode(true));
    productSlot.appendChild(wrap);
    allImages.forEach((img) => img.classList.remove("active"));
    productSlot.classList.add("active");
  };

  // Sale banner is the default image when the menu opens.
  const activateFirstTab = () => {
    const firstTab = tabs[0];
    if (!firstTab) return;
    const firstPanel = menu.querySelector(`.mega-menu__tab-panel[data-tab-id="${firstTab.getAttribute("data-tab")}"]`);

    tabs.forEach((tab) => tab.classList.remove("active"));
    panels.forEach((panel) => panel.classList.remove("active"));
    firstTab.classList.add("active");
    if (firstPanel) firstPanel.classList.add("active");
    showSaleBanner();
  };

  // Call the function to set the first tab active by default
  activateFirstTab();

  // Child tabs logic (hover/focus/click)
  tabs.forEach((tab) => {
    const targetPanelId = tab.getAttribute("data-tab");
    const targetPanel = menu.querySelector(`.mega-menu__tab-panel[data-tab-id="${targetPanelId}"]`);

    const activateTab = () => {
      tabs.forEach((t) => t.classList.remove("active"));
      panels.forEach((p) => p.classList.remove("active"));
      tab.classList.add("active");
      if (targetPanel) targetPanel.classList.add("active");

      if (showFromPreview(tab)) return;
      const imageId = `image-${targetPanelId.replace("coach", "child-")}`;
      showProduct(menu.querySelector(`#${CSS.escape(imageId)}`));
    };

    tab.addEventListener("mouseenter", activateTab);
    tab.addEventListener("focus", activateTab);

    tab.addEventListener("click", () => {
      const url = tab.getAttribute("data-url");
      if (url) window.location.href = url;
    });
  });

  // Grandchild (nested) items logic
  const childItems = menu.querySelectorAll(".mega-menu__nested-item");
  childItems.forEach((item) => {
    const imageId = `image-${item.dataset.image}`;
    const targetImage = menu.querySelector(`#${imageId}`);

    const activateImage = () => {
      if (showFromPreview(item)) return;
      showProduct(targetImage);
    };

    item.addEventListener("mouseenter", activateImage);
    item.addEventListener("focus", activateImage);

    item.addEventListener("click", () => {
      const url = item.dataset.url;
      if (url) window.location.href = url;
    });
  });
});


// Toast function
let toastTimeout;

function isArabicLocale() {
  var lang = (document.documentElement.lang || "").toLowerCase();
  var path = location.pathname || "";
  var block = document.querySelector(".js-wishlistBlock");
  var fromBlock = block && block.getAttribute("data-wishlist-locale") === "ar";
  return fromBlock || lang.indexOf("ar") === 0 || document.documentElement.dir === "rtl" || /^\/ar(\/|$)/.test(path);
}

function getWishlistPageUrl() {
  var path = location.pathname || "";
  if (isArabicLocale() || /^\/ar(\/|$)/.test(path)) return "/pages/wishlist-2";
  if (/^\/en(\/|$)/.test(path) || (document.documentElement.lang || "").toLowerCase().indexOf("en") === 0) {
    return "/en/pages/wishlist-2";
  }
  return "/pages/wishlist-2";
}

function openWishlistDrawer() {
  var drawer = document.querySelector("[data-wishlist-drawer]");
  if (!drawer) {
    location.hash = "wishlist";
    return;
  }
  drawer.hidden = false;
  document.body.classList.add("wishlist-drawer-open");
  displayWishlist();
}

function closeWishlistDrawer() {
  var drawer = document.querySelector("[data-wishlist-drawer]");
  if (!drawer) return;
  drawer.hidden = true;
  document.body.classList.remove("wishlist-drawer-open");
  if (location.hash === "#wishlist") {
    history.replaceState(null, "", location.pathname + location.search);
  }
}

function getProductHandleFromUrl(url) {
  var m = String(url || "").match(/\/products\/([^\/?#]+)/);
  return m ? decodeURIComponent(m[1]) : "";
}

function localizeProductUrl(url) {
  var handle = getProductHandleFromUrl(url);
  if (!handle) return url || "#";
  var qs = "";
  var qIdx = String(url).indexOf("?");
  if (qIdx !== -1) qs = String(url).slice(qIdx);
  return (isArabicLocale() ? "/ar" : "") + "/products/" + handle + qs;
}

function getWishlist() {
  var list = [];
  try {
    list = JSON.parse(localStorage.getItem("wishlist")) || [];
  } catch (e) {
    list = [];
  }
  // Migrate older entries (title-only) to handle-based records
  var changed = false;
  list = list.map(function (item) {
    if (!item) return item;
    if (!item.productHandle) {
      item.productHandle = getProductHandleFromUrl(item.productUrl);
      changed = true;
    }
    if (!item.productTitleEn && !item.productTitleAr && item.productTitle) {
      item.productTitleEn = item.productTitle;
      changed = true;
    }
    var cleaned = cleanWishlistTitle(item.productTitle);
    if (cleaned && cleaned !== item.productTitle) {
      item.productTitle = cleaned;
      changed = true;
    }
    if (item.productTitleEn) {
      var cleanedEn = cleanWishlistTitle(item.productTitleEn);
      if (cleanedEn !== item.productTitleEn) {
        item.productTitleEn = cleanedEn;
        changed = true;
      }
    }
    if (item.productTitleAr) {
      var cleanedAr = cleanWishlistTitle(item.productTitleAr);
      if (cleanedAr !== item.productTitleAr) {
        item.productTitleAr = cleanedAr;
        changed = true;
      }
    }
    return item;
  });
  if (changed) localStorage.setItem("wishlist", JSON.stringify(list));
  return list;
}

function saveWishlist(list) {
  localStorage.setItem("wishlist", JSON.stringify(list || []));
}

function cleanWishlistTitle(title) {
  var text = String(title || "").replace(/\s+/g, " ").trim();
  if (!text) return "";
  var words = text.split(" ");
  if (words.length > 1 && words.length % 2 === 0) {
    var mid = words.length / 2;
    var left = words.slice(0, mid).join(" ");
    var right = words.slice(mid).join(" ");
    if (left && left === right) return left;
  }
  return text;
}

function resolveWishlistTitle(item) {
  if (!item) return "";
  if (isArabicLocale()) {
    return cleanWishlistTitle(item.productTitleAr || item.productTitle || item.productTitleEn || "");
  }
  return cleanWishlistTitle(item.productTitleEn || item.productTitle || item.productTitleAr || "");
}

function readVisibleTitle(btn) {
  var dataTitle = cleanWishlistTitle(btn.getAttribute("data-title") || "");
  var card = btn.closest(".card, .grid__item, .c-product, product-info, .product, li");
  if (card) {
    var el = card.querySelector(
      ".card__heading a, .card__heading, .c-product__title a, .c-product__title, .product__title h1, .product__title h2, .product__title, h1.product__title, h1"
    );
    if (el) {
      var text = cleanWishlistTitle(el.textContent || "");
      if (text) return text;
    }
  }
  return dataTitle;
}

function showToast(t, e, i) {
    e = e || "added";
    i = i || getWishlistPageUrl();
    var addedMsg = isArabicLocale()
      ? 'تمت إضافة <strong>' + t + '</strong> إلى <a href="' + i + '" class="wishlist-link">قائمة الأمنيات</a>.'
      : 'The <strong>' + t + '</strong> has been added to <a href="' + i + '" class="wishlist-link">your Wishlist</a>.';
    var removedMsg = isArabicLocale()
      ? 'تمت إزالة "' + t + '" من قائمة الأمنيات.'
      : 'The "' + t + '" has been removed from your Wishlist.';
    let l = document.getElementById("wishlist-toast"),
        s = l && l.querySelector(".toast-message");
    l &&
        s &&
        ("added" === e ? (s.innerHTML = addedMsg) : (s.textContent = removedMsg),
        (l.style.display = "flex"),
        l.classList.remove("animate"),
        l.offsetWidth,
        l.classList.add("animate"),
        toastTimeout && clearTimeout(toastTimeout),
        (toastTimeout = setTimeout(() => {
            hideToast();
        }, 3e3)));
}
function hideToast() {
    let t = document.getElementById("wishlist-toast");
    t && ((t.style.display = "none"), t.classList.remove("animate"));
}
function renderKsPdpSaveButton(button, saved) {
  if (!button) return;
  button.setAttribute("aria-pressed", saved ? "true" : "false");
  button.classList.toggle("is-saved", !!saved);
  button.setAttribute("aria-label", saved ? "Saved" : "Save");
  button.innerHTML = saved
    ? '<svg class="heart-filled" width="16" height="16" viewBox="0 0 12 12" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false"><path d="M10.854 1.457a2.923 2.923 0 00-4.135 0l-.564.563-.563-.563a2.924 2.924 0 00-4.136 4.135l.564.564 4.135 4.135 4.136-4.135.563-.564a2.922 2.922 0 000-4.135z" fill="#d50032" stroke="#d50032" stroke-width="0.4" stroke-linejoin="round"/></svg><span>Saved</span>'
    : '<svg class="heart-outline" width="16" height="16" viewBox="0 0 12 12" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false"><path d="M10.854 1.457a2.923 2.923 0 00-4.135 0l-.564.563-.563-.563a2.924 2.924 0 00-4.136 4.135l.564.564 4.135 4.135 4.136-4.135.563-.564a2.922 2.922 0 000-4.135z" fill="none" stroke="currentColor" stroke-width="0.9" stroke-linejoin="round"/></svg><span>Save</span>';
}

function toggleWishlist(t) {
  var title = readVisibleTitle(t) || t.getAttribute("data-title") || "";
  var handle = t.getAttribute("data-handle") || getProductHandleFromUrl(t.getAttribute("data-url"));
  var item = {
    productTitle: title,
    productHandle: handle,
    productImg: t.getAttribute("data-img"),
    productPrice: t.getAttribute("data-price"),
    productUrl: t.getAttribute("data-url"),
    addedAt: Date.now()
  };
  if (isArabicLocale()) item.productTitleAr = title;
  else item.productTitleEn = title;

  let wishlist = getWishlist();
  let alreadyExists = wishlist.some(function (entry) {
    if (handle && entry.productHandle) return entry.productHandle === handle;
    return entry.productTitle === item.productTitle;
  });
  var isPdpSave = t.classList && t.classList.contains("ks-pdp-save");

  if (alreadyExists) {
    wishlist = wishlist.filter(function (entry) {
      if (handle && entry.productHandle) return entry.productHandle !== handle;
      return entry.productTitle !== item.productTitle;
    });
    saveWishlist(wishlist);
    showToast(title, "removed");

    if (isPdpSave) {
      renderKsPdpSaveButton(t, false);
    } else {
      t.innerHTML = `
      <svg class="heart-outline" width="25px" height="25px" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
        <rect x="0" fill="none" width="24" height="24"/>
        <g>
          <path d="M16.5 4.5c2.206 0 4 1.794 4 4 0 4.67-5.543 8.94-8.5 11.023C9.043 17.44 3.5 13.17 3.5 8.5c0-2.206 1.794-4 4-4 1.298 0 2.522.638 3.273 1.706L12 7.953l1.227-1.746c.75-1.07 1.975-1.707 3.273-1.707m0-1.5c-1.862 0-3.505.928-4.5 2.344C11.005 3.928 9.362 3 7.5 3 4.462 3 2 5.462 2 8.5c0 5.72 6.5 10.438 10 12.85 3.5-2.412 10-7.13 10-12.85C22 5.462 19.538 3 16.5 3z"/>
        </g>
      </svg>
    `;
    }

    let productBlock = t.closest(".wishlist-product__list");
    if (productBlock) productBlock.remove();

  } else {
    wishlist.push(item);
    saveWishlist(wishlist);
    showToast(title, "added", getWishlistPageUrl());

    if (isPdpSave) {
      renderKsPdpSaveButton(t, true);
    } else {
      t.innerHTML = `
      <svg class="heart-filled" width="25px" height="25px" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M19.3 5.71002C18.841 5.24601 18.2943 4.87797 17.6917 4.62731C17.0891 4.37666 16.4426 4.2484 15.79 4.25002C15.1373 4.2484 14.4909 4.37666 13.8883 4.62731C13.2857 4.87797 12.739 5.24601 12.28 5.71002L12 6.00002L11.72 5.72001C10.7917 4.79182 9.53273 4.27037 8.22 4.27037C6.90726 4.27037 5.64829 4.79182 4.72 5.72001C3.80386 6.65466 3.29071 7.91125 3.29071 9.22002C3.29071 10.5288 3.80386 11.7854 4.72 12.72L11.49 19.51C11.6306 19.6505 11.8212 19.7294 12.02 19.7294C12.2187 19.7294 12.4094 19.6505 12.55 19.51L19.32 12.72C20.2365 11.7823 20.7479 10.5221 20.7442 9.21092C20.7405 7.89973 20.2218 6.64248 19.3 5.71002Z" fill="#d50032"/>
      </svg>
    `;
    }
  }

  displayWishlist();
}

function removeFromWishlist(t) {
    let e = getWishlist();
    e = e.filter(function (entry) {
      return entry.productTitle !== t && entry.productHandle !== t;
    });
    saveWishlist(e);
    displayWishlist();
}
function escapeWishlistHtml(value) {
  return String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function wishlistPriceNumber(item) {
  var raw = String((item && item.productPrice) || "").replace(/,/g, "");
  var match = raw.match(/(\d+(?:\.\d+)?)/);
  return match ? parseFloat(match[1]) : 0;
}

function formatWishlistPrice(item) {
  var raw = String((item && item.productPrice) || "").trim();
  if (!raw) return "";
  if (/[^\d.,\s]/.test(raw)) return raw;
  var page = document.querySelector("[data-wishlist-page]");
  var currency = (page && page.getAttribute("data-currency")) || (window.Shopify && Shopify.currency && Shopify.currency.active) || "";
  var amount = raw.replace(/\.00$/, "");
  if (!/,/.test(amount) && /^\d{4,}/.test(amount)) {
    amount = amount.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  }
  if (!currency) return amount;
  if (currency === "SAR") return amount + " SR";
  return currency + " " + amount;
}

function sortedWishlist(list) {
  var page = document.querySelector("[data-wishlist-page]");
  var sort = page && page.querySelector("[data-wl-sort]");
  var mode = sort ? sort.value : "recent";
  var decorated = list.map(function (item, index) {
    return { item: item, index: index, added: Number(item.addedAt) || index };
  });
  decorated.sort(function (a, b) {
    if (mode === "price-desc") return wishlistPriceNumber(b.item) - wishlistPriceNumber(a.item);
    if (mode === "price-asc") return wishlistPriceNumber(a.item) - wishlistPriceNumber(b.item);
    return b.added - a.added;
  });
  return decorated.map(function (entry) { return entry.item; });
}

function renderDrawerWishlistItem(item) {
  var title = resolveWishlistTitle(item);
  var url = localizeProductUrl(item.productUrl);
  var handle = item.productHandle || getProductHandleFromUrl(item.productUrl);
  var safeTitle = escapeWishlistHtml(title);
  return `
<div class="wishlist-product__list">
  <div class="c-product">
    <a href="${url}">
      <img src="${escapeWishlistHtml(item.productImg)}" alt="${safeTitle}">
    </a>
    <h3 class="c-product__title card__heading h5">
      <a class="full-unstyled-link" href="${url}">${safeTitle}</a>
    </h3>
    <button
      class="wishlist_button"
      data-title="${safeTitle}"
      data-handle="${escapeWishlistHtml(handle)}"
      data-img="${escapeWishlistHtml(item.productImg)}"
      data-price="${escapeWishlistHtml(item.productPrice || "")}"
      data-url="${escapeWishlistHtml(item.productUrl)}"
      onclick="toggleWishlist(this)"
      aria-label="Remove from Wishlist"
    >
      <svg class="heart-filled" width="25px" height="25px" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M19.3 5.71002C18.841 5.24601 18.2943 4.87797 17.6917 4.62731C17.0891 4.37666 16.4426 4.2484 15.79 4.25002C15.1373 4.2484 14.4909 4.37666 13.8883 4.62731C13.2857 4.87797 12.739 5.24601 12.28 5.71002L12 6.00002L11.72 5.72001C10.7917 4.79182 9.53273 4.27037 8.22 4.27037C6.90726 4.27037 5.64829 4.79182 4.72 5.72001C3.80386 6.65466 3.29071 7.91125 3.29071 9.22002C3.29071 10.5288 3.80386 11.7854 4.72 12.72L11.49 19.51C11.6306 19.6505 11.8212 19.7294 12.02 19.7294C12.2187 19.7294 12.4094 19.6505 12.55 19.51L19.32 12.72C20.2365 11.7823 20.7479 10.5221 20.7442 9.21092C20.7405 7.89973 20.2218 6.64248 19.3 5.71002Z" fill="#d50032"/>
      </svg>
    </button>
  </div>
</div>`;
}

function renderPageWishlistItem(item) {
  var title = resolveWishlistTitle(item);
  var url = localizeProductUrl(item.productUrl);
  var handle = item.productHandle || getProductHandleFromUrl(item.productUrl);
  var safeTitle = escapeWishlistHtml(title);
  var price = escapeWishlistHtml(formatWishlistPrice(item));
  var addLabel = isArabicLocale() ? "أضف إلى الحقيبة" : "Add to Bag";
  return `
<div class="wishlist-product__list ks-wl-card">
  <div class="ks-wl-card__media">
    <a href="${url}">
      <img src="${escapeWishlistHtml(item.productImg)}" alt="${safeTitle}">
    </a>
    <button
      type="button"
      class="wishlist_button ks-wl-card__heart"
      data-title="${safeTitle}"
      data-handle="${escapeWishlistHtml(handle)}"
      data-img="${escapeWishlistHtml(item.productImg)}"
      data-price="${escapeWishlistHtml(item.productPrice || "")}"
      data-url="${escapeWishlistHtml(item.productUrl)}"
      onclick="toggleWishlist(this)"
      aria-label="Remove from Wishlist"
    >
      <svg class="heart-filled" width="17" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <path d="M19.3 5.71002C18.841 5.24601 18.2943 4.87797 17.6917 4.62731C17.0891 4.37666 16.4426 4.2484 15.79 4.25002C15.1373 4.2484 14.4909 4.37666 13.8883 4.62731C13.2857 4.87797 12.739 5.24601 12.28 5.71002L12 6.00002L11.72 5.72001C10.7917 4.79182 9.53273 4.27037 8.22 4.27037C6.90726 4.27037 5.64829 4.79182 4.72 5.72001C3.80386 6.65466 3.29071 7.91125 3.29071 9.22002C3.29071 10.5288 3.80386 11.7854 4.72 12.72L11.49 19.51C11.6306 19.6505 11.8212 19.7294 12.02 19.7294C12.2187 19.7294 12.4094 19.6505 12.55 19.51L19.32 12.72C20.2365 11.7823 20.7479 10.5221 20.7442 9.21092C20.7405 7.89973 20.2218 6.64248 19.3 5.71002Z" fill="#d50032"/>
      </svg>
    </button>
  </div>
  <div class="ks-wl-card__body">
    <h3 class="ks-wl-card__title"><a href="${url}">${safeTitle}</a></h3>
    <p class="ks-wl-card__price">${price}</p>
  </div>
  <button type="button" class="ks-wl-card__add" data-wl-add data-handle="${escapeWishlistHtml(handle)}" data-url="${escapeWishlistHtml(url)}">${addLabel}</button>
</div>`;
}

function syncWishlistPageChrome(count) {
  var page = document.querySelector(".ks-wishlist");
  if (!page) return;
  var countEl = page.querySelector("[data-wl-count]");
  var tools = page.querySelector("[data-wl-tools]");
  var empty = page.querySelector("[data-wl-empty]");
  var grid = page.querySelector(".js-wishlistBlock");
  if (countEl) {
    countEl.hidden = count < 1;
    countEl.textContent = count > 0 ? "(" + count + ")" : "";
  }
  if (tools) tools.hidden = count < 1;
  if (empty) empty.hidden = count > 0;
  if (grid) grid.hidden = count < 1;
}

function displayWishlist() {
    let t = getWishlist();
    let blocks = document.querySelectorAll(".js-wishlistBlock");
    if (!blocks.length) return;
    var emptyHtml = isArabicLocale()
      ? '<p class="empty-wishlist-message">قائمة الأمنيات فارغة.</p>'
      : '<p class="empty-wishlist-message">Your wishlist is empty.</p>';
    var drawerHtml = emptyHtml;
    var pageHtml = "";
    if (t.length) {
      drawerHtml = t.map(renderDrawerWishlistItem).join("");
      pageHtml = sortedWishlist(t).map(renderPageWishlistItem).join("");
    }
    blocks.forEach(function (block) {
      var isPage = block.hasAttribute("data-wishlist-page") || !!block.closest("[data-wishlist-page]");
      block.innerHTML = isPage ? pageHtml : drawerHtml;
    });
    syncWishlistPageChrome(t.length);
}

function wishlistRoot() {
  return (window.Shopify && Shopify.routes && Shopify.routes.root) || "/";
}

function addWishlistItemToBag(button) {
  var handle = button.getAttribute("data-handle");
  var productUrl = button.getAttribute("data-url") || "";
  if (!handle) {
    if (productUrl) window.location.href = productUrl;
    return;
  }
  var original = button.textContent;
  button.disabled = true;
  var root = wishlistRoot();
  fetch(root + "products/" + encodeURIComponent(handle) + ".js", { credentials: "same-origin" })
    .then(function (res) { return res.json(); })
    .then(function (product) {
      var variant = (product.variants || []).find(function (entry) { return entry.available; }) || (product.variants || [])[0];
      if (!variant) throw new Error("No variant");
      var cart = document.querySelector("cart-notification") || document.querySelector("cart-drawer");
      var payload = { items: [{ id: variant.id, quantity: 1 }] };
      if (cart && typeof cart.getSectionsToRender === "function") {
        payload.sections = cart.getSectionsToRender().map(function (section) { return section.id; });
        payload.sections_url = window.location.pathname;
      }
      return fetch(root + "cart/add.js", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(payload)
      }).then(function (res) { return res.json(); });
    })
    .then(function (response) {
      if (response.status) throw new Error(response.description || "Unable to add");
      var cart = document.querySelector("cart-notification") || document.querySelector("cart-drawer");
      if (cart && typeof cart.renderContents === "function" && response.sections && response.key) {
        try { cart.renderContents(response); } catch (e) {}
      }
      button.textContent = isArabicLocale() ? "تمت الإضافة" : "Added";
      setTimeout(function () {
        button.textContent = original;
        button.disabled = false;
      }, 1600);
    })
    .catch(function () {
      button.disabled = false;
      if (productUrl) window.location.href = productUrl;
    });
}

function bindWishlistPage() {
  if (window.__wishlistPageBound) return;
  window.__wishlistPageBound = true;
  document.addEventListener("change", function (event) {
    if (event.target && event.target.matches("[data-wl-sort]")) displayWishlist();
  });
  document.addEventListener("click", function (event) {
    var addBtn = event.target.closest("[data-wl-add]");
    if (addBtn) {
      event.preventDefault();
      addWishlistItemToBag(addBtn);
      return;
    }
    var shareBtn = event.target.closest("[data-wl-share]");
    if (!shareBtn) return;
    event.preventDefault();
    var shareData = { title: document.title, url: window.location.href };
    if (navigator.share) {
      navigator.share(shareData).catch(function () {});
      return;
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(window.location.href).then(function () {
        shareBtn.querySelector("span").textContent = isArabicLocale() ? "تم النسخ" : "Copied";
        setTimeout(function () {
          shareBtn.querySelector("span").textContent = isArabicLocale() ? "مشاركة" : "Share";
        }, 1600);
      });
    }
  });
}

function syncWishlistButtons() {
    let t = getWishlist(),
        e = document.querySelectorAll(".wishlist_button");
    var changed = false;
    e.forEach(function (btn) {
        let handle = btn.getAttribute("data-handle") || getProductHandleFromUrl(btn.getAttribute("data-url"));
        let titleAttr = btn.getAttribute("data-title") || "";
        let visible = readVisibleTitle(btn);
        let title = visible || titleAttr;
        let match = t.find(function (entry) {
          if (handle && entry.productHandle) return entry.productHandle === handle;
          return entry.productTitle === titleAttr || entry.productTitle === title;
        });
        let inList = !!match;
        if (match && title) {
          if (isArabicLocale()) {
            if (match.productTitleAr !== title) {
              match.productTitleAr = title;
              match.productTitle = title;
              changed = true;
            }
          } else if (match.productTitleEn !== title) {
            match.productTitleEn = title;
            match.productTitle = title;
            changed = true;
          }
          if (!match.productHandle && handle) {
            match.productHandle = handle;
            changed = true;
          }
        }
        if (btn.classList.contains("ks-pdp-save")) {
          if (typeof renderKsPdpSaveButton === "function") {
            renderKsPdpSaveButton(btn, inList);
          }
          return;
        }
        btn.innerHTML = inList
            ? `<svg class="heart-filled" width="25px" height="25px" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M19.3 5.71002C18.841 5.24601 18.2943 4.87797 17.6917 4.62731C17.0891 4.37666 16.4426 4.2484 15.79 4.25002C15.1373 4.2484 14.4909 4.37666 13.8883 4.62731C13.2857 4.87797 12.739 5.24601 12.28 5.71002L12 6.00002L11.72 5.72001C10.7917 4.79182 9.53273 4.27037 8.22 4.27037C6.90726 4.27037 5.64829 4.79182 4.72 5.72001C3.80386 6.65466 3.29071 7.91125 3.29071 9.22002C3.29071 10.5288 3.80386 11.7854 4.72 12.72L11.49 19.51C11.6306 19.6505 11.8212 19.7294 12.02 19.7294C12.2187 19.7294 12.4094 19.6505 12.55 19.51L19.32 12.72C20.2365 11.7823 20.7479 10.5221 20.7442 9.21092C20.7405 7.89973 20.2218 6.64248 19.3 5.71002Z" fill="#d50032"/>
               </svg>`
            : `<svg class="heart-outline" width="25px" height="25px" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                  <rect x="0" fill="none" width="24" height="24"/>
                  <g>
                    <path d="M16.5 4.5c2.206 0 4 1.794 4 4 0 4.67-5.543 8.94-8.5 11.023C9.043 17.44 3.5 13.17 3.5 8.5c0-2.206 1.794-4 4-4 1.298 0 2.522.638 3.273 1.706L12 7.953l1.227-1.746c.75-1.07 1.975-1.707 3.273-1.707m0-1.5c-1.862 0-3.505.928-4.5 2.344C11.005 3.928 9.362 3 7.5 3 4.462 3 2 5.462 2 8.5c0 5.72 6.5 10.438 10 12.85 3.5-2.412 10-7.13 10-12.85C22 5.462 19.538 3 16.5 3z"/>
                  </g>
               </svg>`;
    });
    if (changed) saveWishlist(t);
}

function bindWishlistDrawer() {
  if (window.__wishlistDrawerBound) return;
  window.__wishlistDrawerBound = true;

  document.addEventListener("click", function (event) {
    var openBtn = event.target.closest("[data-wishlist-open], .button-floating, a.wishlist-link");
    if (openBtn) {
      var href = openBtn.getAttribute("href") || "";
      // Prefer the real wishlist page when the link points there.
      if (/\/pages\/wishlist(?:-2)?\/?$/.test(href) || /\/en\/pages\/wishlist(?:-2)?\/?$/.test(href) || /\/ar\/pages\/wishlist(?:-2)?\/?$/.test(href)) {
        return;
      }
      if (
        openBtn.hasAttribute("data-wishlist-open") ||
        openBtn.classList.contains("button-floating") ||
        openBtn.classList.contains("wishlist-link") ||
        href === "#wishlist"
      ) {
        event.preventDefault();
        openWishlistDrawer();
        return;
      }
    }
    if (event.target.closest("[data-wishlist-close]")) {
      event.preventDefault();
      closeWishlistDrawer();
    }
  });

  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape") closeWishlistDrawer();
  });

  if (location.hash === "#wishlist") openWishlistDrawer();
  window.addEventListener("hashchange", function () {
    if (location.hash === "#wishlist") openWishlistDrawer();
    else closeWishlistDrawer();
  });
}

function initWishlistUI() {
    syncWishlistButtons();
    displayWishlist();
    bindWishlistDrawer();
    bindWishlistPage();
    // Langify often translates card titles after paint — refresh titles once more
    setTimeout(function () {
      syncWishlistButtons();
      displayWishlist();
    }, 1200);
}

function initFooterAccordion() {
    if (window.innerWidth <= 767) {
      document.querySelectorAll("footer .accordion-toggle").forEach(function (toggle) {
        toggle.addEventListener("click", function () {
          const content = toggle.nextElementSibling;
          if (!content) return;
          const isOpen = content.classList.contains("active");
          document.querySelectorAll("footer .accordion-content").forEach(c => c.classList.remove("active"));
          document.querySelectorAll("footer .accordion-toggle").forEach(t => t.classList.remove("active"));
          if (!isOpen) {
            content.classList.add("active");
            toggle.classList.add("active");
          }
        });
      });
    }
}

function initBannerVideos() {
  const banner = document.querySelector(".banner-container-983adf");
  if (!banner) return;
  const videos = banner.querySelectorAll("video");
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          videos.forEach(v => { if (v.paused) v.play().catch(() => {}); });
        } else {
          videos.forEach(v => v.pause());
        }
      });
    },
    { threshold: 0.2 }
  );
  observer.observe(banner);
}

function bootDelayCustom() {
  initWishlistUI();
  initFooterAccordion();
  initBannerVideos();
  document.querySelectorAll(".search__input").forEach((t) => {
    let e = t.getAttribute("placeholder"),
        i = t.getAttribute("data-placeholder");
    t.addEventListener("focus", () => t.setAttribute("placeholder", i));
    t.addEventListener("blur", () => t.setAttribute("placeholder", e));
  });
}

// Deferred via script-after-load — DOMContentLoaded may already have fired
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", bootDelayCustom);
} else {
  bootDelayCustom();
}
document.addEventListener("theme:scripts:loaded", initWishlistUI);
