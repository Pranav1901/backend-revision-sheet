// Core Java + OOP
// Card fields:
//   id, title, p (1 = high priority, 2 = medium), line (one-line summary),
//   pts (key points), code (optional), ask (most asked Q&A), follow (follow-up Q&A), gotcha (optional)
// Wrap code words in `backticks` inside text.

export default {
  id: "java",
  name: "Core Java + OOP",
  cards: [
    {
      id: "j-platform", p: 2,
      title: "JDK, JRE, JVM & platform independence",
      line: "Java code is compiled into bytecode, and any JVM can run that bytecode. That is why the same program runs on Windows, Mac and Linux.",
      pts: [
        "JVM runs the bytecode. It loads classes, manages memory, runs the garbage collector and turns hot code into machine code (JIT).",
        "JRE = JVM + the standard libraries. It is what you need to run a Java program.",
        "JDK = JRE + developer tools like `javac`, `jar`, `jshell`, `jstack`, `jmap`. It is what you need to write Java programs.",
        "The bytecode is the same everywhere. The JVM is different for each operating system."
      ],
      ask: [
        ["What is the difference between JDK, JRE and JVM?", "JVM runs bytecode. JRE is the JVM plus the libraries needed to run programs. JDK is the JRE plus tools like the compiler, needed to build programs. So JDK contains JRE, and JRE contains JVM."],
        ["How does Java achieve platform independence?", "`javac` turns your code into bytecode, not machine code. Each operating system has its own JVM that understands the same bytecode. So you compile once and run on any machine that has a JVM."],
        ["What are the main features of Java?", "Object-oriented, platform independent, automatic memory management (garbage collection), strongly typed, built-in multithreading, a huge standard library, and secure because code runs inside the JVM."]
      ],
      follow: [
        ["Is the JVM platform independent?", "No. The bytecode is platform independent, but every operating system needs its own JVM build."],
        ["Why is `main` declared `public static void`?", "`public` so the JVM can call it from outside the class. `static` so the JVM can call it without creating an object. `void` because it returns nothing; you set an exit code with `System.exit()` if needed."]
      ],
      gotcha: "Your program is only portable if you avoid hardcoded paths like `C:\\temp` — use `Path.of()` instead."
    },
    {
      id: "j-oop", p: 1,
      title: "OOP — the four pillars",
      line: "Encapsulation protects data, Abstraction hides details, Inheritance reuses code, Polymorphism lets one method call behave differently for different objects.",
      pts: [
        "Encapsulation: keep fields `private` and change them only through methods that check the rules (for example, balance can't go below zero).",
        "Abstraction: the caller only knows what a class does (its interface), not how it does it.",
        "Inheritance: a child class gets the fields and methods of a parent. A class can extend one class and implement many interfaces.",
        "Polymorphism: compile-time (method overloading) and runtime (method overriding). At runtime Java picks the method based on the actual object."
      ],
      code: `interface PaymentProcessor { void pay(long amount); }
class UpiProcessor  implements PaymentProcessor { public void pay(long a) { /* UPI */ } }
class CardProcessor implements PaymentProcessor { public void pay(long a) { /* card */ } }

PaymentProcessor p = new UpiProcessor();   // abstraction
p.pay(500);                                // runtime polymorphism → UpiProcessor.pay`,
      ask: [
        ["What are the four principles of OOP?", "Encapsulation (hide data behind methods), Abstraction (show only what is needed), Inheritance (reuse code from a parent class), and Polymorphism (same method call, different behaviour depending on the object)."],
        ["What is the difference between encapsulation and abstraction?", "Encapsulation is about protecting data: private fields, controlled access. Abstraction is about hiding complexity: the caller uses a simple interface and doesn't need to know how it works inside."],
        ["Why doesn't Java support multiple inheritance with classes?", "To avoid the diamond problem. If two parent classes have the same method, Java wouldn't know which one to use. Java allows multiple interfaces instead; if two interfaces have the same default method, the class must override it and choose."],
        ["Is Java 100% object-oriented?", "No. It has primitive types like `int`, `char` and `boolean`, which are not objects. It also has static methods that don't belong to any object."]
      ],
      follow: [
        ["Composition or inheritance — which do you prefer and why?", "Composition (has-a). Inheritance ties the child tightly to the parent's internal code, so a change in the parent can break children. Composition lets you swap parts, test with mocks and combine behaviours. Use inheritance only for a true is-a relationship."],
        ["Are fields polymorphic?", "No. Fields and static methods are chosen by the reference type, not the object type. Only instance methods are polymorphic."]
      ]
    },
    {
      id: "j-solid", p: 1,
      title: "SOLID principles",
      line: "Five rules that keep classes small, easy to change and easy to test.",
      pts: [
        "S — Single Responsibility: a class should have one job and one reason to change.",
        "O — Open/Closed: add new behaviour by adding new classes, not by editing old code.",
        "L — Liskov Substitution: a child class must work wherever its parent works.",
        "I — Interface Segregation: many small interfaces are better than one big one.",
        "D — Dependency Inversion: depend on interfaces, not concrete classes. Spring's dependency injection does this for you."
      ],
      code: `// Open/Closed with Spring: new payment type = new @Component, no edits here
interface PaymentStrategy { String type(); void pay(Order o); }

@Service
class PaymentService {
  private final Map<String, PaymentStrategy> byType;
  PaymentService(List<PaymentStrategy> all) {
    byType = all.stream().collect(Collectors.toMap(PaymentStrategy::type, s -> s));
  }
  void pay(Order o) { byType.get(o.type()).pay(o); }
}`,
      ask: [
        ["What are the SOLID principles?", "Single responsibility, Open/closed, Liskov substitution, Interface segregation, Dependency inversion. Together they keep code loosely coupled and easy to extend."],
        ["Give a real example of the Open/Closed principle.", "A service with a `switch` on payment type breaks it — every new type means editing that switch. Instead, make a `PaymentStrategy` interface with one class per type and pick the right one from a map (like the snippet). A new type is just a new class."]
      ],
      follow: [
        ["Give an example that breaks Liskov substitution.", "`Square extends Rectangle`. If code sets width to 5 and height to 4, it expects area 20, but a Square changes both sides together. So Square can't safely replace Rectangle."],
        ["What is the difference between Dependency Inversion and Dependency Injection?", "Dependency Inversion is the principle: depend on interfaces. Dependency Injection is a technique: someone else (like Spring) creates and passes in your dependencies. DI is one way to follow DIP."]
      ],
      gotcha: "Don't create an interface for every class. If there will only ever be one implementation, the extra interface just adds noise."
    },
    {
      id: "j-absint", p: 1,
      title: "Abstract class vs interface",
      line: "An interface is a contract — a class can sign many. An abstract class is a half-built parent with shared state — a class can extend only one.",
      pts: [
        "Abstract class: can have fields, constructors, and both normal and abstract methods. Single inheritance only.",
        "Interface: only constants (`public static final`), abstract methods, `default` and `static` methods (Java 8), `private` methods (Java 9). A class can implement many.",
        "Use an interface for a capability (`Comparable`, `Runnable`).",
        "Use an abstract class when subclasses share state or a fixed sequence of steps (template method).",
        "Functional interface = exactly one abstract method, so it can be used with lambdas."
      ],
      code: `interface A { default void hi() { System.out.println("A"); } }
interface B { default void hi() { System.out.println("B"); } }

class C implements A, B {
  @Override public void hi() { A.super.hi(); } // must override and choose
}`,
      ask: [
        ["What is the difference between an abstract class and an interface?", "An abstract class can have state (fields), constructors and any access modifiers, but you can extend only one. An interface defines a contract with abstract and default methods and no instance fields, and a class can implement many."],
        ["When would you use an abstract class instead of an interface?", "When subclasses need shared fields, a constructor, protected helper methods, or a fixed algorithm where only some steps change."],
        ["Can an abstract class have a constructor?", "Yes. It runs when a subclass object is created, through `super()`. It's used to set up shared fields. You still can't create an object of the abstract class directly."]
      ],
      follow: [
        ["Why were default methods added in Java 8?", "To add new methods to existing interfaces without breaking every class that implements them. For example, `forEach()` was added to `Iterable` and `stream()` to `Collection`."],
        ["What is a marker interface?", "An interface with no methods, used only to tag a class. Examples: `Serializable`, `Cloneable`. Today annotations are usually used for this instead."]
      ],
      gotcha: "A default method cannot override `equals`, `hashCode` or `toString` — that's a compile error."
    },
    {
      id: "j-overload", p: 1,
      title: "Overloading vs overriding",
      line: "Overloading = same method name, different parameters, chosen at compile time. Overriding = child class replaces a parent's method, chosen at runtime.",
      pts: [
        "Overloading: parameters must differ. Changing only the return type is not allowed.",
        "Overriding rules: same name and parameters; return type same or a subtype; access can't be more restrictive; can't throw new or broader checked exceptions.",
        "`static` methods are hidden, not overridden. `private` and `final` methods can't be overridden.",
        "Always add `@Override` so the compiler catches mistakes."
      ],
      ask: [
        ["What is the difference between overloading and overriding?", "Overloading means several methods with the same name but different parameters in the same class, decided at compile time. Overriding means a child class gives its own version of a parent's method with the same signature, decided at runtime based on the object."],
        ["Can we override a static method?", "No. If a child defines the same static method, it hides the parent's one. Which one runs depends on the reference type, not the actual object."],
        ["Can we override a private method?", "No. Private methods are not visible to the child class, so a method with the same name in the child is a completely new method."]
      ],
      follow: [
        ["`m(Object)` and `m(String)` both exist. Which one runs for `m(null)`?", "`m(String)`, because Java picks the most specific type. If `m(String)` and `m(Integer)` both exist, `m(null)` is ambiguous and won't compile."],
        ["Can we overload the main method?", "Yes, but the JVM only calls `main(String[] args)` to start the program."]
      ],
      gotcha: "With an `int` argument, `m(long)` is chosen over `m(Integer)` — Java prefers widening over boxing."
    },
    {
      id: "j-equals", p: 1,
      title: "equals() and hashCode()",
      line: "If two objects are equal, they must have the same hash code. Always override both together, using the same fields.",
      pts: [
        "Default `equals` checks if both references point to the same object.",
        "Default `hashCode` is based on the object's identity.",
        "Two different objects may have the same hash code (a collision). That's allowed.",
        "Use `Objects.equals` and `Objects.hash`. Records create both methods for you."
      ],
      code: `@Override public boolean equals(Object o) {
  if (this == o) return true;
  if (!(o instanceof Emp e)) return false;
  return id == e.id && Objects.equals(email, e.email);
}
@Override public int hashCode() { return Objects.hash(id, email); }`,
      ask: [
        ["What is the contract between equals() and hashCode()?", "If `a.equals(b)` is true, then `a.hashCode() == b.hashCode()` must be true. The opposite is not required — two unequal objects can share a hash code."],
        ["What happens if you override equals() but not hashCode()?", "Two equal objects get different hash codes and go into different buckets. So `map.get()` with an equal key returns null, and a HashSet can store 'duplicates'."],
        ["What is the difference between `==` and `equals()`?", "`==` checks if two references point to the same object (for primitives it compares values). `equals()` checks if two objects are logically equal, as defined by the class."]
      ],
      follow: [
        ["What if you override hashCode() but not equals()?", "Equal objects go to the same bucket, but `equals()` still compares references, so a new object with the same data is never found."]
      ],
      gotcha: "If you change a field used in `hashCode` after putting the object in a HashMap, you can't find that entry any more."
    },
    {
      id: "j-string", p: 1,
      title: "String — immutability, pool, StringBuilder",
      line: "Strings can't be changed once created, and literals are shared from the String pool. Use StringBuilder to build strings in a loop.",
      pts: [
        "Immutable means safe to share between threads, safe as HashMap keys, and the hash code can be cached.",
        "The String pool is in the heap. Literals like `\"hi\"` are reused. `new String(\"hi\")` always creates a new object.",
        "`intern()` returns the copy from the pool.",
        "`StringBuilder` is fast but not thread-safe. `StringBuffer` is thread-safe (synchronized) but slower."
      ],
      code: `String a = "hi";
String b = "hi";
String c = new String("hi");
a == b;           // true  — same object from the pool
a == c;           // false — c is a separate object
a == c.intern();  // true`,
      ask: [
        ["Why is String immutable in Java?", "Security (file paths, URLs and class names can't be changed after they're checked), the String pool can safely share one object, the hash code can be cached for fast HashMap use, and it's automatically thread-safe."],
        ["What is the difference between String, StringBuilder and StringBuffer?", "String is immutable — every change creates a new object. StringBuilder is mutable and fast, but not thread-safe. StringBuffer is mutable and thread-safe because its methods are synchronized, so it's slower. Use StringBuilder in almost all cases."],
        ["What is the String pool?", "A special area in the heap where Java keeps one copy of each string literal. When you write the same literal again, Java reuses that copy instead of creating a new object."]
      ],
      follow: [
        ["How many objects does `new String(\"hi\")` create?", "Up to two: the literal \"hi\" in the pool (only if it isn't there yet), and a new String object in the heap."],
        ["Why use `char[]` instead of String for passwords?", "You can clear a `char[]` with zeros after use. A String stays in memory until the garbage collector removes it, and could show up in a heap dump."]
      ],
      gotcha: "`s.toUpperCase();` alone does nothing. String methods return a new string, so write `s = s.toUpperCase();`."
    },
    {
      id: "j-immutable", p: 1,
      title: "How to create an immutable class",
      line: "Make the class final, all fields private final, no setters, and copy any mutable objects coming in or going out.",
      pts: [
        "Make the class `final` so nobody can extend it.",
        "Make all fields `private final`. Don't write setters.",
        "Copy mutable inputs (like a List) in the constructor.",
        "Don't return internal mutable objects directly — return a copy or an unmodifiable view.",
        "Records give you most of this for free."
      ],
      code: `public final class Account {
  private final String id;
  private final List<String> tags;

  public Account(String id, List<String> tags) {
    this.id = id;
    this.tags = List.copyOf(tags);   // copy, and can't be changed
  }
  public List<String> getTags() { return tags; }  // safe to return
}`,
      ask: [
        ["How do you create an immutable class in Java?", "Mark the class final, make every field private and final, provide no setters, set everything in the constructor, and make copies of mutable objects both when they come in and when you return them."],
        ["What are the benefits of immutable objects?", "They are thread-safe without locks, safe to use as HashMap keys, easy to cache and share, and easier to understand because they never change."]
      ],
      follow: [
        ["Why should an immutable class be final?", "Otherwise someone can extend it, add changeable fields or override getters, and break the guarantee that it never changes."],
        ["Is a record fully immutable?", "Only on the surface. Its fields are final, but if a field is a List, the list itself can still be changed. Copy it in the constructor with `List.copyOf`."]
      ],
      gotcha: "`List.copyOf` and `List.of` throw NullPointerException if the list contains null."
    },
    {
      id: "j-keywords", p: 2,
      title: "final, finally, finalize, static",
      line: "final = can't change. finally = cleanup block that always runs. finalize = old, deprecated cleanup method. static = belongs to the class, not an object.",
      pts: [
        "final variable: can be assigned only once. final method: can't be overridden. final class: can't be extended.",
        "finally runs after try/catch even if there is a `return`. It does NOT run if you call `System.exit()` or the JVM crashes.",
        "`finalize()` is deprecated for removal. Use try-with-resources instead.",
        "static members belong to the class. A static block runs once when the class loads. Static methods can't use `this`.",
        "Effectively final = a local variable never reassigned. Lambdas can only use such variables."
      ],
      ask: [
        ["What is the difference between final, finally and finalize?", "`final` is a keyword that stops changes: no reassigning a variable, no overriding a method, no extending a class. `finally` is a block after try/catch that always runs, used for cleanup. `finalize()` was a method the GC called before removing an object; it is deprecated and should not be used."],
        ["Will finally run if the try block has a return statement?", "Yes. finally runs just before the method returns. The only cases where it doesn't run are `System.exit()`, a JVM crash, or the thread never finishing."],
        ["What is the static keyword used for?", "To make a field or method belong to the class instead of each object. All objects share static fields. You can call static methods without creating an object."]
      ],
      follow: [
        ["What happens if finally also has a return statement?", "Its return value replaces the one from try, and any exception from try is lost. That's why you should never return from finally."]
      ],
      gotcha: "`final List<String> list = new ArrayList<>(); list.add(\"x\");` works — final stops you reassigning `list`, not changing its contents."
    },
    {
      id: "j-pbv", p: 2,
      title: "Java is always pass-by-value",
      line: "Java always passes a copy. For objects it passes a copy of the reference, so you can change the object but not make the caller's variable point somewhere else.",
      pts: [],
      code: `void change(StringBuilder sb) {
  sb.append("!");           // caller SEES this — same object
  sb = new StringBuilder(); // caller does NOT see this — only the local copy changed
}`,
      ask: [
        ["Is Java pass-by-value or pass-by-reference?", "Always pass-by-value. For objects, the value being copied is the reference. Both the caller and the method point to the same object, so changes to the object are visible, but reassigning the parameter inside the method doesn't affect the caller."]
      ],
      follow: [
        ["Can you write a method that swaps two Integer variables of the caller?", "No. The method only swaps its own copies of the references. You'd have to return the swapped values or use a holder object."]
      ]
    },
    {
      id: "j-exceptions", p: 1,
      title: "Exception handling",
      line: "Errors are serious JVM problems you don't catch. Checked exceptions must be handled or declared. Unchecked (RuntimeException) ones don't have to be.",
      pts: [
        "Error: `OutOfMemoryError`, `StackOverflowError`. Don't catch these.",
        "Checked: `IOException`, `SQLException`. The compiler forces you to handle or declare them.",
        "Unchecked: `NullPointerException`, `IllegalArgumentException`. Usually caused by bugs.",
        "try-with-resources closes resources automatically, in reverse order.",
        "When you wrap an exception, always pass the original as the cause."
      ],
      code: `try (Connection c = ds.getConnection();
     PreparedStatement ps = c.prepareStatement(sql)) {
  return ps.executeQuery();
} catch (SQLException e) {
  throw new DataAccessFailure("Query failed for id " + id, e);  // keep the cause
}`,
      ask: [
        ["What is the difference between checked and unchecked exceptions?", "Checked exceptions are checked at compile time; you must catch them or declare them with `throws` (for example IOException). Unchecked exceptions extend RuntimeException and are not checked by the compiler (for example NullPointerException)."],
        ["What is the difference between throw and throws?", "`throw` actually throws an exception object. `throws` is written in the method signature to say the method might throw certain checked exceptions."],
        ["What is try-with-resources?", "A try block that declares resources (anything that implements AutoCloseable, like a DB connection or file). Java closes them automatically at the end, even if an exception happens."],
        ["How do you create a custom exception?", "Extend `RuntimeException` (unchecked) or `Exception` (checked), and add constructors that take a message and a cause. In Spring apps, business exceptions are usually unchecked."]
      ],
      follow: [
        ["What happens if an exception is thrown inside finally?", "It replaces the original exception, which is lost. try-with-resources avoids this by keeping the second exception as a 'suppressed' exception."],
        ["Why doesn't @Transactional roll back on a checked exception?", "By default Spring only rolls back on RuntimeException and Error. Use `@Transactional(rollbackFor = Exception.class)` to roll back on checked ones too."]
      ],
      gotcha: "An empty `catch (Exception e) {}` hides bugs. At least log it with context."
    },
    {
      id: "j-generics", p: 1,
      title: "Generics and type erasure",
      line: "Generics catch type mistakes at compile time. At runtime the type information is removed (type erasure).",
      pts: [
        "`List<String>` and `List<Integer>` are the same class at runtime.",
        "Because of erasure you can't do `new T()`, create `T[]`, or check `instanceof List<String>`.",
        "Generics only work with objects, so use `Integer` not `int`.",
        "Bounded types: `<T extends Number>` means T must be a Number or subclass.",
        "PECS: use `? extends T` when you only read, `? super T` when you only write."
      ],
      code: `// src gives us items (read), dst takes items (write)
static <T> void copy(List<? super T> dst, List<? extends T> src) {
  for (T item : src) dst.add(item);
}`,
      ask: [
        ["What are generics and why use them?", "Generics let you write classes and methods that work with any type while keeping type safety. The compiler catches wrong types early, and you don't need to cast."],
        ["What is type erasure?", "The compiler checks generic types and then removes them from the bytecode, replacing them with Object (or the bound) and adding casts. This kept Java compatible with code written before generics existed."]
      ],
      follow: [
        ["What is the difference between `List<Object>` and `List<?>`?", "You can add anything to a `List<Object>`, but you can only pass an actual `List<Object>` to it. `List<?>` accepts a list of any type, but you can't add to it (except null)."],
        ["Explain PECS.", "Producer Extends, Consumer Super. If a collection gives you items, use `? extends T`. If it receives items, use `? super T`. Example: `Collections.copy(List<? super T> dest, List<? extends T> src)`."]
      ],
      gotcha: "`List<String>` is NOT a `List<Object>`. Generics don't follow inheritance."
    },
    {
      id: "j-lambda", p: 1,
      title: "Lambdas & functional interfaces",
      line: "A lambda is a short way to write the one method of a functional interface.",
      pts: [
        "Functional interface = exactly one abstract method.",
        "Common ones: `Function<T,R>` (input → output), `Predicate<T>` (returns boolean), `Consumer<T>` (takes input, returns nothing), `Supplier<T>` (no input, returns value).",
        "Method references: `Integer::parseInt`, `String::length`, `this::process`, `ArrayList::new`.",
        "Local variables used inside a lambda must be effectively final."
      ],
      ask: [
        ["What is a functional interface?", "An interface with exactly one abstract method, like `Runnable`, `Comparator` or `Function`. You can use a lambda wherever one is expected. `@FunctionalInterface` makes the compiler check this."],
        ["What is the difference between a lambda and an anonymous class?", "An anonymous class creates a new class with its own `this`, and can implement interfaces with many methods. A lambda only works for functional interfaces, its `this` refers to the surrounding class, and it is lighter at runtime."],
        ["What are Function, Predicate, Consumer and Supplier?", "Function takes an input and returns a result. Predicate takes an input and returns true or false. Consumer takes an input and returns nothing. Supplier takes nothing and returns a value."]
      ],
      follow: [
        ["Why must variables used in a lambda be effectively final?", "The lambda captures the variable's value. If the variable could change, the lambda might see an old value, which is confusing and unsafe when it runs on another thread."]
      ],
      gotcha: "Lambdas for `Function`, `Consumer` etc. can't throw checked exceptions — you have to catch them inside or wrap them."
    },
    {
      id: "j-streams", p: 1,
      title: "Streams API",
      line: "A stream has a source, some lazy middle steps, and one final step that actually runs everything. You can use a stream only once.",
      pts: [
        "Intermediate (lazy): `filter`, `map`, `flatMap`, `distinct`, `sorted`, `limit`, `skip`.",
        "Terminal (runs the pipeline): `collect`, `forEach`, `reduce`, `count`, `findFirst`, `anyMatch`.",
        "Collectors: `groupingBy`, `partitioningBy`, `toMap`, `joining`, `counting`.",
        "`toMap` throws an exception on duplicate keys unless you give a merge function.",
        "Parallel streams share one common thread pool — avoid them for DB or HTTP calls."
      ],
      code: `// count employees per department with salary > 50k
Map<String, Long> countByDept = emps.stream()
    .filter(e -> e.salary() > 50_000)
    .collect(Collectors.groupingBy(Emp::dept, Collectors.counting()));

// second highest salary
Optional<Integer> second = emps.stream().map(Emp::salary)
    .distinct().sorted(Comparator.reverseOrder())
    .skip(1).findFirst();

// first non-repeated character
Character c = s.chars().mapToObj(ch -> (char) ch)
    .collect(Collectors.groupingBy(Function.identity(), LinkedHashMap::new, Collectors.counting()))
    .entrySet().stream().filter(e -> e.getValue() == 1)
    .map(Map.Entry::getKey).findFirst().orElse(null);`,
      ask: [
        ["What is the difference between map and flatMap?", "`map` changes each element into one new element. `flatMap` changes each element into a stream and then joins all those streams into one. Use flatMap to flatten a list of lists."],
        ["What is the difference between intermediate and terminal operations?", "Intermediate operations (filter, map) return a new stream and do nothing until a terminal operation is called. Terminal operations (collect, count, forEach) run the whole pipeline and produce a result."],
        ["Find the second highest salary using streams.", "Map to salaries, remove duplicates, sort in reverse order, skip 1, take the first (see the snippet)."],
        ["Group employees by department using streams.", "`emps.stream().collect(Collectors.groupingBy(Emp::dept))` gives a `Map<String, List<Emp>>`. Add `Collectors.counting()` as a second argument to get counts instead."]
      ],
      follow: [
        ["What does 'streams are lazy' mean?", "Nothing happens until the terminal operation runs. Then each element goes through all the steps one by one, so operations like `findFirst` can stop early."],
        ["What is the difference between findFirst and findAny?", "Same for normal streams. In parallel streams, findAny returns whichever match any thread finds first, so it's faster but not predictable."]
      ],
      gotcha: "Don't add to an outside list inside `forEach` or `map`. Use `collect` — the first way breaks with parallel streams."
    },
    {
      id: "j-optional", p: 2,
      title: "Optional",
      line: "Optional is a box that may or may not have a value. Use it as a return type so callers are forced to handle the 'no value' case.",
      pts: [
        "Create: `Optional.of(x)` (x can't be null), `Optional.ofNullable(x)`, `Optional.empty()`.",
        "Use: `map`, `filter`, `ifPresent`, `orElse`, `orElseGet`, `orElseThrow`.",
        "Don't use Optional for fields, method parameters or collections."
      ],
      code: `String city = userRepo.findById(id)
    .map(User::address)
    .map(Address::city)
    .orElse("Unknown");`,
      ask: [
        ["What is Optional and why was it introduced?", "A container that may hold a value or be empty. It was added in Java 8 to reduce NullPointerExceptions by making 'no result' explicit in the return type."],
        ["What is the difference between orElse and orElseGet?", "`orElse(x)` always evaluates x, even when a value exists. `orElseGet(supplier)` only runs the supplier when the Optional is empty. Use orElseGet when the default is expensive, like a DB call."]
      ],
      follow: [
        ["Why shouldn't you use Optional as a field?", "It isn't Serializable, adds an extra object for every field, and was designed only for return types."]
      ],
      gotcha: "`Optional.of(null)` throws NullPointerException — use `ofNullable` when the value might be null."
    },
    {
      id: "j-modern", p: 1,
      title: "Java 8 and modern Java (11, 17, 21, 25)",
      line: "Know the Java 8 features well, plus a few highlights from each LTS version after it.",
      pts: [
        "Java 8: lambdas, Streams, Optional, default methods, new Date/Time API (`LocalDate`), CompletableFuture.",
        "Java 11 (LTS): `var` in lambdas, `HttpClient`, new String methods (`isBlank`, `strip`, `lines`, `repeat`).",
        "Java 17 (LTS): records, sealed classes, text blocks, switch expressions, pattern matching for `instanceof`.",
        "Java 21 (LTS): virtual threads, pattern matching for `switch`, record patterns, sequenced collections (`getFirst`, `getLast`).",
        "Java 25 (LTS): scoped values, flexible constructor bodies, simpler `main` for small programs."
      ],
      code: `sealed interface Shape permits Circle, Square {}
record Circle(double r) implements Shape {}
record Square(double side) implements Shape {}

double area(Shape s) {
  return switch (s) {
    case Circle c  -> Math.PI * c.r() * c.r();
    case Square sq -> sq.side() * sq.side();
  };  // no default needed — the compiler knows every type
}`,
      ask: [
        ["What are the main features of Java 8?", "Lambda expressions, functional interfaces, Stream API, Optional, default and static methods in interfaces, method references, the new Date/Time API, and CompletableFuture."],
        ["What is a record?", "A short way to create an immutable data class. Java generates the constructor, getters, equals, hashCode and toString. Fields are final and a record can't extend another class."],
        ["Which Java version do you use and what features from it?", "Answer with your project's version. If it's 17 or 21, mention records for DTOs, switch expressions, text blocks, and virtual threads if you're on 21."]
      ],
      follow: [
        ["What are sealed classes and why use them?", "A sealed class or interface lists exactly which classes can extend it. This models a fixed set of types (like payment statuses) and lets `switch` check you handled every case without a default."],
        ["What are the limits of `var`?", "Only for local variables with a value. Not for fields, parameters or return types, and not with `null`. The type is still fixed at compile time."]
      ]
    },
    {
      id: "j-serial", p: 2,
      title: "Serialization",
      line: "Serialization turns an object into bytes. `transient` fields are skipped, and `serialVersionUID` checks that the class version matches.",
      pts: [
        "A class must implement `Serializable` (a marker interface).",
        "`transient` fields are not saved; they get default values when read back. Static fields are never saved.",
        "If you don't set `serialVersionUID`, Java calculates one from the class, so any change breaks reading old data.",
        "Reading untrusted serialized data is a security risk. Services use JSON, Avro or Protobuf instead."
      ],
      ask: [
        ["What is serialization and deserialization?", "Serialization converts an object into a byte stream so it can be saved or sent over the network. Deserialization rebuilds the object from those bytes."],
        ["What is the transient keyword?", "It marks a field that should not be serialized, like a password or a cache. After deserialization it has its default value (null, 0, false)."],
        ["What is serialVersionUID?", "A version number for a Serializable class. When reading data back, Java checks that the number matches. Declare it yourself so small compatible changes don't break old data."]
      ],
      follow: [
        ["How can serialization break a Singleton?", "Deserializing creates a new object, so you'd have two instances. Fix it by adding `readResolve()` that returns the existing instance, or use an enum singleton."]
      ]
    },
    {
      id: "j-copy", p: 2,
      title: "Shallow copy vs deep copy",
      line: "A shallow copy shares the inner objects with the original. A deep copy makes copies of the inner objects too.",
      pts: [
        "`clone()` needs the class to implement `Cloneable` and makes a shallow copy by default.",
        "Most developers avoid `clone()` and use a copy constructor instead.",
        "If the inner objects are immutable, a shallow copy is enough."
      ],
      ask: [
        ["What is the difference between a shallow copy and a deep copy?", "A shallow copy copies the fields, so both objects point to the same inner objects — changing one changes the other. A deep copy also copies the inner objects, so the two are fully independent."]
      ],
      follow: [
        ["How would you deep-copy an Order that has a List<Item>?", "Write a copy constructor that creates a new list with copies of each Item: `new Order(o.id(), o.items().stream().map(Item::new).toList())`."]
      ]
    },
    {
      id: "j-compare", p: 1,
      title: "Comparable vs Comparator",
      line: "Comparable defines the one natural order inside the class. Comparator defines any extra orders outside the class.",
      pts: [
        "`Comparable` → `compareTo(other)`, written inside the class. Example: String sorts alphabetically.",
        "`Comparator` → `compare(a, b)`, a separate object. You can have many.",
        "Return negative if a comes first, 0 if equal, positive if b comes first.",
        "Build comparators with `Comparator.comparing(...).thenComparing(...).reversed()`."
      ],
      code: `emps.sort(Comparator.comparing(Emp::dept)
    .thenComparing(Emp::salary, Comparator.reverseOrder())
    .thenComparing(Emp::name));`,
      ask: [
        ["What is the difference between Comparable and Comparator?", "Comparable is implemented by the class itself and gives one natural ordering through `compareTo`. Comparator is a separate object with `compare(a, b)`, so you can create many different orderings without changing the class."],
        ["Sort employees by department, then by salary descending.", "`Comparator.comparing(Emp::dept).thenComparing(Emp::salary, Comparator.reverseOrder())` — see the snippet."]
      ],
      follow: [
        ["A TreeSet uses a comparator that compares only names. You add two different employees with the same name. What happens?", "The second one is not added. TreeSet treats `compare() == 0` as a duplicate; it doesn't use `equals()`."],
        ["Why not write `return a - b;` in compare?", "With very large or very negative numbers it can overflow and give the wrong sign. Use `Integer.compare(a, b)`."]
      ]
    },
    {
      id: "j-wrapper", p: 2,
      title: "Wrapper classes, autoboxing, Integer cache",
      line: "Java converts between int and Integer automatically. Integers from −128 to 127 are cached, so `==` on Integer gives confusing results.",
      pts: [
        "Autoboxing: `int` → `Integer`. Unboxing: `Integer` → `int`.",
        "`Integer.valueOf` reuses cached objects for −128 to 127.",
        "Unboxing a null Integer throws NullPointerException."
      ],
      code: `Integer a = 127, b = 127;
a == b;        // true  (same cached object)
Integer c = 128, d = 128;
c == d;        // false (two different objects)
c.equals(d);   // true

Map<String, Integer> m = new HashMap<>();
int x = m.get("missing");   // NullPointerException when unboxing null`,
      ask: [
        ["What is autoboxing and unboxing?", "Autoboxing is Java automatically converting a primitive to its wrapper (int to Integer). Unboxing is the reverse. It happens when you put primitives in collections or mix them in expressions."],
        ["Why does `==` return true for 127 but false for 128?", "Java caches Integer objects from −128 to 127, so both variables point to the same object. For 128, two separate objects are created. Always compare wrappers with `equals()`."]
      ],
      follow: []
    }
  ]
};
