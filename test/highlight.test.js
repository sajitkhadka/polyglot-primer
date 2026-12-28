const test = require("node:test");
const assert = require("node:assert/strict");
const { highlight } = require("../scripts/highlight");
const { esc } = require("../web/markdown");
const { chapterFiles, readChapter } = require("./helpers");

const has = (code, lang, cls, text) =>
  assert.ok(highlight(code, lang).includes(`<span class="tok-${cls}">${esc(text)}</span>`), `${lang}: ${text} should be ${cls} in ${highlight(code, lang)}`);

test("highlighting never changes the code itself, in any chapter sample", () => {
  let n = 0;
  for (const f of chapterFiles()) {
    for (const [, lang, code] of readChapter(f).replace(/\r\n/g, "\n").matchAll(/^```(\w+).*\n([\s\S]*?)^```/gm)) {
      assert.equal(highlight(code, lang).replace(/<\/?span[^>]*>/g, ""), esc(code), `${f} ${lang}`);
      n++;
    }
  }
  assert.ok(n > 100);
});

test("comments and strings are told apart, including look-alikes", () => {
  has('x := "// not a comment" // yes', "go", "string", '"// not a comment"');
  has('x := "// not a comment" // yes', "go", "comment", "// yes");
  has("7 // 2  # floor", "python", "comment", "# floor");
  assert.ok(!highlight("7 // 2", "python").includes("tok-comment"));
  has("p := `C:\\temp`", "go", "string", "`C:\\temp`");
  has('f"{n}!"', "python", "string", 'f"{n}!"');
  has('var s = """\n  if\n  """;', "java", "string", '"""\n  if\n  """');
});

test("JavaScript regex literals are not division, and division is not a regex", () => {
  has("s.split(/\\s+/)", "js", "string", "/\\s+/");
  assert.ok(!highlight("a / b / c", "js").includes("tok-string"));
});

test("keywords, types, calls and annotations", () => {
  has("for i := range 3 {", "go", "keyword", "range");
  has("List<String> xs", "java", "type", "List");
  has("@Override", "java", "meta", "@Override");
  has("@dataclass", "python", "meta", "@dataclass");
  has("len(xs)", "python", "function", "len");
  has("match day:", "python", "keyword", "match");
  assert.ok(!highlight("m = re.match(x)", "python").includes("tok-keyword"));
  assert.ok(!highlight("MAX_RETRIES", "python").includes("span"));
});

test("unknown languages are escaped and left plain", () => {
  assert.equal(highlight("<b>", ""), "&lt;b&gt;");
});
