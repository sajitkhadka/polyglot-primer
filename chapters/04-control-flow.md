# Chapter 4: Control Flow

> Branching and looping. Go has the fewest keywords (one loop, `for`); Java and JavaScript have the most (`for`, `while`, `do/while`, enhanced `for`); Python has `for`/`while` plus an `else` clause on loops.

## Overview

| Construct | Go | Java | JavaScript | Python |
| --- | --- | --- | --- | --- |
| if / else | yes | yes | yes | `if / elif / else` |
| Condition parentheses | none | required | required | none |
| Braces required | **always** | optional (don't skip) | optional (don't skip) | indentation |
| Loop keywords | `for` only | `for`, `while`, `do-while`, for-each | `for`, `while`, `do-while`, `for...of`, `for...in` | `for`, `while` |
| switch | expression-less or value switch, no fallthrough | `switch` statement and expression | `switch` (strict equality, falls through) | `match` (3.10+, structural) |
| Ternary | none | `? :` | `? :` | `x if c else y` |
| goto / labels | `goto` and labels | labelled `break`/`continue` | labelled `break`/`continue` | none |

## if / else

The task: describe a number as big, medium or small. The conditions are tried from top to bottom and only the first match runs, so `x > 10` has to come before `x > 5`.

```go
x := 7
if x > 10 {
    fmt.Println("big")
} else if x > 5 {
    fmt.Println("medium")            // medium
} else {
    fmt.Println("small")
}
```

```java
int x = 7;
if (x > 10) {
    System.out.println("big");
} else if (x > 5) {
    System.out.println("medium");    // medium
} else {
    System.out.println("small");
}
```

```js
const x = 7;
if (x > 10) {
  console.log("big");
} else if (x > 5) {
  console.log("medium");             // medium
} else {
  console.log("small");
}
```

```python
x = 7
if x > 10:
    print("big")
elif x > 5:                          # elif, not "else if"
    print("medium")                  # medium
else:
    print("small")
```

**What to notice**

- Go and Python need no parentheses around the condition; Java and JS do.
- In Go, `else` must sit on the same line as the closing `}`.
- Java and JS let you drop the braces for a single statement. Don't: a second line added later won't be part of the `if`.

### Declaring a variable inside the if

Go lets you run a short statement first, separated by `;`. The variable exists only inside the `if` and its `else` branches, which keeps names like `err` from leaking out.

```go
if n, err := strconv.Atoi("42"); err != nil {
    fmt.Println("not a number")
} else {
    fmt.Println(n + 1)               // 43
}
// n and err don't exist here
```

Python's nearest equivalent is the "walrus" operator `:=`, which assigns and gives back the value. The variable stays around afterwards:

```python
text = "hello world"
if (n := len(text)) > 10:
    print(f"too long: {n}")          # too long: 11
```

Java and JS have nothing like it; declare the variable on the line before.

## Loops

### Counting loop

Print `0` to `4`. The classic form has three parts: where to start, when to keep going, and what to do after each round.

```go
for i := 0; i < 5; i++ {
    fmt.Print(i, " ")                // 0 1 2 3 4
}
fmt.Println()

for i := range 5 {                   // the same loop, Go 1.22+
    fmt.Print(i, " ")                // 0 1 2 3 4
}
```

```java
for (int i = 0; i < 5; i++) {
    System.out.print(i + " ");       // 0 1 2 3 4
}
```

```js
for (let i = 0; i < 5; i++) {
  console.log(i);                    // 0, then 1, 2, 3, 4
}
```

```python
for i in range(5):                   # the end is not included
    print(i, end=" ")                # 0 1 2 3 4
print()

print(list(range(2, 10, 3)))         # [2, 5, 8]          start, stop, step
print(list(range(5, 0, -1)))         # [5, 4, 3, 2, 1]    counting down
```

### While-style loop

Use this when you don't know in advance how many rounds you need. The task: how many times can 100 be halved before it reaches 0?

```go
n, steps := 100, 0
for n > 0 {                          // Go's "while" is a for with only a condition
    n /= 2
    steps++
}
fmt.Println(steps)                   // 7

for {                                // no condition at all: loops until break or return
    n++
    if n == 3 {
        break
    }
}
fmt.Println(n)                       // 3
```

```java
int n = 100, steps = 0;
while (n > 0) {
    n /= 2;
    steps++;
}
System.out.println(steps);           // 7

do {                                 // checks AFTER the body, so it runs at least once
    n++;
} while (n < 3);
System.out.println(n);               // 3
```

```js
let n = 100, steps = 0;
while (n > 0) {
  n = Math.floor(n / 2);             // plain / would give 0.5, 0.25, ...
  steps++;
}
console.log(steps);                  // 7

do {
  n++;
} while (n < 3);
console.log(n);                      // 3
```

```python
n, steps = 100, 0
while n > 0:
    n //= 2                          # // is whole-number division
    steps += 1
print(steps)                         # 7

while True:                          # Python has no do-while: loop forever and break
    n += 1
    if n >= 3:
        break
print(n)                             # 3
```

### Looping over a list

Most loops should look like this. You don't manage an index, so you can't get it wrong. The task: print each color, then print each one with its position.

```go
colors := []string{"red", "green"}
for _, c := range colors {           // range gives index AND value; _ ignores the index
    fmt.Println(c)
}
for i, c := range colors {
    fmt.Println(i, c)                // 0 red
}
```

```java
List<String> colors = List.of("red", "green");
for (String c : colors) {            // read ":" as "in"
    System.out.println(c);
}
for (int i = 0; i < colors.size(); i++) {      // no built-in way to get both
    System.out.println(i + " " + colors.get(i));   // 0 red
}
```

```js
const colors = ["red", "green"];
for (const c of colors) {
  console.log(c);
}
for (const [i, c] of colors.entries()) {
  console.log(i, c);                 // 0 red
}
colors.forEach((c, i) => console.log(i, c));   // same, but you can't break out of it
```

```python
colors = ["red", "green"]
for c in colors:
    print(c)
for i, c in enumerate(colors):
    print(i, c)                      # 0 red

prices = [5, 8]
for c, price in zip(colors, prices): # two lists side by side
    print(c, price)                  # red 5
```

### Looping over a map

```go
ages := map[string]int{"ada": 36}
for name, age := range ages {        // the order is random, on purpose
    fmt.Println(name, age)           // ada 36
}
```

```java
Map<String, Integer> ages = Map.of("ada", 36);
for (var e : ages.entrySet()) {
    System.out.println(e.getKey() + " " + e.getValue());   // ada 36
}
```

```js
const ages = { ada: 36 };
for (const [name, age] of Object.entries(ages)) {
  console.log(name, age);            // ada 36
}
```

```python
ages = {"ada": 36}
for name, age in ages.items():
    print(name, age)                 # ada 36
```

**What to notice**

- In JS, `for...of` gives **values** and `for...in` gives **property names**. On an array, `for...in` gives the text `"0"`, `"1"`, which is almost never what you want.
- Go shuffles map order on each loop so that nobody relies on it. Sort the keys when order matters.
- Since Go 1.22 each round gets its own copy of the loop variable, like `let` in JS. In older Go code you may see `i := i` inside loops to work around the shared one.

## break, continue and labels

- `break` leaves the loop.
- `continue` skips to the next round.

The task: from 1 to 9, skip the even numbers and stop at 7.

```go
for i := 1; i < 10; i++ {
    if i%2 == 0 {
        continue                     // skip this one
    }
    if i == 7 {
        break                        // stop completely
    }
    fmt.Print(i, " ")                // 1 3 5
}
```

```java
for (int i = 1; i < 10; i++) {
    if (i % 2 == 0) continue;
    if (i == 7) break;
    System.out.print(i + " ");       // 1 3 5
}
```

```js
for (let i = 1; i < 10; i++) {
  if (i % 2 === 0) continue;
  if (i === 7) break;
  console.log(i);                    // 1, then 3, 5
}
```

```python
for i in range(1, 10):
    if i % 2 == 0:
        continue
    if i == 7:
        break
    print(i, end=" ")                # 1 3 5
```

### Leaving nested loops

A plain `break` only leaves the **innermost** loop. To leave both, name the outer loop with a label and break to that name. The task: find where `5` is in a grid.

```go
grid := [][]int{{1, 2}, {5, 6}}

search:                              // a label for the loop that follows
for r, row := range grid {
    for c, v := range row {
        if v == 5 {
            fmt.Println("found at", r, c)   // found at 1 0
            break search             // leaves BOTH loops
        }
    }
}
```

```java
int[][] grid = {{1, 2}, {5, 6}};

search:
for (int r = 0; r < grid.length; r++) {
    for (int c = 0; c < grid[r].length; c++) {
        if (grid[r][c] == 5) {
            System.out.println("found at " + r + " " + c);   // found at 1 0
            break search;
        }
    }
}
```

```js
const grid = [[1, 2], [5, 6]];

search: for (const [r, row] of grid.entries()) {
  for (const [c, v] of row.entries()) {
    if (v === 5) {
      console.log("found at", r, c); // found at 1 0
      break search;
    }
  }
}
```

```python
# Python has no labels. Put the loops in a function: return leaves them all.
def find(grid, target):
    for r, row in enumerate(grid):
        for c, v in enumerate(row):
            if v == target:
                return r, c
    return None

print(find([[1, 2], [5, 6]], 5))     # (1, 0)
```

`continue search` also works in Go, Java and JS: it moves on to the next round of the *outer* loop. The function approach is often the clearest choice in every language, not just Python.

## Loop else (Python only)

A Python loop can have an `else`. It runs when the loop finished **without** hitting `break`. Read it as "no break". It suits searches: `break` when you find it, `else` when you never did.

```python
def check(numbers, target):
    for n in numbers:
        if n == target:
            print("found")
            break
    else:                            # lines up with "for", not with "if"
        print("not found")

check([1, 2, 3], 2)                  # found
check([1, 2, 3], 9)                  # not found
```

Many readers don't know this feature, so for a simple membership test prefer `if target in numbers`. In the other languages use a `found` flag, or a function that returns early.

## switch / match

Use a `switch` when you compare **one value** against several possibilities. The task: turn a day into a description.

```go
day := "sun"
switch day {
case "sat", "sun":                   // several values in one case
    fmt.Println("weekend")           // weekend
case "fri":
    fmt.Println("almost")
default:                             // nothing matched
    fmt.Println("weekday")
}
```

```java
String day = "sun";
String kind = switch (day) {         // Java 14+: a switch can produce a value
    case "sat", "sun" -> "weekend";
    case "fri" -> "almost";
    default -> "weekday";
};
System.out.println(kind);            // weekend
```

```js
const day = "sun";
switch (day) {
  case "sat":                        // no break here, so it continues into "sun"
  case "sun":
    console.log("weekend");          // weekend
    break;                           // without this, "almost" would print too
  case "fri":
    console.log("almost");
    break;
  default:
    console.log("weekday");
}
```

```python
day = "sun"
match day:                           # Python 3.10+
    case "sat" | "sun":
        print("weekend")             # weekend
    case "fri":
        print("almost")
    case _:                          # _ matches anything
        print("weekday")
```

**Fallthrough** means running on into the next case. JS does it unless you write `break`, and so does Java's older `case "sat":` form with a colon. Go, Python and Java's `->` form stop after one case. Go has an explicit `fallthrough` keyword, rarely used.

### Switching on conditions

Go's `switch` with no value is a tidy way to write a long `if / else if` chain:

```go
temp := 15
switch {
case temp < 0:
    fmt.Println("freezing")
case temp < 20:
    fmt.Println("cool")              // cool
default:
    fmt.Println("warm")
}
```

In Java and Python use `if / else if`, or a guard on a pattern as shown below. In JS some people write `switch (true)`, but `if` is clearer.

### Switching on type

The task: describe a value whose type isn't known in advance.

```go
func describe(v any) string {
    switch x := v.(type) {           // x has the matched type inside each case
    case int:
        return fmt.Sprint("number ", x+1)
    case string:
        return "text of length " + strconv.Itoa(len(x))
    case nil:
        return "nothing"
    default:
        return "something else"
    }
}
fmt.Println(describe(41))            // number 42
fmt.Println(describe("hey"))         // text of length 3
```

```java
static String describe(Object v) {   // Java 21
    return switch (v) {
        case null -> "nothing";      // without this line, null throws
        case Integer i when i > 100 -> "big number";    // a guard adds a condition
        case Integer i -> "number " + (i + 1);
        case String s -> "text of length " + s.length();
        default -> "something else";
    };
}
System.out.println(describe(41));    // number 42
System.out.println(describe("hey")); // text of length 3
```

```js
function describe(v) {
  if (v === null || v === undefined) return "nothing";
  switch (typeof v) {                // gives a string such as "number"
    case "number": return `number ${v + 1}`;
    case "string": return `text of length ${v.length}`;
    default: return "something else";
  }
}
console.log(describe(41));           // number 42
console.log(describe("hey"));        // text of length 3
```

```python
def describe(v):
    match v:
        case None:
            return "nothing"
        case int() if v > 100:       # a guard adds a condition
            return "big number"
        case int():
            return f"number {v + 1}"
        case str():
            return f"text of length {len(v)}"
        case _:
            return "something else"

print(describe(41))                  # number 42
print(describe("hey"))               # text of length 3
```

### Matching the shape of data

Python and Java can also look *inside* a value and pull out the pieces. The task: handle small text commands (Python) and compute areas (Java).

```python
def run(command):
    match command.split():
        case ["go", direction]:      # two words, the first is "go"; the second is captured
            return f"going {direction}"
        case ["quit" | "exit"]:
            return "bye"
        case []:
            return "type something"
        case _:
            return "unknown"

print(run("go north"))               # going north
print(run("exit"))                   # bye
```

```java
sealed interface Shape permits Circle, Square {}
record Circle(double r) implements Shape {}
record Square(double side) implements Shape {}

static double area(Shape s) {
    return switch (s) {              // no default needed: the compiler knows all the shapes
        case Circle(double r) -> Math.PI * r * r;
        case Square(double side) -> side * side;
    };
}
System.out.println(area(new Square(3)));   // 9.0
```

Python trap: a bare name in a `case` **captures**, it doesn't compare. `case RED:` matches everything and overwrites `RED`. Use a literal or a dotted name such as `Color.RED`.

## Ternary and conditional values

A ternary picks one of two values in a single expression. The task: label a number as even or odd.

```go
n := 7
label := "even"                      // Go has no ternary: set a default, then change it
if n%2 != 0 {
    label = "odd"
}
fmt.Println(label)                   // odd
```

```java
int n = 7;
String label = n % 2 == 0 ? "even" : "odd";    // condition ? if true : if false
System.out.println(label);           // odd
```

```js
const n = 7;
const label = n % 2 === 0 ? "even" : "odd";
console.log(label);                  // odd
```

```python
n = 7
label = "even" if n % 2 == 0 else "odd"        # the condition sits in the middle
print(label)                         # odd
```

### Falling back to a default

A related need: use a value if there is one, otherwise a default.

```go
name := ""
fmt.Println(cmp.Or(name, "guest"))   // guest     first non-zero value (Go 1.22+)
```

```java
String name = null;
System.out.println(Objects.requireNonNullElse(name, "guest"));   // guest
```

```js
const user = { name: null, visits: 0 };
console.log(user.name ?? "guest");       // guest     only null and undefined fall back
console.log(user.visits ?? 10);          // 0         0 is kept
console.log(user.visits || 10);          // 10        || also replaces 0, "" and false!
console.log(user.address?.city);         // undefined    ?. stops instead of throwing
```

```python
name = None
print(name or "guest")                       # guest
visits = 0
print(visits or 10)                          # 10     like JS ||, this replaces 0 too
print(visits if visits is not None else 10)  # 0
```

## Early return and guard clauses

A **guard clause** deals with a problem at the top of a function and leaves at once. The main work then stays at the left margin instead of sinking into nested `if`s. The task: compute a discount, rejecting bad input first.

Nested, and hard to follow:

```python
def discount(price, member):
    if price is not None:
        if price > 0:
            if member:
                return price * 0.9
            else:
                return price
        else:
            return 0
    else:
        return 0
```

The same logic with guards:

```go
func discount(price float64, member bool) float64 {
    if price <= 0 {
        return 0
    }
    if !member {
        return price
    }
    return price * 0.9               // the normal case, not indented
}
fmt.Println(discount(200, true))     // 180
```

```java
static double discount(double price, boolean member) {
    if (price <= 0) return 0;
    if (!member) return price;
    return price * 0.9;
}
System.out.println(discount(200, true));   // 180.0
```

```js
function discount(price, member) {
  if (!(price > 0)) return 0;        // also catches undefined and NaN
  if (!member) return price;
  return price * 0.9;
}
console.log(discount(200, true));    // 180
```

```python
def discount(price, member):
    if price is None or price <= 0:
        return 0
    if not member:
        return price
    return price * 0.9

print(discount(200, True))           # 180.0
```

Go code leans on this most: `if err != nil { return err }` is a guard clause, and you will see it after nearly every call that can fail.

## Quirks and gotchas

- **Go**: no parentheses around conditions, braces mandatory; there is no `while` or `do-while` keyword, and `switch` cases do not fall through.
- **Java**: missing braces cause the "dangling statement" bug; old-style `switch` with `:` falls through - prefer arrow form.
- **JavaScript**: `for (var i...)` with closures captures one shared `i`; `let` fixes it. `switch` uses `===`, so `case "1"` won't match the number `1`.
- **Python**: `range(5)` is a lazy sequence, not a list; the loop variable leaks out of the loop after it ends; there's no `switch` before 3.10.

## What is idiomatic

- **Go**: one `for` keyword, `range` everywhere, `if err := ...; err != nil`, `switch` instead of `if` chains.
- **Java**: enhanced `for`, streams for transformation (chapter on collections), arrow `switch` expressions, pattern matching on sealed types.
- **JavaScript**: `for...of`, array methods (`map`, `filter`) for transformation, optional chaining, `??`.
- **Python**: iterate directly over things; never `for i in range(len(xs))` when `enumerate` will do; comprehensions for building lists.

## Checklist

- [ ] I can write `if/else` in each language, including Go's init statement
- [ ] I can write a counting loop, a while-style loop and a for-each loop in each language
- [ ] I know Go's single `for` covers all loop shapes
- [ ] I know the difference between JS `for...of` and `for...in`
- [ ] I can use labels with `break`/`continue` where supported
- [ ] I know what Python's loop `else` does
- [ ] I can use the modern switch/match forms in Java 21, Go and Python
- [ ] I know which `switch` falls through by default (JS, old-style Java)

## Exercises

Implement **FizzBuzz** (1 to 100) in each language, three ways:

1. Using a counting loop and `if/else`.
2. Using `switch` (Go tagless, Java arrow expression, JS `switch (true)`, Python `match`).
3. Using the most idiomatic collection-style iteration you can (Go range-over-int, Java `IntStream`, JS `Array.from`, Python comprehension).

Then write a function `firstDuplicate(nums)` that returns the first repeated number or "none", using a labelled break (Go/Java/JS) or Python's loop `else`.
