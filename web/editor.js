// "Edit & run" on code samples. JavaScript runs in the reader's browser (js-runner.html); Go, Java and
// Python become a full program (runnable.js) and are sent to /api/run. Nothing typed here is saved.
(function () {
  let access = { runs: [], signedIn: true };
  const LABEL = { go: "Go", java: "Java", js: "JavaScript", python: "Python" };
  const PRINT = { go: "fmt.Println(x)", java: "System.out.println(x);", js: "console.log(x);", python: "print(x)" };
  const codeOf = (block) => block.querySelector("pre code").textContent;

  // A sample marked +setup continues the topic's first sample in its language, so the editor starts with both.
  function startingCode(block) {
    const code = codeOf(block);
    if (!("setup" in block.dataset)) return code;
    let first = null;
    for (let n = block.previousElementSibling; n && n.tagName !== "H2"; n = n.previousElementSibling) {
      if (n.classList.contains("code-block") && n.dataset.lang === block.dataset.lang) first = n;
    }
    return first ? `${codeOf(first)}\n\n${code}` : code;
  }

  function runJs(code) {
    return new Promise((resolve) => {
      const frame = document.createElement("iframe");
      frame.setAttribute("sandbox", "allow-scripts"); // no allow-same-origin: it gets an origin of its own
      frame.hidden = true;
      frame.title = "JavaScript runner";
      frame.src = "/js-runner.html";
      const out = [];
      const finish = (errors) => {
        clearTimeout(timer);
        removeEventListener("message", onMessage);
        frame.remove();
        resolve({ ok: !errors.length, output: out.join("\n"), errors });
      };
      const timer = setTimeout(() => finish([{ line: 0, message: "The runner did not answer." }]), 9000);
      const onMessage = ({ source, data }) => {
        if (source !== frame.contentWindow || !data) return;
        if (data.ready) frame.contentWindow.postMessage({ source: JsWorker.source(code) }, "*");
        else if (typeof data.out === "string") out.push(data.out);
        else if (data.error) finish([{ line: Number(data.line) <= code.split("\n").length ? Number(data.line) || 0 : 0, message: String(data.error) }]);
        else if (data.done) finish([]);
      };
      addEventListener("message", onMessage);
      document.body.append(frame);
    });
  }

  async function runRemote(lang, code) {
    const fail = (message) => ({ ok: false, output: "", errors: [{ line: 0, message }] });
    if (!access.signedIn) return fail(`Sign in (in the sidebar) to run ${LABEL[lang]}. JavaScript runs without an account.`);
    const program = Runnable.wrap(lang, code);
    let r, data;
    try {
      r = await fetch("/api/run", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ lang, code: program.code }) });
      data = await r.json();
    } catch { return fail("Could not reach the server. Are you offline?"); }
    if (r.status === 401) return fail("You have been signed out. Sign in again to run this.");
    if (!r.ok) return fail(data.error || "Something went wrong.");
    // The sandbox counts lines of the whole program; show the person's own.
    const lines = code.split("\n").length;
    const own = (n) => { const l = program.lineOf(n); return l >= 1 && l <= lines ? l : 0; };
    data.errors = data.errors.map((e) => ({
      line: own(e.line),
      message: e.message.replace(/\S*\(Main\.java:(\d+)\)|\S*\bmain\.go:(\d+)/g, (m, a, b) => { const l = own(Number(a || b)); return l ? `line ${l}` : m; }),
    }));
    return data;
  }

  function showResult(box, lang, res) {
    box.replaceChildren();
    const add = (cls, text) => { const el = document.createElement("div"); el.className = cls; el.textContent = text; box.append(el); };
    if (res.output) add("out", res.output);
    for (const e of res.errors) add("err", (e.line ? `Line ${e.line}: ` : "") + e.message);
    if (res.ok && !res.output) add("hint", `It ran, but printed nothing. To see a value, add ${PRINT[lang]}`);
  }

  // Tab and Enter behave as in a code editor. execCommand keeps the browser's own undo working.
  function onKey(e, ta, lang, run, runBtn) {
    const insert = (s) => { e.preventDefault(); document.execCommand("insertText", false, s); };
    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); run(); }
    else if (e.key === "Escape") { e.stopPropagation(); runBtn.focus(); } // the way out for keyboard users, since Tab indents
    else if (e.key === "Tab" && !e.shiftKey) insert(lang === "js" ? "  " : "    ");
    else if (e.key === "Enter" && !e.shiftKey && !e.isComposing) {
      const line = ta.value.slice(ta.value.lastIndexOf("\n", ta.selectionStart - 1) + 1, ta.selectionStart);
      insert("\n" + line.match(/^[ \t]*/)[0] + ((lang === "python" ? /[{([:]\s*$/ : /[{([]\s*$/).test(line) ? (lang === "js" ? "  " : "    ") : ""));
    }
  }

  function open(block, editBtn) {
    const lang = block.dataset.lang;
    const start = startingCode(block);
    const pre = block.querySelector("pre");
    const wrap = document.createElement("div");
    wrap.className = "editor";
    wrap.innerHTML = `<textarea spellcheck="false" autocapitalize="off" autocomplete="off" wrap="off" aria-label="${LABEL[lang]} code. Tab indents; press Escape to leave the box."></textarea>
      <div class="editor-bar"><button type="button" class="run">Run</button><button type="button" class="reset">Reset</button><span class="hint">Ctrl+Enter runs</span></div>
      <div class="result" role="status" hidden></div>`;
    const ta = wrap.querySelector("textarea");
    const runBtn = wrap.querySelector(".run");
    const box = wrap.querySelector(".result");
    const fit = () => { ta.rows = Math.min(30, Math.max(4, ta.value.split("\n").length + 1)); };
    let busy = false;
    const run = async () => {
      if (busy) return;
      busy = true;
      runBtn.disabled = true;
      runBtn.textContent = "Running…";
      const res = await (lang === "js" ? runJs(ta.value) : runRemote(lang, ta.value));
      busy = false;
      runBtn.disabled = false;
      runBtn.textContent = "Run";
      box.hidden = false;
      showResult(box, lang, res);
    };
    ta.value = start;
    fit();
    ta.addEventListener("input", fit);
    ta.addEventListener("keydown", (e) => onKey(e, ta, lang, run, runBtn));
    runBtn.addEventListener("click", run);
    wrap.querySelector(".reset").addEventListener("click", () => { ta.value = start; fit(); box.hidden = true; ta.focus(); });
    pre.hidden = true;
    pre.after(wrap);
    editBtn.textContent = "Close";
    ta.focus({ preventScroll: true });
    ta.setSelectionRange(0, 0);
  }

  // Adds the button to a sample that can run. Closing keeps the edits until the page is left.
  function attach(block) {
    const lang = block.dataset.lang;
    if (!LABEL[lang] || "norun" in block.dataset) return;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "edit-btn";
    btn.textContent = "Edit & run";
    btn.addEventListener("click", () => {
      const ed = block.querySelector(".editor");
      if (!ed) return open(block, btn);
      ed.hidden = !ed.hidden;
      block.querySelector("pre").hidden = !ed.hidden;
      btn.textContent = ed.hidden ? "Edit & run" : "Close";
    });
    block.querySelector(".code-tools").prepend(btn);
    refresh(btn);
  }
  const refresh = (btn) => {
    const lang = btn.closest(".code-block").dataset.lang;
    btn.hidden = lang !== "js" && !access.runs.includes(lang);
  };

  window.CodeEditor = {
    attach,
    setAccess(a) { access = a; document.querySelectorAll(".edit-btn").forEach(refresh); },
    // The text to copy: the edited code while the editor is open, else null.
    current(block) { const ed = block.querySelector(".editor:not([hidden]) textarea"); return ed && ed.value; },
  };
})();
