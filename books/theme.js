/* Apply the saved theme before first paint (avoids a flash). */
(function () {
  try {
    var t = localStorage.getItem('gol-theme');
    if (!t) t = window.matchMedia && matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', t);
  } catch (e) { /* storage blocked: keep default */ }
})();
