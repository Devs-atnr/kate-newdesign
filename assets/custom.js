function checkAddToCartButtonStates() {
  $('.card-product-wrapper, .product-card-wrapper, .card-wrapper').each(function () {
    const $card = $(this);
    const variantId = $card.find('input.product-variant-id').val();

    if (variantId) {
      handleAddToCartButtonState($card, variantId);
    } else {
      const $addToCart = $card.find('.quick-add__submit');
      $addToCart.prop('disabled', true).addClass('disabled');
    }
  });
}

function initVariantSliders() {
  const isRTL = document.documentElement.getAttribute("dir") === "rtl";
  document.querySelectorAll(".card-product-wrapper, .product-card-wrapper, .card-wrapper").forEach(function (card, cardIndex) {
    const $card = $(card);
    const $slider = $card.find(".js-variant-slider, .js-variant");
    
    // Get the current variant ID from the hidden input
    let cardVariantId = null;
    const $variantInput = $card.find('input.product-variant-id, input[name="id"]');
    if ($variantInput.length && $variantInput.val()) {
      cardVariantId = $variantInput.val();
    }

    if ($slider.length && !$slider.hasClass("slick-initialized")) {
      $slider.slick({
        rtl: isRTL,
        slidesToShow: 1,
        slidesToScroll: 1,
        infinite: false,
        arrows: true,
        dots: false,
        prevArrow: `
          <button type="button" class="slick-prev" aria-label="Previous">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <polyline points="15 18 9 12 15 6"></polyline>
            </svg>
          </button>
        `,
        nextArrow: `
          <button type="button" class="slick-next" aria-label="Next">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <polyline points="9 18 15 12 9 6"></polyline>
            </svg>
          </button>
        `,
        responsive: [
          {
            breakpoint: 768,
            settings: {
              arrows: false,
            },
          },
          {
            breakpoint: 480,
            settings: {
              arrows: false,
            },
          },
        ],
      });

      const $indicator = $card.find('.variant-slider-indicator');

      setTimeout(() => {
        renderVariantIndicators($slider, $indicator);
      }, 10);

      $slider.on("afterChange", function (event, slick, currentSlide) {
        const maxBars = 5;
        const visibleSlides = $slider.find('.slide:visible').length;
        const groupStart = Math.floor(currentSlide / maxBars) * maxBars;

        const $bars = $indicator.children();
        $bars.removeClass("active");

        const activeIndexInGroup = currentSlide % maxBars;
        if ($bars.eq(activeIndexInGroup).length) {
          $bars.eq(activeIndexInGroup).addClass("active");
        }
      });

      $indicator.on("click", ".bar-dot", function () {
        const index = parseInt($(this).data("index"));
        if (!isNaN(index)) {
          $slider.slick("slickGoTo", index);
        }
      });
    }

    // Initialize handlers for this card
    initB4BVariantHandlers($card, $slider, isRTL, cardVariantId, cardIndex);
  });
}

function handleAddToCartButtonState($card, variantId) {
  const $addToCart = $card.find('.quick-add__submit');

  if (!variantId) {
    $addToCart.prop('disabled', true).addClass('disabled');
    return;
  }

  const productHandle = $card.data('product-handle') || extractProductHandleFromUrl($card);

  if (!productHandle) {
    $addToCart.prop('disabled', true).addClass('disabled');
    return;
  }

  fetch(`/products/${productHandle}.js`)
    .then(response => response.json())
    .then(product => {
      const variant = product.variants.find(v => String(v.id) === String(variantId));
      if (variant && variant.available) {
        $addToCart.prop('disabled', false).removeClass('disabled');
      } else {
        $addToCart.prop('disabled', true).addClass('disabled');
      }
    })
    .catch(() => {
      $addToCart.prop('disabled', true).addClass('disabled');
    });
}


function initB4BVariantHandlers($card, $slider, isRTL, cardVariantId, cardIndex) {
  // ==========================================
  // 🔍 Capture initial price elements
  // ==========================================
  const initialPriceElements = [];
  $card.find('*').each(function () {
    const $elem = $(this);
    const text = $elem.text().trim();
    if ($elem.children().length === 0 && text && (/\d.*(SR|SAR|ر\.س|﷼)/i.test(text) || $elem.hasClass('price-item') || $elem.closest('.card-product-price').length > 0)) {
      initialPriceElements.push({
        element: $elem,
        selector: getElementSelector($elem)
      });
    }
  });
  $card.data('initial-price-selectors', initialPriceElements.map(item => item.selector));

  // ==========================================
  // 🔗 Detect Initial Variant (B4B Logic)
  // ==========================================
  let actualVariantId = null;

  const urlParams = new URLSearchParams(window.location.search);
  const urlVariantId = urlParams.get('variant');

  const cardExplodedVariant = $card.data('b4b-variant') || $card.attr('data-b4b-variant') ||
                              $card.data('exploded-variant') || $card.attr('data-exploded-variant');

  const $productLink = $card.find('a[href*="/products/"]').first();
  let urlBasedVariantId = null;
  if ($productLink.length) {
    const href = $productLink.attr('href');
    const match = href.match(/[?&]variant=([^&]+)/);
    if (match) {
      urlBasedVariantId = match[1];
    }
  }

  const $productImage = $card.find('.main-product-image, .product-image img, .card-media img').first();
  let imageBasedVariantId = null;
  if ($productImage.length) {
    const imageSrc = $productImage.attr('src');
    $card.find('.js-variant-swatch').each(function () {
      const $swatch = $(this);
      const swatchImage = $swatch.data('variant-image') || $swatch.attr('data-variant-image');
      const swatchVariantId = $swatch.data('variant-id');
      if (swatchImage && imageSrc && imageSrc.includes(swatchImage.split('?')[0].split('/').pop().split('.')[0])) {
        imageBasedVariantId = swatchVariantId;
        return false;
      }
    });
  }

  actualVariantId = cardExplodedVariant || urlBasedVariantId || imageBasedVariantId || cardVariantId;

  // ==========================================
  // 💰 Price Filter Override (NEW FIX)
  // If a price filter is active, find the first variant whose price
  // falls within the filter range and use THAT as the initial variant.
  // data-variant-price from Liquid is in CENTS → divide by 100 for SAR.
  // ==========================================
  (function () {
    const priceParams = new URLSearchParams(window.location.search);
    let minP = null, maxP = null;
    [['filter.v.price.gte','filter.v.price.lte'],
     ['filter.p.price.gte','filter.p.price.lte'],
     ['filter.min_price','filter.max_price'],
     ['price_min','price_max']
    ].forEach(([mk, xk]) => {
      if (minP === null) { const v = parseFloat(priceParams.get(mk)); if (!isNaN(v)) minP = v; }
      if (maxP === null) { const v = parseFloat(priceParams.get(xk)); if (!isNaN(v)) maxP = v; }
    });
    if (minP === null && maxP === null) return; // no price filter active
    minP = minP === null ? 0 : minP;
    maxP = maxP === null ? Infinity : maxP;

    // Find the first swatch whose price is within range
    let priceMatchedId = null;
    $card.find('.js-variant-swatch').each(function () {
      const raw = parseFloat($(this).attr('data-variant-price') || '0');
      const priceSAR = isNaN(raw) ? 0 : raw / 100;
      if (priceSAR >= minP && priceSAR <= maxP) {
        priceMatchedId = $(this).attr('data-variant-id');
        return false; // break
      }
    });

    if (priceMatchedId) {
      actualVariantId = priceMatchedId;
    }
  })();

  // ==========================================
  // 📉 Price sort: pick highest/lowest available variant
  // so the visible price matches high-to-low / low-to-high order.
  // ==========================================
  (function () {
    let sortBy = new URLSearchParams(window.location.search).get('sort_by');
    if (!sortBy) {
      const sortInput = document.querySelector(
        '#FacetFiltersForm input[name="sort_by"], #FacetSortForm [name="sort_by"], #FacetFiltersFormMobile [name="sort_by"]:checked, [data-dropdown] input[name="sort_by"]'
      );
      if (sortInput && sortInput.value) sortBy = sortInput.value;
    }
    if (sortBy !== 'price-descending' && sortBy !== 'price-ascending') return;

    let bestId = null;
    let bestPrice = sortBy === 'price-descending' ? -Infinity : Infinity;
    let bestColor = null;

    const applyCandidate = (id, priceCents, color) => {
      const price = Number(priceCents);
      if (!id || isNaN(price)) return;
      if (sortBy === 'price-descending' && price > bestPrice) {
        bestPrice = price;
        bestId = String(id);
        bestColor = color || null;
      } else if (sortBy === 'price-ascending' && price < bestPrice) {
        bestPrice = price;
        bestId = String(id);
        bestColor = color || null;
      }
    };

    try {
      const variantsJson = $card.find('.variant-options-json').text();
      if (variantsJson) {
        JSON.parse(variantsJson).forEach((v) => {
          if (v && v.available) applyCandidate(v.id, v.price, v.color);
        });
      }
    } catch (e) {}

    if (!bestId) {
      $card.find('.js-variant-swatch').each(function () {
        if ($(this).attr('data-available') === 'false') return;
        applyCandidate(
          $(this).attr('data-variant-id'),
          $(this).attr('data-variant-price'),
          $(this).attr('data-image-group')
        );
      });
    }

    if (bestId) {
      actualVariantId = bestId;
      // Point the matching color swatch at the extreme-priced variant
      let $sw =
        $card.find(`.js-variant-swatch[data-variant-id="${bestId}"]`).first();
      if (!$sw.length && bestColor) {
        $sw = $card.find(`.js-variant-swatch[data-image-group="${bestColor}"]`).first();
      }
      if ($sw.length) {
        $sw.attr('data-variant-id', bestId);
        $sw.attr('data-variant-price', bestPrice);
        $sw.data('variant-id', bestId);
      }
      const $gridItem = $card.closest('.grid__item');
      if ($gridItem.length) {
        $gridItem.attr('data-variant-id', bestId);
        $gridItem.attr('data-sort-price', String(bestPrice));
      }
    }
  })();

  // ==========================================
  // 🔧 Modal Setup (Unique IDs)
  // ==========================================
  const $modal = $card.find('.variant-select-modal');
  const $openButton = $card.find('.open-variant-modal');
  if ($modal.length && $openButton.length && actualVariantId) {
    const uniqueModalId = `variant-modal-${cardIndex}-${actualVariantId}`;
    $modal.attr('id', uniqueModalId);
    $openButton.attr('data-modal-id', uniqueModalId);
    $openButton.attr('data-variant-id', actualVariantId);
    const $variantInputs = $modal.find('input[name="id"], input.product-variant-id');
    $variantInputs.val(actualVariantId).attr('value', actualVariantId).prop('value', actualVariantId);
    updateModalSizeSwatches($modal, actualVariantId, $card);
  }

  // ==========================================
  // 🎨 Find Matching Swatch
  // ==========================================
  let $correctSwatch = null;
  $card.find('.js-variant-swatch').each(function () {
    const swatchVariantId = $(this).data('variant-id') || $(this).attr('data-variant-id');
    if (String(swatchVariantId) === String(actualVariantId)) {
      $correctSwatch = $(this);
      return false;
    }
  });

  // Match by color when the extreme-priced size isn't the swatch's default id
  if (!$correctSwatch || !$correctSwatch.length) {
    try {
      const variants = JSON.parse($card.find('.variant-options-json').text() || '[]');
      const match = variants.find((v) => String(v.id) === String(actualVariantId));
      if (match && match.color) {
        $correctSwatch = $card.find(`.js-variant-swatch[data-image-group="${match.color}"]`).first();
        if ($correctSwatch.length) {
          $correctSwatch.attr('data-variant-id', actualVariantId);
          $correctSwatch.data('variant-id', actualVariantId);
        }
      }
    } catch (e) {}
  }

  if (!$correctSwatch || !$correctSwatch.length) {
    $correctSwatch = $card.find('.js-variant-swatch.active').first();
  }

  if (!$correctSwatch || !$correctSwatch.length) {
    $correctSwatch = $card.find('.js-variant-swatch').first();
    if ($correctSwatch.length) {
      actualVariantId = $correctSwatch.data('variant-id') || $correctSwatch.attr('data-variant-id');
    }
  }

  // ==========================================
  // 🎯 Swatch Click Handler
  // ==========================================
  $card.find(".js-variant-swatch").off("click.variantSlider").on("click.variantSlider", function (e) {
    e.preventDefault();
    const $clickedSwatch = $(this);
    const variantId = $clickedSwatch.data('variant-id');

    if (!variantId) return;

    // Active swatch
    $card.find(".js-variant-swatch").removeClass("active");
    $clickedSwatch.addClass("active");

    // Update variant inputs
    const $variantInputs = $card.find('input[name="id"], input.product-variant-id');
    $variantInputs.val(variantId).attr('value', variantId).prop('value', variantId);

    const $modalInputs = $card.find('.variant-select-modal input[name="id"], .variant-select-modal input.product-variant-id');
    $modalInputs.val(variantId).attr('value', variantId).prop('value', variantId);

    // Update forms
    $card.find('form[action*="cart"]').find('input[name="id"], input[name="variant_id"]').val(variantId);

    // Update add to cart button
    handleAddToCartButtonState($card, variantId);

    // Modal Size
    const $modal = $card.find('.variant-select-modal');
    if ($modal.length) {
      updateModalSizeSwatches($modal, variantId, $card);
    }

    // Update links
    updateProductLinks($card, variantId);

    // Filter Slides (Slick)
    filterSlidesByVariant($slider, $clickedSwatch, isRTL, cardIndex);

    // Swiper Slider Integration for card-product-wrapper
    const colorGroup = $clickedSwatch.data('image-group') || $clickedSwatch.attr('data-image-group');
    const swiperEl = card.querySelector('.swiper');
    if (swiperEl && swiperEl.swiper && colorGroup) {
      const slides = swiperEl.querySelectorAll('.swiper-slide');
      for (let i = 0; i < slides.length; i++) {
        if (slides[i].getAttribute('data-image-group') === colorGroup) {
          swiperEl.swiper.slideTo(i);
          break;
        }
      }
    }

    // Update Price
    updateVariantPriceWithSelectors($card, $clickedSwatch, cardIndex, variantId);

    // Dispatch
    $card.trigger('variantChanged', {
      variantId: variantId,
      swatch: $clickedSwatch
    });
  });

  // ==========================================
  // 🚀 Perform Initial Load
  // ==========================================
  const performInitialUpdate = () => {
    if (actualVariantId) {
      handleAddToCartButtonState($card, actualVariantId);
      updateProductLinks($card, actualVariantId);

      if ($correctSwatch.length) {
        $card.find(".js-variant-swatch").removeClass("active");
        $correctSwatch.addClass("active");

        const $variantInputs = $card.find('input[name="id"], input.product-variant-id');
        $variantInputs.val(actualVariantId).attr('value', actualVariantId).prop('value', actualVariantId);

        const $modalVariantInputs = $card.find('.variant-select-modal input[name="id"], .variant-select-modal input.product-variant-id');
        $modalVariantInputs.val(actualVariantId).attr('value', actualVariantId).prop('value', actualVariantId);

        $card.find('form[action*="cart"]').find('input[name="id"], input[name="variant_id"]').val(actualVariantId);

        filterSlidesByVariant($slider, $correctSwatch, isRTL, cardIndex);
        updateVariantPriceWithSelectors($card, $correctSwatch, cardIndex, actualVariantId);
      }
    } else {
      const $addToCart = $card.find('.quick-add__submit');
      $addToCart.prop('disabled', true).addClass('disabled');
    }
  };

  performInitialUpdate();
  // Trailing resets removed to prevent resetting user and auto-selected swatch states
}


// Helper function to get a unique selector for an element
function getElementSelector($elem) {
  let selector = $elem.prop('tagName').toLowerCase();
  
  if ($elem.attr('id')) {
    selector += '#' + $elem.attr('id');
  } else if ($elem.attr('class')) {
    selector += '.' + $elem.attr('class').split(' ').join('.');
  }
  
  // If not unique enough, add parent context
  let parent = $elem.parent();
  if (parent.length && parent.attr('class')) {
    selector = parent.prop('tagName').toLowerCase() + '.' + parent.attr('class').split(' ').join('.') + ' ' + selector;
  }
  
  return selector;
}

// New function that uses the stored selectors
function updateVariantPriceWithSelectors($card, $swatch, cardIndex, variantId) {
  
  // Get the stored selectors
  const storedSelectors = $card.data('initial-price-selectors') || [];

  // Try to get price from swatch data
  let variantPrice = 0;
  let variantComparePrice = 0;

  if ($swatch) {
    variantPrice = parseFloat($swatch.data('variant-price')) || 
                   parseFloat($swatch.data('variant_price')) || 
                   parseFloat($swatch.data('price')) || 
                   parseFloat($swatch.attr('data-variant-price')) || 
                   parseFloat($swatch.attr('data-price')) || 0;
                   
    variantComparePrice = parseFloat($swatch.data('variant-compare-price')) || 
                         parseFloat($swatch.data('variant_compare_price')) || 
                         parseFloat($swatch.data('compare-price')) || 
                         parseFloat($swatch.attr('data-variant-compare-price')) || 
                         parseFloat($swatch.attr('data-compare-price')) || 0;
  }

  const formatPrice = price => {
    let amount = price / 100;
    let numStr = amount
      .toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 })
      .replace(/\.00$/, '');
    return `${numStr} SAR`;
  };

  function render(price, compare) {
    
    const formattedPrice = formatPrice(price);
    const formattedCompare = compare ? formatPrice(compare) : '';

    // Use the stored selectors to find price elements
    let updatedCount = 0;
    storedSelectors.forEach((selector, index) => {
      try {
        const $elements = $card.find(selector);
        if ($elements.length > 0) {
          $elements.each(function() {
            const $elem = $(this);
            if ($elem.children().length === 0) { // Only update leaf elements
              $elem.text(formattedPrice);
              updatedCount++;
            }
          });
        }
      } catch (error) {
      }
    });

    // Fallback: If storedSelectors didn't find any price element, directly update price elements
    if (updatedCount === 0) {
      $card.find('.price-item--regular, .price-item, .card-product-price span, .price__regular span').each(function() {
        const $elem = $(this);
        if ($elem.children().length === 0) {
          $elem.text(formattedPrice);
          updatedCount++;
        }
      });
    }

    // Handle discount logic
    if (compare && compare > price) {
      const discount = Math.round(((compare - price) / compare) * 100);
      const discountText = `(${discount}%)`;

      // Update compare price and discount elements
      $card.find('s, .price-item--regular, .compare-price').each(function() {
        const $elem = $(this);
        if ($elem.children().length === 0) {
          $elem.text(formattedCompare).show();
        }
      });

      $card.find('.price-item--discount, .discount-percentage, .sale-badge').each(function() {
        $(this).text(discountText).show();
      });

      $card.find('.price__regular').hide();
      $card.find('.price__sale').show();
    } else {
      $card.find('.price-item--discount, .discount-percentage, .sale-badge').hide();
      $card.find('s.price-item--regular, .compare-price').hide();
    }
  }

  // Use the same strategy logic as before
  if (variantPrice > 0) {
    render(variantPrice, variantComparePrice);
    return;
  }

  // Fallback to API if needed
  if (variantId) {
    const productHandle = $card.data('product-handle') || extractProductHandleFromUrl($card);
    if (productHandle) {
      fetch(`/products/${productHandle}.js`)
        .then(response => {
          if (!response.ok) throw new Error('Network response was not ok');
          return response.json();
        })
        .then(product => {
          const variant = product.variants.find(v => v.id == variantId);
          if (variant) {
            render(variant.price, variant.compare_at_price);
          }
        })
        .catch(err => {
        });
    }
  }
}

// Enhanced function with correct color filtering
function updateModalSizeSwatches($modal, currentVariantId, $card) {
  const productHandle = $card.data('product-handle') || extractProductHandleFromUrl($card);
  
  if (!productHandle || !currentVariantId) return;

  fetch(`/products/${productHandle}.js`)
    .then(response => response.json())
    .then(product => {
      const currentVariant = product.variants.find(v => v.id == currentVariantId);
      if (!currentVariant) return;

      // Get the current color from option2
      const currentColor = currentVariant.option2;

      // Find ALL variants that match the current color (option2)
      const colorVariants = product.variants.filter(variant => 
        variant.option2 === currentColor
      );

      // Update each size swatch in the modal
      const $sizeSwatches = $modal.find('.size-swatch');
      $sizeSwatches.each(function() {
        const $swatch = $(this);
        const swatchSize = $swatch.text().trim();
        
        // Find the variant that matches this size for the current color
        const matchingVariant = colorVariants.find(variant => {
          const match1 = variant.option2 === swatchSize;
          const match2 = variant.option3 === swatchSize;
          const match3 = variant.title.includes(swatchSize);
          
          return match1 || match2 || match3;
        });

        if (matchingVariant) {
          // Update the data-variant-id attribute
          $swatch.attr('data-variant-id', matchingVariant.id);
          $swatch.data('variant-id', matchingVariant.id);
          $swatch[0].dataset.variantId = matchingVariant.id;
          
          // Update availability
          if (matchingVariant.available) {
            $swatch.removeClass('disabled').prop('disabled', false);
          } else {
            $swatch.addClass('disabled').prop('disabled', true);
          }
        } else {
          $swatch.addClass('disabled').prop('disabled', true);
        }
      });

      // Set the default selected size to match the current variant
      $sizeSwatches.removeClass('active');
      const $currentSizeSwatch = $sizeSwatches.filter(`[data-variant-id="${currentVariantId}"]`);
      if ($currentSizeSwatch.length) {
        $currentSizeSwatch.addClass('active');
      } else {
        // If current variant not found, select the first available size
        const $firstAvailable = $sizeSwatches.filter(':not(.disabled)').first();
        $firstAvailable.addClass('active');
      }
    })
    .catch(err => console.error('Failed to load product data:', err));
}

function filterSlidesByVariant($slider, $swatch, isRTL, cardIndex) {
  const selectedLabel = $swatch.attr("aria-label");
  const variantId = $swatch.data('variant-id');
  
  // Get all slides
  const $slides = $slider.find(".slide");
  let visibleCount = 0;
  
  // Only show slides that match the selected color exactly
  $slides.each(function(slideIndex) {
    const $slide = $(this);
    const slideColor = $slide.data("color");
    
    let shouldShow = false;
    
    if (selectedLabel && slideColor) {
      // Extract color part from swatch label (e.g., "Lh/White Chalk" -> "white chalk")
      const labelParts = selectedLabel.toLowerCase().split('/');
      const colorPart = labelParts.length > 1 ? labelParts[1].trim() : selectedLabel.toLowerCase();
      
      // Check if slide color contains this specific color
      shouldShow = slideColor.toLowerCase().includes(colorPart);
    }
    
    $slide.toggle(shouldShow);

    if (shouldShow) {
      visibleCount++;
    }
  });
  
  // Re-initialize slider with filtered slides
  if (visibleCount > 0) {
    // ✅ FIXED: Check if slider exists and is initialized before calling unslick
    if ($slider.length && $slider.hasClass("slick-initialized")) {
      try {
        $slider.slick("unslick");
      } catch (error) {
        console.warn('Error unslicking slider:', error);
        // If unslick fails, try to remove slick classes manually
        $slider.removeClass('slick-initialized slick-slider');
        $slider.find('.slick-list, .slick-track').remove();
        $slider.find('.slick-prev, .slick-next').remove();
      }
    }

    // ✅ ADDITIONAL CHECK: Ensure slider still exists before reinitializing
    if ($slider.length) {
      $slider.slick({
        rtl: isRTL,
        slidesToShow: 1,
        slidesToScroll: 1,
        infinite: false,
        arrows: visibleCount > 1,
        dots: false,
        prevArrow: `
          <button type="button" class="slick-prev" aria-label="Previous">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <polyline points="15 18 9 12 15 6"></polyline>
            </svg>
          </button>
        `,
        nextArrow: `
          <button type="button" class="slick-next" aria-label="Next">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <polyline points="9 18 15 12 9 6"></polyline>
            </svg>
          </button>
        `,
        responsive: [
          {
            breakpoint: 768,
            settings: {
              arrows: false,
            },
          },
          {
            breakpoint: 480,
            settings: {
              arrows: false,
            },
          },
        ],
      });

      // Update indicators
      setTimeout(function () {
        if ($slider.length && $slider.hasClass("slick-initialized")) {
          $slider.slick("slickGoTo", 0);
          const $indicator = $slider.closest('.card-wrapper').find('.variant-slider-indicator');
          renderVariantIndicators($slider, $indicator);
        }
      }, 10);
    }
  }
}

// Function to update product links only
function updateProductLinks($card, variantId) {
  const productHandle = $card.data('product-handle') || extractProductHandleFromUrl($card);
  
  if (productHandle && variantId) {
    const newUrl = `/products/${productHandle}?variant=${variantId}`;
    
    // Update product title links and main product links, but exclude wishlist and action buttons
    const $productLinks = $card.find('a[href*="/products/"]:not(.wishlist-btn):not([data-wishlist]):not(.btn-wishlist):not(.quick-view):not([data-action]):not(.add-to-cart)');
    
    $productLinks.each(function() {
      const $link = $(this);
      // Only update if it's actually a product link
      if ($link.attr('href') && $link.attr('href').includes('/products/')) {
        $link.attr('href', newUrl);
      }
    });
    
    // Update dynamic variant links specifically
    const $variantLinks = $card.find('.js-dynamic-variant-link');
    $variantLinks.attr('href', newUrl);
  }
}

// Helper function to extract product handle from URL
function extractProductHandleFromUrl($card) {
  const $productLink = $card.find('a[href*="/products/"]').first();
  if ($productLink.length) {
    const href = $productLink.attr('href');
    const match = href.match(/\/products\/([^\/\?]+)/);
    return match ? match[1] : null;
  }
  return null;
}

// Init on DOM ready and section reload
document.addEventListener("DOMContentLoaded", initVariantSliders);
document.addEventListener("shopify:section:load", initVariantSliders);

function renderVariantIndicators($slider, $container) {
  if (!$container.length) return;
  
  $container.empty();

  const visibleSlides = $slider.find('.slide:visible').length;
  const maxBars = 5;

  for (let i = 0; i < Math.min(visibleSlides, maxBars); i++) {
    $container.append(`<span class="bar-dot" data-index="${i}"></span>`);
  }

  if ($container.children().length > 0) {
    $container.children().eq(0).addClass('active');
  }
}

function initSwatchSliders() {
  const isRTL = document.documentElement.getAttribute("dir") === "rtl";

  $(".swatch-slider .swatch-list")
    .not(".slick-initialized")
    .slick({
      rtl: isRTL,
      slidesToShow: 5,
      slidesToScroll: 1,
      arrows: true,
      infinite: false,
      prevArrow: `
        <button type="button" class="slick-prev" aria-label="Previous">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <polyline points="15 18 9 12 15 6"></polyline>
          </svg>
        </button>
      `,
      nextArrow: `
        <button type="button" class="slick-next" aria-label="Next">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <polyline points="9 18 15 12 9 6"></polyline>
          </svg>
        </button>
      `,
      responsive: [
        {
          breakpoint: 768,
          settings: {
            slidesToShow: 4,
            arrows: true,
          },
        },
        {
          breakpoint: 480,
          settings: {
            slidesToShow: 4,
            arrows: true,
          },
        },
      ],
    });
}

function initSwatchImageSwap() {
  let observers = [];

  document.querySelectorAll(".card-product-wrapper, .product-card-wrapper, .card-wrapper").forEach(function (card) {
    let imgEl = card.querySelector(".main-product-image");
    let videoEl = card.querySelector("video");
    const swatches = card.querySelectorAll(".js-variant-swatch");
    const container = card.querySelector(".media--transparent");

    if (!container || swatches.length === 0) return;

    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!videoEl) return;
        if (entry.isIntersecting) {
          const playPromise = videoEl.play();
          if (playPromise !== undefined) {
            playPromise.catch((err) => {});
          }
        } else {
          videoEl.pause();
        }
      });
    }, { threshold: 0.25 });

    if (videoEl) observer.observe(videoEl);

    swatches.forEach((swatch) => {
      swatch.removeEventListener("click", swatch._swatchClickHandler);
      
      swatch._swatchClickHandler = function (e) {
        if (e.cancelable) e.preventDefault();

        const mediaUrl = swatch.getAttribute("data-variant-image");
        if (!mediaUrl) return;

        const isVideo = /\.(mp4|webm|ogg)$/i.test(mediaUrl);

        if (isVideo) {
          if (imgEl) imgEl.style.display = "none";

          if (!videoEl) {
            videoEl = document.createElement("video");
            videoEl.classList.add("main-product-image");
            videoEl.setAttribute("muted", "");
            videoEl.setAttribute("autoplay", "");
            videoEl.setAttribute("loop", "");
            videoEl.setAttribute("playsinline", "");
            videoEl.setAttribute("preload", "none");
            videoEl.setAttribute("controls", "false");
            videoEl.style.width = "100%";
            container.appendChild(videoEl);
            observer.observe(videoEl);
          }

          videoEl.setAttribute("src", mediaUrl);
          videoEl.style.display = "block";
          videoEl.load();
          const playPromise = videoEl.play();
          if (playPromise !== undefined) {
            playPromise.catch((err) => {});
          }
        } else {
          if (videoEl) {
            videoEl.pause();
            videoEl.style.display = "none";
          }

          if (!imgEl) {
            imgEl = document.createElement("img");
            imgEl.classList.add("main-product-image");
            imgEl.style.width = "100%";
            imgEl.alt = "Variant Image";
            container.appendChild(imgEl);
          }

          imgEl.src = mediaUrl;
          imgEl.srcset = "";
          imgEl.style.display = "block";
        }
      };

      swatch.addEventListener("click", swatch._swatchClickHandler);
    });

    observers.push(observer);
  });
}

function initVariantLinkUpdater() {
  document.querySelectorAll('.card-product-wrapper, .product-card-wrapper, .card-wrapper').forEach(function (card) {
    const swatches = card.querySelectorAll('.js-variant-swatch');
    const variantLink = card.querySelector('.js-dynamic-variant-link');
    const variantInput = card.querySelector('input.product-variant-id');

    if (!variantLink) return;

    swatches.forEach(function (swatch) {
      swatch.removeEventListener('click', swatch._linkUpdateHandler);
      
      swatch._linkUpdateHandler = function () {
        const variantId = this.dataset.variantId;
        const baseUrl = variantLink.getAttribute('data-base-url');
        if (!variantId || !baseUrl) return;

        variantLink.setAttribute('href', `${baseUrl}?variant=${variantId}`);
        if (variantInput) variantInput.value = variantId;
      };

      swatch.addEventListener('click', swatch._linkUpdateHandler);
    });
  });
}

function initializeCustomDropdowns() {
  document.querySelectorAll('[data-dropdown]').forEach((dropdown) => {
    if (dropdown.dataset.bound === 'true') return;
    dropdown.dataset.bound = 'true';

    const toggle = dropdown.querySelector('[data-toggle]');
    const labelSpan = toggle.querySelector('.dropdown-label');
    const input = dropdown.querySelector('input[name="sort_by"]');
    const items = dropdown.querySelectorAll('.dropdown-item');

    let closeTimer = null;

    dropdown.addEventListener('mouseenter', () => {
      clearTimeout(closeTimer);
      dropdown.classList.add('open');
    });

    dropdown.addEventListener('mouseleave', () => {
      closeTimer = setTimeout(() => {
        dropdown.classList.remove('open');
      }, 200);
    });

    items.forEach((item) => {
      item.addEventListener('click', (e) => {
        e.preventDefault();
        const value = item.getAttribute('data-value');
        const label = item.textContent.trim();

        input.value = value;
        if (labelSpan) labelSpan.textContent = label;

        items.forEach((el) => el.classList.remove('is-active'));
        item.classList.add('is-active');

        dropdown.classList.remove('open');

        input.closest('form').dispatchEvent(new Event('input', { bubbles: true }));
      });
    });
  });
}

document.addEventListener('DOMContentLoaded', initializeCustomDropdowns);

function initVariantModals() {
  // Open Modal
  document.querySelectorAll('.open-variant-modal').forEach(button => {
    if (button.dataset.variantModalBound === 'true') return;
    button.dataset.variantModalBound = 'true';

    button.addEventListener('click', function () {
      const modalId = this.dataset.modalId;
      const modal = document.getElementById(modalId);

      document.querySelectorAll('.variant-select-modal').forEach(m => {
        if (m !== modal) closeModal(m);
      });

      if (modal) {
        modal.style.display = 'flex';
        setTimeout(() => modal.classList.add('modal-visible'), 10);
        this.classList.add('modal-open-hide');
      } else {
        console.error('Modal not found:', modalId);
      }
    });
  });

  // Close Modal on close button
  document.querySelectorAll('.close-modal').forEach(button => {
    if (button.dataset.variantModalBound === 'true') return;
    button.dataset.variantModalBound = 'true';

    button.addEventListener('click', function () {
      const modal = this.closest('.variant-select-modal');
      closeModal(modal);
    });
  });

  // Size swatch selection in modal — one add only
  document.querySelectorAll('.size-swatch').forEach(swatch => {
    if (swatch.dataset.variantModalBound === 'true') return;
    swatch.dataset.variantModalBound = 'true';

    swatch.addEventListener('click', function () {
      if (this.disabled || this.classList.contains('disabled')) return;
      if (this.dataset.adding === 'true') return;
      this.dataset.adding = 'true';

      const variantId = this.getAttribute('data-variant-id') || this.dataset.variantId;
      if (!variantId) {
        this.dataset.adding = 'false';
        return;
      }

      const modal = this.closest('.variant-select-modal');
      if (!modal) {
        this.dataset.adding = 'false';
        return;
      }

      const variantInput = modal.querySelector('input[name="id"].product-variant-id');
      if (variantInput) {
        variantInput.value = variantId;
        variantInput.setAttribute('value', variantId);
      }

      const modalId = modal.id;
      const openerButton = document.querySelector(`.open-variant-modal[data-modal-id="${modalId}"]`);
      if (openerButton) {
        openerButton.setAttribute('data-variant-id', variantId);
      }

      modal.querySelectorAll('.size-swatch').forEach(btn => btn.classList.remove('active'));
      this.classList.add('active');

      const form = modal.querySelector('form');
      const productForm = modal.querySelector('product-form');
      setTimeout(() => {
        try {
          if (form) {
            // Prefer AJAX product-form path; avoid native submit double-posts
            if (typeof form.requestSubmit === 'function') {
              form.requestSubmit();
            } else if (productForm && productForm.querySelector('[type="submit"]')) {
              productForm.querySelector('[type="submit"]').click();
            } else {
              form.submit();
            }
          }
        } finally {
          closeModal(modal);
          setTimeout(() => {
            this.dataset.adding = 'false';
          }, 1000);
        }
      }, 50);
    });
  });

  if (!window.__variantModalsDocBound) {
    window.__variantModalsDocBound = true;

    document.addEventListener('click', function (event) {
      document.querySelectorAll('.variant-select-modal').forEach(modal => {
        const isOpen = modal.style.display === 'flex';
        const isClickInside = modal.contains(event.target);
        const isOpener = event.target.closest('.open-variant-modal');

        if (isOpen && !isClickInside && !isOpener) {
          closeModal(modal);
        }
      });
    });

    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' || event.key === 'Esc') {
        document.querySelectorAll('.variant-select-modal').forEach(modal => {
          const isOpen = modal.style.display === 'flex';
          if (isOpen) closeModal(modal);
        });
      }
    });
  }
}


// ✅ Close modal helper function
function closeModal(modal) {
  if (!modal) return;
  modal.style.display = 'none';
  modal.classList.remove('modal-visible');

  const modalId = modal.id;
  const openerButton = document.querySelector(`.open-variant-modal[data-modal-id="${modalId}"]`);
  if (openerButton) {
    openerButton.classList.remove('modal-open-hide');
  }
}

function reInitAll() {
  initSwatchImageSwap();
  initSwatchSliders();
  initVariantSliders();
  initVariantLinkUpdater();
  initVariantModals();
  initializeCustomDropdowns();
  checkAddToCartButtonStates();
}


document.addEventListener("DOMContentLoaded", reInitAll);
document.addEventListener("shopify:section:load", reInitAll);

document.addEventListener("DOMContentLoaded", function () {
  var endlessScroll = new Ajaxinate({
    container: '#product-grid',
    pagination: '.infinite_next',
    method: 'scroll',
    offset: 0,
    loadingText: "Loading more...",
    callback: function () {
      setTimeout(() => {
        reInitAll();
        if (typeof autoSelectVariants === 'function') {
          setTimeout(autoSelectVariants, 1200);
        }
        if (typeof window.syncPriceSortCards === 'function') {
          setTimeout(window.syncPriceSortCards, 1300);
        }
      }, 100);
    }
  });
});
