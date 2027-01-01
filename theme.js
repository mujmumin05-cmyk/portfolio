// Light and dark theme, shared by all pages and remembered between visits.
// Loaded in <head> so a dark page never flashes white first.

(function () {
  const KEY = 'portfolio-theme';
  const root = document.documentElement;

  function paint(theme) {
    root.dataset.theme = theme === 'dark' ? 'dark' : 'light';
    document.querySelectorAll('[data-theme-option]').forEach((button) => {
      button.setAttribute('aria-pressed', String(button.dataset.themeOption === root.dataset.theme));
    });
  }

  let saved = null;
  try {
    saved = localStorage.getItem(KEY);
  } catch {}
  paint(saved);

  document.addEventListener('DOMContentLoaded', () => paint(root.dataset.theme));

  document.addEventListener('click', (event) => {
    const button = event.target.closest('[data-theme-option]');
    if (!button) return;
    paint(button.dataset.themeOption);
    try {
      localStorage.setItem(KEY, root.dataset.theme);
    } catch {}
  });

  // Keeps other open tabs in step
  window.addEventListener('storage', (event) => {
    if (event.key === KEY) paint(event.newValue);
  });
})();
