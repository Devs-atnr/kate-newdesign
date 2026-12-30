function initializeCustomDropdowns() {
  if (!window.__customDropdownOutsideClickBound) {
    window.__customDropdownOutsideClickBound = true;
    document.addEventListener('click', (event) => {
      document.querySelectorAll('[data-dropdown].open').forEach((dropdown) => {
        if (!dropdown.contains(event.target)) dropdown.classList.remove('open');
      });
    });
  }

  document.querySelectorAll('[data-dropdown]').forEach((dropdown) => {
    if (dropdown.dataset.bound === 'true') return;
    dropdown.dataset.bound = 'true';

    const toggle = dropdown.querySelector('[data-toggle]');
    if (!toggle) return;

    const labelSpan = toggle.querySelector('.dropdown-label');
    const input = dropdown.querySelector('input[name="sort_by"]');
    const items = dropdown.querySelectorAll('.dropdown-item');

    let closeTimer = null;

    function openDropdown() {
      clearTimeout(closeTimer);
      document.querySelectorAll('[data-dropdown].open').forEach((other) => {
        if (other !== dropdown) other.classList.remove('open');
      });
      dropdown.classList.add('open');
    }

    function closeDropdown() {
      dropdown.classList.remove('open');
    }

    dropdown.addEventListener('mouseenter', openDropdown);

    dropdown.addEventListener('mouseleave', () => {
      closeTimer = setTimeout(closeDropdown, 200);
    });

    toggle.addEventListener('click', (event) => {
      event.preventDefault();
      event.stopPropagation();
      if (dropdown.classList.contains('open')) closeDropdown();
      else openDropdown();
    });

    items.forEach((item) => {
      item.addEventListener('click', (event) => {
        event.preventDefault();
        const value = item.getAttribute('data-value');
        const labelEl = item.querySelector('.item-label');
        const label = labelEl ? labelEl.textContent.trim() : item.textContent.trim();

        if (input) input.value = value;
        if (labelSpan) labelSpan.textContent = label;
        items.forEach((el) => el.classList.remove('is-active'));
        item.classList.add('is-active');
        closeDropdown();

        const form = input ? input.closest('form') : null;
        if (form) {
          form.dispatchEvent(new Event('input', { bubbles: true }));
          return;
        }

        const url = new URL(window.location.href);
        url.searchParams.set('sort_by', value);
        window.location.href = url.toString();
      });
    });
  });
}

window.initializeCustomDropdowns = initializeCustomDropdowns;

function bootCustomDropdowns() {
  initializeCustomDropdowns();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootCustomDropdowns);
} else {
  bootCustomDropdowns();
}

document.addEventListener('theme:scripts:loaded', bootCustomDropdowns);
function reInitAll(options = {}) {
  const onlyNew = options.onlyNew === true;
  console.log('reInitAll triggered', onlyNew ? '(new cards only)' : '');
  const productCards = document.querySelectorAll(
    onlyNew ? '.card-product-wrapper:not([data-card-ready])' : '.card-product-wrapper'
  );
  let openModal = null;

  productCards.forEach((card) => {
    if (card.dataset.cardReady === 'true') return;
    card.dataset.cardReady = 'true';

    const swiperContainer = card.querySelector('.product-media-slider');
    const paginationEl = card.querySelector('.swiper-pagination');
    const nextEl = card.querySelector('.swiper-button-next');
    const prevEl = card.querySelector('.swiper-button-prev');
    const mediaItems = card.querySelectorAll('.product-media-item');

    const swatchSliderContainer = card.querySelector('.swatch-slider');
    const swatchNextEl = card.querySelector('.swatch-button-next');
    const swatchPrevEl = card.querySelector('.swatch-button-prev');
    const swatches = card.querySelectorAll('.swatch-button');

    const variantInput = card.querySelector('input[name="id"]');
    const addToCartButton = card.querySelector('button.quick-add__submit');

    const sizeWrapper = card.querySelector('.card-product-sizes');
    const sizeOptionsContainer = card.querySelector('.size-options');

    const variantDataScript = card.querySelector('.variant-options-json');
    const optionCount = parseInt(card.dataset.optionsCount || '1');

    const parentGrid = card.closest('.grid__item');
    const defaultColor = parentGrid ? parentGrid.dataset.b4bColor : null;
    const formatColorKey = (value) =>
      value ? value.toLowerCase().replace(/\s+/g, '-').replace('/', '-') : '';
    const initialGroupKey = formatColorKey(defaultColor);

    const modal = card.querySelector('.product-modal');
    const openBtns = card.querySelectorAll('.open-modal-button');
    const closeBtn = card.querySelector('.modal-close');

    // Add price container reference
    const priceContainer = card.querySelector('[data-price-container]');
    const originalPriceHTML = priceContainer?.innerHTML;

    // Modal logic
    if (openBtns.length && modal) {
      openBtns.forEach(openBtn => {
        let modalOpenTimeout;
        openBtn.addEventListener('click', e => {
          e.stopPropagation();
          clearTimeout(modalOpenTimeout);
          modalOpenTimeout = setTimeout(() => {
            if (openModal && openModal !== modal) {
              openModal.hidden = true;
            }
            card.classList.add('media-loading');
            modal.hidden = false;
            openModal = modal;
            setTimeout(() => {
              card.classList.remove('media-loading');
            }, 300);
          }, 100);
        });
      });

      closeBtn?.addEventListener('click', e => {
        e.stopPropagation();
        modal.hidden = true;
        openModal = null;
      });

      modal.querySelector('.modal-content')?.addEventListener('click', e => e.stopPropagation());
    }

    // Media Swiper — keep LTR framing so Arabic/RTL page direction
    // does not reverse or crop product images.
    if (swiperContainer && !swiperContainer.classList.contains('swiper-initialized')) {
      swiperContainer.setAttribute('dir', 'ltr');
      const mediaSwiper = new Swiper(swiperContainer, {
        slidesPerView: 1,
        centeredSlides: false,
        loop: false,
        spaceBetween: 0,
        pagination: { el: paginationEl, type: "progressbar" },
        navigation: { nextEl, prevEl },
        direction: 'horizontal',
        rtl: false,
      });


      function updateMediaStaticClass() {
        const visibleSlides = Array.from(mediaItems).filter(item => item.style.display !== 'none');
        swiperContainer.classList.toggle('swatch-static', visibleSlides.length <= 1);
      }

      function updateSlides(selectedGroup) {
        card.classList.add('media-loading');

        let matched = [];
        mediaItems.forEach((item) => {
          if (item.dataset.imageGroup === selectedGroup) matched.push(item);
        });

        // Fallback when color group has no tagged slides (common when
        // variant images aren't assigned / filenames don't include color)
        if (!matched.length) {
          mediaItems.forEach((item) => {
            if (item.dataset.imageGroup === 'default' || !item.dataset.imageGroup) {
              matched.push(item);
            }
          });
        }
        if (!matched.length) {
          matched = Array.from(mediaItems);
        }

        mediaItems.forEach((item) => {
          const show = matched.includes(item);
          item.style.display = show ? '' : 'none';
          item.classList.toggle('swiper-slide', show);
        });

        if (matched.length) {
          mediaSwiper.removeAllSlides();
          mediaSwiper.appendSlide(matched);
          mediaSwiper.update();
          mediaSwiper.slideTo(0, 0);
        }

        updateMediaStaticClass();
        setTimeout(() => card.classList.remove('media-loading'), 300);
      }

      // Swatch slider
      if (swatchSliderContainer && !swatchSliderContainer.swiper) {
        const swatchSlides = swatchSliderContainer.querySelectorAll('.swiper-slide');
        const swiperWrapper = swatchSliderContainer.querySelector('.swiper-wrapper');

        if (swatchSlides.length > 5) {
const isRTL = document.documentElement.dir === 'rtl';

new Swiper(swatchSliderContainer, {
  slidesPerView: 'auto',
  spaceBetween: 0,
  navigation: { nextEl: swatchNextEl, prevEl: swatchPrevEl },
  breakpoints: {
    0: { slidesPerView: 'auto' },
    768: { slidesPerView: 'auto' },
    1024: { slidesPerView: 'auto' },
    1200: { slidesPerView: 5 },
  },
  direction: 'horizontal',
  rtl: isRTL,
  on: {
    init: updateEdgeClasses,
    slideChange: updateEdgeClasses,
    reachBeginning: updateEdgeClasses,
    reachEnd: updateEdgeClasses,
  },
});


          function updateEdgeClasses(swiper) {
            if (!swiperWrapper) return;
            swiperWrapper.classList.toggle('no-more-left', swiper.isBeginning);
            swiperWrapper.classList.toggle('no-more-right', swiper.isEnd);
          }
        } else {
          swatchSliderContainer.classList.add('swatch-static');
          swatchNextEl?.style.setProperty('display', 'none');
          swatchPrevEl?.style.setProperty('display', 'none');
        }
      }

      function renderSizesForColor(selectedColor) {
        if (!variantDataScript || !sizeWrapper || !sizeOptionsContainer) return;
        try {
          const variants = JSON.parse(variantDataScript.textContent);
          const sizesForColor = variants.filter(v => v.color === selectedColor);
          while (sizeOptionsContainer.firstChild) {
            sizeOptionsContainer.removeChild(sizeOptionsContainer.firstChild);
          }
          sizeWrapper.hidden = false;

          const seen = new Set();
          sizesForColor.forEach(v => {
            if (seen.has(v.size)) return;
            seen.add(v.size);

            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'size-button';
            btn.textContent = v.size;
            btn.dataset.variantId = v.id;
            btn.disabled = !v.available;
            if (!v.available) btn.classList.add('unavailable');

            btn.addEventListener('click', () => {
              if (btn.dataset.adding === 'true') return;
              if (btn.disabled || btn.classList.contains('unavailable') || !v.available) return;

              sizeOptionsContainer.querySelectorAll('.size-button').forEach(b => b.classList.remove('active'));
              btn.classList.add('active');

              // Keep every card variant input in sync (modal + desktop forms)
              card.querySelectorAll('input[name="id"], input.product-variant-id').forEach((input) => {
                input.value = v.id;
                input.setAttribute('value', String(v.id));
              });

              if (addToCartButton) {
                addToCartButton.disabled = false;
                addToCartButton.classList.remove('disabled');
              }

              updatePriceForVariant(v.id);

              // Desktop/tablet: selecting a size adds immediately.
              // Mobile keeps the explicit Add to Cart button in the modal.
              if (window.innerWidth < 750) return;

              btn.dataset.adding = 'true';
              document.body.classList.add('media-loading');
              setTimeout(() => {
                const form =
                  (modal && !modal.hidden && modal.querySelector('form[data-type="add-to-cart-form"], form.form')) ||
                  card.querySelector('form[data-type="add-to-cart-form"], form.form');

                const finish = () => {
                  if (modal) {
                    modal.hidden = true;
                    if (openModal === modal) openModal = null;
                  }
                  document.body.classList.remove('media-loading');
                  setTimeout(() => {
                    btn.dataset.adding = 'false';
                  }, 800);
                };

                if (form) {
                  try {
                    if (typeof form.requestSubmit === 'function') form.requestSubmit();
                    else form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
                  } catch (err) {
                    console.warn('Size add-to-cart submit failed', err);
                  }
                  finish();
                  return;
                }

                // Fallback when no product-form was rendered (e.g. search without quick_add)
                const addUrl = (window.routes && window.routes.cart_add_url) || '/cart/add.js';
                fetch(addUrl, {
                  method: 'POST',
                  headers: {
                    'Content-Type': 'application/json',
                    Accept: 'application/json',
                    'X-Requested-With': 'XMLHttpRequest',
                  },
                  body: JSON.stringify({ id: Number(v.id), quantity: 1 }),
                })
                  .then((res) => res.json())
                  .then((data) => {
                    if (data && data.status) {
                      console.warn('Cart add error', data.description || data.message);
                      return;
                    }
                    if (typeof publish === 'function' && typeof PUB_SUB_EVENTS !== 'undefined') {
                      publish(PUB_SUB_EVENTS.cartUpdate, {
                        source: 'card-size-picker',
                        productVariantId: v.id,
                        cartData: data,
                      });
                    }
                    document.dispatchEvent(new CustomEvent('cart:updated', { detail: data }));
                  })
                  .catch((err) => console.warn('Cart add failed', err))
                  .finally(finish);
              }, 50);
            });

            sizeOptionsContainer.appendChild(btn);
          });

        } catch (err) {
          console.warn('Invalid variant-options-json');
          sizeWrapper.hidden = true;
        }
      }

// Money formatting function with SVG currency icon and discount percentage
function formatPriceWithDiscount(price, compareAtPrice) {
  const currencySVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1124.14 1256.39" style="width:1em;height:1em;vertical-align:middle;fill:currentColor;"><path d="M699.62,1113.02h0c-20.06,44.48-33.32,92.75-38.4,143.37l424.51-90.24c20.06-44.47,33.31-92.75,38.4-143.37l-424.51,90.24Z"/><path d="M1085.73,895.8c20.06-44.47,33.32-92.75,38.4-143.37l-330.68,70.33v-135.2l292.27-62.11c20.06-44.47,33.32-92.75,38.4-143.37l-330.68,70.27V66.13c-50.67,28.45-95.67,66.32-132.25,110.99v403.35l-132.25,28.11V0c-50.67,28.44-95.67,66.32-132.25,110.99v525.69l-295.91,62.88c-20.06,44.47-33.33,92.75-38.42,143.37l334.33-71.05v170.26l-358.3,76.14c-20.06,44.47-33.32,92.75-38.4,143.37l375.04-79.7c30.53-6.35,56.77-24.4,73.83-49.24l68.78-101.97v-.02c7.14-10.55,11.3-23.27,11.3-36.97v-149.98l132.25-28.11v270.4l424.53-90.28Z"/></svg>`;

  // Format number with comma separators
  const formatNumber = (amount) => {
    const value = amount / 100;
    const fixed = value % 1 === 0 ? String(Math.round(value)) : value.toFixed(2);
    return fixed.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  };

  // Calculate discount percentage
  const calculateDiscount = (price, compareAtPrice) => {
    const discount = Math.round(((compareAtPrice - price) / compareAtPrice) * 100);
    return discount > 0 ? `(${discount}%)` : '';
  };

  const formattedPrice = `${currencySVG} ${formatNumber(price)}`;
  
  if (compareAtPrice && compareAtPrice > price) {
    const formattedCompareAtPrice = `${currencySVG} ${formatNumber(compareAtPrice)}`;
    return `<span class="sale-price">${formattedPrice}</span><span class="strikethrough">${formattedCompareAtPrice}</span>`;
  }

  return formattedPrice;
}

// Modified updatePriceForVariant function
function updatePriceForVariant(variantId) {
  if (!variantDataScript || !priceContainer) return;
  
  try {
    const variants = JSON.parse(variantDataScript.textContent);
    const variant = variants.find(v => v.id.toString() === variantId.toString());
    
    if (variant) {
      const priceHTML = `
        <div class="price">
          ${formatPriceWithDiscount(variant.price, variant.compare_at_price)}
        </div>
      `;
      priceContainer.innerHTML = priceHTML;
    }
  } catch (err) {
    console.warn('Error updating price:', err);
    priceContainer.innerHTML = originalPriceHTML;
  }
}

      swatches.forEach(swatch => {
        swatch.addEventListener('click', () => {
          const selectedGroup = swatch.dataset.imageGroup;
          const variantId = swatch.dataset.variantId;
          const available = swatch.dataset.available === "true";

          swatches.forEach(s => s.classList.remove('active'));
          swatch.classList.add('active');

          if (variantInput) {   variantInput.value = variantId; }
          updateSlides(selectedGroup);
          
          // Update price when color changes
          updatePriceForVariant(variantId);
          // Update product URLs with selected variant
const productLinks = card.querySelectorAll('a[href*="/products/"]');
productLinks.forEach(link => {
  const baseUrl = link.href.split('?')[0];
  link.href = `${baseUrl}?variant=${variantId}`;
});

// Optional: Update wishlist button URL too
const wishlistBtn = card.querySelector('.wishlist_button');
if (wishlistBtn) {
  const baseWishlistUrl = wishlistBtn.dataset.url.split('?')[0];
  wishlistBtn.dataset.url = `${baseWishlistUrl}?variant=${variantId}`;
}


          const availabilityJson = card.querySelector('.variant-availability-json');
          let colorIsAvailable = true;
          if (availabilityJson) {
            try {
              const availabilityData = JSON.parse(availabilityJson.textContent);
              colorIsAvailable = availabilityData[selectedGroup] === true;
            } catch (e) {
              console.warn('Failed to parse availability JSON', e);
            }
          }

          if (addToCartButton) {
  addToCartButton.disabled = !colorIsAvailable;
  addToCartButton.classList.toggle('disabled', !colorIsAvailable);
}
          if (optionCount > 1) {
            renderSizesForColor(selectedGroup);
          }
        });
      });

      // ── Price & Color Filter Override ──────────────────────────────────────
      // To prevent race conditions, we determine the correct swatch HERE
      // in new-custom.js before clicking the initial swatch.
      // ─────────────────────────────────────────────────────────────
      let matchedSwatch = null;
      let fallbackSwatch = null;

      (function () {
        const pp = new URLSearchParams(window.location.search);
        
        // 1. Check Price
        let minP = null, maxP = null;
        [
          ['filter.v.price.gte', 'filter.v.price.lte'],
          ['filter.p.price.gte', 'filter.p.price.lte'],
          ['filter.min_price',   'filter.max_price'],
          ['price_min',          'price_max']
        ].forEach(([mk, xk]) => {
          if (minP === null) { const v = parseFloat(pp.get(mk)); if (!isNaN(v)) minP = v; }
          if (maxP === null) { const v = parseFloat(pp.get(xk)); if (!isNaN(v)) maxP = v; }
        });
        const hasPriceFilter = minP !== null || maxP !== null;
        minP = minP === null ? 0 : minP;
        maxP = maxP === null ? Infinity : maxP;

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
        if (activeColors.length === 0) {
          for (const [key, value] of pp.entries()) {
            if (['section_id','sort_by','page','q'].includes(key) || key.includes('price')) continue;
            const t = value.toLowerCase().trim();
            if (t && !/\d/.test(t) && !activeColors.includes(t)) activeColors.push(t);
          }
        }



        function isColorMatch(label) {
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

          for (const f of activeColors) {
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

        if (!hasPriceFilter && activeColors.length === 0) {
          // Still handle price sort when no color/price filters are active
          let sortByOnly = pp.get('sort_by');
          if (!sortByOnly) {
            const sortInput = document.querySelector(
              '#FacetFiltersForm input[name="sort_by"], #FacetSortForm [name="sort_by"], #FacetFiltersFormMobile [name="sort_by"]:checked, [data-dropdown] input[name="sort_by"]'
            );
            if (sortInput && sortInput.value) sortByOnly = sortInput.value;
          }
          if (sortByOnly !== 'price-descending' && sortByOnly !== 'price-ascending') return;

          let bestSwatch = null;
          let bestPrice = sortByOnly === 'price-descending' ? -Infinity : Infinity;
          let variants = [];
          try {
            const variantsJson = card.querySelector('.variant-options-json');
            if (variantsJson) variants = JSON.parse(variantsJson.textContent);
          } catch (e) {}

          if (variants.length) {
            const available = variants.filter((v) => v && v.available);
            if (available.length) {
              const pick =
                sortByOnly === 'price-descending'
                  ? available.reduce((a, b) => (a.price >= b.price ? a : b))
                  : available.reduce((a, b) => (a.price <= b.price ? a : b));
              bestSwatch =
                Array.from(swatches).find((s) => String(s.getAttribute('data-variant-id')) === String(pick.id)) ||
                Array.from(swatches).find((s) => s.getAttribute('data-image-group') === pick.color) ||
                null;
              if (bestSwatch) {
                bestSwatch.dataset.variantId = pick.id;
                bestSwatch.dataset.variantPrice = pick.price;
                bestSwatch.dataset.variantComparePrice = pick.compare_at_price || 0;
                bestPrice = pick.price;
              }
            }
          }

          if (!bestSwatch) {
            Array.from(swatches).forEach((sw) => {
              if (sw.getAttribute('data-available') === 'false') return;
              let price = parseFloat(sw.getAttribute('data-variant-price') || '0');
              if (sortByOnly === 'price-descending' && price > bestPrice) {
                bestPrice = price;
                bestSwatch = sw;
              } else if (sortByOnly === 'price-ascending' && price < bestPrice) {
                bestPrice = price;
                bestSwatch = sw;
              }
            });
          }
          if (bestSwatch) matchedSwatch = bestSwatch;
          return;
        }

        // 3. Find matching swatch
        for (const sw of Array.from(swatches)) {
          let priceOk = false;
          let colorOk = false;
          
          if (hasPriceFilter) {
            const raw = parseFloat(sw.getAttribute('data-variant-price') || '0');
            const priceSAR = (isNaN(raw) ? 0 : raw) / 100;
            if (priceSAR > 0 && priceSAR >= minP && priceSAR <= maxP) {
              priceOk = true;
            } else {
              try {
                const variantsJson = card.querySelector('.variant-options-json');
                if (variantsJson) {
                  const variants = JSON.parse(variantsJson.textContent);
                  const colorHandle = sw.getAttribute('data-image-group');
                  const matchingVariant = variants.find(v => {
                     const vPriceSAR = v.price / 100;
                     return v.color === colorHandle && vPriceSAR >= minP && vPriceSAR <= maxP;
                  });
                  if (matchingVariant) {
                    priceOk = true;
                    sw.dataset.variantId = matchingVariant.id;
                    sw.dataset.variantPrice = matchingVariant.price;
                    sw.dataset.variantComparePrice = matchingVariant.compare_at_price;
                  }
                }
              } catch(e) {}
            }
          }

          if (activeColors.length > 0) {
            colorOk = isColorMatch(sw.getAttribute('aria-label') || '');
          }

          if (hasPriceFilter && activeColors.length > 0) {
            if (priceOk && colorOk) { matchedSwatch = sw; break; }
            else if (colorOk && !fallbackSwatch) fallbackSwatch = sw;
            else if (priceOk && !fallbackSwatch) fallbackSwatch = sw;
          } else if (hasPriceFilter) {
            if (priceOk) { matchedSwatch = sw; break; }
          } else if (activeColors.length > 0) {
            if (colorOk) { matchedSwatch = sw; break; }
          }
        }
      })();

      const activeAlready = Array.from(swatches).find((s) => s.classList.contains('active'));
      const initialSwatch = matchedSwatch || fallbackSwatch || Array.from(swatches).find(swatch => {
        const label = swatch.getAttribute('aria-label');
        return label && formatColorKey(label) === initialGroupKey;
      }) || activeAlready;
      (initialSwatch || swatches[0])?.click();
    }
  });

  // Close modal on outside click
  document.addEventListener('click', function (e) {
    if (openModal) {
      const isInsideCard = e.target.closest('.card-product-wrapper');
      if (!isInsideCard) {
        openModal.hidden = true;
        openModal = null;
      }
    }
  });

  if (typeof window.syncPriceSortCards === 'function') {
    setTimeout(window.syncPriceSortCards, 50);
    setTimeout(window.syncPriceSortCards, 400);
  }
}

document.addEventListener("DOMContentLoaded", function () {
  reInitAll();
  bootCustomDropdowns();
});

document.addEventListener('theme:scripts:loaded', function () {
  reInitAll();
  bootCustomDropdowns();
});

// Handle dynamic content (e.g., when products are loaded via AJAX)
if (typeof Shopify === 'object') {
  Shopify.onInit = reInitAll;
}