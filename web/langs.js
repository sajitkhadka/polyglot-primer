// Which languages to show. Loaded in <head>, before the page is drawn, so hidden content never flashes up. The build
// tags content with data-l="go js" (web/markdown.js); style.css hides it when none of its languages are selected, using
// the no-go, no-java, no-js and no-python classes set here. The choice is kept in this browser.
(function (root) {
  const ALL = ["go", "java", "js", "python"];
  const KEY = "pp_langs";
  // Anything unreadable, or nothing selected, means "show everything".
  const parse = (s) => { const on = ALL.filter((l) => String(s || "").split(",").includes(l)); return on.length ? on : [...ALL]; };

  // The search index without the hidden languages: their samples and bullets go, and tables lose their columns.
  function filterBlocks(blocks, on) {
    if (on.length === ALL.length) return blocks;
    return blocks.flatMap((b) => {
      const lang = b.lang || b.blockLang;
      if (lang && !on.includes(lang)) return [];
      if (b.kind !== "row" || !b.langCols.some((l) => l && !on.includes(l))) return [b];
      const keep = (_, i) => !b.langCols[i] || on.includes(b.langCols[i]);
      if (!b.langCols.some((l) => on.includes(l))) return [];
      const cells = b.cells.filter(keep);
      return [{ ...b, cells, headers: b.headers.filter(keep), langCols: b.langCols.filter(keep), text: cells.join(" | ") }];
    });
  }

  const api = { ALL, parse, filterBlocks };
  if (typeof module !== "undefined" && module.exports) { module.exports = api; return; }

  let stored = null;
  try { stored = localStorage.getItem(KEY); } catch { /* storage blocked: show everything */ }
  api.selected = parse(stored);
  api.apply = () => ALL.forEach((l) => document.documentElement.classList.toggle(`no-${l}`, !api.selected.includes(l)));
  api.set = (list) => {
    api.selected = parse(list.join(","));
    try { localStorage.setItem(KEY, api.selected.join(",")); } catch { /* lasts until the page is left */ }
    api.apply();
  };
  api.apply();
  root.Langs = api;
})(typeof window !== "undefined" ? window : globalThis);
