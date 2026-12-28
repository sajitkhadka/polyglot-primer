// Builds the source of the Web Worker that runs a JavaScript sample. The worker posts { out } for each console line,
// { error } for a failure and { done } at the end. console output is formatted the way Node prints it, because that is
// what the chapters show.
(function (root) {
  function prelude() {
    const LIMIT = 65536;
    let used = 0;
    let pending = 0;
    let ended = false;
    const post = self.postMessage.bind(self);
    const quote = (s) => {
      const q = !s.includes("'") ? "'" : !s.includes('"') ? '"' : !s.includes("`") ? "`" : "'";
      return q + s.replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/\t/g, "\\t").replaceAll(q === "'" ? "'" : "\0", "\\'") + q;
    };
    const keyName = (k) => (typeof k === "symbol" ? `[${String(k)}]` : /^[A-Za-z_$][\w$]*$/.test(k) ? k : quote(k));
    const block = (open, items, close, indent) => {
      if (!items.length) return open + close;
      const line = `${open} ${items.join(", ")} ${close}`;
      if (line.length + indent <= 76 && !line.includes("\n")) return line;
      const pad = " ".repeat(indent + 2);
      return `${open}\n${pad}${items.join(`,\n${pad}`)}\n${" ".repeat(indent)}${close}`;
    };
    function show(v, indent, seen) {
      if (typeof v === "string") return quote(v);
      if (typeof v === "bigint") return `${v}n`;
      if (Object.is(v, -0)) return "-0";
      if (typeof v === "function") return /^class\b/.test(Function.prototype.toString.call(v)) ? `[class ${v.name || "(anonymous)"}]` : `[Function${v.name ? ": " + v.name : " (anonymous)"}]`;
      if (typeof v !== "object" || v === null) return String(v);
      if (v instanceof Error) return seen.length ? `[${v.stack || v}]` : describe(v);
      if (v instanceof Date) return isNaN(v) ? "Invalid Date" : v.toISOString();
      if (v instanceof RegExp) return String(v);
      if (v instanceof Promise) return "Promise { <pending> }";
      if (seen.includes(v)) return "[Circular *1]";
      const name = v.constructor && v.constructor.name;
      if (seen.length > 2) return Array.isArray(v) ? "[Array]" : `[${name || "Object"}]`;
      const inner = [...seen, v];
      const sub = (x) => show(x, indent + 2, inner);
      if (Array.isArray(v) || (ArrayBuffer.isView(v) && !(v instanceof DataView))) {
        const items = Array.from(v).slice(0, 100).map(sub);
        if (v.length > 100) items.push(`... ${v.length - 100} more item${v.length > 101 ? "s" : ""}`);
        if (Array.isArray(v)) for (const k of Object.keys(v).slice(Object.keys(v).findIndex((x) => !/^\d+$/.test(x)))) if (!/^\d+$/.test(k)) items.push(`${keyName(k)}: ${sub(v[k])}`);
        return block(Array.isArray(v) ? "[" : `${name}(${v.length}) [`, items, "]", indent);
      }
      if (v instanceof Map) return block(`Map(${v.size}) {`, [...v].map(([k, x]) => `${sub(k)} => ${sub(x)}`), "}", indent);
      if (v instanceof Set) return block(`Set(${v.size}) {`, [...v].map(sub), "}", indent);
      const proto = Object.getPrototypeOf(v);
      const prefix = proto === null ? "[Object: null prototype] {" : name && name !== "Object" ? `${name} {` : "{";
      return block(prefix, Reflect.ownKeys(v).filter((k) => Object.prototype.propertyIsEnumerable.call(v, k)).map((k) => {
        const d = Object.getOwnPropertyDescriptor(v, k);
        return `${keyName(k)}: ${d.get ? (d.set ? "[Getter/Setter]" : "[Getter]") : sub(v[k])}`;
      }), "}", indent);
    }
    const describe = (e) => (e instanceof Error ? `${e.name}: ${e.message}` + (e.cause !== undefined ? `\n  cause: ${describe(e.cause)}` : "") : `Uncaught ${show(e, 0, [])}`);
    // Where in the sample an error came from: the first frame inside this worker, whose line 1 is the sample's line 1.
    const lineOf = (e) => Number(((e && e.stack) || "").match(/blob:[^\s)]*?:(\d+):\d+/)?.[1]) || 0;
    const print = (...args) => {
      if (used > LIMIT) return;
      const text = args.map((a) => (typeof a === "string" ? a : show(a, 0, []))).join(" ");
      used += text.length + 1;
      post({ out: used > LIMIT ? text.slice(0, 1000) + "\n(output cut off)" : text });
    };
    self.console = { log: print, info: print, debug: print, warn: print, error: print, table: print, dir: (v) => print(v), assert: (ok, ...a) => { if (!ok) print("Assertion failed" + (a.length ? ":" : ""), ...a); } };

    // The program is over when its last line has run and no timer it started is still waiting. The short wait lets the
    // browser report a rejected promise nobody handled, which it does a moment later.
    const check = () => { if (ended && pending === 0) setT(() => { if (pending === 0) post({ done: true }); }, 30); };
    const setT = self.setTimeout.bind(self), clearT = self.clearTimeout.bind(self);
    const live = new Set();
    self.setTimeout = (f, ms, ...a) => {
      const id = setT(() => { live.delete(id); pending--; try { f(...a); } finally { check(); } }, ms);
      live.add(id); pending++;
      return id;
    };
    self.clearTimeout = (id) => { if (live.delete(id)) { pending--; check(); } clearT(id); };
    self.addEventListener("unhandledrejection", (e) => { e.preventDefault(); self.__fail(e.reason); });
    self.__fail = (e) => post({ error: describe(e), line: lineOf(e) });
    self.__end = () => { ended = true; check(); };
  }

  // A classic worker, because browsers refuse to start a module worker in a frame with an origin of its own; the async
  // function is what allows top-level await. All of this shares the sample's first line, so line numbers in errors match.
  const source = (code) => `"use strict"; (${prelude.toString().replace(/^\s*\/\/.*$/gm, "").replace(/\n\s*/g, " ")})(); (async () => { ${code}\n})().then(self.__end, self.__fail);`;
  const api = { source };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.JsWorker = api;
})(typeof window !== "undefined" ? window : globalThis);
