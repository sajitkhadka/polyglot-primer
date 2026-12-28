const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { render } = require("../web/markdown");
const { parse, filterBlocks } = require("../web/langs");
const Search = require("../web/search");
const { ROOT, chapterFiles, readChapter, loadChapters } = require("./helpers");

const F = "01-x.md";

test("code, table columns, list items and paragraphs carry the languages they are about", () => {
  assert.match(render("```go\nx\n```", F), /<div class="code-block" data-lang="go" data-l="go">/);
  const t = render("| | Go | JS `x` |\n| --- | --- | --- |\n| a | b | c |", F);
  assert.match(t, /^<table data-l="go js">/);
  assert.match(t, /<td>a<\/td><td data-l="go">b<\/td><td data-l="js">c<\/td>/);
  assert.match(render("| | Copy |\n| --- | --- |\n| Java | x |", F), /<tr data-l="java">/);
  assert.match(render("- **Go and JS** share it\n- all of them", F), /<li data-l="go js">.*<li>all/);
  assert.match(render("Python has this.", F), /<p data-l="python">/);
  assert.match(render("The task, unlike in Python, is short.", F), /<p>/);
  assert.match(render("- JavaScript only", F), /data-l="js"/); // not also Java
});

test("content about all four languages is never tagged", () => {
  assert.doesNotMatch(render("- Go, Java, JS and Python", F), /data-l/);
});

test("a section about one language is tagged as a whole; a topic keeps its heading", () => {
  const h3 = render("### Ways in Java\n\ntext\n\n- item\n\n## Next\n\nplain", F);
  assert.match(h3, /<h3 data-l="java">/);
  assert.match(h3, /<p data-l="java">text/);
  assert.match(h3, /<ul data-l="java">/);
  assert.match(h3, /<p>plain/);
  const h2 = render("## Loop else (Python only)\n\ntext", F);
  assert.match(h2, /<h2 id="[^"]+" data-topic="[^"]+">/);
  assert.match(h2, /data-only="python">This topic is only about Python, which you have hidden/);
  assert.match(h2, /<p data-l="python">text/);
});

test("an introduction goes with what it introduces; exercises and items for every language stay", () => {
  assert.match(render("One way:\n\n```go\nx\n```\n\ntext", F), /<p data-l="go">One way:<\/p>/);
  assert.match(render("**What to notice**\n\n- In Go x\n- In JS y", F), /<p data-l="go js"><strong>What[\s\S]*<ul data-l="go js">/);
  assert.match(render("**What to notice**\n\n- In Go x\n- same", F), /<p><strong>What/);
  assert.doesNotMatch(render("1. Do it. In Go, clone first.\n\n- I can do it in each language, even Go", F), /data-l/);
});

test("no ### heading is left with nothing under it, whichever single language is shown", () => {
  for (const f of chapterFiles()) {
    const parts = render(readChapter(f), f).split(/(?=<h[1-3][ >])/).filter((s) => s.startsWith("<h3"));
    for (const part of parts) {
      const [head, ...body] = part.split(/\n(?=<(?:p|ul|ol|table|blockquote|div class="code-block")[ >])/);
      const tagOf = (h) => (h.match(/^<\w+[^>]*? data-l="([^"]+)"/) || [, "go java js python"])[1].split(" ");
      for (const l of tagOf(head)) assert.ok(body.some((b) => tagOf(b).includes(l)), `${f} ${l}: ${head}`);
    }
  }
});

test("pages other than chapters, and quoted summaries, are left alone", () => {
  assert.doesNotMatch(render("JavaScript runs.\n\n- Go", "privacy"), /data-l/);
  assert.doesNotMatch(render("> Go returns errors.", F), /data-l/);
});

test("every tag used in the chapters has a rule that hides it", () => {
  const css = fs.readFileSync(path.join(ROOT, "web", "style.css"), "utf8");
  for (const f of chapterFiles()) {
    for (const [, l] of render(readChapter(f), f).matchAll(/ data-l="([^"]+)"/g)) {
      assert.ok(css.includes(l.split(" ").map((x) => `.no-${x}`).join("") + ` [data-l="${l}"]`), `${f}: ${l}`);
    }
  }
});

test("the stored choice: unknown or empty means everything", () => {
  assert.deepEqual(parse("python,go,cobol"), ["go", "python"]);
  for (const s of [null, "", "cobol"]) assert.equal(parse(s).length, 4);
});

test("search leaves out hidden languages", () => {
  const blocks = filterBlocks(Search.buildIndex(loadChapters()), ["js"]);
  const hits = Search.search(blocks, "sort");
  assert.ok(hits.length > 3);
  for (const h of hits) assert.ok(!h.lang || h.lang === "js");
  const row = blocks.find((b) => b.kind === "row" && b.cells[0] === "Reverse in place");
  assert.deepEqual(row.cells, ["Reverse in place", "a.reverse()"]);
});
