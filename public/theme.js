// Colors the page before it shows. Until someone presses the switch, the site is light or dark like their phone or computer.
// This is a separate file, because the app itself comes too late: a light page would first flash dark.
(function () {
  var root = document.documentElement;
  var light = window.matchMedia('(prefers-color-scheme: light)');

  function saved() {
    try {
      var choice = localStorage.getItem('trupi365.theme');
      return choice === 'light' || choice === 'dark' ? choice : null;
    } catch (e) {
      return null; // The browser blocks storage.
    }
  }

  function show(theme) {
    if (root.dataset.theme === theme) return;
    root.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]').setAttribute('content', theme === 'light' ? '#ffffff' : '#04121d');
    window.dispatchEvent(new Event('trupi365:theme'));
  }

  // The switch, and other tabs.
  window.addEventListener('trupi365:choose-theme', function (event) { show(event.detail); });
  window.addEventListener('storage', function (event) { if (event.key === 'trupi365.theme' && saved()) show(saved()); });
  light.addEventListener('change', function () { if (!saved()) show(light.matches ? 'light' : 'dark'); });
  // Members go on to their week, so they don't see the page for visitors first. The style is in styles.css.
  try {
    if (Object.keys(localStorage).some(function (key) { return /^sb-.+-auth-token$/.test(key); })) root.dataset.member = '';
  } catch (e) {
    // Without storage nobody is signed in.
  }
  show(saved() || (light.matches ? 'light' : 'dark'));
})();
