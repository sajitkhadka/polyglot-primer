# Chapter 2: Variables, Constants and Types

> How to declare things, what the built-in types are, what "nothing" looks like, and how each language treats conversion, equality and operators.

## Declaring variables

The task: create a number and a name, change the number, then swap two values.

```go
var count int = 10       // the full form: name, type, value
var city = "Paris"       // the type is worked out from the value
name := "Ada"            // the short form, inside functions only: what you will use most
count = 11               // = changes an existing variable; := creates a new one

a, b := 1, 2             // two at once
a, b = b, a              // swap
fmt.Println(count, city, name, a, b)   // 11 Paris Ada 2 1
```

```java
int count = 10;
var name = "Ada";        // Java 10+: the compiler works out String; still can't change type
final int limit = 5;     // final: can't be reassigned
count = 11;

int a = 1, b = 2;
int temp = a;            // no swap syntax: use a temporary variable
a = b;
b = temp;
System.out.println(count + " " + name + " " + a + " " + b);   // 11 Ada 2 1
```

```js
let count = 10;          // let: can be reassigned
const name = "Ada";      // const: can't be reassigned. Use it by default.
count = 11;

let a = 1, b = 2;
[a, b] = [b, a];         // swap
console.log(count, name, a, b);   // 11 Ada 2 1
```

```python
count = 10               # no keyword: the first assignment creates the variable
name = "Ada"
count = 11

a, b = 1, 2              # two at once
a, b = b, a              # swap
print(count, name, a, b) # 11 Ada 2 1
```

| | Go | Java | JavaScript | Python |
| --- | --- | --- | --- | --- |
| Keyword | `var` or `:=` | type name or `var` | `let` / `const` | none |
| Can it change type? | No | No | Yes | Yes |
| Scope | block | block | `let`/`const` block, `var` function | function / module / class (**no block scope**) |
| Unused local | compile error | warning | ok | ok |
| Redeclare in same scope | error (except `:=` with at least one new name) | error | `let`/`const` error, `var` ok | n/a (just rebinds) |

### Scope: where a variable exists

In Go, Java and JS, a variable made inside `{ }` disappears at the closing brace. In Python an `if` or `for` doesn't create a scope, so the variable lives on:

```js
if (true) {
  let inside = 1;
}
console.log(typeof inside);   // undefined: it no longer exists
```

```python
if True:
    inside = 1
print(inside)                 # 1
```

Old JS code uses `var`, which ignores blocks like Python does and causes confusing bugs. Avoid it in new code.

## Constants

A constant is a name whose value should never change. How strictly that is enforced varies a lot.

```go
const Pi = 3.14159                   // fixed at compile time
// Pi = 3                            // compile error

const (                              // iota counts up from 0: Go's way to number a set
    Sunday = iota
    Monday
    Tuesday
)
fmt.Println(Pi, Sunday, Tuesday)     // 3.14159 0 2
```

```java
class Config {
    static final double PI = 3.14159;            // one per class, can't be reassigned
}
enum Day { SUNDAY, MONDAY, TUESDAY }             // a fixed set of named values

System.out.println(Config.PI);                   // 3.14159
System.out.println(Day.TUESDAY + " " + Day.TUESDAY.ordinal());   // TUESDAY 2
```

```js
const PI = 3.14159;
// PI = 3;                           // TypeError

const Day = Object.freeze({ SUNDAY: 0, MONDAY: 1, TUESDAY: 2 });   // no enum: a frozen object
console.log(PI, Day.TUESDAY);        // 3.14159 2
```

```python
from enum import Enum

PI = 3.14159                         # capitals mean "please don't change this"; nothing stops you

class Day(Enum):
    SUNDAY = 0
    MONDAY = 1
    TUESDAY = 2

print(PI, Day.TUESDAY.name, Day.TUESDAY.value)   # 3.14159 TUESDAY 2
```

### The name is constant, the contents aren't

JS `const` and Java `final` stop you pointing the name at something else. They don't stop the thing itself from changing:

```js
const list = [1];
list.push(2);                        // allowed
console.log(list);                   // [ 1, 2 ]
// list = [];                        // TypeError
```

```java
final List<Integer> list = new ArrayList<>();
list.add(1);                         // allowed
System.out.println(list);            // [1]
```

Go constants can only be numbers, strings, booleans and characters, so the question never comes up there. A Go constant without a type adapts to where it is used: `const x = 1 << 40` is fine until you put it into an `int32`.

## Primitive and built-in types

| Concept | Go | Java | JavaScript | Python |
| --- | --- | --- | --- | --- |
| Boolean | `bool` | `boolean` | `boolean` | `bool` |
| Small ints | `int8`, `int16`, `int32`, `int64` | `byte`, `short`, `int`, `long` | - | - |
| Default int | `int` (32 or 64 bit by platform) | `int` (32 bit) | `number` (64-bit float) | `int` (arbitrary precision) |
| Unsigned | `uint`, `uint8`...`uint64` | none (use `Integer.toUnsignedString` helpers) | - | - |
| Floats | `float32`, `float64` | `float`, `double` | `number` | `float` (64-bit) |
| Big integers | `math/big.Int` | `java.math.BigInteger` | `BigInt` (`123n`) | `int` (built in) |
| Exact decimals | none in stdlib (`big.Float`/`big.Rat`) | `BigDecimal` | none | `decimal.Decimal` (stdlib) |
| Character | `rune` (= `int32`, a Unicode code point), `byte` | `char` (16-bit UTF-16 unit) | string of length 1 | string of length 1 |
| Text | `string` (immutable bytes, UTF-8 by convention) | `String` (immutable, UTF-16) | `string` (immutable, UTF-16) | `str` (immutable, Unicode code points) |
| Complex | `complex128` | none | none | `complex` |
| Nothing | `nil` | `null` | `null` and `undefined` | `None` |

Highlights:

- **Python ints never overflow.** `2**1000` just works.
- **JS has one number type.** Integers are exact only up to `Number.MAX_SAFE_INTEGER` (2^53 - 1); use `BigInt` beyond that.
- **Java's wrapper types** (`Integer`, `Double`...) exist because generics can't hold primitives. They can be `null` and `==` compares references (see Equality).
- **Go's `int` is not `int64`.** They are distinct types that need explicit conversion.

## Zero values and defaults

What is in a variable before you give it a value? The four languages give four different answers.

```go
var n int
var s string
var ok bool
var list []int
fmt.Printf("%d %q %v %v\n", n, s, ok, list == nil)   // 0 "" false true
```

```java
class Box {
    int n;                           // FIELDS get a default
    String s;
}
Box box = new Box();
System.out.println(box.n + " " + box.s);   // 0 null

int local;                           // LOCAL variables don't
// System.out.println(local);        // compile error: might not have been initialized
```

```js
let x;
console.log(x);                      // undefined
console.log({}.missing);             // undefined
```

```python
try:
    print(never_assigned)
except NameError as e:               # there is no "declared but empty" state
    print(e)                         # name 'never_assigned' is not defined

x = None                             # say "nothing yet" explicitly
```

| | Go | Java | JavaScript | Python |
| --- | --- | --- | --- | --- |
| Uninitialised local | zero value (`0`, `""`, `false`, `nil`) | **compile error** | `undefined` (with `let`) | `NameError` |
| Uninitialised field | zero value | `0`, `false`, `null` | `undefined` | n/a (set in `__init__`) |

Go designs around this: "make the zero value useful". A `sync.Mutex` or `bytes.Buffer` works with no setup at all.

## Type inference and annotations

**Inference** means the language works the type out for you. In Go and Java the type is still fixed at compile time; you just didn't have to write it.

```go
x := 42                              // int
y := 3.14                            // float64
z := 'a'                             // rune (an int32), NOT a string
fmt.Printf("%T %T %T\n", x, y, z)    // int float64 int32
// x = "hello"                       // compile error: x is an int
```

```java
var list = new ArrayList<String>();  // inferred as ArrayList<String>; locals only
list.add("a");
// list.add(5);                      // compile error
System.out.println(list);            // [a]
```

```js
let x = 42;
console.log(typeof x);               // number
x = "hello";                         // fine: the type belongs to the value, not the name
console.log(typeof x);               // string
```

```python
age: int = 36                        # a hint for people and tools

def greet(name: str) -> str:
    return "hi " + name

age = "not a number"                 # Python itself doesn't check hints
print(type(age).__name__)            # str
```

Python hints are checked by separate tools such as mypy or your editor. Plain JS has no annotations; TypeScript, a separate language, adds them.

## Type conversion

The most common conversion by far is text to number, because user input, files and web requests all arrive as text. The task: turn `"42"` into a number and back, see what happens with bad input, and drop the decimals from `3.9`.

```go
n, err := strconv.Atoi("42")         // "ASCII to integer"
fmt.Println(n+1, err)                // 43 <nil>

_, err = strconv.Atoi("abc")
fmt.Println(err)                     // strconv.Atoi: parsing "abc": invalid syntax

s := strconv.Itoa(42)                // number to text
fmt.Println(s + "!")                 // 42!

f := 3.9
fmt.Println(int(f))                  // 3     cuts off, doesn't round
fmt.Println(float64(n) * 1.5)        // 63    Go never mixes int and float64 for you
```

```java
int n = Integer.parseInt("42");
System.out.println(n + 1);           // 43

try {
    Integer.parseInt("abc");
} catch (NumberFormatException e) {
    System.out.println(e.getMessage());   // For input string: "abc"
}

String s = String.valueOf(42);       // number to text
System.out.println(s + "!");         // 42!

double d = 3.9;
System.out.println((int) d);         // 3     losing information needs an explicit cast
double wide = n;                     // int to double loses nothing: automatic
System.out.println(wide * 1.5);      // 63.0
```

```js
console.log(Number("42") + 1);       // 43
console.log(Number("abc"));          // NaN    no error!
console.log(Number(""));             // 0      surprising
console.log(Number("42px"));         // NaN    the whole text must be a number
console.log(parseInt("42px", 10));   // 42     reads as far as it can

console.log(String(42) + "!");       // 42!
console.log(Math.trunc(3.9));        // 3
```

```python
print(int("42") + 1)                 # 43

try:
    int("abc")
except ValueError as e:
    print(e)                         # invalid literal for int() with base 10: 'abc'

print(str(42) + "!")                 # 42!
print(int(3.9))                      # 3      cuts off, doesn't round
print(float("3.5"))                  # 3.5
```

**How each reports bad input:** Go returns an error, Java and Python throw an exception, and JS hands you `NaN` and carries on. In JS check with `Number.isNaN(n)` straight after converting.

### Mixing text and numbers

```js
console.log("5" + 3);                // 53    + with a string joins
console.log("5" - 3);                // 2     - converts to numbers
```

```java
System.out.println("5" + 3);         // 53    any + with a String joins
System.out.println(1 + 2 + "a");     // 3a    evaluated left to right
```

In Go this is a compile error, and in Python a `TypeError`.

## Booleans and truthiness

Go and Java accept only a real boolean in an `if`. JS and Python accept anything and decide whether it counts as true ("truthy") or false ("falsy"). The task: check whether a list is empty.

```go
items := []int{}
// if items { }                      // compile error: not a bool
if len(items) == 0 {
    fmt.Println("empty")             // empty
}
```

```java
List<Integer> items = List.of();
if (items.isEmpty()) {
    System.out.println("empty");     // empty
}
```

```js
const items = [];
if (items) console.log("runs!");     // runs!    an empty array is TRUTHY
if (items.length === 0) {
  console.log("empty");              // empty
}
```

```python
items = []
if not items:                        # an empty list is falsy: this is the usual style
    print("empty")                   # empty
```

| Value | Go `if` | Java `if` | JS `if` | Python `if` |
| --- | --- | --- | --- | --- |
| `0` | error (needs bool) | error | falsy | falsy |
| `""` | error | error | falsy | falsy |
| `nil` / `null` / `None` | error | error | falsy | falsy |
| empty list/array | error | error | **truthy** | falsy |
| empty object/map | error | error | **truthy** | falsy |
| `NaN` | error | error | falsy | truthy |

The complete JS falsy list: `false`, `0`, `-0`, `0n`, `""`, `null`, `undefined`, `NaN`. Everything else is truthy, including `"0"` and `"false"`.

Beware of `if (count)` when `0` is a valid answer: it treats "zero" and "not given" the same. That goes for Python too; write `if count is not None:`.

## Nothing: nil, null, undefined, None

Each language has a way to say "there is no value here", and using such a value by mistake is one of the most common crashes. The task: look up a user who may not exist, and read their name safely.

```go
type User struct{ Name string }

func find(id int) *User {            // a pointer can be nil
    if id == 1 {
        return &User{Name: "Ada"}
    }
    return nil
}

u := find(2)
if u == nil {
    fmt.Println("no such user")      // no such user
} else {
    fmt.Println(u.Name)              // without the check, a nil u would panic here
}
```

```java
record User(String name) {}

static User find(int id) {
    return id == 1 ? new User("Ada") : null;
}

User u = find(2);
System.out.println(u == null ? "no such user" : u.name());   // no such user

// Optional says in the return type itself that there may be nothing
static Optional<User> lookup(int id) {
    return Optional.ofNullable(find(id));
}
System.out.println(lookup(1).map(User::name).orElse("no such user"));   // Ada
```

```js
const find = (id) => (id === 1 ? { name: "Ada" } : null);

const u = find(2);
console.log(u?.name);                      // undefined      ?. stops if u is null or undefined
console.log(u?.name ?? "no such user");    // no such user
```

```python
def find(user_id):
    return {"name": "Ada"} if user_id == 1 else None

u = find(2)
if u is None:                              # use "is", not ==
    print("no such user")                  # no such user
else:
    print(u["name"])
```

- **Go**: only pointers, slices, maps, channels, functions and interfaces can be `nil`. Strings, numbers and structs always have a value.
- **Java**: any object variable can be `null`; primitives such as `int` can't. Using one gives `NullPointerException`.
- **JavaScript** has two: `undefined` ("never set") and `null` ("deliberately empty"). `x == null` is true for both, the one accepted use of `==`.
- **Python**: there is exactly one `None` object, which is why `is` works.

Go trap: an interface holding a nil pointer is **not** `== nil`, because it still knows the pointer's type. Return a plain `nil` instead.

## Operators

Most operators look the same everywhere. These examples cover the ones that differ.

```go
fmt.Println(7/2, 7.0/2)              // 3 3.5     two integers give an integer
fmt.Println(-7 % 3)                  // -1
fmt.Println(math.Pow(2, 3))          // 8
i := 5
i++                                  // a statement: x := i++ is not allowed
fmt.Println(i, i > 3 && i < 10)      // 6 true
```

```java
System.out.println(7 / 2 + " " + 7.0 / 2);   // 3 3.5
System.out.println(-7 % 3);          // -1
System.out.println(Math.pow(2, 3));  // 8.0
int i = 5;
System.out.println(i++ + " " + i);   // 5 6     i++ gives the OLD value
System.out.println(++i);             // 7       ++i gives the NEW value
```

```js
console.log(7 / 2);                  // 3.5     there are no separate integers
console.log(Math.trunc(7 / 2));      // 3
console.log(-7 % 3);                 // -1
console.log(2 ** 3);                 // 8
console.log(0 || "default", 0 ?? "default");   // default 0
```

```python
print(7 / 2, 7 // 2)                 # 3.5 3    two different operators
print(-7 // 2, -7 % 3)               # -4 2     // rounds DOWN; compare the other three
print(2 ** 3)                        # 8
i = 5
i += 1                               # there is no i++
print(i, 3 < i < 10, not i > 3)      # 6 True False
```

| | Go | Java | JavaScript | Python |
| --- | --- | --- | --- | --- |
| Arithmetic | `+ - * / %` | `+ - * / %` | `+ - * / % **` | `+ - * / // % **` |
| Integer division | `7 / 2 == 3` | `7 / 2 == 3` | `Math.trunc(7/2)` | `7 // 2 == 3` (floors) |
| Exponent | `math.Pow(a, b)` | `Math.pow(a, b)` | `a ** b` | `a ** b` |
| Increment | `i++` (statement only) | `i++`, `++i` | `i++`, `++i` | `i += 1` |
| Logical | `&& \|\| !` | `&& \|\| !` | `&& \|\| !` and `??` | `and or not` |
| Ternary | none (use `if`) | `c ? a : b` | `c ? a : b` | `a if c else b` |
| Bitwise | `& \| ^ &^ << >>` | `& \| ^ ~ << >> >>>` | `& \| ^ ~ << >> >>>` (32-bit!) | `& \| ^ ~ << >>` |

**Short-circuiting**: `&&` and `and` stop at the first false value, `||` and `or` at the first true one. That is what makes `u != nil && u.Active` safe: when `u` is nil, the right side is never evaluated.

## Equality and comparison

There are two different questions: do these hold **the same value**, or are they **the very same object**? The task: compare two separate lists with equal contents, and two equal strings.

```go
a, b := []int{1, 2}, []int{1, 2}
fmt.Println(slices.Equal(a, b))          // true     == on slices doesn't compile
fmt.Println("hi" == "h"+"i")             // true     strings compare by value

type Point struct{ X, Y int }
fmt.Println(Point{1, 2} == Point{1, 2})  // true     structs compare field by field
p, q := &Point{1, 2}, &Point{1, 2}
fmt.Println(p == q, *p == *q)            // false true    pointers: same object?
```

```java
var a = List.of(1, 2);
var b = new ArrayList<>(List.of(1, 2));
System.out.println(a.equals(b));         // true     same value
System.out.println((Object) a == b);     // false    different objects

String s = new String("hi");
System.out.println(s == "hi");           // false    never compare strings with ==
System.out.println(s.equals("hi"));      // true

Integer x = 1000, y = 1000;
System.out.println(x == y);              // false    boxed numbers are objects too
System.out.println(x.equals(y));         // true
```

```js
console.log([1, 2] === [1, 2]);          // false    arrays compare by identity
console.log("hi" === "h" + "i");         // true     strings compare by value

// no built-in deep comparison; for simple data this will do:
console.log(JSON.stringify([1, 2]) === JSON.stringify([1, 2]));   // true

console.log(0 == "", 0 === "");          // true false    == converts types first: avoid it
console.log(NaN === NaN);                // false         use Number.isNaN
```

```python
a, b = [1, 2], [1, 2]
print(a == b)                            # True     same value
print(a is b)                            # False    different objects
c = a
print(a is c)                            # True     two names, one object
```

| | Go | Java | JavaScript | Python |
| --- | --- | --- | --- | --- |
| Same value | `==`, `slices.Equal`, `maps.Equal` | `.equals()`; `==` for primitives | `===` for primitives | `==` |
| Same object | `p1 == p2` on pointers | `==` | `===` on objects | `is` |
| Loose equality | none | none | `==` (converts types) | none |

Java's nastiest version of this: small boxed numbers from -128 to 127 are cached, so `==` on `Integer` *works* in a quick test with `100` and fails in production with `1000`. Always use `equals`.

## Floating point

Computers store decimals in binary, and `0.1` has no exact binary form, just as 1/3 has no exact decimal form. All four languages use the same standard (IEEE 754), so all four show the same tiny errors.

```go
a, b := 0.1, 0.2
fmt.Println(a + b)                       // 0.30000000000000004
fmt.Println(a+b == 0.3)                  // false
fmt.Println(math.Abs(a+b-0.3) < 1e-9)    // true     compare with a tolerance
```

```java
System.out.println(0.1 + 0.2);           // 0.30000000000000004
System.out.println(0.1 + 0.2 == 0.3);    // false
System.out.println(Math.abs(0.1 + 0.2 - 0.3) < 1e-9);   // true
```

```js
console.log(0.1 + 0.2);                  // 0.30000000000000004
console.log(0.1 + 0.2 === 0.3);          // false
console.log(Math.abs(0.1 + 0.2 - 0.3) < 1e-9);   // true
```

```python
import math
print(0.1 + 0.2)                         # 0.30000000000000004
print(0.1 + 0.2 == 0.3)                  # False
print(math.isclose(0.1 + 0.2, 0.3))      # True
```

Never store money this way. Count cents in an integer, or use Java's `BigDecimal` or Python's `decimal`. Chapter 7 covers both, along with rounding.

## Quirks and gotchas

- **Go**: `:=` can't be used outside functions; inside an `if`/`for` it creates a *new* variable that shadows the outer one - a classic bug with `err`.
- **Java**: integer overflow wraps silently (`Integer.MAX_VALUE + 1` is negative). `Math.addExact` throws instead.
- **JavaScript**: `typeof null === "object"` (a 1995 bug kept forever). `"5" + 3 === "53"` but `"5" - 3 === 2`.
- **Python**: defaults and rebinding are subtle - `a = b = []` makes both names point at the same list.

## What is idiomatic

- **Go**: use `:=` inside functions, `var x T` when you want the zero value, keep types small and explicit at API boundaries.
- **Java**: declare with the interface type (`List<String> xs = new ArrayList<>()`), use `var` for obvious long types, prefer `final` fields.
- **JavaScript**: `const` first, `let` only when reassigning, `===` always, `??` for defaults (not `||`, which swallows `0` and `""`).
- **Python**: no type needed on locals, annotate function signatures in larger code, `is None`, truthiness checks like `if items:`.

## Checklist

- [ ] I can declare variables and constants in each language and know their scoping rules
- [ ] I know the integer and float types of each language and their limits
- [ ] I understand zero values (Go), default values (Java), `undefined` (JS), and `NameError` (Python)
- [ ] I can convert between numbers and strings in each language and know how failures surface
- [ ] I know what is truthy/falsy in JS and Python, and that Go/Java need real booleans
- [ ] I know the difference between `==`, `===`, `.equals()` and `is`
- [ ] I know how `nil`, `null`, `undefined` and `None` differ

## Exercises

In each language:

1. Declare an integer, a float, a string, a boolean and a "nothing" value. Print each with its type (`%T`, `getClass()`, `typeof`, `type()`).
2. Parse the string `"42abc"` to an integer. Handle the failure appropriately in each language (error value, exception, `NaN`, `ValueError`).
3. Compute `0.1 + 0.2` and print it; then print the result of `7 / 2` and `-7 % 3`. Write down all four answers before running.
4. Overflow a 32-bit integer on purpose (not possible in Python - try `2**100` instead) and observe what happens.
5. Write a function `isEmpty(x)` that treats `0`, `""`, empty collections and nothing as "empty". Notice how much work that takes in Go/Java and how little in Python.
