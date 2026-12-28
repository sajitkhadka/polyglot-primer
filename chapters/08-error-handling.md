# Chapter 8: Error Handling

> Go returns errors as values; Java, JavaScript and Python throw exceptions. How to signal, catch, wrap and clean up after failures in each language.

## Overview

| | Go | Java | JavaScript | Python |
| --- | --- | --- | --- | --- |
| Model | errors are **return values** | exceptions | exceptions | exceptions |
| Signal a failure | `return err` | `throw new X(...)` | `throw new Error(...)` | `raise X(...)` |
| Handle it | `if err != nil` | `try` / `catch` | `try` / `catch` | `try` / `except` |
| Always run cleanup | `defer` | `finally`, try-with-resources | `finally` | `finally`, `with` |
| Match by type | `errors.As` | `catch (X e)` | `instanceof` inside `catch` | `except X as e` |
| Match one specific error | `errors.Is` | by type | by type or a `code` property | by type |
| Base type | `error` interface | `Throwable` / `Exception` | `Error` (but anything can be thrown) | `BaseException` / `Exception` |
| Keep the original cause | `fmt.Errorf("...: %w", err)` | `new X(msg, cause)` | `new Error(msg, { cause })` | `raise X(...) from err` |
| Compiler makes you handle it | no (but unused variables are errors) | **checked exceptions only** | no | no |
| Programming bugs | `panic` | `RuntimeException` | `TypeError`, `RangeError`, ... | `TypeError`, `IndexError`, ... |

The real difference is visibility. In Go every call that can fail says so in its signature, and you handle it on the next line. With exceptions the happy path reads cleanly, but any line might jump out of the function.

## Signalling and handling a failure

The same function in all four: parse a port number and reject bad input.

```go
func parsePort(s string) (int, error) {
    n, err := strconv.Atoi(s)
    if err != nil {
        return 0, err                       // pass the failure up
    }
    if n < 1 || n > 65535 {
        return 0, fmt.Errorf("port %d out of range", n)
    }
    return n, nil                           // nil means success
}

port, err := parsePort("99999")
if err != nil {
    fmt.Println("bad port:", err)           // bad port: port 99999 out of range
    return
}
fmt.Println(port)                           // only trust the value when err is nil
```

```java
static int parsePort(String s) {
    int n = Integer.parseInt(s);            // may throw NumberFormatException
    if (n < 1 || n > 65535) {
        throw new IllegalArgumentException("port " + n + " out of range");
    }
    return n;
}

try {
    System.out.println(parsePort("99999"));
} catch (IllegalArgumentException e) {      // also catches NumberFormatException, a subclass
    System.out.println("bad port: " + e.getMessage());
}
```

```js
function parsePort(s) {
  const n = Number(s);                      // never throws for a string: gives NaN
  if (!Number.isInteger(n) || n < 1 || n > 65535) {
    throw new RangeError(`bad port: ${s}`);
  }
  return n;
}

try {
  console.log(parsePort("99999"));
} catch (err) {
  console.log(err.name, err.message);       // RangeError bad port: 99999
}
```

```python
def parse_port(s):
    n = int(s)                              # may raise ValueError
    if not 1 <= n <= 65535:
        raise ValueError(f"port {n} out of range")
    return n

try:
    port = parse_port("99999")
except ValueError as e:
    print("bad port:", e)
else:
    print(port)                             # runs only if nothing was raised
```

An uncaught exception ends the program with a stack trace (in Java, it ends that thread). An ignored Go error does nothing at all: the program carries on with whatever value came back.

Python's `else` keeps the `try` block small, so you don't catch errors from code you didn't mean to guard.

## Handling specific errors

Often one failure has a sensible answer and the rest don't. The task: a missing config file means "use the defaults", but any other problem should not be hidden.

```go
_, err := os.Open("config.json")
if errors.Is(err, fs.ErrNotExist) {         // a specific known error value
    fmt.Println("using defaults")
}

var pathErr *fs.PathError
if errors.As(err, &pathErr) {               // a type: fills pathErr when it matches
    fmt.Println(pathErr.Op, pathErr.Path)   // open config.json
}
```

```java
try {
    Files.readString(Path.of("config.json"));
} catch (NoSuchFileException e) {           // most specific first
    System.out.println("using defaults");
} catch (IOException | SecurityException e) {   // one handler for several types
    System.out.println("cannot read: " + e);
}
```

```js
try {
  JSON.parse("{oops");
} catch (err) {                             // only one catch: test the type yourself
  if (err instanceof SyntaxError) {
    console.log("invalid JSON");            // invalid JSON
  } else {
    throw err;                              // not ours: rethrow it
  }
}
```

```python
try:
    text = open("config.json").read()
except FileNotFoundError:                   # the first matching clause wins
    text = "{}"
except (PermissionError, IsADirectoryError) as e:   # one handler for several types
    print("cannot read:", e)
    raise                                   # rethrow with the original traceback
```

Order matters in Java and Python: put subclasses before their parents. Java refuses to compile an unreachable `catch`; Python silently never runs it.

Use `errors.Is` and `errors.As` in Go rather than `err == X` or `err.(*T)`. The plain forms stop working as soon as someone wraps the error.

## Custom error types

Create one when the caller needs to react to it or read data from it. Otherwise a plain message is enough. The task: an error that remembers *which field* was invalid, so a form could highlight it.

```go
type ValidationError struct {
    Field string
}

func (e *ValidationError) Error() string {   // this one method makes it an error
    return "invalid " + e.Field
}

func save(name string) error {
    if name == "" {
        return &ValidationError{Field: "name"}
    }
    return nil
}

err := save("")
var ve *ValidationError
if errors.As(err, &ve) {                     // is it a ValidationError? then fill ve
    fmt.Println(ve.Field, "/", err)          // name / invalid name
}
```

```java
class ValidationException extends RuntimeException {    // unchecked: see below
    private final String field;

    ValidationException(String field) {
        super("invalid " + field);           // the message
        this.field = field;
    }

    String field() { return field; }
}

static void save(String name) {
    if (name.isEmpty()) throw new ValidationException("name");
}

try {
    save("");
} catch (ValidationException e) {
    System.out.println(e.field() + " / " + e.getMessage());   // name / invalid name
}
```

```js
class ValidationError extends Error {
  constructor(field, options) {
    super(`invalid ${field}`, options);      // options can carry { cause }
    this.name = "ValidationError";           // otherwise it prints as "Error"
    this.field = field;
  }
}

function save(name) {
  if (!name) throw new ValidationError("name");
}

try {
  save("");
} catch (err) {
  if (!(err instanceof ValidationError)) throw err;
  console.log(err.field, "/", err.message);  // name / invalid name
}
```

```python
class ValidationError(Exception):            # Exception, never BaseException
    def __init__(self, field):
        super().__init__(f"invalid {field}") # the message
        self.field = field

def save(name):
    if not name:
        raise ValidationError("name")

try:
    save("")
except ValidationError as e:
    print(e.field, "/", e)                   # name / invalid name
```

If there is no data to carry, Go uses a **sentinel**: one shared error value that callers compare against.

```go
var ErrNotFound = errors.New("not found")

err := fmt.Errorf("user 7: %w", ErrNotFound)
fmt.Println(err)                             // user 7: not found
fmt.Println(errors.Is(err, ErrNotFound))     // true
```

So: `errors.Is` asks "is it this particular error?", and `errors.As` asks "is it this *type* of error, and can I have it?".

Naming: Go uses `ErrX` for values and `XError` for types, Java uses `XException`, and JS and Python use `XError`.

## Adding context and keeping the cause

A bare "file not found" says little by the time it reaches the top of the program. Add what you were doing, and keep the original attached. This is called **wrapping**. In each example a low-level failure gets the words "load config" added on its way up, and the caller can still reach the original.

```go
func loadConfig(path string) error {
    _, err := os.ReadFile(path)
    if err != nil {
        return fmt.Errorf("load config: %w", err)    // %w wraps the original
    }
    return nil
}

err := loadConfig("missing.json")
fmt.Println(err)                             // load config: open missing.json: ... (the rest depends on the system)
fmt.Println(errors.Is(err, fs.ErrNotExist))  // true     the original is still inside
```

```java
static String loadConfig(Path path) {
    try {
        return Files.readString(path);
    } catch (IOException e) {
        throw new UncheckedIOException("load config", e);   // the second argument is the cause
    }
}

try {
    loadConfig(Path.of("missing.json"));
} catch (UncheckedIOException e) {
    System.out.println(e.getMessage());      // load config
    System.out.println(e.getCause());        // java.nio.file.NoSuchFileException: missing.json
}
```

```js
function loadConfig(text) {
  try {
    return JSON.parse(text);
  } catch (err) {
    throw new Error("load config", { cause: err });         // ES2022
  }
}

try {
  loadConfig("{oops");
} catch (err) {
  console.log(err.message, "/", err.cause.name);   // load config / SyntaxError
}
```

```python
import json

def load_config(text):
    try:
        return json.loads(text)
    except json.JSONDecodeError as e:
        raise RuntimeError("load config") from e            # "from" records the cause

try:
    load_config("{oops")
except RuntimeError as e:
    print(e, "/", type(e.__cause__).__name__)      # load config / JSONDecodeError
```

An uncaught wrapped exception prints both stack traces: Java labels the original "Caused by", and Python writes "The above exception was the direct cause of...".

In Go, `%v` instead of `%w` puts the text in the message but drops the link, so `errors.Is` no longer finds the original. That is sometimes what you want: with `%w`, the inner error becomes part of your function's contract.

`errors.Join(err1, err2)` (Go 1.20+) reports several failures at once. The closest matches are `AggregateError` in JS, `ExceptionGroup` in Python 3.11+, and `addSuppressed` in Java.

## Cleanup: defer, finally and with

Files, locks and connections must be released even when something fails. The task: write a small file, read its first line, and close it whether or not the reading works.

```go
func readFirst(path string) (string, error) {
    f, err := os.Open(path)
    if err != nil {
        return "", err                       // nothing to close yet
    }
    defer f.Close()                          // scheduled now, runs when the FUNCTION returns

    sc := bufio.NewScanner(f)
    sc.Scan()
    return sc.Text(), sc.Err()
}

os.WriteFile("note.txt", []byte("one\ntwo\n"), 0o644)
fmt.Println(readFirst("note.txt"))           // one <nil>
```

```java
static String readFirst(Path path) throws IOException {
    try (var reader = Files.newBufferedReader(path)) {   // "try-with-resources"
        return reader.readLine();
    }                                        // closed here, even after an exception
}

Files.writeString(Path.of("note.txt"), "one\ntwo\n");
System.out.println(readFirst(Path.of("note.txt")));      // one
```

```js +norun
import fs from "node:fs/promises";

async function readFirst(path) {
  const file = await fs.open(path);
  try {
    const text = await file.readFile("utf8");
    return text.split("\n")[0];
  } finally {
    await file.close();                      // runs after the return value is ready
  }
}

await fs.writeFile("note.txt", "one\ntwo\n");
console.log(await readFirst("note.txt"));    // one
```

```python
def read_first(path):
    with open(path) as f:                    # "with" closes the file on the way out
        return f.readline().strip()

with open("note.txt", "w") as f:
    f.write("one\ntwo\n")
print(read_first("note.txt"))                # one
```

### finally

`finally` is the general form: it runs after success, after an exception, and even after a `return`. Use it when there is no `with` or try-with-resources for the thing you hold.

```java
var lock = new ReentrantLock();
lock.lock();
try {
    System.out.println("working");           // working
} finally {
    lock.unlock();                           // never left locked
}
```

```python
def work():
    try:
        print("working")                     # working
        return "result"
    finally:
        print("cleaning up")                 # cleaning up

print(work())                                # result
```

### How defer behaves (Go)

```go
func demo() {
    for i := range 3 {
        defer fmt.Print(i, " ")              // i is read now, printed later
    }
    fmt.Print("body ")
}
demo()                                       // prints: body 2 1 0
```

- Deferred calls run in reverse order: last in, first out.
- Their arguments are evaluated at the `defer` line, not when the call runs.
- `defer` is tied to the **function**, not the block. Opening files in a long loop with `defer` keeps them all open until the function ends, so move the loop body into its own function.

Never `return` from `finally`: in Java, JS and Python it silently discards the exception.

## Panic and recover (Go)

`panic` unwinds the stack like an exception, but it is meant for bugs and impossible states, not for expected failures such as a missing file. `recover` stops a panic. The task: run any function, and turn a panic inside it into an ordinary error.

```go
func safely(f func()) (err error) {
    defer func() {
        if r := recover(); r != nil {       // only works inside a deferred function
            err = fmt.Errorf("recovered: %v", r)
        }
    }()
    f()
    return nil
}

err := safely(func() {
    var m map[string]int
    m["a"] = 1                              // panics
})
// err: recovered: assignment to entry in nil map
```

The runtime panics for you on nil pointer dereferences, out-of-range indexes and integer division by zero. A panic in **any** goroutine that is not recovered in that same goroutine ends the whole program, so servers recover at the edge of each request.

By convention a function that panics instead of returning an error starts with `Must`, as in `regexp.MustCompile`.

## Checked and unchecked exceptions (Java)

Only Java makes the compiler track exceptions. A **checked** exception is one the compiler forces you to deal with: either catch it, or declare with `throws` that your method may let it out. An **unchecked** one can be thrown without any of that.

| Kind | Extends | Must be caught or declared | Examples |
| --- | --- | --- | --- |
| Checked | `Exception` | **yes** | `IOException`, `SQLException` |
| Unchecked | `RuntimeException` | no | `NullPointerException`, `IllegalArgumentException` |
| Error | `Error` | no, and don't catch it | `OutOfMemoryError`, `StackOverflowError` |

```java
String load(Path p) throws IOException {    // declare it...
    return Files.readString(p);
}

String loadOrEmpty(Path p) {
    try {                                   // ...or catch it
        return Files.readString(p);
    } catch (IOException e) {
        return "";
    }
}
```

The standard functional interfaces declare no checked exceptions, so `paths.stream().map(p -> Files.readString(p))` does not compile. Catch inside the lambda and rethrow as `UncheckedIOException`, or use a plain loop.

## Errors in async code (JavaScript)

Asynchronous work finishes later, and its failure arrives as a **rejected promise** instead of an ordinary exception. `await` turns it back into one, so a `try` only catches it if you `await` inside the `try`. The task: load a user from a pretend server that fails for unknown ids.

```js
async function fetchUser(id) {               // an async function returns a promise
  if (id !== 1) throw new Error(`no user ${id}`);   // throwing rejects that promise
  return { name: "Ada" };
}

try {
  const user = await fetchUser(2);           // await turns the rejection into an exception
  console.log(user.name);
} catch (err) {
  console.log("failed:", err.message);       // failed: no user 2
}
```

Forget the `await` and the `catch` never runs: `fetchUser(2)` returns a promise straight away, the `try` ends happily, and the rejection turns up later with nobody to handle it. In Node that ends the process.

### Several at once

```js
const load = async (id) => {
  if (id !== 1) throw new Error(`no user ${id}`);
  return "Ada";
};

// all: succeeds only if every one does; rejects on the first failure
try {
  await Promise.all([load(1), load(2)]);
} catch (err) {
  console.log(err.message);                  // no user 2
}

// allSettled: waits for everything and reports each outcome
const results = await Promise.allSettled([load(1), load(2)]);
console.log(results.map((r) => r.status));   // [ 'fulfilled', 'rejected' ]
```

### Two common surprises

- `fetch` does **not** reject on a 404 or 500; it only rejects when the network fails. Check `if (!res.ok) throw new Error(...)` yourself.
- A `try` around `setTimeout(() => { ... })` can't catch errors thrown inside the callback, because it runs after the `try` has finished. Put the `try` inside the callback.

## Fail, return empty, or recover?

| Situation | Go | Java | JavaScript | Python |
| --- | --- | --- | --- | --- |
| Absence is normal | `v, ok := m[k]` | `Optional<T>` | `undefined` | `None`, `d.get(k)` |
| The operation can fail | return `error` | throw | throw / reject | raise |
| The caller has a bug | `panic` | `IllegalArgumentException` | `TypeError` | `ValueError`, `TypeError` |
| Internal sanity check | write an `if` | `assert` (off by default) | `console.assert` (only logs) | `assert` (removed by `-O`) |

Rules that hold in every language:

- Handle an error where you can do something about it; otherwise add context and pass it up.
- **Log it or return it, not both**, or the same failure shows up in the logs several times.
- Never swallow an error silently. If ignoring it is right, say why in a comment.
- Catch the narrowest type that works. Catch-alls belong at the outer edge: `main`, a request handler, a worker loop.

Python leans toward asking forgiveness (`try: d[k]` / `except KeyError`); the others more often check first. For files, trying and handling the failure is right everywhere, because the file can vanish between the check and the use.

## Quirks and gotchas

- **Go**: a nil `*MyError` returned as `error` is **not** equal to `nil`, because the interface still holds a type; return a literal `nil`. `:=` in an inner block creates a new `err` and leaves the outer one untouched. `f.Close()` on a file you wrote to can fail, and a bare `defer f.Close()` hides that.
- **Java**: `catch (Exception e)` also catches runtime bugs such as `NullPointerException`. When you catch `InterruptedException`, call `Thread.currentThread().interrupt()` so the signal isn't lost.
- **JavaScript**: you can throw anything (`throw "oops"`), so `err.message` may be `undefined`; always throw an `Error`. In a `try` inside an async function, `return promise` escapes the `catch` and `return await promise` does not.
- **Python**: a bare `except:` also catches `KeyboardInterrupt` and `SystemExit`; write `except Exception:`. The name in `except X as e` is deleted when the block ends. `assert` disappears under `python -O`, so don't validate input with it.

## What is idiomatic

- **Go**: check `err` straight away and return early, keeping the happy path unindented; wrap with `%w`; lowercase messages without a full stop; panic only for bugs.
- **Java**: try-with-resources for anything closeable; unchecked exceptions for programming errors; reuse standard types such as `IllegalArgumentException` and `IllegalStateException`; always pass the cause.
- **JavaScript**: throw `Error` subclasses, use `cause`, rethrow what you don't recognise, and `await` inside `try`.
- **Python**: small `try` blocks with specific exceptions, `with` for resources, `raise ... from e` when translating, one base exception per library.

## Checklist

- [ ] I can signal and handle a failure in each language
- [ ] I can handle one kind of error and let the others through
- [ ] I can define a custom error that carries data
- [ ] I can add context to an error without losing the original cause
- [ ] I know when to use `errors.Is` and when to use `errors.As`
- [ ] I can guarantee cleanup with `defer`, try-with-resources, `finally` and `with`
- [ ] I know the difference between checked and unchecked exceptions in Java
- [ ] I know why a missing `await` lets a rejection escape a `try` in JavaScript
- [ ] I know when a panic is acceptable in Go

## Exercises

In each language:

1. Write `parseAge(s)` that rejects non-numbers and values outside 0 to 150, with a different error for each case.
2. Define `InsufficientFunds` carrying the missing amount, raise it from `withdraw(balance, amount)`, and print the amount where you handle it.
3. Read a config file: use defaults if it is missing, and fail with context if it exists but can't be parsed.
4. Write `retry(f, times)` that calls `f` until it succeeds and reports the last error if it never does.
5. Open two resources and make the second one fail. Prove that the first is still closed.

Predict, then verify: what does a function return if its `try` returns `1` and its `finally` returns `2`? How would you get the same effect in Go with `defer`?
