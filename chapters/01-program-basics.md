# Chapter 1: Program Basics

> Hello world, how each language runs code, where `main` lives, comments, and the naming/formatting culture of each. Versions assumed: Go 1.22+, Java 21, JavaScript (ES2023 on Node 22), Python 3.12.

## The big picture

| | Go | Java | JavaScript | Python |
| --- | --- | --- | --- | --- |
| Typing | Static, inferred locally | Static, mostly explicit (`var` for locals) | Dynamic | Dynamic (optional type hints) |
| Execution | Compiled to a native binary | Compiled to bytecode, run on the JVM (JIT) | Interpreted/JIT by an engine (V8) | Interpreted bytecode (CPython) |
| Paradigm | Procedural + structs + interfaces | Class-based OO (+ functional features) | Multi-paradigm, prototype-based OO | Multi-paradigm, class-based OO |
| Memory | Garbage collected | Garbage collected | Garbage collected | Ref counting + cycle GC |
| Blocks | `{ }` | `{ }` | `{ }` | Indentation |
| Statement end | Newline (auto `;`) | `;` required | `;` optional (ASI) | Newline |
| Standard runtime | Single static binary | JRE/JDK | Node.js or a browser | Python interpreter |

The one-line mental model: Go and Java check your program **before** it runs; JavaScript and Python find out **while** it runs.

## Hello, World

The smallest complete program in each language. Save it in the file named above the code, then run the command.

`main.go`, run with `go run main.go`:

```go
package main                     // an executable program must be in package main

import "fmt"                     // the standard formatting and printing package

func main() {                    // execution starts here
    fmt.Println("Hello, World")
}
```

`Main.java`, run with `java Main.java`:

```java
public class Main {                               // all code lives inside a class
    public static void main(String[] args) {      // execution starts here
        System.out.println("Hello, World");
    }
}
```

`main.js`, run with `node main.js`:

```js
console.log("Hello, World");
```

`main.py`, run with `python main.py`:

```python
print("Hello, World")
```

Python and JS simply run the file from the top, so one line is enough. Go and Java want a named starting point. What the words in Java's `main` line mean:

- `public`: the JVM can call it from outside the class.
- `static`: it belongs to the class itself, so no object has to be created first.
- `void`: it returns nothing.
- `String[] args`: the command-line arguments.

You don't need to master these yet; you can treat the line as fixed. Java 21 has a *preview* of a shorter form, but production code still uses this one.

Later examples in this guide leave out the wrapper and imports to stay short. To try one, put Go code inside `func main()` and Java code inside `main`, with functions, methods, types and records placed outside `main`. In Java, add `static` to a class you put inside `Main`.

## Running code

| | Go | Java | JavaScript | Python |
| --- | --- | --- | --- | --- |
| Run directly | `go run main.go` | `java Main.java` (single-file source launch) | `node main.js` | `python main.py` |
| Build | `go build` -> binary | `javac Main.java` -> `Main.class` | none | none (imported modules are cached as `.pyc`) |
| Run built | `./main` | `java Main` | n/a | n/a |
| REPL | none built in | `jshell` | `node` | `python` |
| Package a deliverable | the binary itself | a `.jar` | usually a folder + `package.json` | a folder / wheel |

Quirk: `go run` compiles to a temp dir and runs it - it is not interpreted. Go compile times are very fast by design.

## The entry point

The **entry point** is where your program starts. The usual next question is how to read what the user typed after the program's name. The task: greet the name given on the command line, or "World" if there is none.

```go
package main

import (
    "fmt"
    "os"
)

func main() {
    name := "World"
    if len(os.Args) > 1 {            // os.Args[0] is the program itself
        name = os.Args[1]
    }
    fmt.Println("Hello, " + name)    // go run main.go Ada   prints: Hello, Ada
}
```

```java
public class Main {
    public static void main(String[] args) {
        String name = args.length > 0 ? args[0] : "World";   // args[0] IS the first argument
        System.out.println("Hello, " + name);
    }
}
```

```js +norun
const name = process.argv[2] ?? "World";   // argv[0] is node, argv[1] is the script
console.log("Hello, " + name);
```

```python
import sys

name = sys.argv[1] if len(sys.argv) > 1 else "World"   # argv[0] is the script
print("Hello, " + name)
```

The first real argument sits at a different index in each language, which is an easy mistake to make:

| | Go | Java | JavaScript | Python |
| --- | --- | --- | --- | --- |
| Entry | `func main()` in `package main` | `public static void main(String[] args)` | top of the file | top of the file |
| First argument | `os.Args[1]` | `args[0]` | `process.argv[2]` | `sys.argv[1]` |
| Exit with a failure code | `os.Exit(1)` | `System.exit(1)` | `process.exit(1)` | `sys.exit(1)` |

An exit code of `0` means success and anything else means failure. Scripts and CI systems rely on it.

### Python's main guard

Importing a Python file runs everything in it. The guard keeps the program part from running when another file only wants to borrow a function:

```python
def greeting(name):
    return f"Hello, {name}"

def main():
    print(greeting("World"))

if __name__ == "__main__":       # true when run directly, false when imported
    main()
```

Go and Java don't need this, because nothing runs until `main` is called. In Node the usual answer is to keep reusable functions in one file and the starting code in another.

## Comments

Comments are notes for people; the computer skips them. **Doc comments** are a special kind that tools turn into documentation and editor hints.

```go
// A line comment.
/* A block comment,
   over several lines. */

// Add returns the sum of a and b.
// A comment directly above a declaration is its documentation: go doc shows it.
func Add(a, b int) int {
    return a + b
}
```

```java
// A line comment.
/* A block comment. */

/**
 * Returns the sum of two numbers.
 *
 * @param a the first number
 * @param b the second number
 */
static int add(int a, int b) {
    return a + b;
}
```

```js
// A line comment.
/* A block comment. */

/**
 * Returns the sum of two numbers. Editors read these types and show them as hints.
 * @param {number} a
 * @param {number} b
 * @returns {number}
 */
function add(a, b) {
  return a + b;
}
```

```python
# A line comment. Python has no block comment: use several of these.

def add(a, b):
    """Return the sum of a and b."""     # a docstring: the first line inside the function
    return a + b

print(add.__doc__)                       # Return the sum of a and b.
```

A Python docstring isn't really a comment. It is a string the running program can read, which is how `help(add)` works.

Good comments explain **why**, not what. `i++ // add one to i` helps nobody; `// the API counts pages from 1` does.

## Naming conventions

The compiler mostly doesn't care how you name things, but readers do. Here is the same small piece of code written the way each community expects:

```go
const maxRetries = 3                 // not MAX_RETRIES

type UserAccount struct {            // capital U: usable from other packages
    FirstName string                 // capital F: visible outside
    loginCount int                   // lowercase: private to this package
}

func (a UserAccount) FullName() string { return a.FirstName }
```

```java
class UserAccount {
    static final int MAX_RETRIES = 3;
    private String firstName;

    String getFirstName() { return firstName; }
}
```

```js
const MAX_RETRIES = 3;

class UserAccount {
  #loginCount = 0;                   // # makes it truly private
  firstName = "";

  getLoginCount() { return this.#loginCount; }
}
```

```python
MAX_RETRIES = 3

class UserAccount:
    def __init__(self, first_name):
        self.first_name = first_name
        self._login_count = 0        # leading _ means "internal, please don't touch"

    def full_name(self):
        return self.first_name
```

| Thing | Go | Java | JavaScript | Python |
| --- | --- | --- | --- | --- |
| Variables / functions | `camelCase` | `camelCase` | `camelCase` | `snake_case` |
| Types / classes | `PascalCase` | `PascalCase` | `PascalCase` | `PascalCase` |
| Constants | `PascalCase` or `camelCase` | `UPPER_SNAKE` | `UPPER_SNAKE` or `camelCase` | `UPPER_SNAKE` |
| Packages / modules | short lowercase, no underscores | `lowercase.dotted` | file names `kebab-case` or `camelCase` | `lowercase_with_underscores` |
| Visibility | **Capital first letter = exported** | `public`/`private` keywords | `#private` fields, `export` | `_leading` underscore (convention only) |

The Go rule is the one to remember, because it changes what the code *does*: `Println` can be used from other packages and `println`-style lowercase names can't. There is no `public` keyword.

## Formatting and tooling

| | Go | Java | JavaScript | Python |
| --- | --- | --- | --- | --- |
| Formatter | `gofmt` (built in, no options, universal) | google-java-format / IDE | Prettier (third party, de facto) | `black` / `ruff format` (third party) |
| Indentation | Tabs | 4 spaces | 2 spaces (common) | 4 spaces (PEP 8) |
| Style guide | Effective Go | Google / Oracle | Airbnb / StandardJS (not official) | PEP 8 (official) |

Go ends style debates by shipping the formatter in the toolchain. Python makes indentation part of the grammar - mixing tabs and spaces is a `TabError`.

## Program organization

Real programs are split over several files. The task: put a `greeting` function in one file and use it from another. Each block shows both files.

```go +norun
// ---- greet/greet.go ----
package greet

func Greeting(name string) string {  // capital G, or main can't see it
    return "Hello, " + name
}

// ---- main.go ----
package main

import (
    "fmt"
    "example.com/hello/greet"        // module name (from go.mod) + directory
)

func main() {
    fmt.Println(greet.Greeting("Ada"))
}
```

```java +norun
// ---- Greeter.java ----
public class Greeter {               // the file name must match the public class
    public static String greeting(String name) {
        return "Hello, " + name;
    }
}

// ---- Main.java ----
public class Main {
    public static void main(String[] args) {
        System.out.println(Greeter.greeting("Ada"));   // same package: no import needed
    }
}
```

```js +norun
// ---- greet.mjs ----
export function greeting(name) {     // only exported names are visible outside
  return "Hello, " + name;
}

// ---- main.mjs ----
import { greeting } from "./greet.mjs";
console.log(greeting("Ada"));
```

```python +norun
# ---- greet.py ----
def greeting(name):
    return "Hello, " + name

# ---- main.py ----
from greet import greeting           # the file name without .py
print(greeting("Ada"))
```

| | Go | Java | JavaScript | Python |
| --- | --- | --- | --- | --- |
| Unit of code | package (a directory) | class inside a package | module (a file) | module (a file) |
| One public thing per file? | No | Yes: public class name = file name | No | No |
| Import from the standard library | `import "fmt"` | `import java.util.List;` | `import fs from "node:fs"` | `import os` / `from os import path` |
| Unused import | **Compile error** | warning | fine | fine |
| Unused local variable | **Compile error** | warning | fine | fine |

Go's errors for unused imports and variables annoy newcomers and then become a feature: dead code can't pile up. While experimenting, `_ = x` keeps the compiler quiet about an unused `x`.

## Quirks and gotchas

- **Go**: the opening brace must be on the same line as `func`/`if`/`for`; the auto-inserted semicolon will break it otherwise.
- **Java**: file name must match the public class. `main` must be exactly `public static void main(String[])`.
- **JavaScript**: semicolons are optional because of Automatic Semicolon Insertion, but `return` followed by a newline returns `undefined`. Pick a style and let a formatter enforce it.
- **Python**: indentation is syntax. An editor that converts tabs silently can change meaning.
- **JavaScript** has two module systems: CommonJS (`require`) and ES Modules (`import`). Use ES modules in new code (`"type": "module"` in `package.json` or `.mjs`).

## What is idiomatic

- **Go**: small `main` that wires things up; run `gofmt` on save; handle every error; short names in short scopes (`i`, `r`, `buf`).
- **Java**: one class per file, descriptive names, packages mirror directories, rely on the IDE for boilerplate.
- **JavaScript**: `const` by default, ES modules, no semicolon wars - format automatically.
- **Python**: "There should be one obvious way to do it" (`import this`). Follow PEP 8, use the `if __name__ == "__main__"` guard.

## Checklist

- [ ] I can write, compile and run Hello World in all four languages
- [ ] I know which languages are compiled, which are interpreted, and what the JVM sits in between
- [ ] I know where execution starts in each language
- [ ] I can read command-line arguments in each language
- [ ] I know the naming convention and visibility rule of each language
- [ ] I know which formatter/style guide belongs to each

## Exercises

Write a program in **each** of the four languages that:

1. Reads a name from the command-line arguments (default to `"World"` if none is given) and prints `Hello, <name>!`.
2. Prints how many arguments were passed.
3. Exits with status code `2` if more than three arguments are given (check with `echo $?` or `$LASTEXITCODE`).
4. Has a doc comment on the function that builds the greeting.

Stretch: make the greeting function importable from another file without running the program (Python guard, Go separate package, JS `export`, Java separate class).
