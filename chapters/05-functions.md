# Chapter 5: Functions

> Declaring, calling and passing functions. Go returns multiple values and uses them for errors; JS and Python treat functions as ordinary values with rich argument handling; Java wraps everything in methods and offers overloads instead of default arguments.

## Overview

| | Go | Java | JavaScript | Python |
| --- | --- | --- | --- | --- |
| Free-standing functions | yes | **no** - always inside a class (static methods) | yes | yes |
| Multiple return values | **yes** (native) | no (use a record/array) | no (return array/object, destructure) | yes (really a tuple) |
| Default parameters | no | no (use overloads) | yes | yes |
| Named arguments | no | no | no (pass an object) | **yes** |
| Overloading | no | **yes** | no | no |
| Variadic | `...T` | `T...` | `...rest` | `*args` |
| First-class functions | yes | via lambdas / functional interfaces | yes | yes |
| Closures | yes | yes (captured vars must be effectively final) | yes | yes |
| Nested functions | closures only (anonymous) | lambdas / local classes | yes | yes |

## Declaring and calling

The task: a function that adds two numbers, then a call to it. The names in the definition (`a`, `b`) are **parameters**; the values you pass (`2`, `3`) are **arguments**.

```go
func add(a int, b int) int {         // the return type comes last; (a, b int) also works
    return a + b
}
fmt.Println(add(2, 3))               // 5
```

```java
static int add(int a, int b) {       // the return type comes first; lives inside a class
    return a + b;
}
System.out.println(add(2, 3));       // 5
```

```js
function add(a, b) {
  return a + b;
}
const addArrow = (a, b) => a + b;    // an arrow function: no "return" for one expression
console.log(add(2, 3), addArrow(2, 3));   // 5 5
```

```python
def add(a, b):
    return a + b

def add_typed(a: int, b: int) -> int:     # optional hints: for tools, not enforced
    return a + b

print(add(2, 3))                     # 5
```

### Returning nothing

```go
func greet(name string) {            // no return type
    fmt.Println("hi", name)          // hi Ada
}
greet("Ada")
```

```java
static void greet(String name) {     // void means "returns nothing"
    System.out.println("hi " + name);   // hi Ada
}
greet("Ada");
```

```js
function greet(name) {
  console.log("hi", name);           // hi Ada
}
console.log(greet("Ada"));           // undefined
```

```python
def greet(name):
    print("hi", name)                # hi Ada

print(greet("Ada"))                  # None
```

### Passing the wrong number of arguments

- **Go and Java** refuse to compile.
- **Python** raises `TypeError` when the call runs.
- **JavaScript** says nothing. Missing arguments become `undefined` and extra ones are ignored, so `add(2)` quietly gives `NaN`.

## Multiple return values

The task: divide two whole numbers and return both the quotient and the remainder. `17 / 5` is 3, remainder 2.

```go
func divide(a, b int) (int, int) {
    return a / b, a % b
}
q, r := divide(17, 5)
fmt.Println(q, r)                    // 3 2

_, r = divide(20, 6)                 // _ ignores a value you don't need
fmt.Println(r)                       // 2
```

```java
record Division(int quotient, int remainder) {}      // Java returns ONE value: bundle them

static Division divide(int a, int b) {
    return new Division(a / b, a % b);
}
Division d = divide(17, 5);
System.out.println(d.quotient() + " " + d.remainder());   // 3 2
```

```js
function divide(a, b) {
  return [Math.trunc(a / b), a % b]; // an array...
}
const [q, r] = divide(17, 5);        // ...unpacked by position
console.log(q, r);                   // 3 2

// With an object the caller unpacks by name, which is safer for three or more values
const stats = () => ({ min: 1, max: 9, mean: 4 });
const { min, max } = stats();
console.log(min, max);               // 1 9
```

```python
def divide(a, b):
    return a // b, a % b             # really one tuple

q, r = divide(17, 5)                 # unpacked into two names
print(q, r)                          # 3 2
print(divide(17, 5))                 # (3, 2)
```

Go uses this for errors too: most functions that can fail return `(value, error)`, and you check the error first. The other languages throw exceptions instead. See Chapter 8.

## Named return values (Go)

Go can name its results in the signature. They start at their zero values, and a bare `return` sends back whatever they hold.

```go
func minMax(xs []int) (lo, hi int) { // the names also document what comes back
    lo, hi = xs[0], xs[0]
    for _, x := range xs {
        lo = min(lo, x)
        hi = max(hi, x)
    }
    return                           // same as: return lo, hi
}
fmt.Println(minMax([]int{4, 9, 2}))  // 2 9
```

Naming results is good documentation when two have the same type. The bare `return` is best kept to very short functions, because in a long one the reader has to hunt for the values.

Named results also let a deferred function change the return value, which is how a function turns a panic into an error (see Chapter 8).

## Default, optional and named arguments

The task: a `greet` function where the greeting is optional and defaults to "Hello".

```go
// Go has no defaults. Group the options in a struct and fill in what is missing.
type GreetOptions struct {
    Greeting string
    Shout    bool
}

func greet(name string, o GreetOptions) string {
    msg := cmp.Or(o.Greeting, "Hello") + " " + name
    if o.Shout {
        msg = strings.ToUpper(msg)
    }
    return msg
}
fmt.Println(greet("Ada", GreetOptions{}))              // Hello Ada
fmt.Println(greet("Ada", GreetOptions{Shout: true}))   // HELLO ADA
```

```java
// Java: overloading. Two methods with the same name and different parameters.
static String greet(String name) {
    return greet(name, "Hello");         // the short one calls the full one
}
static String greet(String name, String greeting) {
    return greeting + " " + name;
}
System.out.println(greet("Ada"));        // Hello Ada
System.out.println(greet("Ada", "Hi"));  // Hi Ada
```

```js
function greet(name, greeting = "Hello") {
  return `${greeting} ${name}`;
}
console.log(greet("Ada"));               // Hello Ada
console.log(greet("Ada", "Hi"));         // Hi Ada

// "Named" arguments: pass one object and unpack it. The = {} allows calling with nothing.
function connect({ host = "example.com", port = 80 } = {}) {
  return `${host}:${port}`;
}
console.log(connect({ port: 8080 }));    // example.com:8080
console.log(connect());                  // example.com:80
```

```python
def greet(name, greeting="Hello", *, shout=False):   # after *, arguments must be named
    msg = f"{greeting} {name}"
    return msg.upper() if shout else msg

print(greet("Ada"))                      # Hello Ada
print(greet("Ada", "Hi"))                # Hi Ada
print(greet("Ada", shout=True))          # HELLO ADA
print(greet(greeting="Hey", name="Ada")) # Hey Ada    named, so any order
```

### Python's shared default

A Python default is created **once**, when the function is defined, not on each call. With a list, every call shares the same one:

```python
def add_bad(x, items=[]):
    items.append(x)
    return items

print(add_bad(1))                        # [1]
print(add_bad(2))                        # [1, 2]     surprise: the 1 is still there

def add_good(x, items=None):
    items = [] if items is None else items
    items.append(x)
    return items

print(add_good(1))                       # [1]
print(add_good(2))                       # [2]
```

JS has no such problem: its defaults are evaluated freshly on each call.

## Variadic functions

A **variadic** function takes any number of arguments. Inside the function they arrive as one list. The task: add up however many numbers are given, then call it with a list you already have.

```go
func sum(nums ...int) int {          // nums is a []int
    total := 0
    for _, n := range nums {
        total += n
    }
    return total
}
fmt.Println(sum(1, 2, 3), sum())     // 6 0

xs := []int{4, 5}
fmt.Println(sum(xs...))              // 9     xs... spreads the slice out
```

```java
static int sum(int... nums) {        // nums is an int[]
    int total = 0;
    for (int n : nums) total += n;
    return total;
}
System.out.println(sum(1, 2, 3) + " " + sum());   // 6 0

int[] xs = {4, 5};
System.out.println(sum(xs));         // 9     an array can be passed directly
```

```js
function sum(...nums) {              // nums is an array
  return nums.reduce((total, n) => total + n, 0);
}
console.log(sum(1, 2, 3), sum());    // 6 0

const xs = [4, 5];
console.log(sum(...xs));             // 9     ...xs spreads the array out
```

```python
def add_all(*nums):                  # nums is a tuple
    return sum(nums)

print(add_all(1, 2, 3), add_all())   # 6 0
xs = [4, 5]
print(add_all(*xs))                  # 9     *xs spreads the list out

def tag(name, **attrs):              # ** collects NAMED arguments into a dict
    return name, attrs

print(tag("a", href="/", id="x"))    # ('a', {'href': '/', 'id': 'x'})
```

The variadic parameter must come last in Go, Java and JS. In Python, anything after `*nums` has to be passed by name.

## Anonymous functions

A function without a name, written right where it is needed. Other names for the same idea: *function literal* (Go), *lambda* (Java, Python), *arrow function* or *function expression* (JavaScript).

| | Go | Java | JavaScript | Python |
| --- | --- | --- | --- | --- |
| Syntax | `func(x int) int { return x * 2 }` | `x -> x * 2` | `(x) => x * 2` | `lambda x: x * 2` |
| Several statements | yes | yes, with `{ }` and `return` | yes, with `{ }` and `return` | **no**: one expression only |
| Parameter types | required | usually inferred | none | not allowed |
| Call it on the spot | `func() { ... }()` | only after a cast | `(() => { ... })()` | `(lambda: 1)()` |

The most common use is passing one as an argument:

```go
people := []string{"Grace", "Ada", "Barbara"}
slices.SortFunc(people, func(a, b string) int {
    return len(a) - len(b)
})                                           // [Ada Grace Barbara]

func() {                                     // define and call at once: note the ()
    fmt.Println("runs now")
}()
```

```java
var people = new ArrayList<>(List.of("Grace", "Ada", "Barbara"));
people.sort((a, b) -> a.length() - b.length());

people.forEach(p -> {                        // a block body, for several statements
    String upper = p.toUpperCase();
    System.out.println(upper);
});
people.forEach(System.out::println);         // method reference: names an existing method
```

```js
const people = ["Grace", "Ada", "Barbara"];
people.sort((a, b) => a.length - b.length);

people.map((p) => ({ name: p }));            // parentheses needed to return an object
people.forEach(function (p) {                // the older form, with its own `this`
  console.log(p);
});
```

```python
people = ["Grace", "Ada", "Barbara"]
people.sort(key=lambda p: len(p))            # or simply key=len

def shout(p):                                # more than one expression: use a named def
    print(p.upper())
```

An anonymous function can't call itself by name. In Go, declare the variable first (`var fact func(int) int`, then assign to it); in JS and Python the variable it is assigned to works. If it needs recursion, a named function is usually clearer.

Python lambdas (and any closure) look variables up when they are **called**, not when they are created:

```python
fs = [lambda: i for i in range(3)]
[f() for f in fs]                            # [2, 2, 2]

fs = [lambda i=i: i for i in range(3)]       # a default argument captures the value
[f() for f in fs]                            # [0, 1, 2]
```

## Functions as values

A function can be stored in a variable, put in a map, passed to another function or returned from one. The task: a small calculator that looks its operation up by name, and a function that applies another function twice.

```go
ops := map[string]func(int, int) int{
    "add": func(a, b int) int { return a + b },
    "mul": func(a, b int) int { return a * b },
}
fmt.Println(ops["add"](2, 3), ops["mul"](2, 3))   // 5 6

func twice(f func(int) int, x int) int {
    return f(f(x))
}
fmt.Println(twice(func(n int) int { return n + 10 }, 1))   // 21
```

```java
Map<String, BinaryOperator<Integer>> ops = Map.of(
    "add", (a, b) -> a + b,
    "mul", (a, b) -> a * b);
System.out.println(ops.get("add").apply(2, 3));   // 5

static int twice(Function<Integer, Integer> f, int x) {
    return f.apply(f.apply(x));
}
System.out.println(twice(n -> n + 10, 1));        // 21
```

```js
const ops = {
  add: (a, b) => a + b,
  mul: (a, b) => a * b,
};
console.log(ops.add(2, 3), ops["mul"](2, 3));     // 5 6

const twice = (f, x) => f(f(x));
console.log(twice((n) => n + 10, 1));             // 21
```

```python
ops = {
    "add": lambda a, b: a + b,
    "mul": lambda a, b: a * b,
}
print(ops["add"](2, 3), ops["mul"](2, 3))         # 5 6

def twice(f, x):
    return f(f(x))

print(twice(lambda n: n + 10, 1))                 # 21
```

Mind the parentheses: `f` is the function itself, and `f()` calls it. Passing `f()` by mistake passes its *result*.

### Java's functional interfaces

Java has no plain function type. A lambda always becomes an object of an interface with **one abstract method**, and you call it through that method's name:

| Interface | Takes | Returns | Call it with |
| --- | --- | --- | --- |
| `Function<T, R>` | a `T` | an `R` | `.apply(x)` |
| `BiFunction<T, U, R>` | a `T` and a `U` | an `R` | `.apply(x, y)` |
| `UnaryOperator<T>` / `BinaryOperator<T>` | one / two `T` | a `T` | `.apply(...)` |
| `Predicate<T>` | a `T` | `boolean` | `.test(x)` |
| `Supplier<T>` | nothing | a `T` | `.get()` |
| `Consumer<T>` | a `T` | nothing | `.accept(x)` |
| `Runnable` | nothing | nothing | `.run()` |

## Closures

A **closure** is a function that remembers variables from the place where it was created, even after that outer function has returned. The task: a `counter()` that hands back a function; each call to *that* function gives the next number. Two counters must not affect each other.

```go
func counter() func() int {
    n := 0                           // lives on because the inner function uses it
    return func() int {
        n++
        return n
    }
}
next := counter()
fmt.Println(next(), next())          // 1 2
other := counter()
fmt.Println(other())                 // 1     its own separate n
```

```java
static Supplier<Integer> counter() {
    int[] n = {0};                   // a lambda can't reassign a local, but can change an array
    return () -> ++n[0];
}
Supplier<Integer> next = counter();
System.out.println(next.get() + " " + next.get());   // 1 2
Supplier<Integer> other = counter();
System.out.println(other.get());     // 1
```

```js
function counter() {
  let n = 0;
  return () => ++n;
}
const next = counter();
console.log(next(), next());         // 1 2
const other = counter();
console.log(other());                // 1
```

```python
def counter():
    n = 0
    def inc():
        nonlocal n                   # "use the outer n, don't make a new one"
        n += 1
        return n
    return inc

next_number = counter()
print(next_number(), next_number())  # 1 2
other = counter()
print(other())                       # 1
```

**What to notice**

- **Python** needs `nonlocal` only to *assign*. Just reading the outer variable works without it. Leave it out here and you get `UnboundLocalError`.
- **Java** captures only locals that never change after they are set ("effectively final"). The one-element array gets around that; `AtomicInteger` is the tidier choice in real code.
- **Go and JS** capture the variable itself, so changes are visible on both sides.

## `this`, receivers and methods

A **method** is a function attached to an object. The languages differ in how the method gets hold of "the object I was called on".

```go
type User struct{ Name string }

func (u User) Greet() string {       // (u User) is the receiver: you pick the name
    return "hi, " + u.Name
}

u := User{Name: "Ada"}
fmt.Println(u.Greet())               // hi, Ada
f := u.Greet                         // remembers u
fmt.Println(f())                     // hi, Ada
```

```java
record User(String name) {
    String greet() {
        return "hi, " + this.name;   // "this." is optional here
    }
}
User u = new User("Ada");
System.out.println(u.greet());       // hi, Ada
Supplier<String> f = u::greet;       // remembers u
System.out.println(f.get());         // hi, Ada
```

```js
const u = {
  name: "Ada",
  greet() { return `hi, ${this.name}`; },    // "this." is required
};
console.log(u.greet());              // hi, Ada

const f = u.greet;                   // does NOT remember u
// f();                              // TypeError in modules: this is undefined
const bound = u.greet.bind(u);       // fix 1: bind
const arrow = () => u.greet();       // fix 2: wrap it
console.log(bound(), arrow());       // hi, Ada hi, Ada
```

```python
class User:
    def __init__(self, name):
        self.name = name

    def greet(self):                 # self is written out as the first parameter
        return f"hi, {self.name}"

u = User("Ada")
print(u.greet())                     # hi, Ada    Python passes u as self
f = u.greet                          # remembers u
print(f())                           # hi, Ada
```

JavaScript is the odd one out: `this` depends on **how the function is called**, not where it was written. What sits before the dot becomes `this`; with no dot there is nothing. That is why handing `obj.method` to a timer or event handler breaks. Arrow functions have no `this` of their own and use the surrounding one, which makes them right for callbacks and wrong for methods like `greet`.

## Recursion

A **recursive** function calls itself on a smaller version of the problem. It needs a **base case** that stops, and a step that gets closer to it. The task: factorial, where `4! = 4 × 3 × 2 × 1 = 24`.

```go
func fact(n int) int {
    if n <= 1 {                      // base case
        return 1
    }
    return n * fact(n-1)             // a smaller problem
}
fmt.Println(fact(4))                 // 24
```

```java
static int fact(int n) {
    if (n <= 1) return 1;
    return n * fact(n - 1);
}
System.out.println(fact(4));         // 24
```

```js
function fact(n) {
  if (n <= 1) return 1;
  return n * fact(n - 1);
}
console.log(fact(4));                // 24
```

```python
def fact(n):
    if n <= 1:
        return 1
    return n * fact(n - 1)

print(fact(4))                       # 24
```

Step by step: `fact(4)` waits for `fact(3)`, which waits for `fact(2)`, which waits for `fact(1)`. That returns 1, and the answers multiply on the way back: 2, 6, 24.

Every waiting call uses stack memory, so going too deep fails:

| | Roughly how deep | What happens |
| --- | --- | --- |
| Go | millions (the stack grows, up to 1 GB on 64-bit) | the program crashes; you can't recover |
| Java | about 10,000 to 50,000 | `StackOverflowError` |
| JavaScript | about 10,000 | `RangeError` |
| Python | 1,000 by default | `RecursionError`; adjust with `sys.setrecursionlimit` |

Turning the last call into a loop automatically ("tail-call optimisation") is not something you can count on in any of the four. For very deep problems, write the loop yourself.

## Passing semantics: value, reference, copy

When you pass a list to a function, can the function change **your** list? The task tries two things inside a function: changing the contents, and pointing the parameter at a new list.

```go
func change(xs []int) {
    xs[0] = 99                       // the caller sees this
    xs = append(xs, 4)               // the caller does NOT see this
}
nums := []int{1, 2, 3}
change(nums)
fmt.Println(nums)                    // [99 2 3]
```

```java
static void change(List<Integer> xs) {
    xs.set(0, 99);                   // the caller sees this
    xs = new ArrayList<>();          // the caller does NOT see this
}
List<Integer> nums = new ArrayList<>(List.of(1, 2, 3));
change(nums);
System.out.println(nums);            // [99, 2, 3]
```

```js
function change(xs) {
  xs[0] = 99;                        // the caller sees this
  xs = [];                           // the caller does NOT see this
}
const nums = [1, 2, 3];
change(nums);
console.log(nums);                   // [ 99, 2, 3 ]
```

```python
def change(xs):
    xs[0] = 99                       # the caller sees this
    xs = []                          # the caller does NOT see this

nums = [1, 2, 3]
change(nums)
print(nums)                          # [99, 2, 3]
```

Think of a variable as a label tied to an object. Calling a function ties a *second* label to the same object. Change the object and both labels show it; move the second label elsewhere and the first doesn't care.

### Go copies structs

Go differs for structs and arrays: the function gets a full copy. To change the original, pass a **pointer**.

```go
type User struct{ Name string }

func renameCopy(u User)     { u.Name = "Bob" }     // changes a copy
func renameReal(u *User)    { u.Name = "Bob" }     // changes the original

u := User{Name: "Ada"}
renameCopy(u)
fmt.Println(u.Name)                  // Ada
renameReal(&u)                       // & means "address of"
fmt.Println(u.Name)                  // Bob
```

In Java, JS and Python, objects always behave like the pointer version. Numbers, booleans and strings can't be changed in place in any of the four, so passing them always feels like a copy.

## Quirks and gotchas

- **Go**: functions can't be overloaded or have default values; unused parameters are fine but unused results of some calls are linted.
- **Java**: overload resolution can surprise you (boxing vs widening vs varargs); methods can't be declared outside classes.
- **JavaScript**: function declarations are **hoisted** (callable before they appear), arrow functions and `const f = function(){}` are not; extra arguments are ignored; `arguments` exists in non-arrow functions but use rest parameters instead.
- **Python**: mutable default arguments, `lambda` limited to one expression, and functions are objects with attributes (`f.calls = 0` works).

## What is idiomatic

- **Go**: return `(T, error)`; accept interfaces, return structs; keep functions short; use `defer` for cleanup; functional options for configuration.
- **Java**: small static helpers in utility classes, overloads for convenience, lambdas with the `java.util.function` types, records to return grouped values.
- **JavaScript**: arrow functions for callbacks, destructured parameter objects for many options, pure functions where possible.
- **Python**: type-hinted signatures, keyword arguments for clarity, generators over building big lists, decorators for cross-cutting behaviour.

## Checklist

- [ ] I can declare and call a function in each language
- [ ] I can return and receive multiple values in Go, Python and JS
- [ ] I know Java uses overloads and records where others use defaults and tuples
- [ ] I can write default, keyword-only and variadic parameters
- [ ] I can write an anonymous function in each language and know the limits of Python's `lambda`
- [ ] I can store a function in a variable and pass it to another function in each language
- [ ] I understand closures and what each language requires to modify a captured variable
- [ ] I know what is copied and what is shared when passing arguments
- [ ] I know the recursion limit story of each language

## Exercises

In each language implement:

1. `divmod(a, b)` returning quotient and remainder, with an error/exception for division by zero.
2. `apply(xs, f)` returning a new collection with `f` applied to each element (without using the built-in `map`).
3. `makeMultiplier(n)` returning a function that multiplies its input by `n`.
4. `sumAll(...)` that accepts any number of arguments.
5. A `memoize(f)` wrapper that caches results by argument. (Python: also try `functools.cache`.)

Predict, then verify: what does `append(1)` print when called twice with the mutable-default Python bug above?
