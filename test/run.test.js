const test = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawnSync } = require("node:child_process");
const { createApp } = require("../server");
const { FileStore } = require("../store");
const { wrap } = require("../web/runnable");
const { source } = require("../web/js-worker");
const { render } = require("../web/markdown");
const { SHIM } = require("../scripts/check-samples");
const { ROOT } = require("./helpers");

const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), "pp-run-"));
async function listen(app) {
  await new Promise((r) => app.listen(0, "127.0.0.1", r));
  return { base: `http://127.0.0.1:${app.address().port}`, close: () => new Promise((r) => { app.closeAllConnections(); app.close(r); }) };
}
const post = (base, body, headers = {}) =>
  fetch(`${base}/api/run`, { method: "POST", headers: { "Content-Type": "application/json", ...headers }, body: JSON.stringify(body) });

// ---------------------------------------------------------------- wrapping
test("a Go fragment becomes a program: imports found, functions hoisted, lines mapped back", () => {
  const src = 'x := []int{2, 1}\nfunc f() int {\n    return 1\n}\nslices.Sort(x) // strings.ToUpper\nfmt.Println(x, f(), "math.Pi")';
  const p = wrap("go", src);
  assert.match(p.code, /^package main\nimport "fmt"\nimport "slices"\nfunc f\(\)/);
  assert.ok(p.code.indexOf("func f()") < p.code.indexOf("func main()"));
  const out = p.code.split("\n");
  src.split("\n").forEach((l, i) => assert.equal(p.lineOf(out.indexOf(l) + 1), i + 1, l));
  assert.equal(p.lineOf(1), 0);
  const whole = 'package main\nfunc main() {}';
  assert.equal(wrap("go", whole).code, whole);
});

test("nested loop variables are not mistaken for top-level ones", () => {
  assert.doesNotMatch(wrap("go", "for _, r := range g {\n    for c, v := range r {\n    }\n}").code, /_ = /);
});

test("a Java fragment becomes a class: methods and types hoisted and static, statements in main", () => {
  const src = 'class A {\n    int n;\n}\nint f(int a) {\n    return a;\n}\nif (true) {\n    System.out.println(new A().n);\n}\nnew A();';
  const p = wrap("java", src);
  assert.match(p.code, /static class A \{/);
  assert.match(p.code, /static int f\(int a\) \{/);
  assert.ok(p.code.indexOf("if (true)") > p.code.indexOf("void main("));
  assert.ok(p.code.indexOf("new A();") > p.code.indexOf("void main("));
  const out = p.code.split("\n");
  assert.equal(p.lineOf(out.findIndex((l) => l.includes("new A().n")) + 1), 8);
});

test("a Python sample is sent as it is, so its line numbers are already the reader's", () => {
  const p = wrap("python", "def f():\r\n    return 1\r\nprint(f())");
  assert.equal(p.code, "def f():\n    return 1\nprint(f())");
  assert.equal(p.lineOf(3), 3);
});

test("fence flags reach the page, and only the known ones", () => {
  assert.match(render("```go +setup\nx\n```"), /<div class="code-block" data-lang="go" data-setup>/);
  assert.match(render('```js +norun +evil"onclick\nx\n```'), /data-lang="js" data-norun>/);
});

// ---------------------------------------------------------------- the JavaScript worker
// The same code in plain Node and in the worker must print the same.
const node = (code) => {
  const file = path.join(tmp(), "m.mjs");
  fs.writeFileSync(file, code);
  return spawnSync(process.execPath, [file], { encoding: "utf8" });
};

test("the worker prints values the way Node does", () => {
  const values = ['[1, "a", null, undefined]', '{ a: 1, "b-c": [true], f() {}, g: (x) => x }', "new Map([['a', 1]])", "new Set([1, 2])", "[]", "{}", "5n", "-0", '["it\'s"]',
    "new (class P { constructor() { this.x = 1; } })()", "new Uint8Array(2)", "[[1, [2, [3, [4]]]]]", "/a+/g", "[1, 2, 3].map(String)", "NaN", "'plain'", '"ab12".match(/b(1)/)', "class Q {}",
    "[{ name: 'Linus', age: 54 }, { name: 'Alan', age: 36 }, { name: 'Grace', age: 45 }, { name: 'Ada', age: 36 }]"];
  const code = values.map((v) => `console.log(${v});`).join("\n");
  const want = node(code).stdout;
  assert.ok(want.length > 200);
  assert.equal(node(SHIM + source(code)).stdout, want);
});

test("the worker waits for timers, reports failures and keeps line numbers", () => {
  assert.equal(node(SHIM + source('setTimeout(() => console.log("late"), 5); console.log("first");')).stdout, "first\nlate\n");
  const thrown = node(SHIM + source('console.log(1);\nnull.x;'));
  assert.deepEqual([thrown.status, thrown.stdout], [1, "1\n"]);
  assert.match(thrown.stderr, /^TypeError: /);
  const failed = node(SHIM + source('Promise.reject(new Error("lost"));'));
  assert.deepEqual([failed.status, failed.stderr], [1, "Error: lost"]);
  assert.equal(source("a\nb").split("\n")[1], "b");
});

test("the runner frame cannot reach the site: own origin, no network", async () => {
  const publicDir = tmp(), dataDir = tmp();
  fs.copyFileSync(path.join(ROOT, "web", "js-runner.html"), path.join(publicDir, "js-runner.html"));
  const { base, close } = await listen(createApp({ publicDir, dataDir, store: new FileStore(dataDir) }));
  try {
    const csp = (await fetch(`${base}/js-runner.html`)).headers.get("content-security-policy");
    assert.match(csp, /default-src 'none'/);
    assert.match(csp, /sandbox allow-scripts$/);
    assert.doesNotMatch(csp, /allow-same-origin|connect-src/);
    assert.match(fs.readFileSync(path.join(ROOT, "web", "editor.js"), "utf8"), /setAttribute\("sandbox", "allow-scripts"\)/);
  } finally { await close(); }
});

// ---------------------------------------------------------------- /api/run
test("/api/run forwards to the sandbox, reports its errors, and is limited", async () => {
  let answer, seen;
  const fake = await listen(http.createServer((req, res) => {
    let b = "";
    req.on("data", (c) => (b += c)).on("end", () => { seen = { url: req.url, cookie: req.headers.cookie, body: JSON.parse(b) }; res.writeHead(answer[0], { "Content-Type": "application/json" }); res.end(JSON.stringify(answer[1])); });
  }));
  const dataDir = tmp();
  const { base, close } = await listen(createApp({ publicDir: tmp(), dataDir, store: new FileStore(dataDir), sandboxUrls: { go: fake.base + "/", java: "" } }));
  try {
    assert.deepEqual((await (await fetch(`${base}/api/session`)).json()).runs, ["go"]);
    answer = [200, { status: "success", message: "hi" }];
    assert.deepEqual(await (await post(base, { lang: "go", code: "x" }, { Cookie: "pp_session=secret" })).json(), { ok: true, output: "hi", errors: [] });
    assert.deepEqual(seen, { url: "/api/compile", cookie: undefined, body: { code: "x" } });
    answer = [200, { status: "error", errors: [{ line: 3, message: "bad" }] }];
    assert.deepEqual(await (await post(base, { lang: "go", code: "x" })).json(), { ok: false, output: "", errors: [{ line: 3, message: "bad" }] });
    answer = [200, { status: "error", stdout: "1\n", errors: [{ line: 0, message: "1\nException: x" }] }];
    assert.deepEqual(await (await post(base, { lang: "go", code: "x" })).json(), { ok: false, output: "1", errors: [{ line: 0, message: "Exception: x" }] });
    answer = [429, {}];
    assert.equal((await post(base, { lang: "go", code: "x" })).status, 503);
    answer = [500, {}];
    assert.equal((await post(base, { lang: "go", code: "x" })).status, 502);
    for (const bad of [{ lang: "java", code: "x" }, { lang: "constructor", code: "x" }, { lang: "go" }, { lang: "go", code: " " }]) assert.equal((await post(base, bad)).status, 400, JSON.stringify(bad));
    assert.equal((await post(base, { lang: "go", code: "x".repeat(60001) })).status, 413);
    assert.equal((await fetch(`${base}/api/run`, { method: "POST", headers: { "Content-Type": "text/plain" }, body: "{}" })).status, 415);
    answer = [200, { status: "success", message: "" }];
    let last;
    for (let i = 0; i < 16; i++) last = (await post(base, { lang: "go", code: "x" })).status;
    assert.equal(last, 429);
  } finally { await close(); await fake.close(); }
});

test("with login on, running needs a session; a bad sandbox URL refuses to start", async () => {
  const cfg = { publicDir: tmp(), dataDir: tmp(), googleClientId: "cid", store: {}, verifyGoogle: async () => ({}) };
  const { base, close } = await listen(createApp({ ...cfg, sandboxUrls: { go: "http://127.0.0.1:1" } }));
  try { assert.equal((await post(base, { lang: "go", code: "x" })).status, 401); } finally { await close(); }
  assert.throws(() => createApp({ ...cfg, sandboxUrls: { go: "go-sandbox" } }), /sandbox URL/);
});
