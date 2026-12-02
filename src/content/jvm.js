// JVM, memory & garbage collection — see java.js for the card format.

export default {
  id: "jvm",
  name: "JVM",
  cards: [
    {
      id: "v-arch", p: 1,
      title: "JVM architecture",
      line: "The class loader loads classes, the runtime data areas hold them in memory, and the execution engine (interpreter, JIT, GC) runs them.",
      pts: [
        "Class loader subsystem: loads, links and initialises classes.",
        "Runtime data areas shared by all threads: Heap (objects) and Metaspace (class information).",
        "Runtime data areas per thread: Stack (method calls and local variables), PC register, native method stack.",
        "Execution engine: interpreter, JIT compiler, garbage collector."
      ],
      ask: [
        ["Explain the JVM architecture.", "Three parts. The class loader subsystem loads .class files and prepares them. The runtime data areas store everything: heap, Metaspace, and per-thread stacks and PC registers. The execution engine runs the bytecode using an interpreter and a JIT compiler, and cleans memory with the garbage collector."],
        ["What are the runtime data areas in the JVM?", "Heap (all objects, shared), Metaspace / method area (class metadata, shared), JVM stack (one per thread, holds method frames), PC register (one per thread, current instruction), and native method stack (for native code)."]
      ],
      follow: [
        ["What happens when you run `java MyApp`?", "The JVM starts, loads core classes, then loads MyApp, links it and runs its static blocks. It calls `main` on the main thread. Bytecode is interpreted at first, frequently used code is compiled by the JIT, and the GC cleans up unused objects."]
      ]
    },
    {
      id: "v-mem", p: 1,
      title: "Heap vs stack memory",
      line: "The stack holds method calls and local variables for one thread. The heap holds all objects and is shared. Metaspace holds class information.",
      pts: [
        "Stack: one per thread. Stores local variables and references. Cleared automatically when a method returns. Too much recursion → StackOverflowError.",
        "Heap: shared by all threads. Stores all objects. Cleaned by the garbage collector. Set size with `-Xms` and `-Xmx`.",
        "Heap is split into Young generation (Eden + 2 Survivor spaces) and Old generation.",
        "Metaspace (Java 8+) replaced PermGen. It stores class metadata in native memory and grows as needed.",
        "The String pool and static variables live in the heap."
      ],
      code: `void m() {
  int x = 10;                // x is on the stack
  User u = new User("a");    // reference u on the stack, User object on the heap
}                            // stack frame removed; User is garbage if nothing else points to it`,
      ask: [
        ["What is the difference between heap and stack memory?", "Stack: one per thread, stores method calls, local variables and references, very fast, freed automatically when a method ends. Heap: shared by all threads, stores all objects, larger, and cleaned up by the garbage collector."],
        ["What is the difference between StackOverflowError and OutOfMemoryError?", "StackOverflowError happens when a thread's stack is full, usually because of very deep or infinite recursion. OutOfMemoryError happens when the heap (or Metaspace) has no room for new objects."],
        ["Why was PermGen replaced by Metaspace?", "PermGen had a fixed size and often ran out ('OutOfMemoryError: PermGen space') in apps with many classes. Metaspace uses native memory and grows automatically."]
      ],
      follow: [
        ["Where are static variables stored?", "In the heap (since Java 8), together with the Class object. The class's metadata is in Metaspace."]
      ],
      gotcha: "In Docker/Kubernetes, use `-XX:MaxRAMPercentage=75` instead of a fixed `-Xmx`, so the heap scales with the container's memory."
    },
    {
      id: "v-cl", p: 2,
      title: "Class loaders",
      line: "Class loaders always ask their parent first (Bootstrap → Platform → Application). A class goes through Loading → Linking → Initialisation.",
      pts: [
        "Bootstrap loader: core Java classes (`java.lang`, etc.).",
        "Platform loader (was 'Extension' before Java 9): platform modules.",
        "Application loader: your classes from the classpath.",
        "Parent delegation: a loader asks its parent first. This stops anyone replacing core classes like `java.lang.String`.",
        "Linking = verify the bytecode, prepare static fields with default values, resolve references. Initialisation = run static blocks."
      ],
      ask: [
        ["What is a class loader and what types are there?", "A class loader loads .class files into the JVM. There are three built-in ones: Bootstrap (core Java classes), Platform (platform modules), and Application (your classpath). They follow parent delegation — each asks its parent before loading a class itself."],
        ["What is the difference between ClassNotFoundException and NoClassDefFoundError?", "ClassNotFoundException is a checked exception when you load a class by name at runtime (for example `Class.forName`) and it isn't found. NoClassDefFoundError is an Error when a class was available at compile time but is missing at runtime, or its static initialisation failed earlier."]
      ],
      follow: [
        ["Why does the parent delegation model exist?", "For security and consistency: core classes are always loaded by the Bootstrap loader, so nobody can replace `java.lang.String` with their own version, and the same class isn't loaded twice."]
      ]
    },
    {
      id: "v-gc", p: 1,
      title: "How garbage collection works",
      line: "The GC removes objects that can't be reached from any GC root. Most objects die young, so new objects are kept separately and cleaned often.",
      pts: [
        "GC roots: local variables on thread stacks, static fields, active threads.",
        "An object is eligible for GC when nothing reachable points to it any more. Objects pointing to each other in a cycle are still collected.",
        "New objects go to Eden. Objects that survive a minor GC move to a Survivor space, and after surviving several GCs they move to the Old generation.",
        "Minor GC: cleans the young generation, fast and frequent. Major/Full GC: cleans the old generation or whole heap, slower.",
        "'Stop-the-world': application threads pause during some GC phases.",
        "`System.gc()` is only a request; the JVM may ignore it."
      ],
      code: `Emp a = new Emp();   // object 1
Emp b = new Emp();   // object 2
a = b;               // object 1 has no references → eligible for GC
b = null;            // object 2 is still referenced by a → NOT eligible
a = null;            // now object 2 is eligible too`,
      ask: [
        ["What is garbage collection?", "The JVM's automatic memory management. It finds objects that are no longer used by the program and frees their memory, so you don't have to free memory yourself."],
        ["When is an object eligible for garbage collection?", "When it can't be reached from any GC root — for example, the variable pointing to it is set to null, reassigned to another object, or goes out of scope when the method ends."],
        ["Can you force garbage collection?", "No. `System.gc()` and `Runtime.getRuntime().gc()` only request it; the JVM decides whether to run it. You shouldn't call it in production code."],
        ["What is generational garbage collection?", "The heap is split into a young generation (new objects) and an old generation (long-lived objects). Since most objects die young, the young generation is cleaned often and quickly (minor GC), and the old generation less often (major GC)."],
        ["How many objects are eligible for GC in this code?", "These are code puzzles (like the snippet). Trace each object and ask: does any live variable still point to it? Watch for reassignment, null, objects only referenced by other unreachable objects, and variables that go out of scope."]
      ],
      follow: [
        ["What is a stop-the-world pause?", "A moment when the GC pauses all application threads to safely do its work. Modern collectors like G1 and ZGC try to keep these pauses very short."],
        ["What causes frequent full GCs?", "The old generation filling up: a memory leak, a heap that's too small, many long-lived objects, or objects moved to old gen too early."]
      ]
    },
    {
      id: "v-collectors", p: 1,
      title: "Types of garbage collectors",
      line: "G1 is the default and balances speed and pause time. Parallel is for maximum throughput. ZGC is for very short pauses.",
      pts: [
        "Serial GC: one thread, for small apps.",
        "Parallel GC: many threads, pauses the app, best total throughput. Default up to Java 8.",
        "G1 GC (default since Java 9): splits the heap into regions and cleans the regions with the most garbage first. Target pause time with `-XX:MaxGCPauseMillis`.",
        "ZGC: does almost all work while the app runs, pauses under a millisecond, handles huge heaps. Generational since Java 21.",
        "Shenandoah: another low-pause collector."
      ],
      ask: [
        ["What are the different types of garbage collectors?", "Serial (single thread), Parallel (multi-thread, high throughput), G1 (default, region-based, balances throughput and pause time), ZGC and Shenandoah (very low pause times, work mostly alongside the application)."],
        ["Which garbage collector is the default, and how does G1 work?", "G1 is the default since Java 9. It divides the heap into many equal regions, tracks which regions have the most garbage, and cleans those first, trying to stay within a target pause time."]
      ],
      follow: [
        ["Which GC would you choose for a low-latency API?", "ZGC (or Shenandoah) for consistently tiny pauses. G1 is a good default for most services. Parallel suits batch jobs where total throughput matters more than pauses."],
        ["How do you analyse GC behaviour?", "Turn on GC logs with `-Xlog:gc*`, then look at pause times and old-gen usage over time with tools like GCeasy, `jstat -gc`, or Java Flight Recorder."]
      ]
    },
    {
      id: "v-refs", p: 2,
      title: "Strong, soft, weak, phantom references",
      line: "Strong: never collected while used. Soft: collected when memory is low. Weak: collected at the next GC. Phantom: used for cleanup after collection.",
      pts: [
        "Strong reference: a normal variable. The object stays as long as it's reachable.",
        "SoftReference: removed only when memory is running out. Good for memory-sensitive caches.",
        "WeakReference: removed at the next GC if nothing strong points to it. Used by WeakHashMap.",
        "PhantomReference: `get()` always returns null. Used to know when an object has been collected (for cleanup)."
      ],
      ask: [
        ["What are the types of references in Java?", "Strong (normal, never collected while reachable), Soft (collected when memory is low), Weak (collected at the next GC), and Phantom (used to run cleanup after an object is collected)."],
        ["What is WeakHashMap?", "A map whose keys are weak references. When a key object is no longer used anywhere else, its entry is removed automatically after GC."]
      ],
      follow: [],
      gotcha: "String literal keys in a WeakHashMap are never removed, because literals live in the String pool."
    },
    {
      id: "v-leaks", p: 1,
      title: "Memory leaks & OutOfMemoryError",
      line: "A memory leak in Java means objects you no longer need are still referenced, so the GC can't remove them. Find it with heap dumps.",
      pts: [
        "Common causes: static collections or caches that only grow, listeners never removed, ThreadLocal not removed in thread pools, unclosed resources, bad equals/hashCode on map keys.",
        "OutOfMemoryError types: 'Java heap space', 'GC overhead limit exceeded', 'Metaspace', 'unable to create native thread'.",
        "Always run with `-XX:+HeapDumpOnOutOfMemoryError` so you get a heap dump when it crashes.",
        "Take a dump manually: `jcmd <pid> GC.heap_dump file.hprof`. Analyse it in Eclipse MAT or VisualVM.",
        "High CPU: find the busy thread with `top -H`, then match it in a `jstack` thread dump."
      ],
      ask: [
        ["Can there be memory leaks in Java even with a garbage collector?", "Yes. The GC only removes unreachable objects. If your code keeps references to objects it no longer needs — like adding to a static map and never removing — they stay in memory forever."],
        ["What are common causes of memory leaks in Java?", "Static collections that keep growing, caches without eviction, listeners that are never removed, ThreadLocal values not removed in thread pools, unclosed connections or streams, and mutable HashMap keys."],
        ["How would you troubleshoot an OutOfMemoryError in production?", "1) Check GC logs or metrics — if memory used after each full GC keeps rising, it's a leak. 2) Take heap dumps (or use the one from HeapDumpOnOutOfMemoryError). 3) Open it in Eclipse MAT and look at the biggest objects and what keeps them alive. 4) Fix the code (add eviction, remove(), close resources) and add monitoring."]
      ],
      follow: [
        ["How do you find which code is using high CPU?", "Run `top -H -p <pid>` to find the busiest thread, convert its id to hex, then find that `nid` in a `jstack` thread dump to see what it's running. Profilers like JFR or async-profiler give a fuller picture."]
      ],
      gotcha: "Increasing `-Xmx` doesn't fix a memory leak — it only delays the crash."
    },
    {
      id: "v-jit", p: 2,
      title: "JIT compiler",
      line: "The JVM starts by interpreting bytecode. It watches which code runs often and compiles that 'hot' code into fast machine code. That's why Java apps get faster after warm-up.",
      pts: [
        "Tiered compilation: C1 compiles quickly with light optimisation; C2 recompiles very hot code with heavy optimisation.",
        "Optimisations include inlining small methods and escape analysis (avoiding heap allocation for objects that never leave a method).",
        "GraalVM native image compiles ahead of time (AOT) for very fast startup."
      ],
      ask: [
        ["What is the JIT compiler?", "The Just-In-Time compiler inside the JVM. It finds frequently run ('hot') bytecode and compiles it to native machine code at runtime, so that code runs much faster on later calls."],
        ["Is Java compiled or interpreted?", "Both. `javac` compiles source code to bytecode. The JVM then interprets that bytecode and the JIT compiles hot parts to machine code at runtime."]
      ],
      follow: [
        ["Why are the first requests to a Java service slower?", "Classes are still loading and code is still being interpreted until the JIT compiles the hot paths. This is called warm-up."]
      ]
    }
  ]
};
