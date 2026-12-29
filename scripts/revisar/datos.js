// Every image the site refers to, from js/data.js and js/images.js (run after them, prints JSON)
(() => {
  const out = new Set(["assets/icons/icon.png"]);
  Object.values(IMAGE_LISTS).forEach(l => [...l.albumPaths, ...l.sobrePaths].forEach(p => { out.add(p); if (GRID_PREVIEWS[p]) out.add(p.replace(/\/([^/]+)$/, "/previews/$1")); }));
  Object.values(LOGOS).forEach(f => out.add(`assets/logos/${f}`));
  const walk = (n, year, player) => {
    if (n.photo) {
      if (player) { out.add(`assets/players/${player}/${n.photo}`); out.add(`assets/players/${player}/previews/${n.photo}`); }
      else if (n.pages > 1) for (let i = 1; i <= n.pages; i++) { const f = n.photo.replace(/\.jpg$/, `_${i}.jpg`); out.add(`assets/sets/${year}/${f}`); out.add(`assets/sets/${year}/fronts/${f}`); }
      else { out.add(`assets/sets/${year}/${n.photo}`); out.add(`assets/sets/${year}/fronts/${n.photo}`); }
    }
    (n.items || []).forEach(k => walk(k, year, player));
  };
  const noPreview = [];
  ALBUMS.forEach(a => {
    (a.postales.items || []).forEach(it => walk(it, a.year, null));
    (a.sets || []).forEach(s => {
      walk(s, a.year, s.afterPostales ? s.id : null);
      ["albumes", "hojas"].forEach(k => (s[k] || []).forEach(e => { out.add(`assets/players/${s.id}/${k}/${e.photo}`); out.add(`assets/players/${s.id}/${k}/fronts/${e.photo}`); if (!SET_PREVIEWS[e.photo]) noPreview.push(e.photo); }));
    });
  });
  return JSON.stringify({ files: [...out], noPreview });
})()
