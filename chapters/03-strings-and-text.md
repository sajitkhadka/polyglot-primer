# Chapter 3: Strings and Text

> Strings are immutable in all four languages, but what a "character" is differs sharply: bytes (Go), UTF-16 units (Java, JS) or code points (Python).

## What a string is

A string is a sequence of characters, but the languages disagree about what counts as one. The task: measure `"héllo"` and an emoji.

```go
s := "héllo"
fmt.Println(len(s))                      // 6      counts BYTES: é takes two
fmt.Println(utf8.RuneCountInString(s))   // 5      counts characters
fmt.Println(len("😀"))                   // 4
fmt.Println(s[0], string(s[0]))          // 104 h  indexing gives a byte, which is a number
```

```java
String s = "héllo";
System.out.println(s.length());          // 5      counts UTF-16 units
System.out.println("😀".length());       // 2      an emoji needs two units
System.out.println("😀".codePointCount(0, 2));   // 1
System.out.println(s.charAt(1));         // é
```

```js
const s = "héllo";
console.log(s.length);                   // 5      counts UTF-16 units, like Java
console.log("😀".length);                // 2
console.log([..."😀"].length);           // 1      spreading splits by real characters
console.log(s[1]);                       // é
```

```python
s = "héllo"
print(len(s))                            # 5      counts code points
print(len("😀"))                         # 1
print(s[1])                              # é
print(len(s.encode("utf-8")))            # 6      ask for bytes explicitly
```

| | Go | Java | JavaScript | Python |
| --- | --- | --- | --- | --- |
| Type | `string` | `String` | `string` | `str` |
| Mutable? | No | No | No | No |
| Internal encoding | UTF-8 bytes | UTF-16 | UTF-16 | Unicode code points (flexible storage) |
| Length measures | **bytes** | UTF-16 units | UTF-16 units | code points |
| `s[i]` gives | a **byte** | `s.charAt(i)` (a `char`) | one-unit string | one-character string |
| Quote styles | `"..."`, `` `raw` `` | `"..."`, `"""text block"""` | `'..'`, `".."`, `` `template` `` | `'..'`, `".."`, `'''..'''`, `r"raw"` |

For plain English text all of these agree, which is why such bugs hide until someone types an accent or an emoji.

**Immutable** means a string never changes. Methods like "to upper case" return a *new* string, so `s.upper()` on its own line does nothing useful: you need `s = s.upper()`.

## Literals, multi-line and raw strings

Inside ordinary quotes a backslash starts an **escape**: `\n` is a new line, `\t` a tab, `\"` a quote, `\\` a backslash. **Raw** strings switch that off, which is handy for Windows paths and regular expressions.

```go
fmt.Println("a\tb")                  // a tab between a and b
fmt.Println("C:\\temp")              // C:\temp    escaped
fmt.Println(`C:\temp`)               // C:\temp    raw: backticks
multi := `line one
line two`                            // backticks may also span lines
fmt.Println(multi)
```

```java
System.out.println("C:\\temp");      // C:\temp    Java has no raw strings
String block = """
    line one
      line two, indented
    """;                             // text block (Java 15+): shared indentation is removed
System.out.println(block);
```

```js
console.log("C:\\temp");             // C:\temp
console.log(String.raw`C:\temp`);    // C:\temp    raw
const multi = `line one
line two`;                           // backticks may span lines
console.log(multi);
```

```python
print("C:\\temp")                    # C:\temp
print(r"C:\temp")                    # C:\temp    raw: an r before the quote
multi = """line one
line two"""                          # triple quotes may span lines
print(multi)
```

Single and double quotes mean the same in JS and Python. In Go and Java they don't: `'a'` is a single character and `"a"` is a string.

## Interpolation and formatting

The task: build `Ada has 3 items (12.50%)` from three variables. This is what you will do with strings most often.

```go
name, n, pct := "Ada", 3, 12.5
msg := fmt.Sprintf("%s has %d items (%.2f%%)", name, n, pct)   // Sprintf RETURNS the text
fmt.Println(msg)                     // Ada has 3 items (12.50%)
fmt.Printf("%s: %d\n", name, n)      // Ada: 3     Printf prints it; add your own \n
```

```java
String name = "Ada";
int n = 3;
double pct = 12.5;
String msg = String.format("%s has %d items (%.2f%%)", name, n, pct);
System.out.println(msg);             // Ada has 3 items (12.50%)
System.out.println("%s: %d".formatted(name, n));   // Ada: 3    Java 15+
```

```js
const name = "Ada", n = 3, pct = 12.5;
const msg = `${name} has ${n} items (${pct.toFixed(2)}%)`;   // backticks, not quotes
console.log(msg);                    // Ada has 3 items (12.50%)
console.log(`${n + 1} next`);        // 4 next     any expression works inside ${ }
```

```python
name, n, pct = "Ada", 3, 12.5
msg = f"{name} has {n} items ({pct:.2f}%)"     # note the f before the quote
print(msg)                           # Ada has 3 items (12.50%)
print(f"{n + 1} next")               # 4 next
print(f"{n=}")                       # n=3        handy for debugging
```

Go and Java use **placeholders** filled in order. The common ones:

| Placeholder | Meaning | Go | Java |
| --- | --- | --- | --- |
| `%s` | text | yes | yes |
| `%d` | whole number | yes | yes |
| `%.2f` | two decimals | yes | yes |
| `%5d` / `%-5s` | pad to width 5, right / left aligned | yes | yes |
| `%05d` | pad with zeros | yes | yes |
| `%x` | hexadecimal | yes | yes |
| `%%` | a literal percent sign | yes | yes |
| `%v` / `%+v` | any value / a struct with field names | yes | no |
| `%T` / `%q` | the type / text in quotes | yes | no |

### Padding and thousands

```go
fmt.Printf("[%5d] [%-5s] [%05d]\n", 42, "ab", 42)      // [   42] [ab   ] [00042]
```

```java
System.out.printf("[%5d] [%-5s] [%05d]%n", 42, "ab", 42);   // [   42] [ab   ] [00042]
System.out.println(String.format(Locale.US, "%,d", 1234567));   // 1,234,567
```

```js
console.log(`[${"42".padStart(5)}] [${"ab".padEnd(5)}] [${"42".padStart(5, "0")}]`);   // [   42] [ab   ] [00042]
console.log((1234567).toLocaleString("en-US"));        // 1,234,567
```

```python
print(f"[{42:5}] [{'ab':5}] [{42:05}]")                # [   42] [ab   ] [00042]
print(f"{1234567:,}")                                  # 1,234,567
```

Go's `fmt` has no thousands separator.

## Concatenation

`+` joins two strings everywhere. The languages differ when one side is a number, and when you join many pieces.

```go
n := 3
// "total: " + n                     // compile error: mismatched types
fmt.Println("total: " + strconv.Itoa(n))   // total: 3
```

```java
System.out.println("total: " + 3);   // total: 3    converts for you
```

```js
console.log("total: " + 3);          // total: 3    converts for you
```

```python
# "total: " + 3                      # TypeError
print("total: " + str(3))            # total: 3
```

### Building a string in a loop

The task: build `0,1,2`. Strings can't change, so each `+=` makes a new string and copies everything so far. For a few pieces that is fine; for thousands it becomes slow. Use the tool made for it:

```go
var b strings.Builder
for i := range 3 {
    if i > 0 {
        b.WriteString(",")
    }
    b.WriteString(strconv.Itoa(i))
}
fmt.Println(b.String())              // 0,1,2
```

```java
StringBuilder b = new StringBuilder();
for (int i = 0; i < 3; i++) {
    if (i > 0) b.append(",");
    b.append(i);
}
System.out.println(b);               // 0,1,2
```

```js
const parts = [];
for (let i = 0; i < 3; i++) parts.push(i);
console.log(parts.join(","));        // 0,1,2      plain += is also fast in modern engines
```

```python
parts = []
for i in range(3):
    parts.append(str(i))             # join only accepts strings
print(",".join(parts))               # 0,1,2
```

If you already have a list of strings, go straight to join: `strings.Join(parts, ",")` in Go and `String.join(",", parts)` in Java.

## Common operations

A typical job first, then a table to look things up in. The task: clean up `"  Red, Green,Blue "` into a list of lowercase names, then join them with dashes.

```go
input := "  Red, Green,Blue "
var names []string
for _, part := range strings.Split(input, ",") {
    names = append(names, strings.ToLower(strings.TrimSpace(part)))
}
fmt.Println(strings.Join(names, "-"))              // red-green-blue
fmt.Println(strings.Contains(input, "Green"))      // true
```

```java
String input = "  Red, Green,Blue ";
List<String> names = new ArrayList<>();
for (String part : input.split(",")) {
    names.add(part.strip().toLowerCase());
}
System.out.println(String.join("-", names));       // red-green-blue
System.out.println(input.contains("Green"));       // true
```

```js
const input = "  Red, Green,Blue ";
const names = input.split(",").map((part) => part.trim().toLowerCase());
console.log(names.join("-"));                      // red-green-blue
console.log(input.includes("Green"));              // true
```

```python
text = "  Red, Green,Blue "
names = [part.strip().lower() for part in text.split(",")]
print("-".join(names))                             # red-green-blue
print("Green" in text)                             # True
```

In Go these are functions in the `strings` package that take the string as an argument. In the others they are methods on the string.

| Task | Go (`strings`) | Java (`String`) | JavaScript | Python |
| --- | --- | --- | --- | --- |
| Length | `len(s)` | `s.length()` | `s.length` | `len(s)` |
| Contains | `strings.Contains(s, x)` | `s.contains(x)` | `s.includes(x)` | `x in s` |
| Starts with | `strings.HasPrefix(s, x)` | `s.startsWith(x)` | `s.startsWith(x)` | `s.startswith(x)` |
| Ends with | `strings.HasSuffix(s, x)` | `s.endsWith(x)` | `s.endsWith(x)` | `s.endswith(x)` |
| Index of | `strings.Index(s, x)` (-1 if none) | `s.indexOf(x)` (-1) | `s.indexOf(x)` (-1) | `s.find(x)` (-1) or `s.index(x)` (raises) |
| Substring | `s[1:4]` (bytes) | `s.substring(1, 4)` | `s.slice(1, 4)` | `s[1:4]` |
| Upper / lower | `strings.ToUpper(s)` | `s.toUpperCase()` | `s.toUpperCase()` | `s.upper()` |
| Trim spaces | `strings.TrimSpace(s)` | `s.strip()` (or `trim()`) | `s.trim()` | `s.strip()` |
| Split | `strings.Split(s, ",")` | `s.split(",")` (regex!) | `s.split(",")` | `s.split(",")` |
| Split on any whitespace | `strings.Fields(s)` | `s.strip().split("\\s+")` | `s.trim().split(/\s+/)` | `s.split()` |
| Join | `strings.Join(parts, ",")` | `String.join(",", parts)` | `parts.join(",")` | `",".join(parts)` |
| Replace all | `strings.ReplaceAll(s, a, b)` | `s.replace(a, b)` | `s.replaceAll(a, b)` | `s.replace(a, b)` |
| Repeat | `strings.Repeat(s, 3)` | `s.repeat(3)` | `s.repeat(3)` | `s * 3` |
| Reverse | loop over runes | `new StringBuilder(s).reverse()` | `[...s].reverse().join("")` | `s[::-1]` |
| Compare | `a == b`, `strings.Compare` | `a.equals(b)`, `compareTo` | `a === b`, `localeCompare` | `a == b`, `a < b` |
| Ignore case | `strings.EqualFold(a, b)` | `a.equalsIgnoreCase(b)` | compare `toLowerCase()` | compare `casefold()` |
| Count matches | `strings.Count(s, x)` | loop with `indexOf` | `s.split(x).length - 1` | `s.count(x)` |
| Empty/blank | `s == ""` | `s.isEmpty()`, `s.isBlank()` | `s === ""` | `not s` |

Traps in the table:

- Java's `split` takes a **regular expression**, where `.` means "any character". `"a.b".split(".")` gives an empty array; write `split("\\.")`.
- JS `replace` with a string changes only the **first** match. Java's and Python's `replace` change them all.
- Python's `join` is a method of the **separator**: `",".join(parts)`, not `parts.join(",")`.

## Slicing

Take part of a string by position. The start is included and the end is **not**, so `1` to `3` gives two characters. Positions in `"hello"`: h=0, e=1, l=2, l=3, o=4.

```go
s := "hello"
fmt.Println(s[1:3])                  // el
fmt.Println(s[:2], s[3:])            // he lo      leave a side out for "from the start / to the end"
fmt.Println(s[len(s)-2:])            // lo         no negative indexes
```

```java
String s = "hello";
System.out.println(s.substring(1, 3));                    // el
System.out.println(s.substring(0, 2) + " " + s.substring(3));   // he lo
System.out.println(s.substring(s.length() - 2));          // lo
```

```js
const s = "hello";
console.log(s.slice(1, 3));          // el
console.log(s.slice(0, 2), s.slice(3));   // he lo
console.log(s.slice(-2));            // lo         negative counts from the end
```

```python
s = "hello"
print(s[1:3])                        # el
print(s[:2], s[3:])                  # he lo
print(s[-2:])                        # lo         negative counts from the end
print(s[::2], s[::-1])               # hlo olleh  a third number is the step
```

**Going past the end:** Go panics and Java throws `StringIndexOutOfBoundsException`, while JS and Python quietly give you what there is.

**Non-English text in Go:** slicing counts bytes, so `"héllo"[:2]` cuts `é` in half. Convert to characters first:

```go
r := []rune("héllo")
fmt.Println(string(r[:2]))           // hé
```

## Iterating characters

The task: go through `"hé😀"` one character at a time.

```go
for i, r := range "hé😀" {           // range decodes real characters ("runes")
    fmt.Println(i, string(r))        // 0 h, 1 é, 3 😀: i is the BYTE position
}
```

```java
String s = "hé😀";
s.codePoints().forEach(cp -> System.out.println(Character.toString(cp)));   // h, é, 😀

for (char c : s.toCharArray()) {
    // 4 rounds, not 3: the emoji arrives as two broken halves
}
```

```js
for (const ch of "hé😀") {           // for...of goes by real characters
  console.log(ch);                   // h, é, 😀
}
// a classic loop over s[i] would split the emoji in two
```

```python
for i, ch in enumerate("hé😀"):
    print(i, ch)                     # 0 h, 1 é, 2 😀
```

In Go, `for i := 0; i < len(s); i++` walks through **bytes**, while `range` walks through characters. Use `range` unless you know the text is plain ASCII.

Even "real characters" has limits: some emoji, such as flags and families, are several code points displayed as one symbol, and all four loops above split them.

## Bytes vs text

Files and networks carry **bytes**; your program works with **text**. An *encoding* converts between the two, and today that is nearly always UTF-8. The task: turn `"hé"` into bytes and back.

```go
b := []byte("hé")
fmt.Println(b)                       // [104 195 169]    é became two bytes
fmt.Println(string(b))               // hé
```

```java
byte[] b = "hé".getBytes(StandardCharsets.UTF_8);
System.out.println(Arrays.toString(b));                       // [104, -61, -87]   Java bytes are signed
System.out.println(new String(b, StandardCharsets.UTF_8));    // hé
```

```js
const b = new TextEncoder().encode("hé");
console.log([...b]);                 // [ 104, 195, 169 ]
console.log(new TextDecoder().decode(b));   // hé
```

```python
b = "hé".encode("utf-8")
print(list(b))                       # [104, 195, 169]
print(b.decode("utf-8"))             # hé
```

| | Go | Java | JavaScript | Python |
| --- | --- | --- | --- | --- |
| Byte type | `[]byte` | `byte[]` | `Uint8Array` | `bytes`, or `bytearray` if it must change |
| Mixing with text | convert explicitly | convert explicitly | convert explicitly | convert explicitly (`TypeError`) |

Decoding with the wrong encoding gives garbage such as `hÃ©`. If you see that pattern, UTF-8 bytes were read as Latin-1. Always name the charset in Java: the default became UTF-8 only in Java 18.

## Regular expressions (standard library)

A **regular expression** describes a text pattern. The one used here, `(\d+)-(\d+)`, means "digits, a dash, digits", and the parentheses **capture** each group of digits. The task: pull both numbers out, find every number in a text, then hide them.

```go
re := regexp.MustCompile(`(\d+)-(\d+)`)          // raw string: no double backslashes
m := re.FindStringSubmatch("pages 10-20")        // nil when nothing matches
fmt.Println(m[0], m[1], m[2])                    // 10-20 10 20    the whole match, then the groups

digits := regexp.MustCompile(`\d+`)
fmt.Println(digits.FindAllString("a1 b22", -1))  // [1 22]         -1 means "no limit"
fmt.Println(digits.ReplaceAllString("a1 b22", "#"))   // a# b#
```

```java
Matcher m = Pattern.compile("(\\d+)-(\\d+)").matcher("pages 10-20");
if (m.find()) {                                  // find: anywhere. matches: the WHOLE text
    System.out.println(m.group() + " " + m.group(1) + " " + m.group(2));   // 10-20 10 20
}

System.out.println(Pattern.compile("\\d+").matcher("a1 b22")
    .results().map(MatchResult::group).toList());        // [1, 22]
System.out.println("a1 b22".replaceAll("\\d+", "#"));    // a# b#
```

```js
const m = "pages 10-20".match(/(\d+)-(\d+)/);    // null when nothing matches
console.log(m[0], m[1], m[2]);                   // 10-20 10 20

console.log("a1 b22".match(/\d+/g));             // [ '1', '22' ]    g means "all matches"
console.log("a1 b22".replace(/\d+/g, "#"));      // a# b#
```

```python
import re

m = re.search(r"(\d+)-(\d+)", "pages 10-20")     # None when nothing matches
print(m[0], m[1], m[2])                          # 10-20 10 20

print(re.findall(r"\d+", "a1 b22"))              # ['1', '22']
print(re.sub(r"\d+", "#", "a1 b22"))             # a# b#
```

The pieces you will use most: `\d` digit, `\w` letter, digit or underscore, `\s` whitespace, `.` any character, `+` one or more, `*` zero or more, `?` optional, `^` start, `$` end, `[abc]` any of these.

- In Python, `re.match` only looks at the **start** of the text. `re.search` looks everywhere.
- Always handle "no match" before reading groups; it is `nil`, `null` or `None`.
- Go's engine guarantees speed, so it leaves out lookahead and backreferences. The others have them, but a careless pattern can take extremely long on certain input.
- For a fixed piece of text, the plain string methods above are simpler and clearer.

## Quirks and gotchas

- **Go**: converting an `int` to `string` (`string(65)`) gives `"A"`, not `"65"` - `go vet` warns. Use `strconv.Itoa`.
- **Java**: string `switch` and `.equals` work; `==` compares references. String literals are interned so `==` sometimes "works" in tests and then fails in production.
- **JavaScript**: `"abc"[0]` works, but strings are immutable so `s[0] = "x"` silently does nothing (throws in strict mode).
- **Python**: strings are sequences, so `list("abc")` is `['a', 'b', 'c']` and `"ab" * 3` repeats. `str(b"hi")` gives `"b'hi'"`, not `"hi"` - use `.decode()`.

## What is idiomatic

- **Go**: `strings.Builder` for assembly, `fmt.Sprintf` for formatting, `range` for characters, `%q` to print strings in logs.
- **Java**: `StringBuilder`, text blocks for multi-line, `String.join`, `equals`/`equalsIgnoreCase`.
- **JavaScript**: template literals everywhere, `slice` over `substring`, `.at(-1)` for the last character.
- **Python**: f-strings, `"".join()`, `in` for containment, slicing instead of helper methods.

## Checklist

- [ ] I know what `len` / `length` actually counts in each language
- [ ] I can format a string with values in each language
- [ ] I can split, join, trim, search and replace in each language
- [ ] I know why strings should be built with a builder/join in loops
- [ ] I can iterate by character correctly with non-ASCII text
- [ ] I know how to convert strings to bytes and back
- [ ] I know which regex flavours support lookahead and which do not

## Exercises

In each language, write a function `wordFrequencies(text)` that:

1. Lowercases the text and splits it on whitespace and punctuation.
2. Counts each word (use a map/dictionary - chapter 6 covers them; a simple version is fine for now).
3. Prints the top 3 words with their counts.

Then write a second function `isPalindrome(s)` that ignores case and non-letters and is correct for `"Été"` (non-ASCII input). Compare how much work Go requires for this versus Python.

Stretch: print the byte length and character count of `"héllo😀"` in all four languages and explain each number.
