#!/usr/bin/env node
// Runs the chapters' Go, Java, JavaScript and Python samples exactly as "Edit & run" would, with the local toolchains, and compares
// what they print with the comments beside the print lines. Needs go, java, node and python on the PATH; not part of npm test.
//   node scripts/check-samples.js [chapter-name-part] [--flags]     --flags prints the fence flags failing samples need
const fs = require("fs");
const os = require("os");
const path = require("path");
const { spawn } = require("child_process");
const { wrap } = require("../web/runnable");
const { source } = require("../web/js-worker");

const DIR = path.join(__dirname, "..", "chapters");
const flagsOnly = process.argv.includes("--flags");
const filter = process.argv.slice(2).find((a) => !a.startsWith("--")) || "";
let tmp;
// Stands in for the browser's worker globals when a JavaScript sample runs in Node.
const SHIM = `globalThis.self = globalThis; self.addEventListener = (t, f) => process.on("unhandledRejection", (reason) => f({ reason, preventDefault() {} }));
self.postMessage = (m) => { if (m.out !== undefined) process.stdout.write(m.out + "\\n"); if (m.error) { process.stderr.write(m.error); process.exit(1); } if (m.done) process.exit(0); };\n`;

function samples(file) {
  const out = [], first = {};
  let topic = "", cur = null, n = 0;
  for (const line of fs.readFileSync(path.join(DIR, file), "utf8").split(/\r?\n/)) {
    n++;
    const m = line.match(/^```(\w*)(.*)$/);
    if (!m) { if (cur) cur.body.push(line); else if (/^## /.test(line)) { topic = line.slice(3); for (const k in first) delete first[k]; } continue; }
    if (!cur) { cur = { file, line: n, topic, lang: m[1], flags: m[2], body: [] }; continue; }
    cur.code = cur.body.join("\n");
    cur.first = first[cur.lang];
    first[cur.lang] ??= cur.code;
    if (["go", "java", "js", "python"].includes(cur.lang)) out.push(cur);
    cur = null;
  }
  return out;
}

function exec(cmd, args, cwd) {
  return new Promise((resolve) => {
    const p = spawn(cmd, args, { cwd, stdio: ["ignore", "pipe", "pipe"] });
    let out = "", err = "";
    const t = setTimeout(() => p.kill(), 60000);
    p.stdout.on("data", (d) => (out += d));
    p.stderr.on("data", (d) => (err += d));
    p.on("error", (e) => { err += e.message; });
    p.on("close", (code) => { clearTimeout(t); resolve({ code, out, err }); });
  });
}

let id = 0;
function run(lang, code) {
  const d = path.join(tmp, String(++id));
  fs.mkdirSync(d);
  const [name, text, cmd, args] = {
    go: () => ["main.go", wrap("go", code).code, "go", ["run", "main.go"]],
    java: () => ["Main.java", wrap("java", code).code, "java", ["-XX:TieredStopAtLevel=1", "-Dstdout.encoding=UTF-8", "Main.java"]],
    js: () => ["main.mjs", SHIM + source(code), process.execPath, ["main.mjs"]],
    python: () => ["main.py", wrap("python", code).code, process.platform === "win32" ? "python" : "python3", ["-I", "-X", "utf8", "main.py"]],
  }[lang]();
  fs.writeFileSync(path.join(d, name), text);
  return exec(cmd, args, d);
}

const squash = (s) => s.replace(/\s+/g, "");
function missing(lang, code, out) {
  const mark = lang === "python" ? "#" : "//";
  return code.split("\n").filter((l) => /(Print(ln|f)?|print(ln|f)?|console\.\w+)\(/.test(l.split(mark)[0]))
    .map((l) => (l.match(mark === "#" ? /\s# (.*)$/ : /\s\/\/ (.*)$/) || [])[1]).filter(Boolean)
    .map((c) => c.trim().split(/\s{2,}/)[0]).filter((c) => !squash(out).includes(squash(c)));
}

async function main() {
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), "pp-samples-"));
  const todo = fs.readdirSync(DIR).filter((f) => f.endsWith(".md") && f.includes(filter)).sort().flatMap(samples);
  const report = [];
  let ran = 0;
  await Promise.all(Array.from({ length: Math.min(8, os.cpus().length) }, async () => {
    for (let s; (s = todo.shift()); ) {
      if (!flagsOnly && /\+norun/.test(s.flags)) continue;
      ran++;
      const withSetup = `${s.first}\n\n${s.code}`;
      const where = `${s.file}:${s.line} ${s.lang} [${s.topic}]`;
      let r = await run(s.lang, /\+setup/.test(s.flags) ? withSetup : s.code);
      if (flagsOnly) {
        if (!r.code) continue;
        const r2 = s.first ? await run(s.lang, withSetup) : r;
        report.push(`${s.file}:${s.line} ${r2.code ? "+norun" : "+setup"} ${s.lang} ${r2.err.trim().split("\n").slice(0, 3).join(" | ").slice(0, 200)}`);
      } else if (r.code) report.push(`FAIL ${where}\n     ${r.err.trim().split("\n").slice(0, 4).join("\n     ")}`);
      else { const m = missing(s.lang, s.code, r.out); if (m.length) report.push(`look ${where}: comment not in the output: ${m.join(" ; ")}`); }
    }
  }));
  fs.rmSync(tmp, { recursive: true, force: true });
  console.log(report.sort().join("\n"));
  const failed = report.filter((x) => x.startsWith("FAIL")).length;
  console.log(`${ran} samples, ${failed} failed`);
  process.exit(failed ? 1 : 0);
}

if (require.main === module) main();
module.exports = { SHIM };
