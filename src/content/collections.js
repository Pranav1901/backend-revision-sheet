// Collections — see java.js for the card format.

export default {
  id: "collections",
  name: "Collections",
  cards: [
    {
      id: "c-hierarchy", p: 2,
      title: "Collections framework overview",
      line: "List, Set and Queue extend Collection. Map is separate. Choose based on: do you need order, sorting, duplicates, or thread safety?",
      pts: [
        "List (ordered, duplicates allowed): ArrayList, LinkedList, CopyOnWriteArrayList.",
        "Set (no duplicates): HashSet, LinkedHashSet (keeps insertion order), TreeSet (sorted).",
        "Queue/Deque: ArrayDeque, PriorityQueue, BlockingQueue.",
        "Map (key → value): HashMap, LinkedHashMap, TreeMap, ConcurrentHashMap.",
        "`Collection` is an interface. `Collections` is a helper class with static methods like `sort` and `unmodifiableList`."
      ],
      ask: [
        ["What is the difference between List, Set and Map?", "List keeps elements in order and allows duplicates. Set does not allow duplicates. Map stores key-value pairs with unique keys."],
        ["What is the difference between Collection and Collections?", "`Collection` is the root interface for List, Set and Queue. `Collections` is a utility class with static helper methods like `sort()`, `reverse()` and `synchronizedList()`."],
        ["Which collection would you use when…?", "Unique items in insertion order → LinkedHashSet. Sorted data or range lookups → TreeMap/TreeSet. Stack or queue → ArrayDeque. Process by priority → PriorityQueue. Shared map between threads → ConcurrentHashMap."]
      ],
      follow: [
        ["Why doesn't Map extend Collection?", "A Map works with key-value pairs (`put(k, v)`, `get(k)`), which doesn't match Collection's single-element methods like `add(e)`."]
      ],
      gotcha: "`Vector`, `Stack` and `Hashtable` are old synchronized classes. Know their modern replacements: ArrayList, ArrayDeque, ConcurrentHashMap."
    },
    {
      id: "c-list", p: 1,
      title: "ArrayList vs LinkedList vs Vector",
      line: "ArrayList is a resizable array — fast to read by index. LinkedList is a chain of nodes — fast to add at the ends. Vector is an old, synchronized ArrayList.",
      pts: [
        "ArrayList: `get(i)` is O(1). Adding at the end is fast. Inserting or removing in the middle is O(n) because elements shift. Grows by 50% when full.",
        "LinkedList: `get(i)` is O(n) because it walks the chain. Adding or removing at the start/end is O(1). Uses more memory per element.",
        "Vector: like ArrayList but every method is synchronized (slower). Grows by 100%. Legacy class.",
        "In practice ArrayList is the right choice almost always. For a queue, use ArrayDeque."
      ],
      code: `for (String s : list) if (s.isBlank()) list.remove(s);  // ConcurrentModificationException
list.removeIf(String::isBlank);                           // correct way`,
      ask: [
        ["What is the difference between ArrayList and LinkedList?", "ArrayList uses a dynamic array, so reading by index is fast (O(1)) but inserting in the middle is slow (O(n)). LinkedList uses a doubly linked list, so adding/removing at the ends is fast (O(1)) but reading by index is slow (O(n)). ArrayList also uses less memory."],
        ["What is the difference between ArrayList and Vector?", "Vector is synchronized, so it's thread-safe but slower. ArrayList is not synchronized and faster. Vector doubles its size when full; ArrayList grows by 50%. Vector is a legacy class — use ArrayList, or CopyOnWriteArrayList if you need thread safety."],
        ["How do you remove elements from a list while looping over it?", "Use `iterator.remove()` or `list.removeIf(condition)`. Calling `list.remove()` inside a for-each loop throws ConcurrentModificationException."]
      ],
      follow: [
        ["When would you actually choose LinkedList?", "Rarely — maybe when you do many insertions in the middle using a ListIterator. Even for queues, ArrayDeque is faster."],
        ["What is the difference between Arrays.asList and List.of?", "`Arrays.asList` has a fixed size but you can change elements with `set()`, and it allows null. `List.of` is completely unchangeable and doesn't allow null."]
      ],
      gotcha: "On a `List<Integer>`, `list.remove(1)` removes the element at index 1. To remove the value 1, use `list.remove(Integer.valueOf(1))`."
    },
    {
      id: "c-hashmap", p: 1,
      title: "How HashMap works internally",
      line: "HashMap is an array of buckets. The key's hash decides the bucket. Keys in the same bucket are stored as a linked list, which turns into a tree if it gets too long.",
      pts: [
        "put(key, value): calculate `hashCode()`, spread it, then find the bucket with `(n - 1) & hash`.",
        "If the bucket is empty, store the entry. If not, walk the bucket: if a key is `equals()` to ours, replace its value; otherwise add a new node.",
        "Default capacity 16, load factor 0.75. When the map is 75% full, the array doubles and entries are redistributed (rehashing).",
        "Java 8+: if one bucket has more than 8 entries (and the table has at least 64 buckets), it becomes a red-black tree.",
        "Allows one null key (in bucket 0) and many null values. Not thread-safe. No guaranteed order."
      ],
      code: `class Emp { int id; /* equals() overridden, hashCode() NOT */ }

Map<Emp, String> m = new HashMap<>();
m.put(new Emp(1), "Pranav");
m.get(new Emp(1));   // null — different hash, so a different bucket`,
      ask: [
        ["How does HashMap work internally?", "It keeps an array of buckets. On put, it calculates the key's hash and picks a bucket. If the bucket already has entries, it compares keys with equals(): same key → replace the value, otherwise add a new node to the bucket. On get, it finds the bucket the same way and uses equals() to find the right entry."],
        ["What happens when two keys have the same hashCode?", "That's a collision. Both entries go into the same bucket, stored as a linked list (or a tree if there are many). When you call get(), Java uses equals() to pick the right one."],
        ["What is load factor and rehashing?", "Load factor (default 0.75) decides when the map grows. When the number of entries goes above capacity × 0.75, the bucket array doubles in size and all entries are placed into new buckets. This is called rehashing."],
        ["What changed in HashMap in Java 8?", "Buckets with many collisions now turn into a red-black tree, so the worst-case lookup is O(log n) instead of O(n)."],
        ["What is the difference between HashMap and Hashtable?", "Hashtable is synchronized (thread-safe but slow), doesn't allow null keys or values, and is a legacy class. HashMap is not synchronized, allows one null key and many null values, and is faster. For thread safety use ConcurrentHashMap, not Hashtable."]
      ],
      follow: [
        ["Why is the capacity always a power of 2?", "So the bucket index can be found with a quick bitwise AND instead of the slower `%` operator, and so during resizing each entry either stays in place or moves by exactly the old capacity."],
        ["Why isn't HashMap thread-safe?", "Two threads putting at the same time can overwrite each other's entries, so data is lost. In Java 7, resizing at the same time could even create a loop and hang the application."],
        ["You know you'll store 1000 entries. How do you create the HashMap?", "Give it a starting size so it never needs to resize: `new HashMap<>(1334)` (1000 / 0.75), or `HashMap.newHashMap(1000)` in Java 19+."]
      ],
      gotcha: "Never change a key object after putting it in a HashMap. Its hash changes and you can't find the entry again. Use immutable keys like String."
    },
    {
      id: "c-mapcmp", p: 1,
      title: "HashMap vs ConcurrentHashMap vs synchronizedMap",
      line: "Hashtable and synchronizedMap lock the whole map for every call. ConcurrentHashMap locks only one bucket at a time and reads without locking, so it is much faster.",
      pts: [
        "Hashtable: old class, one lock for the whole map, no nulls.",
        "`Collections.synchronizedMap(map)`: wraps a map with one lock. You must lock manually when looping over it.",
        "ConcurrentHashMap: locks per bucket, reads without locks, no nulls, never throws ConcurrentModificationException.",
        "ConcurrentHashMap has atomic methods: `putIfAbsent`, `computeIfAbsent`, `merge`."
      ],
      ask: [
        ["What is the difference between HashMap and ConcurrentHashMap?", "HashMap is not thread-safe and allows nulls. ConcurrentHashMap is thread-safe: it locks only the bucket being written, lets reads happen without locks, doesn't allow null keys or values, and its iterators don't throw ConcurrentModificationException."],
        ["ConcurrentHashMap vs Collections.synchronizedMap — which is better and why?", "ConcurrentHashMap. synchronizedMap uses one lock for the whole map, so only one thread can work at a time. ConcurrentHashMap lets many threads read and write different buckets at the same time."]
      ],
      follow: [
        ["Why doesn't ConcurrentHashMap allow null keys or values?", "If `get()` returns null, you can't tell whether the key is missing or its value is null. In a normal HashMap you'd check with `containsKey()`. In a concurrent map that doesn't work, because another thread can change the map between your two calls."],
        ["Is `if (!map.containsKey(k)) map.put(k, v);` safe on a synchronizedMap?", "No. Each call is locked on its own, so another thread can add the key in between. Use `putIfAbsent` or `computeIfAbsent`, which do both steps as one."]
      ],
      gotcha: "`ConcurrentHashMap.size()` is only approximate while other threads are changing the map."
    },
    {
      id: "c-chm", p: 1,
      title: "How ConcurrentHashMap works internally",
      line: "Java 8+: it uses CAS to insert into an empty bucket, locks only that bucket's first node otherwise, and reads without any lock.",
      pts: [
        "Java 7: the map was split into 16 Segments, each with its own lock — so at most 16 threads could write at once.",
        "Java 8+: no segments. Empty bucket → insert with CAS (no lock). Bucket has entries → `synchronized` on that bucket only.",
        "`get()` never locks; it relies on volatile reads to see the latest values.",
        "When resizing, other writing threads help move the buckets.",
        "Long buckets turn into trees, like HashMap."
      ],
      code: `ConcurrentHashMap<String, Long> counts = new ConcurrentHashMap<>();
words.parallelStream().forEach(w -> counts.merge(w, 1L, Long::sum));  // safe per key`,
      ask: [
        ["How does ConcurrentHashMap achieve thread safety?", "Instead of one lock for the whole map, it locks only the bucket being written (or uses CAS if the bucket is empty). Threads writing to different buckets don't block each other, and reads don't lock at all."],
        ["What is the difference between the Java 7 and Java 8 ConcurrentHashMap?", "Java 7 used Segment locks (16 by default), so only 16 writers could work at once. Java 8 locks individual buckets and uses CAS, which allows far more parallel writes. Java 8 also turns long buckets into trees."]
      ],
      follow: [
        ["Is `map.put(k, map.get(k) + 1)` thread-safe on a ConcurrentHashMap?", "No. get and put are each safe, but together they aren't — two threads can read the same value and one update gets lost. Use `map.merge(k, 1, Integer::sum)`."]
      ],
      gotcha: "The function inside `computeIfAbsent` runs while the bucket is locked. Keep it short and never change the same map inside it."
    },
    {
      id: "c-lhm", p: 1,
      title: "LinkedHashMap & LRU cache",
      line: "LinkedHashMap is a HashMap that remembers order. With access order turned on, it becomes an LRU cache in a few lines.",
      pts: [
        "By default it keeps insertion order.",
        "With `accessOrder = true`, every `get` moves that entry to the end.",
        "Override `removeEldestEntry` to remove the oldest entry automatically when the map is full."
      ],
      code: `class LRUCache<K, V> extends LinkedHashMap<K, V> {
  private final int capacity;
  LRUCache(int capacity) {
    super(16, 0.75f, true);          // true = order by access
    this.capacity = capacity;
  }
  @Override protected boolean removeEldestEntry(Map.Entry<K, V> eldest) {
    return size() > capacity;
  }
}`,
      ask: [
        ["What is the difference between HashMap and LinkedHashMap?", "HashMap gives no order guarantee. LinkedHashMap keeps a linked list through its entries, so it remembers insertion order (or access order if you ask for it). It uses a little more memory."],
        ["How would you implement an LRU cache?", "Easiest: extend LinkedHashMap with access order on and override `removeEldestEntry` (see snippet). Without it: use a HashMap of key → node plus a doubly linked list. On get, move the node to the front. On put, add at the front and remove from the back if full. Both are O(1)."]
      ],
      follow: [
        ["How would you make the LRU cache thread-safe?", "Wrap it with `Collections.synchronizedMap` (even get needs the lock because it changes the order), or use a library like Caffeine in production."]
      ]
    },
    {
      id: "c-tree", p: 2,
      title: "TreeMap / TreeSet",
      line: "TreeMap keeps keys sorted using a red-black tree. Every operation is O(log n), and you get handy methods like floor and ceiling.",
      pts: [
        "Sorted by natural order or by a Comparator you pass in.",
        "Useful methods: `floorKey`, `ceilingKey`, `headMap`, `tailMap`, `subMap`, `firstEntry`, `lastEntry`.",
        "No null keys when using natural order.",
        "TreeSet uses a TreeMap inside."
      ],
      code: `TreeMap<LocalDate, BigDecimal> rates = new TreeMap<>();
rates.put(LocalDate.of(2026, 1, 1), new BigDecimal("6.5"));
rates.put(LocalDate.of(2026, 7, 1), new BigDecimal("6.8"));
rates.floorEntry(LocalDate.of(2026, 9, 15)).getValue();  // 6.8 — the rate on that date`,
      ask: [
        ["What is the difference between HashMap and TreeMap?", "HashMap is O(1) on average with no order. TreeMap is O(log n) but keeps keys sorted and supports range queries like 'the closest key below X'. HashMap allows a null key; TreeMap doesn't (with natural ordering)."],
        ["What is the difference between HashSet and TreeSet?", "HashSet is unordered and O(1). TreeSet keeps elements sorted and is O(log n)."]
      ],
      follow: [
        ["Give a real use case for TreeMap.", "Finding the interest rate or price that applied on a given date with `floorEntry`, tiered pricing, or keeping a sorted leaderboard."]
      ]
    },
    {
      id: "c-hashset", p: 2,
      title: "How HashSet works internally",
      line: "HashSet uses a HashMap inside. Each element is stored as a key, with the same dummy object as the value.",
      pts: [
        "`add(e)` calls `map.put(e, PRESENT)` and returns false if the element already existed.",
        "So it follows HashMap's rules: relies on hashCode and equals, allows one null, O(1).",
        "LinkedHashSet uses LinkedHashMap; TreeSet uses TreeMap."
      ],
      ask: [
        ["How does HashSet make sure there are no duplicates?", "It stores each element as a key in an internal HashMap. Keys in a HashMap are unique (checked with hashCode and equals), so adding the same element again just returns false."]
      ],
      follow: []
    },
    {
      id: "c-iter", p: 1,
      title: "Fail-fast vs fail-safe iterators",
      line: "Fail-fast iterators throw ConcurrentModificationException if the collection changes while you loop. Fail-safe ones work on a copy or allow changes.",
      pts: [
        "Fail-fast (ArrayList, HashMap): the collection keeps a change counter (`modCount`). The iterator checks it on every `next()`.",
        "Fail-safe (CopyOnWriteArrayList, ConcurrentHashMap): CopyOnWriteArrayList loops over a snapshot; ConcurrentHashMap allows changes during the loop.",
        "`iterator.remove()` is always safe."
      ],
      ask: [
        ["What is the difference between fail-fast and fail-safe iterators?", "Fail-fast iterators throw ConcurrentModificationException if the collection is changed during the loop (ArrayList, HashMap). Fail-safe iterators don't throw: they either loop over a copy (CopyOnWriteArrayList) or tolerate changes (ConcurrentHashMap)."],
        ["What is ConcurrentModificationException and how do you avoid it?", "It's thrown when a collection is changed while a fail-fast iterator is looping over it — even in a single thread. Avoid it with `iterator.remove()`, `removeIf()`, or a concurrent collection."]
      ],
      follow: [
        ["When would you use CopyOnWriteArrayList?", "For lists that are read very often but changed rarely, like a list of listeners. Every write copies the whole array, so it's slow for frequent writes."]
      ],
      gotcha: "Removing the second-last element in a for-each loop may NOT throw — the loop just quietly skips the last element."
    },
    {
      id: "c-queues", p: 2,
      title: "PriorityQueue & ArrayDeque",
      line: "PriorityQueue always gives you the smallest element first (min-heap). ArrayDeque is the best choice for a stack or a normal queue.",
      pts: [
        "PriorityQueue: add/remove O(log n), peek O(1). For a max-heap use `Comparator.reverseOrder()`.",
        "Printing or looping over a PriorityQueue does NOT show sorted order. Only `poll()` gives elements in order.",
        "ArrayDeque: `push/pop` for a stack, `offer/poll` for a queue. Faster than Stack and LinkedList. No nulls."
      ],
      code: `// K largest numbers: keep a min-heap of size K → O(n log k)
PriorityQueue<Integer> pq = new PriorityQueue<>();
for (int x : nums) {
  pq.offer(x);
  if (pq.size() > k) pq.poll();   // drop the smallest
}`,
      ask: [
        ["What is a PriorityQueue?", "A queue where the element with the highest priority (by default the smallest) comes out first. It's built on a binary heap."],
        ["How do you find the top K largest elements?", "Keep a min-heap of size K. Add each number; if the size goes above K, remove the smallest. At the end the heap has the K largest. Time O(n log k)."]
      ],
      follow: [
        ["Why use ArrayDeque instead of the Stack class?", "Stack extends Vector, so every method is synchronized (slow), and it lets you access elements by index, which a stack shouldn't allow."]
      ]
    },
    {
      id: "c-immut", p: 2,
      title: "Immutable vs unmodifiable collections",
      line: "`List.of` can never be changed by anyone. `Collections.unmodifiableList` is a read-only view — the original list can still change underneath.",
      pts: [
        "`List.of / Set.of / Map.of` (Java 9): fully immutable, no nulls, no duplicates in Set/Map.",
        "`Collections.unmodifiableList(list)`: you can't change it, but changes to the original list show through.",
        "`List.copyOf(list)`: an immutable copy."
      ],
      ask: [
        ["What is the difference between an unmodifiable and an immutable collection?", "Unmodifiable means you can't change it through that reference, but someone holding the original list can. Immutable means nobody can change it at all."]
      ],
      follow: [],
      gotcha: "`List.of(1, 2).contains(null)` throws NullPointerException."
    }
  ]
};
