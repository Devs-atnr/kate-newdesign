(function () {
  'use strict';

  if (window.__coachScriptGate) return;
  window.__coachScriptGate = true;

  var HEAVY_RE = /kiwisizing|SizingPlugin|klaviyo|judgeme|judge\.me|lably|product-labels-and-badges|insurance-widget|langify-lib|ip-blocker|inventory-info|shopify_v2_leex|locationinventory|snapchat\.com\/shopify|nice-team\.net|kimonix|onsite\/js|ins-theme-app/i;

  window.__coachDelayedSrcs = window.__coachDelayedSrcs || [];
  window.appScriptsLoaded = false;

  function isHeavy(src) {
    return !!(src && HEAVY_RE.test(src));
  }

  function neuter(script) {
    if (!script || script.tagName !== 'SCRIPT' || script.dataset.coachKeep === '1') return;
    if (window.appScriptsLoaded) return;
    var src = script.getAttribute('src') || script.src || '';
    if (!isHeavy(src)) return;
    if (script.getAttribute('data-delayed-src')) return;

    script.setAttribute('data-delayed-src', src);
    script.type = 'text/lazyloadscript';
    try {
      script.removeAttribute('src');
      script.src = '';
    } catch (e) {}
    window.__coachDelayedSrcs.push(src);
  }

  function scan(root) {
    if (!root) return;
    if (root.tagName === 'SCRIPT') neuter(root);
    if (root.querySelectorAll) {
      root.querySelectorAll('script[src],script[data-delayed-src]').forEach(neuter);
    }
  }

  // Catch parser-inserted + late-injected scripts as early as possible
  try {
    new MutationObserver(function (mutations) {
      for (var i = 0; i < mutations.length; i++) {
        var nodes = mutations[i].addedNodes;
        for (var j = 0; j < nodes.length; j++) scan(nodes[j]);
      }
    }).observe(document.documentElement, { childList: true, subtree: true });
  } catch (e) {}

  // Catch ScriptTag loaders that set script.src in JS
  try {
    var create = document.createElement.bind(document);
    document.createElement = function (tag, opts) {
      var el = create(tag, opts);
      if (String(tag).toLowerCase() === 'script') {
        var desc = Object.getOwnPropertyDescriptor(HTMLScriptElement.prototype, 'src');
        if (desc && desc.set) {
          Object.defineProperty(el, 'src', {
            configurable: true,
            enumerable: true,
            get: function () {
              return desc.get.call(this);
            },
            set: function (value) {
              if (!window.appScriptsLoaded && isHeavy(String(value || ''))) {
                this.setAttribute('data-delayed-src', String(value));
                this.type = 'text/lazyloadscript';
                window.__coachDelayedSrcs.push(String(value));
                return;
              }
              desc.set.call(this, value);
            }
          });
        }
      }
      return el;
    };
  } catch (e) {}

  var rawAppend = Element.prototype.appendChild;
  var rawInsert = Element.prototype.insertBefore;
  Element.prototype.appendChild = function (child) {
    scan(child);
    return rawAppend.call(this, child);
  };
  Element.prototype.insertBefore = function (child, ref) {
    scan(child);
    return rawInsert.call(this, child, ref);
  };
})();
