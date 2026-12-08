/*
 * Store Locator: independent Arabic live-hours updater.
 * Reads hours stored in the Store Locator Pages section itself; no extra settings.
 * Loaded as a theme asset so translation/locale DOM processing cannot prevent
 * the inline section script from being the only source of dynamic status.
 */
(function () {
  'use strict';
  if (window.__coachArabicStoreHoursAssetReady) return;
  window.__coachArabicStoreHoursAssetReady = true;

  var DAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
  var ABBR = {
    'UTC': 'UTC',
    'Asia/Riyadh': 'AST',
    'Asia/Dubai': 'GST',
    'Asia/Karachi': 'PKT',
    'Africa/Johannesburg': 'SAST'
  };

  function isArabicPage() {
    return /^\/ar(?:\/|$)/i.test(window.location.pathname) ||
      /^ar(?:-|$)/i.test(document.documentElement.lang || '') ||
      Boolean(document.querySelector('.store-hero-shell[lang="ar"]'));
  }

  function normalize(value) {
    return String(value == null ? '' : value)
      .replace(/[\u0660-\u0669]/g, function (ch) { return String(ch.charCodeAt(0) - 0x0660); })
      .replace(/[\u06F0-\u06F9]/g, function (ch) { return String(ch.charCodeAt(0) - 0x06f0); })
      .replace(/[\u064B-\u065F\u0670\u200E\u200F\u061C]/g, '')
      .replace(/\u00A0/g, ' ')
      .replace(/قبل الظهر|صباحا?|صباح/g, ' AM')
      .replace(/بعد الظهر|مساء/g, ' PM')
      .replace(/A\.?\s*M\.?/ig, 'AM')
      .replace(/P\.?\s*M\.?/ig, 'PM')
      .trim();
  }

  function toMinutes(value) {
    var time = normalize(value);
    var match = time.match(/^(\d{1,2})\s*[:：]\s*(\d{1,2})\s*(AM|PM|ص|م)?\s*\.?$/i);
    if (!match) return null;
    var hour = Number(match[1]);
    var minute = Number(match[2]);
    var period = (match[3] || '').toUpperCase();
    if (minute > 59) return null;
    if (period) {
      if (hour < 1 || hour > 12) return null;
      hour = (hour % 12) + ((period === 'PM' || period === 'م') ? 12 : 0);
    } else if (hour > 23) {
      return null;
    }
    return hour * 60 + minute;
  }

  function displayTime(value) {
    var minutes = toMinutes(value);
    if (minutes === null) return String(value || '').trim();
    var h24 = Math.floor(minutes / 60);
    var h12 = h24 % 12 || 12;
    var result = String(h12).padStart(2, '0') + ':' + String(minutes % 60).padStart(2, '0');
    return result.replace(/\d/g, function (digit) { return '٠١٢٣٤٥٦٧٨٩'.charAt(Number(digit)); }) +
      (h24 >= 12 ? ' م' : ' ص');
  }

  function dayHours(times, day) {
    var value = times[day];
    if (typeof value !== 'string' || value.indexOf('|') === -1) return null;
    var pair = value.split('|');
    var opening = pair[0].trim();
    var closing = pair[1].trim();
    var start = toMinutes(opening);
    var end = toMinutes(closing);
    if (start === null || end === null) return null;
    return { opening: opening, closing: closing, start: start, end: end, overnight: end <= start };
  }

  function storeClock(zone) {
    var fmt = new Intl.DateTimeFormat('en-US', {
      timeZone: zone,
      weekday: 'long',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
      timeZoneName: 'short'
    });
    var fields = {};
    fmt.formatToParts(new Date()).forEach(function (part) { fields[part.type] = part.value; });
    return {
      index: DAYS.indexOf(String(fields.weekday || '').toLowerCase()),
      minutes: Number(fields.hour) * 60 + Number(fields.minute),
      label: fields.timeZoneName || ''
    };
  }

  function renderStatus(status) {
    if (status.getAttribute('data-status-locked') === '1' || status.getAttribute('data-renovation') === '1') return;
    if (status.getAttribute('data-store-found') !== 'true') return;

    var times;
    try { times = JSON.parse(status.getAttribute('data-times') || '{}'); }
    catch (err) { return; }

    var zone = status.getAttribute('data-timezone') || 'Asia/Riyadh';
    var clock;
    try { clock = storeClock(zone); }
    catch (err) { zone = 'Asia/Riyadh'; clock = storeClock(zone); }
    var index = Math.max(0, clock.index);
    var tzLabel = status.getAttribute('data-timezone-abbreviation') || ABBR[zone] || clock.label;
    var suffix = tzLabel ? ' ' + tzLabel : '';
    var today = dayHours(times, DAYS[index]);
    var yesterday = dayHours(times, DAYS[(index + 6) % 7]);
    var closing = null;
    var opening = null;
    var opened = false;

    if (today && clock.minutes >= today.start && (today.overnight || clock.minutes < today.end)) {
      closing = today.closing;
      opened = true;
    } else if (yesterday && yesterday.overnight && clock.minutes < yesterday.end) {
      closing = yesterday.closing;
      opened = true;
    }

    if (!opened) {
      if (today && clock.minutes < today.start) opening = today.opening;
      if (!opening) {
        for (var offset = 1; offset <= 7; offset++) {
          var next = dayHours(times, DAYS[(index + offset) % 7]);
          if (next) { opening = next.opening; break; }
        }
      }
    }

    var message;
    if (opened) message = 'مفتوح - يغلق الساعة ' + displayTime(closing) + suffix;
    else if (opening) message = 'مغلق - يفتح الساعة ' + displayTime(opening) + suffix;
    else message = 'ساعات العمل غير متوفرة';

    if (status.textContent.trim() !== message) status.textContent = message;
    status.classList.toggle('open', opened);
    status.classList.toggle('closed', !opened);
  }

  var observed = typeof WeakSet !== 'undefined' ? new WeakSet() : null;
  var observer = typeof MutationObserver !== 'undefined' ? new MutationObserver(function () {
    refresh();
  }) : null;

  function refresh() {
    if (!isArabicPage()) return;
    var elements = document.querySelectorAll('.store-hero__card .store-status[data-times]');
    for (var i = 0; i < elements.length; i++) {
      var el = elements[i];
      try { renderStatus(el); } catch (e) { /* Other storefront features should not be affected. */ }
      if (observer && observed && !observed.has(el)) {
        observed.add(el);
        observer.observe(el, { childList: true, subtree: true, characterData: true });
      }
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', refresh, { once: true });
  } else {
    refresh();
  }
  window.addEventListener('pageshow', refresh);
  document.addEventListener('shopify:section:load', refresh);
  // In case the locale app replaces the status node later, and to keep hours live.
  window.setInterval(refresh, 30000);
})();
