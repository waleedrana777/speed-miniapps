(function () {
  'use strict';
  var KEY = 'ptw_theme';

  function apply(stored) {
    if (stored === 'dark') {
      document.documentElement.setAttribute('data-theme', 'dark');
    } else {
      document.documentElement.removeAttribute('data-theme');
    }
  }

  try {
    apply(localStorage.getItem(KEY));
  } catch (e) {}

  function label() {
    return document.documentElement.getAttribute('data-theme') === 'dark' ? 'Light' : 'Dark';
  }

  function toggle() {
    var dark = document.documentElement.getAttribute('data-theme') === 'dark';
    var next = dark ? 'light' : 'dark';
    try {
      if (next === 'dark') {
        localStorage.setItem(KEY, 'dark');
      } else {
        localStorage.removeItem(KEY);
      }
    } catch (e) {}
    apply(next === 'dark' ? 'dark' : null);
    var btn = document.querySelector('.ptw-theme-btn');
    if (btn) {
      btn.textContent = label();
      btn.setAttribute('aria-pressed', next === 'dark' ? 'true' : 'false');
    }
  }

  document.addEventListener('DOMContentLoaded', function () {
    if (document.querySelector('.ptw-theme-btn')) return;
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'btn primary ptw-theme-btn';
    b.textContent = label();
    b.setAttribute('aria-label', 'Toggle dark theme');
    b.setAttribute('aria-pressed', document.documentElement.getAttribute('data-theme') === 'dark' ? 'true' : 'false');
    b.style.cssText = 'position:fixed;bottom:20px;right:20px;z-index:9999;padding:10px 16px;font-size:14px;';
    b.addEventListener('click', toggle);
    document.body.appendChild(b);
  });
})();
