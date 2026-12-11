// Search: a field in the title bar (on a phone, the magnifier opens it). Results drop down under it as you type,
// ignoring accents and capitals, and every result opens where it lives (its photo lit up, its year, or its Tracker card).
(() => {
  const $ = id => document.getElementById(id);
  const box = $("search-box"), openBtn = $("search-open"), input = $("search-input"), clearBtn = $("search-clear");
  const cancelBtn = $("search-cancel"), results = $("search-results"), status = $("search-status");

  const fold = s => String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  // The hosts as the site names them, and as they're said in Spanish
  const HOST_ES = { Mexico: "México", "München": "Alemania Múnich Munich", France: "Francia", "Korea/Japan": "Corea Japón",
    Germany: "Alemania", "South Africa": "Sudáfrica", Russia: "Rusia", Qatar: "Catar", USA: "Estados Unidos" };
  // 2026's name has no country: its hosts find the World Cup itself, not every álbum and sobre of it
  const COHOSTS = { "World Cup 2026": "Estados Unidos México Canadá" };
  // Each group's name, and its singular for a lone result
  // The World Cup, then its page's tabs in order (Álbumes, Sobres, its own Sets, Variantes, Hojas, Otros), then players and stickers
  const GROUPS = [["year", "Mundiales", "Mundial"], ["album", "Álbumes", "Álbum"], ["sobre", "Sobres", "Sobre"],
    ["set", "Sets", "Set"], ["variantes", "Variantes", "Variante"], ["hojas", "Hojas", "Hoja"], ["otros", "Otros", "Otros"],
    ["player", "Jugadores", "Jugador"], ["postal", "Postales", "Postal"]];
  const SHOWN = 6; // rows per group before "Mostrar más"
  const order = new Map(ALBUMS.map((a, i) => [a.year, i]));

  // ── Where a result opens ──
  // Lights up what you came for, as the Galería's "go to its World Cup" does
  function light(el) {
    if (!el) return document.querySelector(".inv-title").focus({ preventScroll: true });
    const lit = el.closest(".photo-pair") || el;
    if (el.tabIndex < 0 && !el.matches("button, [tabindex]")) el.tabIndex = -1;
    el.focus({ preventScroll: true });
    lit.scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    lit.classList.remove("is-found");
    void lit.offsetWidth;
    lit.classList.add("is-found");
    lit.addEventListener("animationend", () => lit.classList.remove("is-found"), { once: true });
  }
  const byLabel = (root, text) => [...document.querySelectorAll(`${root} .gallery-figure`)]
    .find(f => f.offsetParent && (f.querySelector(".gallery-label")?.textContent || "").trim().startsWith(text));
  function openYear(year, tab) {
    showGallery(year, tab);
    setAddress(viewRoute());
    window.scrollTo(0, 0);
    document.querySelector(".inv-title").focus({ preventScroll: true });
  }
  // A set in hand without a photo: its "Falta escanear" spot in the year's section
  function openSet(year, tab, name) {
    openYear(year, tab);
    const fig = byLabel("#gallery-set-panel", name);
    if (fig) light(fig.querySelector(".gallery-missing") || fig);
  }
  // Something not in hand: its year's card on Tracker or the player's tab
  function openCard(key, year) {
    applyRoute(tabSlug(key));
    setAddress(viewRoute());
    light(document.querySelector(`.album-card[data-year="${CSS.escape(String(year))}"]`));
  }
  // A player's sticker in hand without a photo: its "Falta escanear" spot in their Galería
  function openPlayer(key, caption) {
    applyRoute(`${tabSlug(key)}/galeria`);
    setAddress(viewRoute());
    const fig = byLabel("#photo-wall", caption);
    light(fig && (fig.querySelector(".gallery-missing") || fig));
  }
  // A 1970-82 checklist sticker, by its number
  function openChip(year, num) {
    gridFilter = null; // a found sticker shows whatever its state
    openYear(year, "postales");
    light([...document.querySelectorAll("#gallery-set-panel .chip")].find(c => c.querySelector(".chip-n")?.textContent === String(num)));
  }

  // ── What can be found ──
  let index = null, builtWith = null;
  function build() {
    const out = [];
    const add = e => {
      e.titleF = fold(e.title);
      e.words = e.titleF.split(/[^a-z0-9]+/).filter(Boolean);
      // Hidden words (year, host, dot colour) match only from a word's start: "mesi" shouldn't hit "Carmesí"
      e.hay = fold(e.context || "").split(/[^a-z0-9]+/).filter(Boolean);
      e.order = order.get(e.year) ?? 99;
      out.push(e);
    };
    ALBUMS.forEach(album => {
      const y = album.year, yn = yearName(y), logo = LOGOS[y] ? `assets/logos/${LOGOS[y]}` : "";
      const lists = IMAGE_LISTS[y] || { albumPaths: [], sobrePaths: [] };
      const tabs = galleryTabsFor(album, imageCounts[y] || lists);
      if (tabs.length) add({ group: "year", title: albumTitle(album), sub: tabs.map(t => t.label).join(" · "),
        context: `${y} ${HOST_ES[album.host] || COHOSTS[album.host] || ""} mundial`, state: "complete", thumb: logo, shape: "logo", year: y,
        go: () => openYear(y, null) });

      // Álbumes and Sobres, each named by its version ("Europa", "Horizontal") under its World Cup; the group says which
      [["albumPaths", "albumes", "album", "álbum álbumes"], ["sobrePaths", "sobres", "sobre", "sobre sobres"]].forEach(([list, tab, group, words]) =>
        (lists[list] || []).forEach(src => {
          const version = getVersionLabel(src);
          add({ group, title: version || albumTitle(album), sub: version ? albumTitle(album) : "",
            context: `${y} ${words} ${albumTitle(album)} ${HOST_ES[album.host] || ""}`, state: "complete", year: y, shape: "item",
            thumb: GRID_PREVIEWS[src] ? src.replace(/\/([^/]+)$/, "/previews/$1") : src,
            photo: { src, route: group === "album" ? "" : "galeria/sobres" } });
        }));

      const p = album.postales;
      // The 1970-82 checklist's named stickers
      if (p && isGridSet(p) && p.groups) {
        const owned = parseRanges(p.owned), coming = comingOf(p);
        let k = 0;
        p.groups.forEach(g => g.names.forEach(nm => {
          const num = ++k;
          add({ group: "postal", title: `${num} ${nm}`, sub: `${yn} · ${POSTALES}${g.cat ? ` · ${g.cat}` : ""}`,
            context: `${y} ${g.cat || ""}`, state: owned.has(num) ? "complete" : coming.has(num) ? "coming" : "pending",
            thumb: logo, shape: "logo", year: y, go: () => openChip(y, num) });
        }));
      }

      // Sets (Postales rows, Variantes, Hojas, Otros), named as their photos are, and the stickers listed in them
      if (p && !isGridSet(p) && p.items) {
        const walk = (n, path, section, photoNode) => {
          const here = [...path, n.caption || n.label];
          const inner = here[0] === section ? here.slice(1) : here;
          const name = (inner.length ? inner : here).join(" · ");
          const own = n.photo ? n : photoNode;
          if (kidsOf(n).length) return kidsOf(n).forEach(k => walk(k, here, section, own));
          const st = setStatus(n).state, tab = slugOf(section), pages = own && own.pages > 1 ? own.pages : 1;
          // A year's own Postales in hand but not scanned has nowhere to show yet, so it isn't listed
          if (section === POSTALES && !own && st === "complete") return;
          const file = i => own && (pages > 1 ? own.photo.replace(/\.jpg$/, `_${i + 1}.jpg`) : own.photo);
          const at = i => {
            const f = file(i);
            return { src: f && `assets/sets/${y}/${f}`, thumb: f ? `assets/sets/${y}/fronts/${f}` : logo };
          };
          // In hand with a photo: the photo (the sheet the sticker is on); else its spot or its Tracker card
          const photo = i => st === "complete" && own ? { src: at(i).src, route: `galeria/${tab}` } : null;
          const go = st !== "complete" || section === POSTALES ? () => openCard("postales", y) : () => openSet(y, tab, name);
          const flag = st === "complete" && !own ? " · Falta escanear" : "";
          const key = `${y}|${tab}|${name}`;
          add({ group: section === POSTALES ? "set" : tab, key, title: name, sub: `${yn}${flag}`, state: st, year: y,
            context: `${y} ${section} ${longSetName(name)}`, thumb: at(0).thumb, shape: own ? "front" : "logo", photo: photo(0), go });
          // Each sticker in its list, on the sheet it's on when the set has several
          const lines = (n.sub || []).filter(Boolean);
          const per = Math.ceil(lines.length / pages);
          lines.forEach((line, i) => {
            const page = Math.min(pages - 1, Math.floor(i / per));
            add({ group: "postal", of: key, page, title: line, sub: `${name} · ${yn}`, state: st, year: y,
              context: `${y} ${section} ${name} ${longSetName(name)}`, thumb: at(page).thumb, shape: own ? "front" : "logo", photo: photo(page), go });
          });
        };
        postalesRows(album, p).forEach((row, i) => walk(row, [], i >= p.items.length ? row.label : POSTALES, null));
      }

      // The players' stickers, and their album pages and sheets
      (album.sets || []).filter(s => s.afterPostales).forEach(s => {
        const key = setKey(s);
        const walk = (n, path) => {
          if (kidsOf(n).length) return kidsOf(n).forEach(k => walk(k, [...path, n.label]));
          const name = [...path, n.caption || n.label].map(w => PHOTO_WORD[w] || w).join(" ");
          const st = setStatus(n).state, src = n.photo && `assets/players/${s.id}/${n.photo}`;
          add({ group: "player", title: `${s.label} ${name}`, sub: `${yn}${st === "complete" && !src ? " · Falta escanear" : ""}`,
            context: `${y} postal ${n.dot ? DOT_NAME[n.dot] || "" : ""}`, state: st, year: y,
            thumb: src ? `assets/players/${s.id}/previews/${n.photo}` : logo, shape: src ? "pair" : "logo",
            photo: st === "complete" && src ? { src, route: `${tabSlug(key)}/galeria` } : null,
            go: st !== "complete" ? () => openCard(key, y) : () => openPlayer(key, `${y} · ${name}`) });
        };
        orderedItems(kidsOf(s)).forEach(top => walk(top, []));
        PLAYER_GALLERY.filter(t => t.key !== "postales").forEach(t => (s[t.key] || []).forEach(e => {
          const src = `assets/players/${s.id}/${t.key}/${e.photo}`;
          add({ group: "player", title: `${s.label} ${t.word} ${e.label || ""}`.trim(), sub: yn, context: `${y} ${t.label}`,
            state: "complete", year: y, thumb: `assets/players/${s.id}/${t.key}/fronts/${e.photo}`, shape: "front",
            photo: { src, route: `${tabSlug(key)}/galeria/${t.key}` } });
        }));
      });
    });
    return out;
  }

  // ── Matching ──
  // Every word must match: whole word in the name first, then its start, then inside (numbers), then context; a sticker needs one in its own name
  function match(q) {
    const tokens = fold(q).split(/\s+/).flatMap(t => /\d\/\d/.test(t) ? [t] : t.split(/[^a-z0-9]+/)).filter(Boolean);
    const run = loose => {
      const found = [];
      for (const e of index) {
        if (!showAll && e.state !== "complete") continue;
        let score = 0, named = false;
        for (const t of tokens) {
          const s = e.words.includes(t) ? 4 : e.words.some(w => w.startsWith(t)) ? 3 : /\d/.test(t) && e.titleF.includes(t) ? 2 : e.hay.some(w => w.startsWith(t)) ? 1
            : loose && typo(t) ? (e.words.some(w => near(t, w)) || glued(e.words, t) ? 2 : e.hay.some(w => near(t, w)) || glued(e.hay, t) ? 1 : 0) : 0;
          if (!s) { score = -1; break; }
          score += s;
          named = named || s > 1;
        }
        if (score > 0 && (named || e.group !== "postal")) found.push({ e, score });
      }
      // Each group in World Cup order, oldest first (the site's own order within a year)
      return found.sort((a, b) => a.e.order - b.e.order);
    };
    // Nothing found as typed: try again forgiving a typo ("mesi" finds Messi) or missing spaces ("cocacola")
    const exact = run(false);
    return { tokens, found: onePerPlace(exact.length ? exact : run(true)) };
  }

  // One row per place: stickers whose set or sheet is listed go; stickers on the same sheet become one row
  function onePerPlace(found) {
    const listed = new Set(found.map(r => r.e.key).filter(Boolean)), out = [], bySheet = new Map();
    for (const r of found) {
      if (!r.e.of) { out.push(r); continue; }
      if (listed.has(r.e.of)) continue;
      const k = `${r.e.of}|${r.e.page}`;
      if (bySheet.has(k)) { bySheet.get(k).lines.push(r.e); continue; }
      const row = { ...r, lines: [r.e] };
      bySheet.set(k, row); out.push(row);
    }
    return out.map(r => r.lines && r.lines.length > 1 ? { ...r, e: joined(r.lines) } : r);
  }
  // Their shared name ("Miroslav Klose" for 1/4 to 4/4), else each name, and how many
  function joined(lines) {
    const ws = lines.map(l => l.title.split(" "));
    let n = 0;
    while (ws.every(w => n < w.length - 1 && w[n] === ws[0][n])) n++;
    const title = n ? ws[0].slice(0, n).join(" ") : lines.map(l => l.title).join(" · ");
    return { ...lines[0], title, sub: `${lines[0].sub} · ${lines.length} postales` };
  }

  // Typos are forgiven in words of 4+ letters (not numbers): one slip, two from 8 letters, also in a word's start
  const typo = t => t.length >= 4 && !/\d/.test(t);
  function near(t, w) {
    const k = t.length >= 8 ? 2 : 1;
    return edits(t, w, k) <= k || (t.length >= 5 && w.length > t.length && edits(t, w.slice(0, t.length), k) <= k);
  }
  // Words typed together, from a word's start: "cocacola" is "coca cola"
  const glued = (ws, t) => ws.some((_, i) => { let s = ""; for (let j = i; j < ws.length && s.length < t.length; j++) s += ws[j]; return s.startsWith(t); });
  // Letters added, dropped, changed or swapped with the next one, each counting one
  function edits(a, b, max) {
    if (Math.abs(a.length - b.length) > max) return max + 1;
    let before = [], prev = Array.from({ length: b.length + 1 }, (_, j) => j);
    for (let i = 1; i <= a.length; i++) {
      const cur = [i];
      for (let j = 1; j <= b.length; j++) {
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) cur[j] = Math.min(cur[j], before[j - 2] + 1);
      }
      before = prev; prev = cur;
    }
    return prev[b.length];
  }

  // ── Drawing ──
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  // The typed words in bold within a name (accents folded the same way, so "mexico" marks "México")
  function marked(title, tokens) {
    const f = fold(title);
    if (f.length !== title.length) return esc(title);
    const on = new Array(title.length).fill(false);
    tokens.forEach(t => {
      let i = f.indexOf(t);
      // A word found despite a typo is marked whole
      if (i < 0 && typo(t)) for (const m of f.matchAll(/[a-z0-9]+/g)) if (near(t, m[0])) on.fill(true, m.index, m.index + m[0].length);
      while (t && i >= 0) { on.fill(true, i, i + t.length); i = f.indexOf(t, i + t.length); }
    });
    let html = "", open = false;
    [...title].forEach((ch, i) => {
      if (on[i] !== open) { html += on[i] ? "<mark>" : "</mark>"; open = on[i]; }
      html += esc(ch);
    });
    return html + (open ? "</mark>" : "");
  }
  const STATE_WORD = { pending: "Falta", coming: "De camino" };
  let shown = [], expanded = new Set();
  function render() {
    const q = input.value.trim();
    clearBtn.hidden = !input.value;
    shown = [];
    if (!q) { status.textContent = ""; results.innerHTML = ""; return hide(); }
    // Year rows list the tabs the eye allows, so rebuild when it toggles
    if (!index || builtWith !== showAll) { index = build(); builtWith = showAll; }
    const { tokens, found } = match(q);
    if (!found.length) {
      results.innerHTML = `<div class="search-empty"><p class="search-empty-title">Sin resultados para “${esc(q)}”</p>
        <p class="search-hint">Revisa cómo está escrito o prueba otra búsqueda.</p></div>`;
      status.textContent = "Sin resultados";
      return show();
    }
    status.textContent = found.length === 1 ? "1 resultado" : `${found.length} resultados`;
    // Everything when it all fits without scrolling; otherwise each group shows 6 and "Mostrar N más" (never just 1 more)
    const draw = cap => {
      shown = [];
      results.innerHTML = GROUPS.map(([key, many, one]) => {
        const rows = found.filter(r => r.e.group === key);
        if (!rows.length) return "";
        const label = rows.length === 1 ? one : many;
        const list = !cap || expanded.has(key) || rows.length <= SHOWN + 1 ? rows : rows.slice(0, SHOWN);
        const items = list.map(({ e }) => {
          const i = shown.push(e) - 1;
          const state = STATE_WORD[e.state] ? `<span class="search-state is-${e.state}">${STATE_WORD[e.state]}</span>` : "";
          return `<li><button class="search-row" type="button" data-i="${i}">
            <span class="search-thumb is-${e.shape}">${e.thumb ? `<img src="${esc(e.thumb)}" alt="" loading="lazy" decoding="async" />` : ""}</span>
            <span class="search-text"><span class="search-title">${marked(e.title, tokens)}</span>${e.sub || state ? `<span class="search-sub">${esc(e.sub)}${state}</span>` : ""}</span>
          </button></li>`;
        }).join("");
        const more = rows.length > list.length
          ? `<button class="search-more" type="button" data-group="${key}">Mostrar ${rows.length - list.length} más</button>` : "";
        return `<section class="search-group" aria-label="${label}"><h2 class="search-group-title">${label}<span class="search-count">${rows.length}</span></h2>
          <ul class="search-list">${items}</ul>${more}</section>`;
      }).join("");
    };
    draw(false);
    show();
    if (results.scrollHeight > results.clientHeight + 1) draw(true);
  }

  // ── The dropdown, and the field on a phone ──
  const phone = () => matchMedia("(max-width: 480px)").matches;
  function show() {
    results.hidden = false;
  }
  function hide() {
    results.hidden = true;
  }
  // A phone opens the field over the bar, with Cancelar; the web's is always there
  function expand() {
    box.classList.add("is-open");
    openBtn.setAttribute("aria-expanded", "true");
    input.focus();
  }
  function collapse() {
    box.classList.remove("is-open");
    openBtn.setAttribute("aria-expanded", "false");
  }
  // Done with it: the list goes, and on a phone the field folds back into the magnifier
  function finish(clear) {
    if (clear) { input.value = ""; expanded.clear(); render(); }
    hide();
    if (phone()) { collapse(); openBtn.focus(); }
  }
  openBtn.addEventListener("click", expand);
  cancelBtn.addEventListener("click", () => finish(true));
  clearBtn.addEventListener("click", () => { input.value = ""; expanded.clear(); render(); input.focus(); });
  input.addEventListener("input", () => { expanded.clear(); render(); results.scrollTop = 0; });
  // Back in the field with something typed, the list comes back
  input.addEventListener("focus", () => { if (input.value.trim() && results.hidden) render(); });
  // Clicking or tabbing anywhere else closes the list (the text stays, for the next look)
  const inside = el => box.contains(el) || lightbox.contains(el);
  document.addEventListener("pointerdown", e => { if (!inside(e.target)) { hide(); if (phone() && !input.value) collapse(); } });
  box.addEventListener("focusout", e => { if (e.relatedTarget && !inside(e.relatedTarget)) hide(); });
  results.addEventListener("click", e => {
    const more = e.target.closest(".search-more");
    if (more) {
      const group = more.dataset.group;
      expanded.add(group);
      render();
      // Focus moves to the first row that just appeared
      [...results.querySelectorAll(".search-row")].filter(r => shown[r.dataset.i].group === group)[SHOWN]?.focus();
      return;
    }
    const row = e.target.closest(".search-row");
    if (!row) return;
    const target = shown[Number(row.dataset.i)];
    hide();
    if (phone()) collapse();
    if (target.photo) openInGaleria(target.photo);
    else target.go();
  });
  // A photo opens where it lives in the Galería (Galería › Variantes, or the player's Galería), scrolled to and open in
  // the viewer. Closing it leaves you there, with the search in the bar; its arrows go through that section
  function openInGaleria({ route, src }) {
    applyRoute(route);
    setAddress(viewRoute());
    const img = [...document.querySelectorAll("#photo-wall .gallery-img")].find(el => el.offsetParent && photoPath(el) === src);
    if (!img) return light(null);
    // Straight there (no smooth scroll): the viewer covers the page anyway
    (img.closest(".photo-pair") || img).scrollIntoView({ block: "center", behavior: "instant" });
    img.focus({ preventScroll: true });
    openLightboxFromImg(img);
  }
  // Going to a photo's World Cup from the viewer leaves the search behind
  $("lightbox-place").addEventListener("click", () => { hide(); if (phone()) collapse(); });

  // Keys: ↓ and ↑ walk the results, Return opens the first one from the field, Escape closes the list, then clears
  box.addEventListener("keydown", e => {
    const rows = results.hidden ? [] : [...results.querySelectorAll(".search-row, .search-more")];
    const i = rows.indexOf(document.activeElement);
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      if (!results.hidden) { hide(); input.focus(); }
      else if (input.value) { input.value = ""; render(); }
      else { input.blur(); finish(false); }
    }
    else if (e.key === "ArrowDown" && rows.length) { e.preventDefault(); rows[Math.min(rows.length - 1, i + 1)].focus(); }
    else if (e.key === "ArrowUp" && i >= 0) { e.preventDefault(); (i === 0 ? input : rows[i - 1]).focus(); }
    else if (e.key === "Enter" && document.activeElement === input) { e.preventDefault(); results.querySelector(".search-row")?.click(); }
  });
  // "/" or ⌘K goes to the field from anywhere it's offered
  document.addEventListener("keydown", e => {
    if (box.hidden || lightbox.classList.contains("is-open") || box.contains(document.activeElement)) return;
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName || "");
    if ((e.key === "/" && !typing && !e.metaKey && !e.ctrlKey) || (e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey))) {
      e.preventDefault();
      if (phone()) expand(); else { input.focus(); input.select(); }
    }
  });
})();
