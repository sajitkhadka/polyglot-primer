// Turns a chapter's Go or Java fragment into a complete program (a Python one already is): imports are worked out from the names used, functions
// and types move out of main, everything else goes inside it. Shared by the editor and scripts/check-samples.js.
//   wrap(lang, code) -> { code, lineOf(n) }   lineOf maps a line of the program to a line of `code` (0 = none)
(function (root) {
  const GO_PACKAGES = Object.fromEntries(
    "bufio bytes cmp context errors fmt io io/fs maps math math/big math/bits os regexp slices sort strconv strings sync time unicode unicode/utf8"
      .split(" ").map((p) => [p.split("/").pop(), p]));
  GO_PACKAGES.rand = "math/rand/v2";
  const JAVA_IMPORTS = "java.io java.math java.nio.charset java.nio.file java.text java.time java.util java.util.concurrent java.util.concurrent.locks java.util.function java.util.regex java.util.stream"
    .split(" ").map((p) => `import ${p}.*;`).join(" ");

  const GO_TOP = /^(func\s+(\w+|\([^)]*\)\s*\w+)\s*[([]|type\s+\w+)/;
  const JAVA_TYPE = /^((public|private|protected|static|final|sealed|abstract)\s+)*(class|enum|interface|record)\s+\w+/;
  const JAVA_METHOD = /^((public|private|protected|static|final)\s+)*(<[^>]+>\s+)?[\w.]+(<[^=;()]*>)?(\[\])*\s+\w+\([^;=]*\)\s*(throws [\w., ]+)?\{/;
  const JAVA_NOT_METHOD = /^(new|return|throw|else|if|for|while|switch|try|do)\b/;

  // Splits lines into [declarations, statements], each entry [text, 1-based line]. A declaration that opens a brace runs
  // to the next line starting with "}"; comments directly above it stay with the statements, which is harmless.
  function split(lines, isTop) {
    const top = [], rest = [];
    for (let i = 0; i < lines.length; i++) {
      if (!isTop(lines[i])) { rest.push([lines[i], i + 1]); continue; }
      const code = lines[i].replace(/\/\/.*$/, "");
      const open = (code.match(/\{/g) || []).length > (code.match(/\}/g) || []).length;
      top.push([lines[i], i + 1]);
      if (open) while (++i < lines.length) { top.push([lines[i], i + 1]); if (lines[i].startsWith("}")) break; }
    }
    return [top, rest];
  }

  function build(parts) {
    const all = parts.flat().map((x) => (Array.isArray(x) ? x : [x, 0]));
    return { code: all.map((x) => x[0]).join("\n") + "\n", lineOf: (n) => (all[n - 1] ? all[n - 1][1] : 0) };
  }
  const asIs = (code) => ({ code, lineOf: (n) => n });
  const bare = (code) => code.replace(/\/\*[\s\S]*?\*\/|`[^`]*`|"(?:\\.|[^"\\\n])*"|\/\/[^\n]*/g, " ");

  function wrapGo(code) {
    if (/^package\s/m.test(code)) return asIs(code);
    const imports = new Set();
    const body = code.replace(/^import\s*\([\s\S]*?^\)|^import\s+"[^"]+"/gm, (m) => {
      for (const [, p] of m.matchAll(/"([^"]+)"/g)) imports.add(p);
      return m.replace(/[^\n]/g, ""); // keep the line count
    });
    for (const [, name] of bare(body).matchAll(/(?<![\w.)\]])(\w+)\.[A-Z]/g)) if (GO_PACKAGES[name]) imports.add(GO_PACKAGES[name]);
    const [top, rest] = split(body.split("\n"), (l) => GO_TOP.test(l));
    // A sample may create a variable only to show the syntax; Go would refuse to compile it.
    const names = new Set();
    for (const [l] of rest) {
      const m = !/^(for|if|switch|select)\b/.test(l) && (l.match(/^(\w[\w, ]*?)\s*:=/) || l.match(/^var\s+(\w+(?:, *\w+)*)/));
      if (m) for (const n of m[1].split(",").map((s) => s.trim())) if (/^[A-Za-z]\w*$/.test(n)) names.add(n);
    }
    return build([["package main", ...[...imports].sort().map((p) => `import "${p}"`)], top, ["func main() {"], rest, [...names].map((n) => `_ = ${n}`), ["}"]]);
  }

  function wrapJava(code) {
    if (/\bstatic\s+void\s+main\s*\(/.test(code)) return asIs(code);
    const imports = [];
    const body = code.replace(/^import\s[^\n]*;/gm, (m) => (imports.push(m), ""));
    const [top, rest] = split(body.split("\n"), (l) => JAVA_TYPE.test(l) || (JAVA_METHOD.test(l) && !JAVA_NOT_METHOD.test(l)));
    // Inside Main, helper classes and methods must be static to be used from main.
    const fixed = top.map(([l, n]) => {
      const decl = JAVA_TYPE.test(l) ? /^((public|final|abstract|sealed)\s+)*class\s/.test(l) : JAVA_METHOD.test(l) && !JAVA_NOT_METHOD.test(l);
      return [decl && !/^[^({]*\bstatic\b/.test(l) ? "static " + l : l, n];
    });
    return build([[JAVA_IMPORTS, ...imports, "public class Main {"], fixed, ["public static void main(String[] args) throws Throwable {"], rest, ["}", "}"]]);
  }

  const wrap = (lang, code) => ({ go: wrapGo, java: wrapJava, python: asIs })[lang](code.replace(/\r\n/g, "\n"));
  const api = { wrap };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.Runnable = api;
})(typeof window !== "undefined" ? window : globalThis);
