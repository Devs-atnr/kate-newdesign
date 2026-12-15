(function () {
  function init(root) {
    if (!root || root.dataset.ksPdpReady === "true") return;
    root.dataset.ksPdpReady = "true";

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

    function updateSizeNav(track) {
      var field = sizeField();
      if (!field) return;
      track = track || field.querySelector("[data-ks-size-track]");
      var prev = field.querySelector("[data-ks-size-prev]");
      var next = field.querySelector("[data-ks-size-next]");
      if (!track || !prev || !next) return;
      var max = track.scrollWidth - track.clientWidth;
      var overflow = max > 8;
      field.classList.toggle("is-scrollable", overflow);
      prev.disabled = !overflow || track.scrollLeft <= 2;
      next.disabled = !overflow || track.scrollLeft >= max - 2;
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
      var preset = /[?&]variant=/.test(window.location.search);
      var checked = field.querySelector('input[type="radio"]:checked');
      var slot = field.querySelector("[data-selected-value]");
      if (preset && checked) {
        field.classList.add("is-chosen");
        if (slot) slot.textContent = checked.value;
        showPickup(true);
      } else {
        field.querySelectorAll('input[type="radio"]').forEach(function (input) {
          input.checked = false;
        });
        if (slot) slot.textContent = "";
        field.classList.remove("is-chosen");
        showPickup(false);
      }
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
            left: (next ? 1 : -1) * Math.max(140, track.clientWidth * 0.65),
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

      var save = event.target.closest(".ks-pdp-save");
      if (save && root.contains(save)) {
        var pressed = save.getAttribute("aria-pressed") === "true";
        save.setAttribute("aria-pressed", pressed ? "false" : "true");
        save.classList.toggle("is-saved", !pressed);
      }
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
        var selected = scope.querySelector('[id^="selected-"]');
        if (selected && pretty) selected.textContent = " " + pretty;
      }

      var field = input.closest("[data-ks-size]");
      if (!field) return;
      field.classList.add("is-chosen");
      field.dataset.ksBooted = "true";
      var slot = field.querySelector("[data-selected-value]");
      if (slot) slot.textContent = input.value;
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
        if (!field || field.classList.contains("is-chosen")) return;
        event.preventDefault();
        event.stopPropagation();
        var notice = root.querySelector(".ks-availability__notice");
        if (notice) {
          notice.classList.remove("is-attention");
          void notice.offsetWidth;
          notice.classList.add("is-attention");
        }
        var first = field.querySelector('input[type="radio"]:not(:disabled)');
        if (first) first.focus();
      },
      true
    );

    var observer = new MutationObserver(function () {
      var field = sizeField();
      if (!field) return;
      if (field.dataset.ksBooted === "true") {
        bindTrack();
        updateSizeNav();
        return;
      }
      var chosen = availability() && availability().classList.contains("is-selected");
      var checked = field.querySelector('input[type="radio"]:checked');
      if (chosen && checked) {
        field.classList.add("is-chosen");
        field.dataset.ksBooted = "true";
        var slot = field.querySelector("[data-selected-value]");
        if (slot && !slot.textContent.trim()) slot.textContent = checked.value;
        bindTrack();
        updateSizeNav();
        return;
      }
      bootSize();
    });

    observer.observe(root, { childList: true, subtree: true });

    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", bootSize);
    } else {
      bootSize();
    }

    window.addEventListener("resize", function () {
      updateSizeNav();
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
