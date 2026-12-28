// Minimal Markdown renderer shared by the build step (Node) and the browser.
// Supports headings, tables, fenced code, blockquotes, nested lists, task items, bold, italic,
// inline code and links - exactly what the chapters use, nothing else.
(function (root) {
  // Topic ids are "<chapter-file>#<slug of the ## heading>". Keep this the only slugify in the project.
  const slugify = (s) => s.toLowerCase().replace(/`/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const strip = (s) => s.replace(/`/g, "").replace(/\*\*/g, "");

  function inline(raw) {
    const codes = [];
    let s = esc(raw).replace(/`([^`]+)`/g, (_, c) => (codes.push(c), `\u0000${codes.length - 1}\u0000`));
    s = s
      .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
      .replace(/(^|[^*\w])\*([^*\s][^*]*)\*(?!\*)/g, "$1<em>$2</em>")
      .replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, t, u) => (/^(https?:|\/|#|mailto:)/.test(u) ? `<a href="${u}">${t}</a>` : t));
    return s.replace(/\u0000(\d+)\u0000/g, (_, i) => `<code>${codes[i]}</code>`);
  }

  // ----- language tags, for the "show only these languages" filter (web/langs.js) -----
  // data-l lists the languages a piece of content is about; it disappears when none of them are selected.
  const NAMES = [["go", /\bGo\b/], ["java", /\bJava\b/], ["js", /\b(?:JavaScript|JS)\b/], ["python", /\bPython\b/]];
  const langsIn = (s) => NAMES.filter(([, re]) => re.test(s)).map(([l]) => l).join(" ");
  const startsWithLang = (s) => /^(?:In |With |Since )?(?:\*\*)?(?:Go|Java|JavaScript|JS|Python)\b/.test(s);
  const attr = (l) => (l && l.split(" ").length < NAMES.length ? ` data-l="${l}"` : "");
  const columnLang = (h) => (startsWithLang(h) ? langsIn(h.split(/[\s(]/)[0]) : "");
  const tag = (html, l) => (/^<\w+[^>]*\sdata-l=/.test(html) ? html : html.replace(/^<\w+/, (m) => m + attr(l)));

  // lines[i] is a list item; returns [html, nextIndex]. Nesting by indentation.
  function renderList(lines, i, tagged) {
    const itemRe = /^(\s*)([-*]|\d+\.)\s+(.*)$/;
    const first = lines[i].match(itemRe);
    const base = first[1].length;
    const ordered = /\d+\./.test(first[2]);
    let html = "";
    let tasks = false;
    const langs = [];
    while (i < lines.length) {
      const m = lines[i].match(itemRe);
      if (!m || m[1].length < base) break;
      if (m[1].length > base) {
        const [sub, next] = renderList(lines, i, tagged);
        html = html.replace(/<\/li>$/, sub + "</li>");
        i = next;
        continue;
      }
      let text = m[3];
      const t = text.match(/^\[( |x)\]\s+(.*)$/i);
      if (t) { tasks = true; text = `${t[1] === " " ? "☐" : "☑"} ${t[2]}`; }
      // Exercises (numbered) and "in each language" items are for everyone, whatever they mention.
      const about = tagged && !ordered && !/each language|everywhere/.test(text) ? langsIn(text) : "";
      langs.push(about);
      html += `<li${attr(about)}>${inline(text)}</li>`;
      i++;
    }
    const tag = ordered ? "ol" : "ul";
    // A list whose every item can disappear disappears with them.
    const all = langs.every(Boolean) ? NAMES.map(([l]) => l).filter((l) => langs.some((x) => x.split(" ").includes(l))).join(" ") : "";
    return [`<${tag}${tasks ? ' class="tasks"' : ""}${attr(all)}>${html}</${tag}>`, i];
  }

  // "One generic Go function can do it:" or "What to notice" goes when everything it introduces goes.
  function tagIntros(html) {
    const langOf = (h) => (h.match(/^<(?:div class="code-block"|ul)[^>]*? data-l="([^"]+)"/) || [])[1];
    for (let i = 0; i < html.length; i++) {
      if (!/^<p>(?:[\s\S]*:|<strong>[^<]*<\/strong>)<\/p>$/.test(html[i])) continue;
      const found = new Set();
      let k = i + 1;
      if (/^<ul/.test(html[k] || "")) { for (const l of (langOf(html[k]) || "").split(" ")) found.add(l); }
      else for (; langOf(html[k] || ""); k++) for (const l of langOf(html[k]).split(" ")) found.add(l);
      html[i] = tag(html[i], NAMES.map(([l]) => l).filter((l) => found.has(l)).join(" "));
    }
  }

  // A ### heading goes when everything under it goes.
  function tagHeadings(html) {
    for (let i = 0; i < html.length; i++) {
      if (!/^<h3/.test(html[i])) continue;
      const under = [];
      for (let k = i + 1; k < html.length && !/^<h[1-3]/.test(html[k]); k++) under.push((html[k].match(/^<\w+[^>]*? data-l="([^"]+)"/) || [])[1]);
      if (!under.length || !under.every(Boolean)) continue;
      html[i] = tag(html[i], NAMES.map(([l]) => l).filter((l) => under.some((u) => u.split(" ").includes(l))).join(" "));
    }
  }

  // chapterFile is used only to build the data-topic ids on ## headings. highlight(code, lang), when given, turns a
  // fence's source into escaped HTML; the build passes scripts/highlight.js.
  function render(md, chapterFile, highlight) {
    const lines = md.replace(/\r\n/g, "\n").split("\n");
    const tagged = /^\d+-/.test(chapterFile || ""); // only chapters are filtered, not the privacy page or quoted text
    const html = [];
    let topicLangs = "", subLangs = ""; // when a whole ## or ### section is about certain languages
    const out = { push: (h) => html.push(tag(h, subLangs || topicLangs)) };
    let i = 0;
    let para = [];
    const flush = () => {
      const text = para.join(" ");
      if (text) out.push(`<p${tagged && startsWithLang(text) ? attr(langsIn(text)) : ""}>${inline(text)}</p>`);
      para = [];
    };
    while (i < lines.length) {
      const line = lines[i];
      let m;
      if ((m = line.match(/^```(\w*)(.*)/))) {
        flush();
        // Flags for the editor after the language: +setup (needs the topic's first sample), +norun (cannot run alone).
        const flags = (m[2].match(/\+(setup|norun)\b/g) || []).map((f) => ` data-${f.slice(1)}`).join("");
        const body = [];
        i++;
        while (i < lines.length && !lines[i].startsWith("```")) body.push(lines[i++]);
        i++;
        const code = body.join("\n");
        // The wrapper holds the language label and the copy button, so they stay put when a long line scrolls.
        out.push(`<div class="code-block" data-lang="${m[1]}"${tagged ? attr(NAMES.some(([l]) => l === m[1]) ? m[1] : "") : ""}${flags}><pre data-lang="${m[1]}"><code>${highlight ? highlight(code, m[1]) : esc(code)}</code></pre></div>`);
      } else if ((m = line.match(/^(#{1,4})\s+(.*)$/))) {
        flush();
        const lvl = m[1].length;
        if (lvl === 3) subLangs = tagged ? langsIn(m[2]) : "";
        if (lvl === 2) {
          const id = slugify(m[2]);
          subLangs = topicLangs = "";
          out.push(`<h2 id="${id}" data-topic="${esc(chapterFile || "")}#${id}"><span class="title">${inline(m[2])}</span></h2>`);
          // "Panic and recover (Go)": the heading stays, for its checkbox and notes, and its content is what goes.
          topicLangs = tagged ? langsIn((m[2].match(/\(([^)]*)\)$/) || [])[1] || "") : "";
          if (topicLangs) html.push(`<p class="only-note" data-only="${topicLangs}">This topic is only about ${esc(m[2].match(/\(([^)]*?)(?: only)?\)$/)[1])}, which you have hidden.</p>`);
        } else out.push(`<h${lvl}>${inline(m[2])}</h${lvl}>`);
        i++;
      } else if (/^\s*\|.*\|\s*$/.test(line) && /^\s*\|?\s*:?-{2,}/.test(lines[i + 1] || "")) {
        flush();
        const cells = (l) => l.trim().replace(/^\||\|$/g, "").split(/(?<!\\)\|/).map((c) => c.trim().replace(/\\\|/g, "|"));
        const head = cells(line);
        const cols = head.map((h) => (tagged ? columnLang(h) : ""));
        const about = new Set(cols.filter(Boolean));
        i += 2;
        let rows = "";
        while (i < lines.length && /^\s*\|.*\|\s*$/.test(lines[i])) {
          const row = cells(lines[i]);
          const rowLang = tagged && /^(Go|Java|JavaScript|JS|Python)$/.test(row[0]) ? langsIn(row[0]) : "";
          rows += `<tr${attr(rowLang)}>${row.map((c, n) => `<td${attr(cols[n])}>${inline(c)}</td>`).join("")}</tr>`;
          i++;
        }
        out.push(`<table${attr(NAMES.map(([l]) => l).filter((l) => about.has(l)).join(" "))}><thead><tr>${head.map((c, n) => `<th${attr(cols[n])}>${inline(c)}</th>`).join("")}</tr></thead><tbody>${rows}</tbody></table>`);
      } else if (line.startsWith(">")) {
        flush();
        const q = [];
        while (i < lines.length && lines[i].startsWith(">")) q.push(lines[i++].replace(/^>\s?/, ""));
        out.push(`<blockquote>${render(q.join("\n"), "", highlight)}</blockquote>`);
      } else if (/^\s*([-*]|\d+\.)\s+/.test(line)) {
        flush();
        const [list, next] = renderList(lines, i, tagged);
        out.push(list);
        i = next;
      } else if (/^---+\s*$/.test(line)) {
        flush(); out.push("<hr>"); i++;
      } else if (line.trim() === "") {
        flush(); i++;
      } else {
        para.push(line.trim()); i++;
      }
    }
    flush();
    if (tagged) { tagIntros(html); tagHeadings(html); }
    return html.join("\n");
  }

  // Chapter metadata used by the build and the topic list: title, first-paragraph description, topics.
  function describe(file, md) {
    const lines = md.replace(/\r\n/g, "\n").split("\n");
    const title = ((md.match(/^#\s+(.+)$/m) || [null, file])[1]).trim();
    const intro = lines.find((l) => l.startsWith(">"));
    let description = intro ? strip(intro.replace(/^>\s?/, "")) : "";
    if (description.length > 160) description = description.slice(0, 157).replace(/\s+\S*$/, "") + "...";
    const topics = [];
    let fence = false;
    for (const line of lines) {
      if (line.startsWith("```")) fence = !fence;
      const m = !fence && line.match(/^##\s+(.+)$/);
      if (m) topics.push({ id: `${file}#${slugify(m[1])}`, slug: slugify(m[1]), title: strip(m[1]) });
    }
    return { file, title, description, topics };
  }

  const api = { render, slugify, esc, inline, describe };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.Markdown = api;
})(typeof window !== "undefined" ? window : globalThis);
