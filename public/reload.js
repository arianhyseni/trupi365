// Opens the page again when one of its own files is missing, which can happen in the minutes around an update.
// This is a separate file, because the app itself may be what is missing.
(function () {
  var KEY = 'trupi365.reload';
  var WAITS = [1, 3, 5, 10, 20, 30]; // seconds
  var waiting = false;

  function readTries() {
    var saved = JSON.parse(sessionStorage.getItem(KEY) || 'null');
    return saved && Date.now() - saved.at < 120000 ? saved.tries : 0;
  }

  // A page that the build wrote is there before the app is, but its buttons do nothing yet.
  function hasStarted(root) {
    return root.hasChildNodes() && !root.hasAttribute('data-written');
  }

  function showMessage() {
    var root = document.getElementById('root');
    if (!root || hasStarted(root)) return;
    var english = /^\/en(\/|$)/.test(location.pathname);
    var text = document.createElement('p');
    text.style.cssText = 'position:fixed;inset:0;margin:0;padding:40vh 24px 0;background:#04121d;color:#fff;font:18px/1.5 sans-serif;text-align:center';
    text.textContent = english ? 'The page did not open. ' : 'Faqja nuk u hap. ';
    var link = document.createElement('a');
    link.href = location.href;
    link.style.color = 'inherit';
    link.textContent = english ? 'Try again' : 'Provo përsëri';
    link.addEventListener('click', function (event) {
      event.preventDefault();
      location.reload();
    });
    text.append(link);
    root.append(text);
  }

  function openAgain() {
    if (waiting) return;
    waiting = true;
    var tries;
    try {
      tries = readTries();
      sessionStorage.setItem(KEY, JSON.stringify({ tries: tries + 1, at: Date.now() }));
    } catch (error) {
      // Without storage the tries cannot be counted, so the visitor decides.
      tries = WAITS.length;
    }
    if (tries > 0) document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', showMessage) : showMessage();
    if (tries < WAITS.length) setTimeout(function () { location.reload(); }, WAITS[tries] * 1000);
  }

  window.addEventListener('error', function (event) {
    var file = event.target;
    if (file instanceof Element && file.matches('script[src^="/assets/"], link[rel="stylesheet"][href^="/assets/"]')) openAgain();
  }, true);

  // The English texts are not in the HTML. The app asks for them before it shows anything, and Vite tells when they are missing.
  // Once the app shows a page, src/lib/lazyPart.ts takes care of its missing parts.
  window.addEventListener('vite:preloadError', function () {
    var root = document.getElementById('root');
    if (!root || !hasStarted(root)) openAgain();
  });
})();
