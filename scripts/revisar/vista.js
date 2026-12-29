// One view's problems: page errors, sideways overflow, labels that wrap, images that failed; cut names are info only
(() => {
  window.__n = (window.__n || 0) + 1;
  if (window.__n === 1) { applyRoute("__ROUTE__"); return ""; }
  if (window.__n === 2) { document.querySelectorAll(".exp").forEach(e => e.classList.add("open")); fitNames(document.body); return ""; }
  const shown = el => el.offsetParent && el.getClientRects().length;
  // A label wraps when one of its own text nodes runs over two lines (dots and screen-reader text don't count)
  const lines = node => { const r = document.createRange(); r.selectNodeContents(node);
    return new Set([...r.getClientRects()].filter(q => q.width > 0 && q.height > 4).map(q => Math.round(q.top / 4))).size; };
  const wraps = [...document.querySelectorAll(".gallery-label, .count-label-text, .view-tab, .inv-stat-label, h1, h2")].filter(shown)
    .filter(el => [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim() && lines(n) > 1))
    .map(el => el.textContent.trim().slice(0, 40));
  const broken = [...document.images].filter(i => i.complete && i.getAttribute("src") && i.naturalWidth === 0).map(i => i.getAttribute("src"));
  const cut = [...document.querySelectorAll(".gallery-label")].filter(shown).filter(l => l.scrollWidth > l.clientWidth + 1).length;
  const over = document.documentElement.scrollWidth > innerWidth + 1;
  return JSON.stringify({ errs: window.__errs, over, wraps: [...new Set(wraps)].slice(0, 6), broken: broken.slice(0, 6), cut });
})()
