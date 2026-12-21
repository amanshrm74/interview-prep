// One-time import of study progress handed over by the old address (amanshrm74.github.io).
// The old site forwards here with its saved `ip-*` values in the URL fragment, which is never sent to a server.
(function () {
  var m = /^#ip=(.+)$/.exec(location.hash);
  if (!m) return;
  history.replaceState(null, '', location.pathname + location.search);
  try {
    // only accept progress from the old site, never from an arbitrary link
    if (document.referrer.indexOf('https://amanshrm74.github.io/') !== 0 || localStorage.getItem('ip-moved')) return;
    var bytes = Uint8Array.from(atob(m[1].replace(/-/g, '+').replace(/_/g, '/')), function (c) { return c.charCodeAt(0); });
    var old = JSON.parse(new TextDecoder().decode(bytes));
    var parse = function (v) { try { return JSON.parse(v); } catch (e) { return null; } };
    var isObj = function (v) { return v && typeof v === 'object' && !Array.isArray(v); };
    var started = (parse(localStorage.getItem('ip-done')) || []).length || localStorage.getItem('ip-prac') || localStorage.getItem('ip-quiz');
    Object.keys(old).forEach(function (k) {
      if (k.indexOf('ip-') !== 0 || typeof old[k] !== 'string') return;
      var here = localStorage.getItem(k), v = old[k];
      if (here !== null && started) {            // studied on both addresses: combine, newest (this site) wins
        var a = parse(v), b = parse(here);
        if (Array.isArray(a) && Array.isArray(b)) v = JSON.stringify(Array.from(new Set(a.concat(b))));
        else if (isObj(a) && isObj(b) && k !== 'ip-plan') v = JSON.stringify(Object.assign({}, a, b));
        else v = here;
      }
      localStorage.setItem(k, v);
    });
    localStorage.setItem('ip-moved', '1');
  } catch (e) { /* unreadable: start fresh rather than break the page */ }
})();
