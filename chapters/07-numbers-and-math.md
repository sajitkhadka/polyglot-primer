# Chapter 7: Numbers and Math

> Absolute value, min/max, rounding, powers, integer division, overflow and random numbers: what is built in, what needs an import, what you write yourself.

## Overview

| | Go | Java | JavaScript | Python |
| --- | --- | --- | --- | --- |
| Where it lives | `math` package | `Math` class (no import) | `Math` object (no import) | builtins + `math` module |
| Absolute value | `math.Abs(f)`, **floats only** | `Math.abs(x)` | `Math.abs(x)` | `abs(x)` |
| Min / max | `min(a, b)`, `max(a, b)` (1.21+) | `Math.min`, `Math.max` | `Math.min`, `Math.max` | `min`, `max` |
| Clamp to a range | `min(max(x, lo), hi)` | `Math.clamp(x, lo, hi)` (21+) | `Math.min(Math.max(x, lo), hi)` | `min(max(x, lo), hi)` |
| Power | `math.Pow(a, b)` (floats) | `Math.pow(a, b)` (doubles) | `a ** b` | `a ** b` |
| Square root | `math.Sqrt(x)` | `Math.sqrt(x)` | `Math.sqrt(x)` | `math.sqrt(x)`, `math.isqrt(n)` |
| Round to nearest | `math.Round(x)` | `Math.round(x)` | `Math.round(x)` | `round(x)` |
| Down / up / toward zero | `math.Floor`, `Ceil`, `Trunc` | `Math.floor`, `Math.ceil`, `(long) x` | `Math.floor`, `ceil`, `trunc` | `math.floor`, `ceil`, `trunc` |
| Sign | write it, or `cmp.Compare(x, 0)` | `Integer.signum(x)`, `Math.signum(d)` | `Math.sign(x)` | write it: `(x > 0) - (x < 0)` |
| GCD | write it (or `big.Int`) | `BigInteger.gcd` | write it | `math.gcd(a, b)` |
| Sum | write a loop | `IntStream.of(xs).sum()` | `xs.reduce((s, x) => s + x, 0)` | `sum(xs)` |
| Pi | `math.Pi` | `Math.PI` | `Math.PI` | `math.pi` |

The odd one out is Go: its `math` package works almost entirely in `float64`, so for integers you often write the two-line version yourself.

## Absolute value

The absolute value is the distance from zero: both `7` and `-7` give `7`. Use it when you care how far apart two numbers are, not which is bigger.

```go
fmt.Println(math.Abs(-3.5))          // 3.5    takes and returns float64

n := -7
// math.Abs(n)                       // compile error: n is an int, not a float64

// For integers, write it yourself:
func absInt(x int) int {
    if x < 0 {
        return -x
    }
    return x
}
fmt.Println(absInt(n))               // 7
```

```java
System.out.println(Math.abs(-7));    // 7      works for int, long, float and double
System.out.println(Math.abs(-3.5));  // 3.5
System.out.println(Math.abs(Integer.MIN_VALUE));   // -2147483648   still negative!
// Math.absExact(Integer.MIN_VALUE)  // throws ArithmeticException instead (Java 15+)
```

```js
console.log(Math.abs(-7));           // 7
console.log(Math.abs("-7"));         // 7      converts text for you
console.log(Math.abs("x"));          // NaN
// Math.abs(-7n)                     // TypeError: BigInt is not supported
```

```python
print(abs(-7))                       # 7      a builtin, no import
print(abs(-3.5))                     # 3.5
print(abs(3 + 4j))                   # 5.0    the magnitude of a complex number
```

One generic Go function can cover every signed number type:

```go
type Signed interface {
    ~int | ~int8 | ~int16 | ~int32 | ~int64 | ~float32 | ~float64
}

func Abs[T Signed](x T) T {
    if x < 0 {
        return -x
    }
    return x
}

fmt.Println(Abs(-7), Abs(-3.5))      // 7 3.5
```

You will also see `int(math.Abs(float64(n)))` in Go code. It works for everyday values, but a `float64` holds integers exactly only up to 2^53, so large `int64` values come back slightly wrong. Prefer the `if`.

**The minimum value has no positive twin.** A signed 64-bit integer runs from -2^63 to 2^63 - 1, so negating the minimum overflows back to itself in Go and Java. Python integers can't overflow, and JavaScript numbers are floats, so neither has this problem.

For the distance between two integers, take `absInt(a - b)`, and remember that `a - b` itself can overflow for extreme values. With Go's unsigned types `a - b` wraps around instead of going negative, so compare first: `max(a, b) - min(a, b)`.

## Min, max and clamp

The task: the smallest and largest of some numbers, then **clamp** a value, which means forcing it into a range. Clamping `120` to `0..100` gives `100`.

```go
fmt.Println(min(3, 1, 2), max(2.5, 1))   // 1 2.5    builtins since Go 1.21
xs := []int{4, 9, 2}
fmt.Println(slices.Max(xs))          // 9        panics if the slice is empty

x := 120
fmt.Println(min(max(x, 0), 100))     // 100
```

```java
System.out.println(Math.min(3, 1));  // 1        exactly two arguments
int[] xs = {4, 9, 2};
System.out.println(IntStream.of(xs).max().getAsInt());   // 9    max() gives an OptionalInt

int x = 120;
System.out.println(Math.clamp(x, 0, 100));   // 100     Java 21+
```

```js
console.log(Math.min(3, 1, 2));      // 1        any number of arguments
const xs = [4, 9, 2];
console.log(Math.max(...xs));        // 9        spread an array (can fail on very large ones)
console.log(Math.max());             // -Infinity    with nothing to compare

const x = 120;
console.log(Math.min(Math.max(x, 0), 100));   // 100
```

```python
print(min(3, 1, 2))                  # 1        separate arguments, or one list
xs = [4, 9, 2]
print(max(xs))                       # 9        ValueError if empty
print(max([], default=0))            # 0        safe for empty input
print(max(["fig", "banana"], key=len))   # banana    compare by something else

x = 120
print(min(max(x, 0), 100))           # 100
```

How to read the clamp: `max(x, 0)` lifts anything below 0 up to 0, then `min(..., 100)` pulls anything above 100 down to 100.

If you search for the smallest value in your own loop, start from the first element, or from the largest possible value: `math.MaxInt` (Go), `Integer.MAX_VALUE` (Java), `Infinity` (JS) or `math.inf` (Python). Starting from `0` is a common bug, because it fails when every number is positive.

## Rounding

There are four different ideas here: to the **nearest** whole number, **down** (floor), **up** (ceil), and **toward zero** (truncate). They differ most on negative numbers, so the examples use `-2.5`. The other question is what to do with exact halves.

```go
fmt.Println(math.Round(2.5), math.Round(-2.5))   // 3 -3    halves go away from zero
fmt.Println(math.RoundToEven(2.5))   // 2
fmt.Println(math.Floor(-2.5), math.Ceil(-2.5))   // -3 -2
fmt.Println(math.Trunc(-2.5))        // -2
fmt.Println(int(math.Round(2.7)))    // 3       the math functions return float64
```

```java
System.out.println(Math.round(2.5) + " " + Math.round(-2.5));   // 3 -2    halves go UP
System.out.println(Math.rint(2.5));  // 2.0     halves go to the even neighbour
System.out.println(Math.floor(-2.5) + " " + Math.ceil(-2.5));   // -3.0 -2.0
System.out.println((int) -2.5);      // -2      a cast truncates
```

```js
console.log(Math.round(2.5), Math.round(-2.5));   // 3 -2    halves go UP, like Java
console.log(Math.floor(-2.5), Math.ceil(-2.5));   // -3 -2
console.log(Math.trunc(-2.5));       // -2
```

```python
import math
print(round(2.5), round(3.5))        # 2 4     halves go to the EVEN neighbour
print(round(3.14159, 2))             # 3.14    rounds to decimal places
print(math.floor(-2.5), math.ceil(-2.5))   # -3 -2
print(int(-2.5))                     # -2      truncates
```

| Input | Go `math.Round` | Java `Math.round` | JS `Math.round` | Python `round` |
| --- | --- | --- | --- | --- |
| `2.5` | 3 | 3 | 3 | **2** |
| `-2.5` | **-3** | -2 | -2 | -2 |
| `3.5` | 4 | 4 | 4 | 4 |

Python's rule is called **banker's rounding**. Always rounding halves up pushes totals slightly upward; going to the even neighbour evens that out.

To *display* two decimals, format instead of rounding: `fmt.Sprintf("%.2f", x)`, `String.format("%.2f", x)`, `x.toFixed(2)`, `f"{x:.2f}"`. Only Python's `round` takes a number of decimals; elsewhere the usual trick is `math.Round(x*100) / 100`.

## Sums and averages

The task: the total and the average of `1` and `2`. The average should be `1.5`, and the easy mistake is to get `1`.

```go
xs := []int{1, 2}
total := 0
for _, x := range xs {               // no built-in sum
    total += x
}
fmt.Println(total / len(xs))         // 1      WRONG: two integers give an integer
fmt.Println(float64(total) / float64(len(xs)))   // 1.5    convert BEFORE dividing
```

```java
int[] xs = {1, 2};
int total = IntStream.of(xs).sum();
System.out.println(total / xs.length);            // 1      WRONG, same reason
System.out.println((double) total / xs.length);   // 1.5
System.out.println(IntStream.of(xs).average().orElse(0));   // 1.5    orElse covers an empty array
```

```js
const xs = [1, 2];
const total = xs.reduce((sum, x) => sum + x, 0);  // the 0 makes [] work
console.log(total / xs.length);      // 1.5    (NaN for an empty array)
```

```python
import math
import statistics

xs = [1, 2]
print(sum(xs) / len(xs))             # 1.5    (ZeroDivisionError for an empty list)
print(statistics.mean(xs))           # 1.5
print(statistics.median([1, 9, 2]))  # 2      the middle value

print(sum([0.1] * 10))               # 1.0    since 3.12; a plain += loop gives 0.9999999999999999
print(math.fsum([0.1] * 10))         # 1.0    correctly rounded in any version
```

Always decide what an **empty** list should give. Its average doesn't exist, and each language fails differently: Go panics on integer division by zero, but gives `NaN` once you convert to floats.

## Decimals and money

Binary floats can't represent `0.1` exactly, so never keep money in one. Either count whole cents in an integer, which works everywhere, or use a decimal type where there is one. The task: print 1999 cents as `19.99`, and add 0.1 and 0.2 exactly.

```go
cents := int64(1999)                 // no decimal type in the stdlib
fmt.Printf("%d.%02d\n", cents/100, cents%100)       // 19.99    (non-negative amounts)

a, _ := new(big.Rat).SetString("0.1")               // exact fractions
b, _ := new(big.Rat).SetString("0.2")
fmt.Println(new(big.Rat).Add(a, b).FloatString(2))  // 0.30
```

```java
var a = new BigDecimal("0.1");       // from TEXT: new BigDecimal(0.1) keeps the float's error
var b = new BigDecimal("0.2");
System.out.println(a.add(b));        // 0.3

System.out.println(new BigDecimal("2.675").setScale(2, RoundingMode.HALF_UP));   // 2.68

// equals also compares the number of decimals; compareTo compares the value
var x = new BigDecimal("1.0");
var y = new BigDecimal("1.00");
System.out.println(x.equals(y) + " " + (x.compareTo(y) == 0));   // false true

// 1/3 never ends, so say how many decimals you want
System.out.println(new BigDecimal("1").divide(new BigDecimal("3"), 4, RoundingMode.HALF_UP));   // 0.3333
```

```js
const cents = 1999;                  // no decimal type: use integers
console.log((cents / 100).toFixed(2));   // 19.99    convert only to display
```

```python
from decimal import Decimal, ROUND_HALF_UP

print(Decimal("0.1") + Decimal("0.2"))   # 0.3      from TEXT: Decimal(0.1) keeps the float's error
print(Decimal("2.675").quantize(Decimal("0.01"), ROUND_HALF_UP))   # 2.68
```

When you split an amount, the cents have to go somewhere: `1000` cents between three people is `334 + 333 + 333`, not three times `333`.

## Integer division and remainder

The remainder operator `%` answers "what is left over?": `7 % 3` is `1`. It is how you test for even numbers, wrap around the end of a list, or do something every tenth time. The surprises come with negative numbers.

```go
fmt.Println(7/3, 7%3)                // 2 1
fmt.Println(-7/2, -7%3)              // -3 -1    rounds toward zero
fmt.Println(((-7 % 3) + 3) % 3)      // 2        never negative
```

```java
System.out.println(7 / 3 + " " + 7 % 3);      // 2 1
System.out.println(-7 / 2 + " " + -7 % 3);    // -3 -1
System.out.println(Math.floorDiv(-7, 2) + " " + Math.floorMod(-7, 3));   // -4 2
```

```js
console.log(Math.trunc(7 / 3), 7 % 3);     // 2 1
console.log(Math.trunc(-7 / 2), -7 % 3);   // -3 -1
console.log(((-7 % 3) + 3) % 3);           // 2
```

```python
import math
print(7 // 3, 7 % 3)                 # 2 1
print(-7 // 2, -7 % 3)               # -4 2     rounds DOWN, so % is never negative here
print(divmod(17, 5))                 # (3, 2)   both at once
print(math.fmod(-7, 3))              # -1.0     what the other three do
```

### Wrapping around

The task: in a list of 3 items, step back from the first item to the last.

```go
i, n := 0, 3
fmt.Println((i - 1) % n)             // -1     a crash if used as an index
fmt.Println((i - 1 + n) % n)         // 2      add n first
```

```java
int i = 0, n = 3;
System.out.println((i - 1) % n);     // -1
System.out.println((i - 1 + n) % n); // 2
```

```js
const i = 0, n = 3;
console.log((i - 1) % n);            // -1
console.log((i - 1 + n) % n);        // 2
```

```python
i, n = 0, 3
print((i - 1) % n)                   # 2      already right: % is never negative here
```

To test for odd numbers write `x % 2 != 0`. In Go, Java and JS, `x % 2 == 1` misses negative odd numbers, because `-3 % 2` is `-1`.

## Powers, roots and logarithms

A power multiplies a number by itself: `2^10` is 1024. A square root undoes squaring. A logarithm answers "what power do I need?": `log2(1024)` is 10.

```go
fmt.Println(math.Pow(2, 10))         // 1024     a float64
fmt.Println(1 << 10)                 // 1024     an int: powers of two only
fmt.Println(math.Sqrt(16), math.Cbrt(27))   // 4 3
fmt.Println(math.Hypot(3, 4))        // 5        the long side of a right triangle
fmt.Println(math.Log2(1024), math.Log10(1000))   // 10 3
```

```java
System.out.println(Math.pow(2, 10)); // 1024.0   a double
System.out.println(1 << 10);         // 1024     an int: powers of two only
System.out.println(Math.sqrt(16) + " " + Math.cbrt(27));   // 4.0 3.0
System.out.println(Math.hypot(3, 4));   // 5.0
System.out.println(Math.log10(1000));   // 3.0      no log2: use Math.log(x) / Math.log(2)
```

```js
console.log(2 ** 10);                // 1024
console.log(2n ** 100n);             // 1267650600228229401496703205376n    BigInt: exact
console.log(Math.sqrt(16), Math.cbrt(27));   // 4 3
console.log(Math.hypot(3, 4));       // 5
console.log(Math.log2(1024), Math.log10(1000));   // 10 3
```

```python
import math
print(2 ** 10)                       # 1024
print(2 ** 100)                      # 1267650600228229401496703205376    always exact
print(2 ** -1)                       # 0.5
print(pow(2, 10, 1000))              # 24       (2 ** 10) % 1000, fast even for huge powers
print(math.sqrt(16), math.isqrt(17)) # 4.0 4    isqrt: exact whole-number root
print(math.hypot(3, 4))              # 5.0
print(math.log2(1024), math.log10(1000))   # 10.0 3.0
```

- `^` is **XOR**, not power, in all four languages: `2 ^ 10` is `8`.
- Plain `log` is the natural logarithm (base e) everywhere.
- The square root of a negative number is `NaN` in Go, Java and JS; Python raises `ValueError`.
- Trigonometric functions take **radians** everywhere. Convert degrees with `deg * math.Pi / 180`, or use `Math.toRadians` (Java) and `math.radians` (Python).

## Digits and number bases

We count in base 10. Binary (base 2) and hexadecimal (base 16, digits `0`-`9` then `a`-`f`) write the same number differently: 255 is `11111111` in binary and `ff` in hex. The task: convert 255 both ways.

```go
fmt.Println(0b1010, 0o17, 0xff, 1_000_000)   // 10 15 255 1000000    just other ways to write numbers
fmt.Println(strconv.FormatInt(255, 2))       // 11111111
fmt.Printf("%b %x\n", 255, 255)              // 11111111 ff

n, err := strconv.ParseInt("ff", 16, 64)     // text, base, size in bits
fmt.Println(n, err)                          // 255 <nil>
```

```java
System.out.println(0b1010 + " " + 017 + " " + 0xff);   // 10 15 255    a leading 0 means octal!
System.out.println(Integer.toString(255, 2));          // 11111111
System.out.println(Integer.toHexString(255));          // ff
System.out.println(Integer.parseInt("ff", 16));        // 255
```

```js
console.log(0b1010, 0o17, 0xff, 1_000_000);  // 10 15 255 1000000
console.log((255).toString(2));              // 11111111
console.log((255).toString(16));             // ff
console.log(parseInt("ff", 16));             // 255
```

```python
print(0b1010, 0o17, 0xff, 1_000_000)         # 10 15 255 1000000
print(bin(255), hex(255))                    # 0b11111111 0xff
print(f"{255:b} {255:x}")                    # 11111111 ff      without the prefix
print(int("ff", 16))                         # 255
```

### Looping over the digits of a number

The task: add up the digits of 472. `n % 10` gives the last digit and dividing by 10 drops it, so repeat until nothing is left.

```go
n, sum := 472, 0
for n > 0 {
    sum += n % 10                    // 2, then 7, then 4
    n /= 10                          // 47, then 4, then 0
}
fmt.Println(sum)                     // 13
```

```java
int n = 472, sum = 0;
while (n > 0) {
    sum += n % 10;
    n /= 10;
}
System.out.println(sum);             // 13
```

```js
let n = 472, sum = 0;
while (n > 0) {
  sum += n % 10;
  n = Math.trunc(n / 10);
}
console.log(sum);                    // 13
```

```python
n, total = 472, 0
while n > 0:
    total += n % 10
    n //= 10
print(total)                         # 13
print(sum(int(d) for d in str(472))) # 13    or go through the text
```

## Bitwise operations

Inside the computer every integer is a row of bits, and these operators work on the bits directly. The usual reason to care is packing several yes/no settings ("flags") into one number, as in Unix file permissions.

The four basic tricks, on `1010` (which is 10). Bits are counted from the right, starting at 0. `1 << 3` is a 1 moved three places left: `1000`.

```go
x := 0b1010
fmt.Println(x&(1<<3) != 0)           // true    TEST: is bit 3 on?
fmt.Printf("%04b\n", x|(1<<0))       // 1011    SET bit 0
fmt.Printf("%04b\n", x&^(1<<1))      // 1000    CLEAR bit 1
fmt.Printf("%04b\n", x^(1<<3))       // 0010    FLIP bit 3
```

```java
int x = 0b1010;
System.out.println((x & (1 << 3)) != 0);                      // true
System.out.println(Integer.toBinaryString(x | (1 << 0)));     // 1011
System.out.println(Integer.toBinaryString(x & ~(1 << 1)));    // 1000
System.out.println(Integer.toBinaryString(x ^ (1 << 3)));     // 10
```

```js
const x = 0b1010;
console.log((x & (1 << 3)) !== 0);          // true
console.log((x | (1 << 0)).toString(2));    // 1011
console.log((x & ~(1 << 1)).toString(2));   // 1000
console.log((x ^ (1 << 3)).toString(2));    // 10
```

```python
x = 0b1010
print(x & (1 << 3) != 0)             # True
print(f"{x | (1 << 0):04b}")         # 1011
print(f"{x & ~(1 << 1):04b}")        # 1000
print(f"{x ^ (1 << 3):04b}")         # 0010
```

| | Go | Java | JavaScript | Python |
| --- | --- | --- | --- | --- |
| And, or, xor | `&` `\|` `^` | `&` `\|` `^` | `&` `\|` `^` | `&` `\|` `^` |
| Not | `^x` | `~x` | `~x` | `~x` |
| Shift left / right | `<<` `>>` | `<<` `>>` | `<<` `>>` | `<<` `>>` |
| Unsigned shift right | `>>` on an unsigned type | `>>>` | `>>>` | none |
| Count set bits | `bits.OnesCount(x)` | `Integer.bitCount(x)` | write it | `x.bit_count()` (3.10+) |
| Width | the type's size | 32 or 64 | **32** (`BigInt`: unlimited) | unlimited |

- A positive `x` is a power of two when `x & (x - 1)` is `0`.
- Precedence differs, so use parentheses. In Java and JS `x & 1 == 0` is read as `x & (1 == 0)`; Go and Python apply `&` first.
- A shift that is too large gives `0` in Go, but Java and JS use only the low bits of the count, so `1 << 32` is `1`.

## Limits and overflow

Most integer types have a fixed size. **Overflow** is what happens when a result doesn't fit. The task: add 1 to the largest value.

```go
var x int32 = math.MaxInt32          // 2147483647
x++
fmt.Println(x)                       // -2147483648    wraps around, no error

a := big.NewInt(1)                   // math/big: as large as you like
a.Lsh(a, 100)
fmt.Println(a)                       // 1267650600228229401496703205376    2^100
```

```java
int x = Integer.MAX_VALUE;           // 2147483647
System.out.println(x + 1);           // -2147483648    wraps around, no error

try {
    Math.addExact(x, 1);             // checks for you
} catch (ArithmeticException e) {
    System.out.println(e.getMessage());   // integer overflow
}

long bad = 30 * 24 * 60 * 60 * 1000; // overflows as int BEFORE becoming a long
long ok = 30L * 24 * 60 * 60 * 1000; // the L makes the whole calculation long
System.out.println(bad + " " + ok);  // -1702967296 2592000000

System.out.println(BigInteger.TWO.pow(100));   // 1267650600228229401496703205376
```

```js
console.log(Number.MAX_SAFE_INTEGER);    // 9007199254740991    2^53 - 1
console.log(2 ** 53 + 1);                // 9007199254740992    the + 1 is lost, no error
console.log(2n ** 53n + 1n);             // 9007199254740993n   BigInt is exact
console.log(Number.isSafeInteger(2 ** 53));   // false
```

```python
print(2 ** 63 + 1)                   # 9223372036854775809    integers grow as needed
```

| | Go | Java | JavaScript | Python |
| --- | --- | --- | --- | --- |
| Largest default int | `math.MaxInt` | `Integer.MAX_VALUE` | `Number.MAX_SAFE_INTEGER` | no limit |
| Largest 64-bit int | `math.MaxInt64` | `Long.MAX_VALUE` | use `BigInt` | no limit |
| On overflow | wraps silently | wraps silently | loses precision silently | never overflows |
| Checked arithmetic | write it, or `math/bits` | `Math.addExact`, `multiplyExact` | `Number.isSafeInteger(x)` | not needed |
| Arbitrary size | `math/big.Int` | `BigInteger` | `BigInt` | `int` |

This bites with 64-bit ids in JS: a large id parsed from JSON as a number can silently change its last digits. Send such ids as strings.

## NaN, infinity and dividing by zero

Floats have special values for results that aren't ordinary numbers. `Infinity` is what `1.0 / 0` gives, and `NaN` ("not a number") is what `0.0 / 0` gives. The task: divide by zero with integers and with floats.

```go
zero := 0.0
fmt.Println(1/zero, zero/zero)       // +Inf NaN
fmt.Println(math.IsNaN(zero / zero)) // true
fmt.Println(math.IsInf(1/zero, 1))   // true     1 means "positive infinity"

// n := 0
// 1 / n                             // integers: panics with "integer divide by zero"
```

```java
System.out.println(1.0 / 0 + " " + 0.0 / 0);   // Infinity NaN
System.out.println(Double.isNaN(0.0 / 0));     // true

try {
    System.out.println(1 / 0);
} catch (ArithmeticException e) {
    System.out.println(e.getMessage());        // / by zero
}
```

```js
console.log(1 / 0, 0 / 0);           // Infinity NaN
console.log(Number.isNaN(0 / 0));    // true
console.log(isNaN("hello"));         // true     the older global isNaN converts first: avoid it
```

```python
import math

try:
    1 / 0                            # floats too: 1.0 / 0 also raises
except ZeroDivisionError as e:
    print(e)                         # division by zero

print(math.inf > 10 ** 100)          # True
print(math.isnan(math.nan))          # True
print(math.nan == math.nan)          # False
```

`NaN` isn't equal to anything, including itself, in all four languages, so always test with the function and never with `==`. It also spreads: any calculation involving `NaN` gives `NaN`, so one bad value can ruin a whole total.

## Comparing floats

Because of tiny rounding errors, `0.1 + 0.2 == 0.3` is false. Instead of asking "are they equal?", ask "are they close enough?": take the absolute difference and compare it with a small tolerance.

```go
a, b := 0.1+0.1+0.1, 0.3             // constants: Go computes these exactly
fmt.Println(a == b)                  // true

x, y := 0.1, 0.2                     // variables: ordinary float arithmetic
fmt.Println(x+y == 0.3)              // false
fmt.Println(math.Abs(x+y-0.3) < 1e-9)    // true
```

```java
double x = 0.1 + 0.2;
System.out.println(x == 0.3);        // false
System.out.println(Math.abs(x - 0.3) < 1e-9);   // true
```

```js
const x = 0.1 + 0.2;
console.log(x === 0.3);              // false
console.log(Math.abs(x - 0.3) < 1e-9);   // true
```

```python
import math

x = 0.1 + 0.2
print(x == 0.3)                      # False
print(math.isclose(x, 0.3))          # True
print(math.isclose(1e-12, 0))        # False    relative tolerance fails near zero...
print(math.isclose(1e-12, 0, abs_tol=1e-9))   # True     ...so give an absolute one
```

`1e-9` means 0.000000001. A fixed tolerance only suits values near 1. For very large or very small numbers, scale it: `math.Abs(a-b) <= 1e-9 * max(math.Abs(a), math.Abs(b))`.

## GCD and LCM

The **greatest common divisor** is the largest number that divides both: for 12 and 18 it is 6. You need it to simplify fractions, 12/18 into 2/3. The **least common multiple** is the smallest number both divide into: for 4 and 6 it is 12.

```go
func gcd(a, b int) int {
    for b != 0 {
        a, b = b, a%b                // (12, 18) -> (18, 12) -> (12, 6) -> (6, 0)
    }
    return a
}
func lcm(a, b int) int {
    return a / gcd(a, b) * b         // divide first, so it overflows less easily
}
fmt.Println(gcd(12, 18), lcm(4, 6))  // 6 12
```

```java
static int gcd(int a, int b) {
    return b == 0 ? a : gcd(b, a % b);
}
System.out.println(gcd(12, 18));     // 6
System.out.println(4 / gcd(4, 6) * 6);   // 12    the LCM
System.out.println(BigInteger.valueOf(12).gcd(BigInteger.valueOf(18)));   // 6    built in, but only here
```

```js
const gcd = (a, b) => (b === 0 ? a : gcd(b, a % b));
console.log(gcd(12, 18));            // 6
console.log((4 / gcd(4, 6)) * 6);    // 12    the LCM
```

```python
import math
print(math.gcd(12, 18), math.lcm(4, 6))   # 6 12
```

This is **Euclid's algorithm**: keep replacing the pair with the smaller number and the remainder, until the remainder is 0. The hand-written versions assume non-negative inputs, so take the absolute value first if yours may be negative.

## Random numbers

The task: roll a die (1 to 6), get a random fraction, pick a random item, and shuffle a list. Your results will differ on each run.

```go
// import "math/rand/v2"  (Go 1.22+)
xs := []string{"a", "b", "c"}
fmt.Println(rand.IntN(6) + 1)        // IntN(6) gives 0..5, so add 1
fmt.Println(rand.Float64())          // from 0 up to, not including, 1
fmt.Println(xs[rand.IntN(len(xs))])  // a random item
rand.Shuffle(len(xs), func(i, j int) { xs[i], xs[j] = xs[j], xs[i] })
```

```java
var random = ThreadLocalRandom.current();
List<String> xs = new ArrayList<>(List.of("a", "b", "c"));
System.out.println(random.nextInt(1, 7));               // 1..6: the end is NOT included
System.out.println(random.nextDouble());
System.out.println(xs.get(random.nextInt(xs.size())));
Collections.shuffle(xs);
```

```js
const xs = ["a", "b", "c"];
console.log(Math.floor(Math.random() * 6) + 1);         // Math.random() is 0 up to 1
console.log(xs[Math.floor(Math.random() * xs.length)]);

// no built-in shuffle: Fisher-Yates swaps each item with a random earlier one
for (let i = xs.length - 1; i > 0; i--) {
  const j = Math.floor(Math.random() * (i + 1));
  [xs[i], xs[j]] = [xs[j], xs[i]];
}
```

```python
import random
xs = ["a", "b", "c"]
print(random.randint(1, 6))          # 1..6: both ends ARE included, unlike most of Python
print(random.random())
print(random.choice(xs))
random.shuffle(xs)                   # changes xs itself
```

### Repeatable results

A **seed** makes the "random" sequence the same every time, which is useful in tests. JS has no way to seed `Math.random`.

```go
r := rand.New(rand.NewPCG(1, 2))
fmt.Println(r.IntN(100) == rand.New(rand.NewPCG(1, 2)).IntN(100))   // true
```

```java
System.out.println(new Random(42).nextInt(100) == new Random(42).nextInt(100));   // true
```

```python
import random
print(random.Random(42).random() == random.Random(42).random())   # True
```

None of these are safe for passwords or tokens, because the sequence can be predicted. Use `crypto/rand` (Go), `SecureRandom` (Java), `crypto.getRandomValues` (JS) or `secrets` (Python).

## Quirks and gotchas

- **Go**: `math.Abs`, `math.Pow`, `math.Max` and friends take only `float64`; there is no integer `Abs` in the `math` package. The `min` and `max` builtins do work on integers. `math.MinInt` negated is still `math.MinInt`.
- **Java**: `Math.abs(Integer.MIN_VALUE)` is negative, which breaks `Math.abs(hash) % buckets`; use `Math.floorMod(hash, buckets)`. `int` arithmetic overflows before it is widened to `long`.
- **JavaScript**: bitwise operators cut numbers to 32 bits, so `x | 0` is not a safe truncate for large values. `Math.max()` with no arguments is `-Infinity`. `-0` exists, and `Object.is(-0, 0)` is `false`.
- **Python**: `round(2.5)` is `2`. `-2 ** 2` is `-4`, because `**` binds tighter than the minus sign. `round(2.675, 2)` is `2.67`, because `2.675` has no exact binary form.

## What is idiomatic

- **Go**: write a small `absInt` where you need it; use the `min`/`max` builtins; stay in `int` rather than going through `float64`; use `math/rand/v2` in new code.
- **Java**: `Math.floorMod` for wrapping, the `*Exact` methods when overflow would be a bug, `BigDecimal` for money.
- **JavaScript**: `Math.trunc` over bit tricks, `**` over `Math.pow`, `BigInt` for 64-bit ids.
- **Python**: builtins first (`abs`, `min`, `max`, `sum`, `round`, `divmod`), then `math`; `math.isclose` for floats; `decimal` for money.

## Checklist

- [ ] I can take an absolute value in each language, including for integers in Go
- [ ] I know why the absolute value of the minimum integer is still negative in Go and Java
- [ ] I can find a min and max and clamp a value to a range
- [ ] I know how each language rounds `2.5` and `-2.5`
- [ ] I know what `-7 / 2` and `-7 % 3` give in each language and how to wrap an index safely
- [ ] I can average a list of integers without losing the fraction, and handle an empty one
- [ ] I know why money should not be a float and what to use instead
- [ ] I can convert a number to and from binary and hex, and loop over its digits
- [ ] I can test, set, clear and flip a single bit
- [ ] I know what happens on integer overflow and on division by zero
- [ ] I can compare two floats with a tolerance
- [ ] I can generate a random integer in a range and know when to use a secure source

## Exercises

In each language:

1. Write `abs(x)` for integers without the standard library, then call it with the smallest 64-bit integer. Explain the result.
2. Write `closestToZero(xs)` returning the number nearest to zero, preferring the positive one on a tie (`[-2, 2, 5]` gives `2`).
3. Write `manhattan(x1, y1, x2, y2)` for integers: the sum of the absolute differences of each coordinate.
4. Write `wrap(i, n)` that maps any integer, including negatives, to `0..n-1`.
5. Write `roundTo(x, places)` and test it with `2.675` and two places. Why is the answer not `2.68` everywhere?
6. Write `splitBill(cents, people)` returning whole-cent shares that add up exactly to the total.
7. Write `digitSum(n)` and `isPowerOfTwo(n)` without converting to a string.

Predict, then verify: the result of rounding `0.5`, `1.5`, `2.5` and `-0.5` in all four languages.
