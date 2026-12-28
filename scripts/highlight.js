// Build-time syntax highlighting for the chapters' code fences: source text in, escaped HTML with
// <span class="tok-*"> out. Only the four chapter languages, and only what a regex can tell apart:
// it is a tokenizer, not a parser. Runs in Node only, so readers download no highlighter.
const { esc } = require("../web/markdown");

const words = (s) => new Set(s.split(" "));
const DQ = String.raw`"(?:\\.|[^"\\\n])*"`;
const SQ = String.raw`'(?:\\.|[^'\\\n])*'`;
const C_COMMENT = String.raw`\/\/[^\n]*|\/\*[\s\S]*?\*\/`;
const NUMBER = String.raw`\b(?:0[xX][\da-fA-F_]+|0[bB][01_]+|0[oO][0-7_]+|\d[\d_]*(?:\.\d[\d_]*)?(?:[eE][+-]?\d+)?)[nLlFfDdj]?\b`;

const LANGS = {
  go: {
    comment: C_COMMENT,
    string: `\`[^\`]*\`|${DQ}|${SQ}`,
    keyword: words("break case chan const continue default defer else fallthrough for func go goto if import interface map package range return select struct switch type var"),
    literal: words("true false nil iota"),
    type: words("any bool byte comparable complex64 complex128 error float32 float64 int int8 int16 int32 int64 rune string uint uint8 uint16 uint32 uint64 uintptr"),
  },
  java: {
    comment: C_COMMENT,
    string: `"""[\\s\\S]*?"""|${DQ}|${SQ}`,
    meta: String.raw`@(?!interface\b)[A-Za-z]\w*`,
    keyword: words("abstract assert break case catch class continue default do else enum extends final finally for if implements import instanceof interface native new package permits private protected public record return sealed static super switch synchronized this throw throws transient try var volatile when while yield"),
    literal: words("true false null"),
    type: words("boolean byte char double float int long short void"),
  },
  js: {
    comment: C_COMMENT,
    // A regex literal can only start where a value can, which is what tells it apart from division.
    string: String.raw`(?<=[(,=:[!&|?{};]\s*)\/(?![/*])(?:\\.|\[(?:\\.|[^\]\\\n])*\]|[^/\\\n[])+\/[a-z]*` + `|\`(?:\\\\[\\s\\S]|[^\`\\\\])*\`|${DQ}|${SQ}`,
    keyword: words("async await break case catch class const continue debugger default delete do else export extends finally for from function if import in instanceof let new of return static super switch this throw try typeof var void while yield"),
    literal: words("true false null undefined NaN Infinity"),
    type: words(""),
  },
  python: {
    comment: String.raw`#[^\n]*`,
    string: `(?:\\b[rRbBfFuU]{1,2})?(?:"""[\\s\\S]*?"""|'''[\\s\\S]*?'''|${DQ}|${SQ})`,
    meta: String.raw`(?<=^[ \t]*)@[\w.]+`,
    keyword: words("and as assert async await break class continue def del elif else except finally for from global if import in is lambda nonlocal not or pass raise return try while with yield"),
    // "match", "case" and "type" are ordinary names except at the start of a statement.
    soft: String.raw`(?<=^[ \t]*)(?:match|case)\b(?=[^\n]*:[ \t]*(?:#[^\n]*|return\b[^\n]*)?$)`,
    literal: words("True False None"),
    type: words("bool bytes dict float int list set str tuple"),
  },
};

for (const l of Object.values(LANGS)) {
  const parts = [`(?<comment>${l.comment})`, `(?<string>${l.string})`];
  if (l.meta) parts.push(`(?<meta>${l.meta})`);
  if (l.soft) parts.push(`(?<soft>${l.soft})`);
  parts.push(`(?<number>${NUMBER})`, String.raw`(?<word>[\p{L}_$][\p{L}\p{N}_$]*)`);
  l.re = new RegExp(parts.join("|"), "gmu");
}

function wordClass(l, w, before, after) {
  const member = /\.$/.test(before) && !/\.\.$/.test(before); // x.type is a field, not a keyword; ...rest is not a member
  if (!member) {
    if (l.keyword.has(w)) return "keyword";
    if (l.literal.has(w)) return "literal";
    if (l.type.has(w)) return "type";
  }
  if (/^\(/.test(after)) return "function";
  if (!member && /^\p{Lu}[\p{L}\p{N}]*\p{Ll}/u.test(w)) return "type"; // Capitalised names are types by convention
  return null;
}

function highlight(code, lang) {
  const l = LANGS[lang];
  if (!l) return esc(code);
  let html = "";
  let at = 0;
  for (const m of code.matchAll(l.re)) {
    const text = m[0];
    const g = m.groups;
    const end = m.index + text.length;
    let cls = g.comment ? "comment" : g.string ? "string" : g.meta ? "meta" : g.soft ? "keyword" : g.number ? "number" : null;
    if (g.word) cls = wordClass(l, text, code.slice(Math.max(0, m.index - 2), m.index), code.slice(end, end + 1));
    html += esc(code.slice(at, m.index)) + (cls ? `<span class="tok-${cls}">${esc(text)}</span>` : esc(text));
    at = end;
  }
  return html + esc(code.slice(at));
}

module.exports = { highlight };
