(function () {
  function init(root) {
    if (!root || root.dataset.ksPdpReady === "true") return;
    root.dataset.ksPdpReady = "true";
    var chosenSize = null;

    function sizeField() {
      return root.querySelector("[data-ks-size]");
    }

    function availability() {
      return root.querySelector("[data-ks-availability]");
    }

    function setOpen(panel, open) {
      if (!panel) return;
      panel.classList.toggle("is-open", open);
    }

    function showPickup(show) {
      var box = availability();
      if (!box) return;
      box.classList.toggle("is-selected", show);
      setOpen(box.querySelector("[data-ks-availability-prompt]"), !show);
      setOpen(box.querySelector("[data-ks-availability-pickup]"), show);
    }

    function sizeScrollDirection(track) {
      return getComputedStyle(track).direction === "rtl" ? -1 : 1;
    }

    function updateSizeNav(track) {
      var field = sizeField();
      if (!field) return;
      track = track || field.querySelector("[data-ks-size-track]");
      var prev = field.querySelector("[data-ks-size-prev]");
      var next = field.querySelector("[data-ks-size-next]");
      if (!track || !prev || !next) return;
      var max = track.scrollWidth - track.clientWidth;
      var overflow = max > 8;
      var offset = track.scrollLeft * sizeScrollDirection(track);
      var atStart = !overflow || offset <= 2;
      var atEnd = !overflow || offset >= max - 2;
      field.classList.toggle("is-scrollable", overflow);
      field.classList.toggle("is-at-start", atStart);
      field.classList.toggle("is-at-end", atEnd);
      prev.disabled = atStart;
      next.disabled = atEnd;
    }

    function bindTrack() {
      var field = sizeField();
      var track = field && field.querySelector("[data-ks-size-track]");
      if (!track || track.dataset.ksBound === "true") return;
      track.dataset.ksBound = "true";
      track.addEventListener(
        "scroll",
        function () {
          updateSizeNav(track);
        },
        { passive: true }
      );
    }

    function bootSize() {
      var field = sizeField();
      if (!field) {
        showPickup(true);
        return;
      }
      if (field.dataset.ksBooted === "true") {
        updateSizeNav();
        return;
      }
      field.dataset.ksBooted = "true";
      var checked = field.querySelector('input[type="radio"]:checked');
      var keepSelection = checked && !checked.disabled && (checked.dataset.optionValueId || checked.value) === chosenSize;
      var slot = field.querySelector("[data-selected-value]");
      if (!keepSelection) {
        chosenSize = null;
        if (checked) checked.checked = false;
      }
      if (slot) slot.textContent = keepSelection ? checked.value : slot.dataset.sizePlaceholder;
      field.classList.toggle("is-chosen", !!keepSelection);
      showPickup(!!keepSelection);
      bindTrack();
      updateSizeNav();
    }

    root.addEventListener("click", function (event) {
      var prev = event.target.closest("[data-ks-size-prev]");
      var next = event.target.closest("[data-ks-size-next]");
      if (prev || next) {
        var field = (prev || next).closest("[data-ks-size]");
        var track = field && field.querySelector("[data-ks-size-track]");
        if (track) {
          track.scrollBy({
            left: (next ? 1 : -1) * sizeScrollDirection(track) * Math.max(140, track.clientWidth * 0.65),
            behavior: "smooth",
          });
        }
        return;
      }

      var guide = event.target.closest("[data-ks-size-guide]");
      if (guide) {
        var existing = root.querySelector("[data-coach-size-chart-open]");
        if (existing) {
          existing.click();
          return;
        }
        var sizeDialog = root.querySelector("[data-ks-size-dialog]");
        if (sizeDialog && typeof sizeDialog.showModal === "function") sizeDialog.showModal();
        return;
      }

      var change = event.target.closest("[data-ks-change-location]");
      if (change) {
        var locationDialog = root.querySelector("[data-ks-location-dialog]");
        var zipInput = locationDialog && locationDialog.querySelector('input[name="zip"]');
        var zipNow = root.querySelector("[data-ks-zip]");
        if (zipInput && zipNow) zipInput.value = zipNow.textContent.trim();
        if (locationDialog && typeof locationDialog.showModal === "function") locationDialog.showModal();
        return;
      }

      var pickupAdd = event.target.closest("[data-ks-pickup-add]");
      if (pickupAdd) {
        var submit = root.querySelector(".creator_Form .product-form__submit, .product-form__submit");
        if (submit) submit.click();
        return;
      }

    });

    function syncSaveButton() {
      var save = root.querySelector(".ks-pdp-save");
      if (!save) return;
      var handle = save.getAttribute("data-handle") || "";
      var title = save.getAttribute("data-title") || "";
      var saved = false;
      try {
        if (typeof getWishlist === "function") {
          saved = getWishlist().some(function (entry) {
            if (handle && entry.productHandle) return entry.productHandle === handle;
            return entry.productTitle === title;
          });
        }
      } catch (err) {}
      if (typeof renderKsPdpSaveButton === "function") {
        renderKsPdpSaveButton(save, saved);
      } else {
        save.setAttribute("aria-pressed", saved ? "true" : "false");
        save.classList.toggle("is-saved", saved);
        var saveLabel = save.querySelector("span");
        if (saveLabel) saveLabel.textContent = saved ? "Saved" : "Save";
      }
    }

    function keepSwatchVisible(box) {
      if (!box) return;
      var row = box.closest(".ks-swatch-row");
      if (!row) return;
      var rowRect = row.getBoundingClientRect();
      var boxRect = box.getBoundingClientRect();
      var pad = 16;
      if (boxRect.left < rowRect.left + 8) {
        row.scrollBy({ left: boxRect.left - rowRect.left - pad, behavior: "smooth" });
      } else if (boxRect.right > rowRect.right - 8) {
        row.scrollBy({ left: boxRect.right - rowRect.right + pad, behavior: "smooth" });
      }
    }

    root.addEventListener("change", function (event) {
      var input = event.target;
      if (input.matches('input[type="radio"]:checked') && input.closest("[data-ks-size]")) {
        chosenSize = input.dataset.optionValueId || input.value;
      }
    }, true);

    // The picker can be used before the deferred ProductInfo script subscribes.
    root.addEventListener("product-info:loaded", function (event) {
      if (event.target !== root || !chosenSize) return;
      var field = sizeField();
      var selected = field && field.querySelector('input[type="radio"]:checked');
      if (selected) selected.dispatchEvent(new Event("change", { bubbles: true }));
    });

    root.addEventListener("change", function (event) {
      var input = event.target;
      if (!input.matches || !input.matches('input[type="radio"]')) return;

      var box = input.closest(".swatch_P_box");
      if (box) {
        var scope = input.closest("fieldset") || root;
        scope.querySelectorAll(".swatch_P_box.active").forEach(function (el) {
          el.classList.remove("active");
        });
        box.classList.add("active");
        var raw = input.value || "";
        var pretty = raw.split("|").pop().trim();
        var selected = scope.querySelector(".ks-color-name") || scope.querySelector('[id^="selected-"]');
        if (selected && pretty) selected.textContent = pretty;
        requestAnimationFrame(function () {
          keepSwatchVisible(box);
        });
      }

      var field = input.closest("[data-ks-size]");
      if (!field || !input.checked) return;
      field.classList.add("is-chosen");
      field.dataset.ksBooted = "true";
      var slot = field.querySelector("[data-selected-value]");
      if (slot) slot.textContent = input.value;
      var sizeError = root.querySelector("[data-ks-atc-size-error]");
      if (sizeError) {
        sizeError.hidden = true;
        sizeError.classList.remove("is-attention");
      }
      showPickup(true);
    });

    root.addEventListener(
      "submit",
      function (event) {
        var form = event.target;
        if (!(form instanceof HTMLFormElement)) return;
        if (form.hasAttribute("data-ks-location-form")) {
          var submitter = event.submitter;
          if (submitter && submitter.value === "save") {
            var zipInput = form.querySelector('input[name="zip"]');
            var zip = zipInput ? zipInput.value.trim() : "";
            if (!/^\d{5}(-\d{4})?$/.test(zip)) {
              event.preventDefault();
              if (zipInput) {
                zipInput.setCustomValidity("Enter a 5-digit ZIP code.");
                zipInput.reportValidity();
              }
              return;
            }
            if (zipInput) zipInput.setCustomValidity("");
            var zipNow = root.querySelector("[data-ks-zip]");
            if (zipNow) zipNow.textContent = zip;
          }
          return;
        }
        if (!form.classList.contains("creator_Form") && form.getAttribute("data-type") !== "add-to-cart-form") return;
        var field = sizeField();
        if (!field || field.classList.contains("is-chosen")) {
          form.classList.add("is-loading");
          var submitBtn = form.querySelector(".product-form__submit");
          if (submitBtn) {
            submitBtn.classList.add("loading");
            var spinner = submitBtn.querySelector(".loading__spinner");
            if (spinner) spinner.classList.remove("hidden");
          }
          return;
        }
        event.preventDefault();
        event.stopPropagation();
        var sizeError = root.querySelector("[data-ks-atc-size-error]");
        if (sizeError) {
          sizeError.hidden = false;
          sizeError.classList.remove("is-attention");
          void sizeError.offsetWidth;
          sizeError.classList.add("is-attention");
        }
        var notice = root.querySelector(".ks-availability__notice");
        if (notice) {
          notice.classList.remove("is-attention");
          void notice.offsetWidth;
          notice.classList.add("is-attention");
        }
        var first = field.querySelector('input[type="radio"]:not(:disabled)');
        if (form.closest(".purchase_option.continue_bag.continue_mores")) {
          field.scrollIntoView({ block: "center" });
          if (first) first.focus({ preventScroll: true });
        } else if (first) {
          first.focus();
        }
      },
      true
    );

    function bindQty() {
      var qty = root.querySelector("[data-ks-qty]");
      if (!qty || qty.dataset.ksBound === "true") return;
      qty.dataset.ksBound = "true";
      var select = qty.querySelector("select.quantity__dropdown");
      var trigger = qty.querySelector("[data-ks-qty-trigger]");
      var valueEl = qty.querySelector("[data-ks-qty-value]");
      var menu = qty.querySelector("[data-ks-qty-menu]");
      if (!select || !trigger || !menu) return;

      function closeMenu() {
        menu.hidden = true;
        trigger.setAttribute("aria-expanded", "false");
        qty.classList.remove("is-open");
      }

      function openMenu() {
        menu.hidden = false;
        trigger.setAttribute("aria-expanded", "true");
        qty.classList.add("is-open");
        menu.style.setProperty("top", "100%", "important");
        menu.style.setProperty("bottom", "auto", "important");
        menu.style.setProperty("inset", "100% auto auto 0", "important");
        menu.style.setProperty("margin-top", "4px", "important");
        menu.style.setProperty("transform", "none", "important");
      }

      function setValue(val) {
        select.value = String(val);
        if (valueEl) valueEl.textContent = String(val);
        menu.querySelectorAll("[data-value]").forEach(function (item) {
          var on = item.getAttribute("data-value") === String(val);
          item.classList.toggle("is-selected", on);
          item.setAttribute("aria-selected", on ? "true" : "false");
        });
      }

      trigger.addEventListener("click", function (event) {
        event.preventDefault();
        event.stopPropagation();
        if (menu.hidden) openMenu();
        else closeMenu();
      });

      menu.addEventListener("click", function (event) {
        var item = event.target.closest("[data-value]");
        if (!item) return;
        event.preventDefault();
        setValue(item.getAttribute("data-value"));
        closeMenu();
      });

      document.addEventListener("click", function (event) {
        if (!qty.contains(event.target)) closeMenu();
      });

      setValue(select.value || "1");
    }

    bindQty();

    var submitBtnWatch = root.querySelector(".creator_Form .product-form__submit, .product-form__submit");
    if (submitBtnWatch && typeof MutationObserver !== "undefined") {
      new MutationObserver(function () {
        var form = submitBtnWatch.closest("form");
        if (!form) return;
        form.classList.toggle("is-loading", submitBtnWatch.classList.contains("loading"));
      }).observe(submitBtnWatch, { attributes: true, attributeFilter: ["class"] });
    }

    var observer = new MutationObserver(function () {
      cutoutMedia(root);
      var field = sizeField();
      if (!field) return;
      if (field.dataset.ksBooted === "true") {
        bindTrack();
        updateSizeNav();
        return;
      }
      bootSize();
    });

    observer.observe(root, { childList: true, subtree: true });

    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", function () {
        bootSize();
        syncSaveButton();
      });
    } else {
      bootSize();
      syncSaveButton();
    }

    window.setTimeout(syncSaveButton, 400);

    cutoutMedia(root);
    requestAnimationFrame(function () {
      keepSwatchVisible(root.querySelector(".swatch_P_box.active"));
    });

    window.addEventListener("resize", function () {
      updateSizeNav();
      keepSwatchVisible(root.querySelector(".swatch_P_box.active"));
    });
  }

  var cutoutCache = {};

  function cutoutUrl(url) {
    if (!url || cutoutCache[url]) return cutoutCache[url] || Promise.resolve(null);
    cutoutCache[url] = new Promise(function (resolve) {
      var img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = function () {
        try {
          resolve(backdropToAlpha(img));
        } catch (error) {
          resolve(null);
        }
      };
      img.onerror = function () {
        resolve(null);
      };
      img.src = url;
    });
    return cutoutCache[url];
  }

  function backdropToAlpha(img) {
    var maxEdge = 900;
    var scale = Math.min(1, maxEdge / Math.max(img.naturalWidth, img.naturalHeight));
    var w = Math.max(1, Math.round(img.naturalWidth * scale));
    var h = Math.max(1, Math.round(img.naturalHeight * scale));
    var canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    var ctx = canvas.getContext("2d", { willReadFrequently: true });
    ctx.drawImage(img, 0, 0, w, h);
    var image = ctx.getImageData(0, 0, w, h);
    var d = image.data;
    var samples = [];
    var stepX = Math.max(1, (w / 48) | 0);
    var stepY = Math.max(1, (h / 48) | 0);
    function take(x, y) {
      var i = (y * w + x) * 4;
      samples.push(d[i], d[i + 1], d[i + 2]);
    }
    for (var x = 0; x < w; x += stepX) {
      take(x, 0);
      take(x, h - 1);
    }
    for (var y = 0; y < h; y += stepY) {
      take(0, y);
      take(w - 1, y);
    }
    var count = samples.length / 3;
    if (!count) return null;
    var sr = 0;
    var sg = 0;
    var sb = 0;
    for (var s = 0; s < samples.length; s += 3) {
      sr += samples[s];
      sg += samples[s + 1];
      sb += samples[s + 2];
    }
    var br = sr / count;
    var bg = sg / count;
    var bb = sb / count;
    var variance = 0;
    for (s = 0; s < samples.length; s += 3) {
      variance += Math.abs(samples[s] - br) + Math.abs(samples[s + 1] - bg) + Math.abs(samples[s + 2] - bb);
    }
    variance /= samples.length;
    var brightness = (br + bg + bb) / 3;
    if (brightness < 165 || variance > 22) return null;
    var thresh = brightness > 215 ? 46 : 62;
    var seen = new Uint8Array(w * h);
    var stack = [];
    function consider(px, py) {
      if (px < 0 || py < 0 || px >= w || py >= h) return;
      var idx = py * w + px;
      if (seen[idx]) return;
      seen[idx] = 1;
      var i = idx * 4;
      var dist = Math.hypot(d[i] - br, d[i + 1] - bg, d[i + 2] - bb);
      var white = Math.hypot(d[i] - 255, d[i + 1] - 255, d[i + 2] - 255);
      if (dist <= thresh || white <= 28) stack.push(idx);
    }
    for (x = 0; x < w; x++) {
      consider(x, 0);
      consider(x, h - 1);
    }
    for (y = 0; y < h; y++) {
      consider(0, y);
      consider(w - 1, y);
    }
    while (stack.length) {
      var idx = stack.pop();
      var i = idx * 4;
      var dist = Math.hypot(d[i] - br, d[i + 1] - bg, d[i + 2] - bb);
      var feather = thresh * 0.7;
      d[i + 3] = dist <= feather ? 0 : Math.round(255 * ((dist - feather) / (thresh - feather)));
      var px = idx % w;
      var py = (idx / w) | 0;
      consider(px + 1, py);
      consider(px - 1, py);
      consider(px, py + 1);
      consider(px, py - 1);
    }
    ctx.putImageData(image, 0, 0);
    var minX = w;
    var minY = h;
    var maxX = 0;
    var maxY = 0;
    var found = false;
    for (y = 0; y < h; y++) {
      for (x = 0; x < w; x++) {
        if (d[(y * w + x) * 4 + 3] > 24) {
          found = true;
          if (x < minX) minX = x;
          if (y < minY) minY = y;
          if (x > maxX) maxX = x;
          if (y > maxY) maxY = y;
        }
      }
    }
    if (!found) return canvas.toDataURL("image/png");
    var pad = Math.round(Math.max(w, h) * 0.06);
    minX = Math.max(0, minX - pad);
    minY = Math.max(0, minY - pad);
    maxX = Math.min(w - 1, maxX + pad);
    maxY = Math.min(h - 1, maxY + pad);
    var cw = maxX - minX + 1;
    var ch = maxY - minY + 1;
    var cropped = document.createElement("canvas");
    cropped.width = cw;
    cropped.height = ch;
    cropped.getContext("2d").drawImage(canvas, minX, minY, cw, ch, 0, 0, cw, ch);
    return cropped.toDataURL("image/png");
  }

  function cutoutMedia(root) {
    if (!root) return;
    if (window.matchMedia && window.matchMedia("(max-width: 749px)").matches) return;
    root.querySelectorAll(".swatch_P_box label.shoeas, .swatch_P_box label.color-swatch").forEach(function (label) {
      if (label.dataset.ksCutout === "1") return;
      var match = (label.style.backgroundImage || "").match(/url\((['"]?)(.*?)\1\)/);
      if (!match || !match[2]) return;
      label.dataset.ksCutout = "1";
      cutoutUrl(match[2]).then(function (png) {
        if (!png) return;
        label.style.backgroundImage = "url(" + png + ")";
        label.classList.add("is-cutout");
      });
    });
  }

  function start() {
    var roots = document.querySelectorAll("product-info.ks-pdp");
    if (!roots.length) roots = document.querySelectorAll(".ks-pdp");
    roots.forEach(init);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
})();
