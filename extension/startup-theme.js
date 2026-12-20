// The extension CSP disallows inline scripts; run this before the stylesheets.
(() => {
  try {
    const preference = localStorage.getItem('nookmark-startup-theme');
    if (preference === 'dark' || preference === 'light' || preference === 'system') {
      document.documentElement.dataset.theme = preference === 'system'
        ? (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
        : preference;
    }
  } catch {} // chrome.storage.sync still applies the definitive theme during init.
})();
