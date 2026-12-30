// Client for the self-hosted Go, Java and Python sandboxes (go-sandbox, which also has Python, and java-compiler-sandbox),
// which share one request and answer shape. createSandboxes({ go: url }) -> { go(code) }, with only the configured ones.
class Busy extends Error {}

const TIMEOUT_MS = 35000; // covers their own limits: 20 s to compile and 5 s to run
const MAX_TEXT = 70000;
const text = (s) => (typeof s === "string" ? s.slice(0, MAX_TEXT) : "");

async function compile(url, code) {
  const r = await fetch(`${url}/api/compile`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ code }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (r.status === 429 || r.status === 503) throw new Busy("sandbox busy");
  // 400 and 413 are about the code itself and say so in errors.
  if (![200, 400, 413].includes(r.status)) throw new Error(`sandbox answered ${r.status}`);
  const d = await r.json();
  const ok = d.status === "success";
  const errors = (Array.isArray(d.errors) ? d.errors : []).slice(0, 50).map((e) => ({ line: Number(e.line) || 0, message: text(e.message) }));
  if (!ok && !errors.length) throw new Error(`sandbox answered ${r.status} without a reason`);
  // The Java sandbox repeats what was printed in front of the error of a program that crashed.
  const printed = ok ? "" : text(d.stdout).trimEnd();
  if (printed) for (const e of errors) if (e.message.startsWith(printed)) e.message = e.message.slice(printed.length).trimStart();
  // On success "message" is what was printed; after a failure the Java sandbox puts that in "stdout".
  return { ok, output: ok ? text(d.message) : printed, errors };
}

function createSandboxes(urls = {}) {
  const out = {};
  for (const [lang, raw] of Object.entries(urls)) {
    if (!raw) continue;
    let u;
    try { u = new URL(raw); } catch { /* reported below */ }
    if (!u || !/^https?:$/.test(u.protocol)) throw new Error(`the ${lang} sandbox URL must be an absolute http(s) URL`);
    const base = u.href.replace(/\/+$/, "");
    out[lang] = (code) => compile(base, code);
  }
  return out;
}

module.exports = { createSandboxes, Busy };
