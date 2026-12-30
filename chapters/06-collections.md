# Chapter 6: Collections - Arrays, Lists, Maps and Sets

> The workhorse data structures. Go has just arrays, slices and maps built into the language; Java ships a full Collections Framework; JS has arrays, objects, `Map` and `Set`; Python has `list`, `tuple`, `dict` and `set` with literal syntax.

## Overview

| Need | Go | Java | JavaScript | Python |
| --- | --- | --- | --- | --- |
| Fixed-size sequence | array `[3]int` | array `int[]` | - | `tuple` (immutable) |
| Growable sequence | slice `[]int` | `ArrayList<Integer>` | `Array` | `list` |
| Key/value | `map[string]int` | `HashMap<String,Integer>` | `Map`, plain `Object` | `dict` |
| Unique values | `map[T]struct{}` (no set type) | `HashSet<T>` | `Set` | `set` |
| Immutable list | no | `List.of(...)` | `Object.freeze([..])` | `tuple` |
| Queue / deque | slice or channel | `ArrayDeque` | `Array` (`shift` is O(n)) | `collections.deque` |
| Sorted map | none in stdlib | `TreeMap` | none | none (sort keys) |
| Insertion ordered map | none (maps are unordered) | `LinkedHashMap` | `Map` (ordered) | `dict` (ordered since 3.7) |
| Literal syntax | `[]int{1,2,3}` | `List.of(1,2,3)` | `[1,2,3]` | `[1,2,3]` |
| Generics needed | yes (1.18+) | yes | no | no |

## Arrays and tuples

An **array** has a fixed length: you choose the size once and can only change the values inside. The examples make one, then copy it and change the copy, to see whether the original changes too.

```go
var zeros [3]int                 // the size is part of the TYPE
fmt.Println(zeros)               // [0 0 0]

primes := [3]int{2, 3, 5}
other := primes                  // arrays are VALUES: this copies all three numbers
other[0] = 99
fmt.Println(primes, other)       // [2 3 5] [99 3 5]
```

```java
int[] zeros = new int[3];
System.out.println(Arrays.toString(zeros));    // [0, 0, 0]

int[] primes = {2, 3, 5};
int[] other = primes;            // NOT a copy: two names for one array
other[0] = 99;
System.out.println(Arrays.toString(primes));   // [99, 3, 5]

int[] copy = primes.clone();     // a real copy
System.out.println(primes.length);             // 3    a field, so no ()
```

```js
// JavaScript has no fixed-size array: Array always grows.
const primes = [2, 3, 5];
const other = primes;            // two names for one array
other[0] = 99;
console.log(primes);             // [ 99, 3, 5 ]

// Typed arrays ARE fixed-size. They exist for binary data:
const bytes = new Uint8Array(4);
console.log(bytes.length);       // 4
```

```python
# Python's fixed sequence is the tuple. You can't change its values either.
point = (3, 4)
x, y = point                     # unpack into two variables
print(x, y)                      # 3 4
# point[0] = 9                   # TypeError: tuples are immutable

single = (5,)                    # the comma makes the tuple, not the brackets
print(type(single).__name__)     # tuple
```

**What to notice**

- `other := primes` copies the whole array in Go. In Java and JS it only adds a second name for the same array.
- Printing a Java array directly gives something like `[I@1b6d3586`. Use `Arrays.toString`.
- In Go you will rarely use arrays. Slices, in the next topic, are the everyday choice.
- Because a tuple can't change, Python lets you use it as a dictionary key: `grid[(3, 4)] = "tree"`.

## Lists and slices

A **list** grows and shrinks. All four examples start with `10, 20, 30` and take the same steps, so you can compare them line by line.

```go
nums := []int{10, 20, 30}            // no size in the brackets: a slice, not an array
nums = append(nums, 40)              // add to the end: assign the result back!
nums = slices.Insert(nums, 0, 5)     // insert 5 at index 0
nums[1] = 11                         // replace
nums = slices.Delete(nums, 2, 3)     // remove index 2 (from 2 up to, not including, 3)
fmt.Println(nums)                    // [5 11 30 40]

fmt.Println(len(nums))               // 4
fmt.Println(nums[len(nums)-1])       // 40       last element
fmt.Println(nums[0:2])               // [5 11]   part of the slice
```

```java
List<Integer> nums = new ArrayList<>(List.of(10, 20, 30));
nums.add(40);                        // add to the end
nums.add(0, 5);                      // insert 5 at index 0
nums.set(1, 11);                     // replace
nums.remove(2);                      // remove index 2
System.out.println(nums);            // [5, 11, 30, 40]

System.out.println(nums.size());     // 4
System.out.println(nums.getLast());  // 40       Java 21; before: nums.get(nums.size() - 1)
System.out.println(nums.subList(0, 2));   // [5, 11]
```

```js
const nums = [10, 20, 30];
nums.push(40);                       // add to the end
nums.unshift(5);                     // insert at the front
nums[1] = 11;                        // replace
nums.splice(2, 1);                   // remove: at index 2, delete 1 element
console.log(nums);                   // [ 5, 11, 30, 40 ]

console.log(nums.length);            // 4
console.log(nums.at(-1));            // 40       last element
console.log(nums.slice(0, 2));       // [ 5, 11 ]
```

```python
nums = [10, 20, 30]
nums.append(40)                      # add to the end
nums.insert(0, 5)                    # insert 5 at index 0
nums[1] = 11                         # replace
del nums[2]                          # remove index 2
print(nums)                          # [5, 11, 30, 40]

print(len(nums))                     # 4
print(nums[-1])                      # 40       last element
print(nums[0:2])                     # [5, 11]
```

**What to notice**

- Go's `append`, `Insert` and `Delete` **return** the new slice. Always write `nums = ...`. The compiler rejects a forgotten result for `append`, but for `slices.Insert` and `slices.Delete` only `go vet` warns you.
- In Java, `nums.remove(2)` removes *index* 2. To remove the *value* 30 from a `List<Integer>`, write `nums.remove(Integer.valueOf(30))`.
- `List.of(...)` alone gives a list that can't change: `add` throws `UnsupportedOperationException`. That is why the example wraps it in `new ArrayList<>(...)`.
- Taking part of a list makes a **copy** in JS and Python. In Go and Java it is a **window** onto the same data, so changing one changes the other.

### Slice internals (Go)

A slice is a small struct, `{pointer, length, capacity}`, pointing into an array. Length is how many elements you can see; capacity is how much room is left before Go must allocate a bigger array.

```go
s := make([]int, 0, 4)               // length 0, room for 4
fmt.Println(len(s), cap(s))          // 0 4

a := []int{1, 2, 3, 4}
b := a[:2]                           // sees [1 2], but shares a's array
b = append(b, 100)                   // there is room, so this writes into a!
fmt.Println(a)                       // [1 2 100 4]

c := slices.Clone(a[:2])             // an independent copy
c = append(c, 7)
fmt.Println(a)                       // [1 2 100 4]   unchanged this time
```

If `append` finds no room, it allocates a new array and copies, and the two slices stop sharing. Since you usually can't tell which will happen, clone when you need independence.

## Common list operations

Look up the everyday tasks here. In each cell `s`, `l` or `a` is the list and `x` a value.

| Task | Go | Java | JavaScript | Python |
| --- | --- | --- | --- | --- |
| Add to end | `s = append(s, x)` | `l.add(x)` | `a.push(x)` | `l.append(x)` |
| Join two lists | `slices.Concat(s, t)` (1.22+) | `l.addAll(m)` | `[...a, ...b]` | `l + m` |
| Insert at i | `s = slices.Insert(s, i, x)` | `l.add(i, x)` | `a.splice(i, 0, x)` | `l.insert(i, x)` |
| Remove by index | `s = slices.Delete(s, i, i+1)` | `l.remove(i)` | `a.splice(i, 1)` | `del l[i]` / `l.pop(i)` |
| Contains | `slices.Contains(s, x)` | `l.contains(x)` | `a.includes(x)` | `x in l` |
| Index of | `slices.Index(s, x)` (-1) | `l.indexOf(x)` (-1) | `a.indexOf(x)` (-1) | `l.index(x)` (raises) |
| Reverse in place | `slices.Reverse(s)` | `Collections.reverse(l)` | `a.reverse()` | `l.reverse()` |
| Sort in place | `slices.Sort(s)` | `Collections.sort(l)` / `l.sort(null)` | `a.sort((x,y)=>x-y)` | `l.sort()` |
| Sorted copy | clone then sort | `l.stream().sorted().toList()` | `a.toSorted((x,y)=>x-y)` (ES2023) | `sorted(l)` |
| Min / Max | `slices.Min(s)` | `Collections.min(l)` | `Math.min(...a)` | `min(l)` |
| Sum | loop | `stream().mapToInt(..).sum()` | `a.reduce((s,x)=>s+x, 0)` | `sum(l)` |

JavaScript has a trap here: with no comparator, `sort` compares elements **as text**, and as text `"10"` comes before `"9"`.

```js
console.log([10, 9, 1].sort());                  // [ 1, 10, 9 ]
console.log([10, 9, 1].sort((x, y) => x - y));   // [ 1, 9, 10 ]
```

## Transforming: map / filter / reduce

Three words cover most list processing:

- **filter**: keep only some elements
- **map**: turn each element into something else
- **reduce**: combine all the elements into one value

The task: from `1` to `6`, keep the even numbers, square them, then add them up. So `[1..6]` becomes `[2, 4, 6]`, then `[4, 16, 36]`, then `56`.

```go
nums := []int{1, 2, 3, 4, 5, 6}

// No built-in map or filter: one plain loop does it all. This is idiomatic Go.
var squares []int
total := 0
for _, n := range nums {
    if n%2 != 0 {
        continue                     // filter: skip odd numbers
    }
    squares = append(squares, n*n)   // map
    total += n * n                   // reduce
}
fmt.Println(squares, total)          // [4 16 36] 56
```

```java
List<Integer> nums = List.of(1, 2, 3, 4, 5, 6);

List<Integer> squares = nums.stream()    // start a pipeline
    .filter(n -> n % 2 == 0)             // 2, 4, 6
    .map(n -> n * n)                     // 4, 16, 36
    .toList();                           // collect the result (Java 16+)

int total = squares.stream().mapToInt(Integer::intValue).sum();
System.out.println(squares + " " + total);   // [4, 16, 36] 56
```

```js
const nums = [1, 2, 3, 4, 5, 6];

const squares = nums
  .filter((n) => n % 2 === 0)            // [2, 4, 6]
  .map((n) => n * n);                    // [4, 16, 36]

// reduce carries a running value (sum), starting at 0
const total = squares.reduce((sum, n) => sum + n, 0);
console.log(squares, total);             // [ 4, 16, 36 ] 56
```

```python
nums = [1, 2, 3, 4, 5, 6]

# read it as: "n * n, for each n in nums, if n is even"
squares = [n * n for n in nums if n % 2 == 0]
total = sum(squares)
print(squares, total)                    # [4, 16, 36] 56
```

Python's comprehension syntax also builds other collections:

```python
nums = [1, 2, 3]
print({n: n * n for n in nums})          # {1: 1, 2: 4, 3: 9}   a dict
print({n % 2 for n in nums})             # {0, 1}               a set
print(sum(n * n for n in nums))          # 14                   a generator: no list is built
```

**What to notice**

- A Java stream does nothing until a final step such as `toList()` or `sum()`, and it can be used only once.
- JS `filter` and `map` each build a new array and leave the original alone.
- Always give JS `reduce` a starting value. Without one, an empty array throws.

## Maps / dictionaries

A **map** stores values under keys, like a phone book. Same steps in each language: create, add, read, look up something missing, delete, loop.

```go
ages := map[string]int{"ada": 36, "linus": 54}
ages["grace"] = 45                       // add or replace
fmt.Println(ages["ada"], len(ages))      // 36 3

fmt.Println(ages["bob"])                 // 0      missing gives the ZERO VALUE, no error
age, ok := ages["bob"]                   // the "comma ok" form tells you if it was there
fmt.Println(age, ok)                     // 0 false

delete(ages, "linus")
for name, age := range ages {            // the order is random
    fmt.Println(name, age)
}
```

```java
Map<String, Integer> ages = new HashMap<>();
ages.put("ada", 36);                     // add or replace
ages.put("linus", 54);
ages.put("grace", 45);
System.out.println(ages.get("ada") + " " + ages.size());   // 36 3

System.out.println(ages.get("bob"));                 // null
System.out.println(ages.getOrDefault("bob", 0));     // 0
System.out.println(ages.containsKey("bob"));         // false

ages.remove("linus");
for (var entry : ages.entrySet()) {      // no guaranteed order
    System.out.println(entry.getKey() + " " + entry.getValue());
}
```

```js
const ages = new Map([["ada", 36], ["linus", 54]]);
ages.set("grace", 45);                   // add or replace
console.log(ages.get("ada"), ages.size); // 36 3

console.log(ages.get("bob"));            // undefined
console.log(ages.get("bob") ?? 0);       // 0
console.log(ages.has("bob"));            // false

ages.delete("linus");
for (const [name, age] of ages) {        // in insertion order
  console.log(name, age);
}
```

```python
ages = {"ada": 36, "linus": 54}
ages["grace"] = 45                       # add or replace
print(ages["ada"], len(ages))            # 36 3

# ages["bob"]                            # KeyError
print(ages.get("bob"))                   # None
print(ages.get("bob", 0))                # 0
print("bob" in ages)                     # False

del ages["linus"]
for name, age in ages.items():           # in insertion order
    print(name, age)
```

The biggest difference is what a **missing key** gives you: `0` in Go, `null` in Java, `undefined` in JS, and an exception in Python.

A plain JS object also works as a small dictionary, and JSON gives you objects. Prefer `Map` when keys come from data:

```js
const obj = { ada: 36 };
obj["grace"] = 45;
console.log("ada" in obj);               // true
console.log(Object.entries(obj));        // [ [ 'ada', 36 ], [ 'grace', 45 ] ]
```

### Counting and grouping

These two patterns come up constantly. The task: count how often each word appears, and group the words by first letter.

```go
words := []string{"apple", "avocado", "banana", "apple"}
counts := map[string]int{}
groups := map[byte][]string{}
for _, w := range words {
    counts[w]++                              // a missing key starts at 0
    groups[w[0]] = append(groups[w[0]], w)   // a missing key starts as nil: append is fine
}
fmt.Println(counts)                          // map[apple:2 avocado:1 banana:1]
fmt.Println(groups['a'])                     // [apple avocado apple]
```

```java
var words = List.of("apple", "avocado", "banana", "apple");
Map<String, Integer> counts = new TreeMap<>();        // TreeMap keeps its keys sorted
Map<Character, List<String>> groups = new TreeMap<>();
for (String w : words) {
    counts.merge(w, 1, Integer::sum);        // put 1, or add 1 to what is there
    groups.computeIfAbsent(w.charAt(0), k -> new ArrayList<>()).add(w);
}
System.out.println(counts);                  // {apple=2, avocado=1, banana=1}
System.out.println(groups);                  // {a=[apple, avocado, apple], b=[banana]}

// the same grouping as a stream
var grouped = words.stream().collect(Collectors.groupingBy(w -> w.charAt(0)));
```

```js
const words = ["apple", "avocado", "banana", "apple"];
const counts = new Map();
for (const w of words) counts.set(w, (counts.get(w) ?? 0) + 1);
console.log(counts.get("apple"));            // 2

const groups = Object.groupBy(words, (w) => w[0]);   // Node 21+ (ES2024)
console.log(groups.a);                       // [ 'apple', 'avocado', 'apple' ]
```

```python
from collections import Counter, defaultdict

words = ["apple", "avocado", "banana", "apple"]
counts = Counter(words)
print(counts["apple"])                       # 2
print(counts.most_common(1))                 # [('apple', 2)]

groups = defaultdict(list)                   # a missing key starts as an empty list
for w in words:
    groups[w[0]].append(w)
print(groups["a"])                           # ['apple', 'avocado', 'apple']
```

### Looping in key order

```go
ages := map[string]int{"linus": 54, "ada": 36}
for _, name := range slices.Sorted(maps.Keys(ages)) {   // Go 1.23+
    fmt.Println(name, ages[name])                       // ada 36, then linus 54
}
```

```java
var ages = new TreeMap<>(Map.of("linus", 54, "ada", 36));   // a map that stays sorted
System.out.println(ages);                                   // {ada=36, linus=54}
```

```js
const ages = new Map([["linus", 54], ["ada", 36]]);
for (const name of [...ages.keys()].sort()) console.log(name, ages.get(name));
```

```python
ages = {"linus": 54, "ada": 36}
for name in sorted(ages):
    print(name, ages[name])
```

In Go 1.22, collect the keys into a slice with a loop, then call `slices.Sort`.

### What can be a key

- **Go**: anything comparable with `==`: strings, numbers, bools, arrays, and structs made of those. Not slices or maps.
- **Java**: any object with correct `equals` and `hashCode`. Records get both for free.
- **JS**: a `Map` accepts anything, but compares objects by identity, so two equal-looking objects are different keys. Plain objects turn keys into strings.
- **Python**: anything hashable: strings, numbers, tuples of those. Not lists or dicts.

Go maps and Java's `HashMap` are **not** safe to change from several threads at once. Use a `sync.Mutex` in Go and `ConcurrentHashMap` in Java.

## Sets

A **set** holds each value at most once. Reach for one to remove duplicates, to ask "have I seen this?" quickly, or to compare two groups.

The task: remove duplicates from a list, test membership, then find what two groups share.

```go
// Go has no set type. A map whose values are ignored does the job.
seen := map[int]bool{}
for _, n := range []int{1, 1, 2, 3} {
    seen[n] = true
}
fmt.Println(len(seen), seen[2], seen[9])   // 3 true false

// intersection: a loop
other := map[int]bool{3: true, 4: true}
for n := range seen {
    if other[n] {
        fmt.Println("both have", n)        // both have 3
    }
}
```

```java
Set<Integer> a = new HashSet<>(List.of(1, 1, 2, 3));    // the duplicate disappears
System.out.println(a.size() + " " + a.contains(2));     // 3 true

Set<Integer> b = Set.of(3, 4);          // immutable
Set<Integer> both = new HashSet<>(a);   // copy first: retainAll changes the set
both.retainAll(b);
System.out.println(both);               // [3]
// union: addAll     difference: removeAll
```

```js
const a = new Set([1, 1, 2, 3]);        // the duplicate disappears
console.log(a.size, a.has(2));          // 3 true
console.log([...a]);                    // [ 1, 2, 3 ]   back to an array

const b = new Set([3, 4]);
console.log([...a].filter((n) => b.has(n)));   // [ 3 ]
console.log([...a.intersection(b)]);    // [ 3 ]   ES2025, built into Node 22; also union, difference
```

```python
a = set([1, 1, 2, 3])                   # the duplicate disappears
print(len(a), 2 in a)                   # 3 True

b = {3, 4}
print(a & b)                            # {3}            in both
print(a | b)                            # {1, 2, 3, 4}   in either
print(a - b)                            # {1, 2}         only in a
print(a ^ b)                            # {1, 2, 4}      in exactly one
```

**What to notice**

- In Python `{}` is an empty **dict**. An empty set is `set()`.
- You will also see `map[int]struct{}` in Go. `struct{}` takes no memory, but you add with `seen[n] = struct{}{}` and test with `_, ok := seen[n]`.
- Checking membership in a set takes about the same time however big it is. In a list, the whole list may be searched.
- JS sets and Python dicts remember insertion order. Python **sets** do not.

## Sorting with custom order

Numbers and words have an obvious order. A list of people doesn't: you have to say what to sort **by**. There are two ways to say it:

- A **comparator** takes two items and returns a number: negative if the first goes first, positive if the second goes first, zero if they tie.
- A **key function** takes one item and returns the value to sort by, such as the age.

Go and JS use comparators, Python uses key functions, and Java offers both.

To sort a plain list of words, see "Sorting and comparing strings" in chapter 3.

Every example below starts from this list. Alan and Ada are both 36, so you can see how ties behave.

```go
type Person struct {
    Name string
    Age  int
}

people := []Person{{"Linus", 54}, {"Alan", 36}, {"Grace", 45}, {"Ada", 36}}
```

```java
record Person(String name, int age) {}

List<Person> people = new ArrayList<>(List.of(
    new Person("Linus", 54), new Person("Alan", 36),
    new Person("Grace", 45), new Person("Ada", 36)));
```

```js
const people = [
  { name: "Linus", age: 54 }, { name: "Alan", age: 36 },
  { name: "Grace", age: 45 }, { name: "Ada", age: 36 },
];
```

```python
from dataclasses import dataclass

@dataclass
class Person:
    name: str
    age: int

people = [Person("Linus", 54), Person("Alan", 36), Person("Grace", 45), Person("Ada", 36)]
```

### By one field: youngest first

Result: Alan 36, Ada 36, Grace 45, Linus 54.

```go +setup
slices.SortFunc(people, func(a, b Person) int {
    return cmp.Compare(a.Age, b.Age)     // -1, 0 or +1
})
fmt.Println(people)
```

```java +setup
people.sort(Comparator.comparingInt(Person::age));
System.out.println(people);
```

```js +setup
people.sort((a, b) => a.age - b.age);    // negative when a is younger, so a goes first
console.log(people);
```

```python +setup
people.sort(key=lambda p: p.age)
```

### Largest first

Result: Linus 54, Grace 45, Alan 36, Ada 36.

```go +setup
slices.SortFunc(people, func(a, b Person) int {
    return cmp.Compare(b.Age, a.Age)     // swap a and b
})
fmt.Println(people)
```

```java +setup
people.sort(Comparator.comparingInt(Person::age).reversed());
System.out.println(people);
```

```js +setup
people.sort((a, b) => b.age - a.age);    // swap a and b
console.log(people);
```

```python +setup
people.sort(key=lambda p: p.age, reverse=True)
```

### By two fields: age, then name

The second field only matters when the first one ties. Result: **Ada 36, Alan 36**, Grace 45, Linus 54.

```go +setup
slices.SortFunc(people, func(a, b Person) int {
    return cmp.Or(                       // the first non-zero result (Go 1.22+)
        cmp.Compare(a.Age, b.Age),
        cmp.Compare(a.Name, b.Name),
    )
})
fmt.Println(people)
```

```java +setup
people.sort(Comparator.comparingInt(Person::age).thenComparing(Person::name));
System.out.println(people);
```

```js +setup
// a tie gives 0, which is falsy, so || moves on to the name
people.sort((a, b) => a.age - b.age || a.name.localeCompare(b.name));
console.log(people);
```

```python +setup
people.sort(key=lambda p: (p.age, p.name))     # tuples compare item by item
```

### Mixed directions: oldest first, names A to Z

Result: Linus 54, Grace 45, **Ada 36, Alan 36**.

```go +setup
slices.SortFunc(people, func(a, b Person) int {
    return cmp.Or(cmp.Compare(b.Age, a.Age), cmp.Compare(a.Name, b.Name))
})
fmt.Println(people)
```

```java +setup
people.sort(Comparator.comparingInt(Person::age).reversed()
    .thenComparing(Person::name));       // reversed() only affects what comes before it
System.out.println(people);
```

```js +setup
people.sort((a, b) => b.age - a.age || a.name.localeCompare(b.name));
console.log(people);
```

```python +setup
people.sort(key=lambda p: (-p.age, p.name))    # negate the number to flip it
```

### Keep the original, get a sorted copy

Everything above rearranged `people` itself. To leave it alone:

```go +setup
sorted := slices.Clone(people)
slices.SortFunc(sorted, func(a, b Person) int { return cmp.Compare(a.Age, b.Age) })
fmt.Println(sorted)
```

```java +setup
List<Person> sorted = people.stream()
    .sorted(Comparator.comparingInt(Person::age))
    .toList();
System.out.println(sorted);
```

```js +setup
const sorted = people.toSorted((a, b) => a.age - b.age);   // ES2023; before: [...people].sort(...)
console.log(sorted);
```

```python +setup
result = sorted(people, key=lambda p: p.age)
```

### All the ways to do it in Java

Java has gathered several styles over the years, and you will meet all of them. The first four sort by age and give the same result.

```java +setup
// 1. An anonymous class: how it was done before Java 8
people.sort(new Comparator<Person>() {
    @Override
    public int compare(Person a, Person b) {
        return Integer.compare(a.age(), b.age());
    }
});

// 2. A lambda: the same comparator, shorter
people.sort((a, b) -> Integer.compare(a.age(), b.age()));

// 3. A key extractor: usually the clearest
people.sort(Comparator.comparingInt(Person::age));

// 4. Collections.sort: the older spelling of list.sort
Collections.sort(people, Comparator.comparingInt(Person::age));

// 5. comparing() for keys that are objects, with an optional order for the key
people.sort(Comparator.comparing(Person::name));
people.sort(Comparator.comparing(Person::name, String.CASE_INSENSITIVE_ORDER));
people.sort(Comparator.comparing(Person::name, Comparator.reverseOrder()));

// 6. When a key may be null, say where nulls go
people.sort(Comparator.comparing(Person::name, Comparator.nullsLast(Comparator.naturalOrder())));

// 7. An array of objects
Person[] array = people.toArray(new Person[0]);
Arrays.sort(array, Comparator.comparingInt(Person::age));
```

The other approach is to give the class its own **natural order** with `Comparable`. Then no comparator is needed, and `TreeSet` and `TreeMap` use the order too:

```java
record Employee(String name, int age) implements Comparable<Employee> {
    @Override
    public int compareTo(Employee other) {
        return Integer.compare(age, other.age);
    }
}

List<Employee> staff = new ArrayList<>(List.of(new Employee("Linus", 54), new Employee("Ada", 36)));
Collections.sort(staff);                 // or staff.sort(null)
System.out.println(staff.get(0).name()); // Ada
```

Use `Comparable` when the type has one obvious order, such as a date or a version number. Use a `Comparator` for everything else.

Avoid `(a, b) -> a.age() - b.age()` in Java: the subtraction can overflow for extreme values and give the wrong order. `Integer.compare` can't.

### Other ways in Go, JavaScript and Python

```go +setup
// Before Go 1.21: sort.Slice takes a "less" function on two INDEXES and returns a bool
sort.Slice(people, func(i, j int) bool { return people[i].Age < people[j].Age })

// Keeps tied items in their original order, guaranteed
slices.SortStableFunc(people, func(a, b Person) int { return cmp.Compare(a.Age, b.Age) })
```

```js
// localeCompare handles accents and case properly; < and > compare raw character codes
console.log(["b", "a", "C"].sort());                                 // [ 'C', 'a', 'b' ]
console.log(["b", "a", "C"].sort((x, y) => x.localeCompare(y)));     // [ 'a', 'b', 'C' ]
```

```python +setup
from functools import cmp_to_key
from operator import attrgetter

people.sort(key=attrgetter("age", "name"))      # instead of a lambda

def compare(a, b):                              # an old-style comparator...
    return a.age - b.age
people.sort(key=cmp_to_key(compare))            # ...turned into a key function

print(sorted(["b", "a", "C"], key=str.lower))   # ['a', 'b', 'C']
```

### Stability

A **stable** sort keeps tied items in the order they started in. That is why Alan stayed ahead of Ada when sorting by age alone. Java's list sorts, JS and Python are always stable. Go's `slices.SortFunc` and `sort.Slice` don't promise it: use `slices.SortStableFunc` when it matters.

## Copying: shallow vs deep

There are three levels, and mixing them up causes surprising bugs:

1. **Assignment** adds a second name for the same collection.
2. A **shallow copy** makes a new outer collection, but any lists or objects *inside* are still shared.
3. A **deep copy** duplicates everything, all the way down.

The examples copy a list of lists, then change an inner list to see who notices.

```go
grid := [][]int{{1, 2}, {3, 4}}
shallow := slices.Clone(grid)            // new outer slice, same inner ones

deep := make([][]int, len(grid))         // deep copy: clone each inner slice
for i, row := range grid {
    deep[i] = slices.Clone(row)
}

grid[0][0] = 99
fmt.Println(shallow[0][0], deep[0][0])   // 99 1
```

```java
List<List<Integer>> grid = new ArrayList<>();
grid.add(new ArrayList<>(List.of(1, 2)));

List<List<Integer>> shallow = new ArrayList<>(grid);
List<List<Integer>> deep = new ArrayList<>();
for (List<Integer> row : grid) {
    deep.add(new ArrayList<>(row));
}

grid.get(0).set(0, 99);
System.out.println(shallow.get(0).get(0) + " " + deep.get(0).get(0));   // 99 1
```

```js
const grid = [[1, 2], [3, 4]];
const shallow = [...grid];
const deep = structuredClone(grid);

grid[0][0] = 99;
console.log(shallow[0][0], deep[0][0]);  // 99 1
```

```python
import copy

grid = [[1, 2], [3, 4]]
shallow = grid.copy()                    # also grid[:] or list(grid)
deep = copy.deepcopy(grid)

grid[0][0] = 99
print(shallow[0][0], deep[0][0])         # 99 1
```

| | Shallow copy | Deep copy |
| --- | --- | --- |
| Go | `slices.Clone`, `maps.Clone` | write it yourself |
| Java | `new ArrayList<>(list)` | write it yourself |
| JavaScript | `[...a]`, `{...o}` | `structuredClone(x)` (not functions) |
| Python | `list.copy()`, `copy.copy` | `copy.deepcopy` |

If the elements are plain numbers or strings, a shallow copy is all you need. In Go, remember that assigning an *array* copies it, while assigning a slice or map does not.

## Quirks and gotchas

- **Go**: nil slices are valid and `append`-able; nil maps panic on write. Iterating a map while mutating it is allowed but unpredictable.
- **Java**: `List.of`/`Map.of` are immutable and reject `null`; `Arrays.asList` is fixed-size but writable-through-to-the-array; modifying a list during for-each throws `ConcurrentModificationException`.
- **JavaScript**: `delete a[1]` leaves a hole instead of shifting; `typeof []` is `"object"` (use `Array.isArray`); `a.length = 0` truncates in place.
- **Python**: `[[0]*3]*3` makes three references to the SAME row; negative indices wrap, slices never raise but plain indices do.

## What is idiomatic

- **Go**: preallocate with `make([]T, 0, n)` when size is known; use `slices` and `maps` packages (1.21+); comma-ok for map lookups.
- **Java**: program to interfaces (`List`, `Map`), use immutable factories, streams for pipelines, `record` as map values.
- **JavaScript**: array methods over loops, `Map`/`Set` for non-trivial keys, spread for immutable updates.
- **Python**: comprehensions, `in`, `enumerate`, `dict.get`, `Counter`/`defaultdict`, tuples for fixed records.

## Checklist

- [ ] I can create, index, append to and iterate a list in each language
- [ ] I understand Go slice length vs capacity and why `append` must be reassigned
- [ ] I can use maps with defaults and check for missing keys in each language
- [ ] I can model a set in each language (including Go's `map[T]struct{}`)
- [ ] I can sort by a custom key/comparator in each language
- [ ] I can write map/filter/reduce in each language's idiomatic style
- [ ] I know the shallow vs deep copy tools of each language
- [ ] I know what can be a map key in each language

## Exercises

In each language:

1. Given a list of integers, produce a list of the squares of the even ones.
2. Given a list of words, build a map from first letter to list of words starting with it.
3. Given two lists, compute their intersection and the elements unique to each, using a set.
4. Sort a list of `{name, age}` records by age descending then name ascending.
5. Write `chunk(list, n)` that splits a list into pieces of size n (the last may be shorter). In Go, make sure modifying one chunk does not alter the original.

Then revisit the chapter 3 exercise (`wordFrequencies`) and finish it with a proper map/dict.
