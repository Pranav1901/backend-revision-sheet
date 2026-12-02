// Concurrency / Multithreading — see java.js for the card format.

export default {
  id: "concurrency",
  name: "Concurrency",
  cards: [
    {
      id: "t-basics", p: 1,
      title: "Threads — basics & lifecycle",
      line: "A thread is a single path of execution. Threads in the same process share the heap but each has its own stack.",
      pts: [
        "Process: a running program with its own memory. Thread: a lighter unit inside a process that shares its memory.",
        "Thread states: NEW → RUNNABLE → BLOCKED / WAITING / TIMED_WAITING → TERMINATED.",
        "`start()` creates a new thread which then calls `run()`. Calling `run()` directly just runs it on the current thread.",
        "Runnable returns nothing. Callable returns a value and can throw checked exceptions.",
        "Daemon threads (like the GC) run in the background and don't stop the JVM from exiting."
      ],
      code: `Thread t = new Thread(() -> System.out.println(Thread.currentThread().getName()));
t.start();     // runs on a new thread
// t.run();    // would run on the CURRENT thread — no new thread

Callable<Integer> task = () -> 42;
Future<Integer> f = executor.submit(task);
f.get();       // 42 (waits until done)`,
      ask: [
        ["What is the difference between a process and a thread?", "A process is an independent running program with its own memory. A thread runs inside a process and shares that process's memory with other threads, but has its own stack. Threads are cheaper to create and switch between."],
        ["What is multithreading and why use it?", "Running several threads at the same time inside one program. It keeps the app responsive and uses multiple CPU cores — for example, handling many web requests in parallel."],
        ["What are the ways to create a thread?", "Extend `Thread`, implement `Runnable`, implement `Callable` (returns a value), or — the usual way — submit tasks to an `ExecutorService`."],
        ["What is the difference between start() and run()?", "`start()` creates a new thread and that thread calls `run()`. Calling `run()` yourself just executes the method on the current thread, like any normal method."],
        ["Explain the thread lifecycle.", "NEW (created, not started) → RUNNABLE (running or ready to run) → BLOCKED (waiting for a lock), WAITING (waiting for another thread, e.g. `join()` or `wait()`), or TIMED_WAITING (e.g. `sleep(ms)`) → TERMINATED (finished)."]
      ],
      follow: [
        ["Runnable vs Callable?", "Runnable's `run()` returns nothing and can't throw checked exceptions. Callable's `call()` returns a value and can throw checked exceptions. Executors return a Future for both."],
        ["What happens if you call start() twice on the same thread?", "It throws `IllegalThreadStateException`. A thread can only be started once."],
        ["What happens if you extend Thread but don't override run()?", "The thread starts and finishes immediately, because Thread's own `run()` does nothing (unless a Runnable was passed in)."],
        ["What is a daemon thread?", "A background thread that doesn't keep the JVM alive. When only daemon threads are left, the JVM exits. Set it with `setDaemon(true)` before calling `start()`."]
      ]
    },
    {
      id: "t-race", p: 1,
      title: "Race conditions & thread safety",
      line: "A race condition happens when two threads read and change shared data at the same time, and the result depends on timing.",
      pts: [
        "Classic example: `count++` is really three steps — read, add 1, write. Two threads can both read 5 and both write 6.",
        "Check-then-act is another race: `if (!map.containsKey(k)) map.put(k, v);`.",
        "Ways to make code thread-safe: `synchronized`, locks, atomic classes, concurrent collections, immutable objects, or not sharing data at all (local variables, ThreadLocal)."
      ],
      code: `class Counter {
  private int count;                         // shared
  void increment() { count++; }              // NOT thread-safe
}

class SafeCounter {
  private final AtomicInteger count = new AtomicInteger();
  void increment() { count.incrementAndGet(); }   // thread-safe
}`,
      ask: [
        ["What is a race condition?", "When two or more threads access shared data at the same time and at least one of them changes it, so the final result depends on which thread runs first. Example: two threads doing `count++` can lose an update."],
        ["What does thread-safe mean and how do you achieve it?", "Code is thread-safe if it works correctly when used by many threads at once. You achieve it with synchronized blocks or locks, atomic variables, concurrent collections, immutable objects, or by not sharing state."]
      ],
      follow: [
        ["Are local variables thread-safe?", "Yes. Each thread has its own stack, so local variables are never shared. But if a local variable points to a shared object, that object still needs protection."]
      ]
    },
    {
      id: "t-sync", p: 1,
      title: "synchronized",
      line: "Every object has a lock. `synchronized` lets only one thread in at a time, and also makes sure other threads see the latest values.",
      pts: [
        "Synchronized instance method locks `this`. Static synchronized method locks the Class object. These are two different locks.",
        "A synchronized block can lock any object. Prefer a private lock object.",
        "Reentrant: a thread that already holds the lock can enter again.",
        "The lock is released automatically, even if an exception is thrown."
      ],
      code: `class Counter {
  private final Object lock = new Object();
  private int count;

  void increment() {
    synchronized (lock) { count++; }
  }
}`,
      ask: [
        ["What is the synchronized keyword?", "It makes sure only one thread at a time can run a block or method locked on the same object. It also guarantees that changes made inside are visible to the next thread that takes the lock."],
        ["What is the difference between a synchronized method and a synchronized block?", "A synchronized method locks the whole method on `this` (or on the class if static). A synchronized block locks only the part you choose, on the object you choose, so it holds the lock for less time."],
        ["What is the difference between object-level and class-level locking?", "Object-level locking (synchronized instance method or `synchronized(this)`) locks one object — other objects of the class aren't affected. Class-level locking (static synchronized or `synchronized(MyClass.class)`) locks the class, so it's shared by all objects."]
      ],
      follow: [
        ["Can two threads run a static synchronized method and an instance synchronized method of the same class at the same time?", "Yes. They use different locks — the Class object and the instance."],
        ["Why lock on a private object instead of `this`?", "Outside code can also lock on your object and cause unexpected waiting or deadlocks. A private lock object can't be touched from outside."]
      ]
    },
    {
      id: "t-volatile", p: 1,
      title: "volatile & thread-safe Singleton",
      line: "volatile makes sure every thread sees the latest value of a variable. It does NOT make operations like `count++` safe.",
      pts: [
        "Without volatile, a thread may keep an old copy of a variable in its CPU cache and never see updates.",
        "volatile also stops the JVM from reordering code around that variable.",
        "Good for: stop flags, status fields, and the double-checked locking singleton.",
        "Not enough for `count++` — use AtomicInteger or synchronized for that."
      ],
      code: `class Singleton {
  private static volatile Singleton instance;

  static Singleton getInstance() {
    if (instance == null) {                       // 1st check, no lock
      synchronized (Singleton.class) {
        if (instance == null) instance = new Singleton();   // 2nd check
      }
    }
    return instance;
  }
}

// Simpler alternative — enum singleton (thread-safe, safe from serialization/reflection)
enum Config { INSTANCE; }`,
      ask: [
        ["What is the volatile keyword?", "It tells the JVM that a variable is shared between threads. Every read gets the latest written value from main memory, and the JVM won't reorder instructions around it. It guarantees visibility, not atomicity."],
        ["What is the difference between volatile and synchronized?", "volatile only guarantees visibility for one variable. synchronized guarantees visibility AND that only one thread runs the block at a time, so it can protect multi-step operations."],
        ["How do you create a thread-safe Singleton?", "Options: double-checked locking with a volatile field (see snippet), the static holder class idiom, or an enum singleton. The enum is the simplest and is also safe from serialization and reflection."]
      ],
      follow: [
        ["Why is volatile needed in double-checked locking?", "`new Singleton()` has three steps: allocate memory, run the constructor, assign the reference. Without volatile these can be reordered, so another thread might see a non-null reference to an object that isn't fully built yet."],
        ["Is `volatile int count; count++;` thread-safe?", "No. `count++` is read, add, write — three steps. Two threads can still lose an update. Use AtomicInteger."]
      ]
    },
    {
      id: "t-wait", p: 2,
      title: "wait / notify, sleep, join",
      line: "wait() releases the lock and pauses until notified. sleep() pauses but keeps the lock. join() waits for another thread to finish.",
      pts: [
        "`wait()`, `notify()`, `notifyAll()` belong to Object and must be called while holding that object's lock.",
        "Always call `wait()` inside a `while` loop that rechecks the condition.",
        "`notify()` wakes one waiting thread; `notifyAll()` wakes all of them.",
        "In modern code, BlockingQueue or CountDownLatch are easier."
      ],
      code: `synchronized (lock) {
  while (queue.isEmpty()) lock.wait();   // while, not if
  item = queue.poll();
  lock.notifyAll();
}`,
      ask: [
        ["What is the difference between wait() and sleep()?", "`wait()` is an Object method, must be called inside synchronized, releases the lock, and waits until notified. `sleep()` is a Thread method, doesn't need a lock, does NOT release any lock it holds, and wakes up after the given time."],
        ["Why are wait() and notify() in the Object class and not Thread?", "Because threads wait on an object's lock, and any object can be used as a lock."],
        ["What does join() do?", "It makes the current thread wait until the other thread finishes. For example, `t.join()` in main waits for t to complete."]
      ],
      follow: [
        ["Why call wait() inside a while loop and not an if?", "A thread can wake up without being notified (spurious wakeup), or another thread may have already used up the condition. The loop rechecks before continuing."],
        ["Print odd and even numbers alternately using two threads.", "Use a shared lock and counter. Each thread loops: lock, `while (counter % 2 != myTurn) lock.wait();`, print, increment, `lock.notifyAll()`."]
      ]
    },
    {
      id: "t-locks", p: 1,
      title: "ReentrantLock & ReadWriteLock",
      line: "Lock objects can do what synchronized can't: try for a lock with a timeout, be interrupted while waiting, and be fair.",
      pts: [
        "Always use `lock()` with `try { … } finally { unlock(); }`.",
        "`tryLock(timeout)` gives up after some time instead of waiting forever.",
        "Fair lock: threads get the lock in the order they asked. Slower.",
        "ReadWriteLock: many threads can read together, but only one can write.",
        "`Condition` objects replace wait/notify, and you can have several per lock."
      ],
      code: `private final ReentrantLock lock = new ReentrantLock();

boolean transfer() throws InterruptedException {
  if (lock.tryLock(1, TimeUnit.SECONDS)) {
    try { /* critical section */ return true; }
    finally { lock.unlock(); }
  }
  return false;   // couldn't get the lock in time
}`,
      ask: [
        ["What is the difference between synchronized and ReentrantLock?", "synchronized is simpler and releases the lock automatically. ReentrantLock must be unlocked manually in finally, but adds tryLock with timeout, interruptible waiting, a fairness option and multiple conditions."],
        ["What is a ReadWriteLock?", "A pair of locks: many threads can hold the read lock at the same time, but the write lock is exclusive. Good for data that is read often and written rarely."]
      ],
      follow: [
        ["What does reentrant mean?", "The thread that holds the lock can take it again without blocking itself. A counter goes up each time, and the lock is released after the same number of unlocks."]
      ],
      gotcha: "If you forget `unlock()` in finally, the lock stays held forever after the first exception."
    },
    {
      id: "t-atomic", p: 2,
      title: "Atomic classes & CAS",
      line: "AtomicInteger and friends update a value safely without locks, using the CPU's compare-and-swap (CAS) instruction.",
      pts: [
        "CAS: 'set the new value only if the current value is still what I expected'. If not, read again and retry.",
        "Methods: `incrementAndGet`, `compareAndSet`, `updateAndGet`.",
        "LongAdder is faster than AtomicLong when many threads update the same counter.",
        "ABA problem: the value changes A → B → A, and CAS doesn't notice. `AtomicStampedReference` fixes it with a version number."
      ],
      ask: [
        ["What are atomic classes?", "Classes in `java.util.concurrent.atomic` (AtomicInteger, AtomicLong, AtomicReference…) that let you update a single value safely from many threads without using locks."],
        ["What is CAS (compare-and-swap)?", "A CPU instruction that updates a value only if it still equals the expected value. If another thread changed it first, the update fails and the code retries. It's how atomic classes work without locks."]
      ],
      follow: [
        ["AtomicLong vs LongAdder?", "Use LongAdder for counters updated by many threads (like metrics) — it spreads updates across several cells. Use AtomicLong when you need the exact value at every update or compare-and-set logic."]
      ]
    },
    {
      id: "t-pool", p: 1,
      title: "ExecutorService & thread pools",
      line: "A thread pool reuses a fixed set of threads to run many tasks. Know the ThreadPoolExecutor settings and why the Executors shortcuts can be risky.",
      pts: [
        "ThreadPoolExecutor settings: core size, max size, keep-alive time, work queue, thread factory, rejection policy.",
        "New task: if fewer than core threads → create one. Else put it in the queue. If the queue is full and fewer than max threads → create one. Else reject.",
        "Rejection policies: Abort (throws, default), CallerRuns (caller runs it — slows down the producer), Discard, DiscardOldest.",
        "`newFixedThreadPool` uses an unbounded queue (can cause OutOfMemoryError). `newCachedThreadPool` can create unlimited threads.",
        "Pool size: CPU-heavy work ≈ number of cores. IO-heavy work = more threads."
      ],
      code: `ExecutorService pool = new ThreadPoolExecutor(
    4, 8, 60, TimeUnit.SECONDS,
    new ArrayBlockingQueue<>(100),               // bounded queue
    new ThreadPoolExecutor.CallerRunsPolicy());  // slow down instead of failing

// graceful shutdown
pool.shutdown();
if (!pool.awaitTermination(30, TimeUnit.SECONDS)) pool.shutdownNow();`,
      ask: [
        ["What is a thread pool and why use it?", "A group of reusable threads that run submitted tasks. Creating a thread is expensive, so reusing them is faster, and the pool limits how many threads run at once so the system isn't overloaded."],
        ["What types of thread pools does Executors provide?", "`newFixedThreadPool(n)` (fixed number of threads), `newCachedThreadPool()` (creates threads as needed, reuses idle ones), `newSingleThreadExecutor()` (one thread, tasks run in order), `newScheduledThreadPool(n)` (delayed or repeated tasks), and `newVirtualThreadPerTaskExecutor()` (Java 21)."],
        ["What is the difference between submit() and execute()?", "`execute()` takes a Runnable and returns nothing; an exception goes to the thread's uncaught handler. `submit()` takes Runnable or Callable and returns a Future; exceptions are stored in the Future and only appear when you call `get()`."],
        ["What is the difference between shutdown() and shutdownNow()?", "`shutdown()` stops accepting new tasks but lets running and queued tasks finish. `shutdownNow()` tries to stop running tasks by interrupting them and returns the tasks that never started."]
      ],
      follow: [
        ["Why does my pool never create more threads than the core size?", "Because the queue is unbounded, so it never gets full. Extra threads up to max are only created when the queue is full."],
        ["Explain the ThreadPoolExecutor parameters.", "corePoolSize (threads kept alive), maximumPoolSize (upper limit), keepAliveTime (how long extra idle threads live), workQueue (where tasks wait), threadFactory (how threads are created and named), and handler (what to do when it can't accept a task)."]
      ]
    },
    {
      id: "t-cf", p: 1,
      title: "Future vs CompletableFuture",
      line: "A Future can only wait for its result with get(). A CompletableFuture lets you chain steps, combine results and handle errors without blocking.",
      pts: [
        "`supplyAsync` / `runAsync` start async work. Pass your own executor for DB/HTTP calls.",
        "`thenApply` transforms the result. `thenCompose` chains another async call. `thenCombine` merges two results.",
        "`allOf` waits for many futures; `anyOf` waits for the first one.",
        "Errors: `exceptionally`, `handle`. Timeouts: `orTimeout`, `completeOnTimeout`."
      ],
      code: `CompletableFuture<User> user =
    CompletableFuture.supplyAsync(() -> userClient.get(id), ioPool);
CompletableFuture<List<Order>> orders =
    CompletableFuture.supplyAsync(() -> orderClient.list(id), ioPool);

UserView view = user.thenCombine(orders, UserView::new)   // both run in parallel
    .orTimeout(2, TimeUnit.SECONDS)
    .exceptionally(ex -> UserView.empty())
    .join();`,
      ask: [
        ["What is the difference between Future and CompletableFuture?", "With Future you can only block on `get()` or check `isDone()`. CompletableFuture lets you attach callbacks, chain several async steps, combine results from multiple calls, handle exceptions and set timeouts — all without blocking."],
        ["How would you call two services in parallel and combine the results?", "Start both with `supplyAsync` on your own executor, then use `thenCombine` to merge them (see snippet). For many calls, use `allOf` and then collect the results."]
      ],
      follow: [
        ["What is the difference between thenApply and thenCompose?", "thenApply transforms the result with a normal function. If your function itself returns a CompletableFuture, thenApply gives a nested future; thenCompose flattens it. Like map vs flatMap."],
        ["Why pass a custom executor to supplyAsync?", "By default it uses the common ForkJoinPool, which is small and shared by the whole JVM. Blocking calls (DB, HTTP) on it slow everything else down."],
        ["What is the difference between join() and get()?", "`get()` throws checked exceptions (ExecutionException, InterruptedException). `join()` throws an unchecked CompletionException, which is easier inside lambdas."]
      ]
    },
    {
      id: "t-deadlock", p: 1,
      title: "Deadlock, livelock, starvation",
      line: "Deadlock is when two threads each hold a lock and wait forever for the other's lock. The usual fix is to always take locks in the same order.",
      pts: [
        "Four conditions for deadlock: mutual exclusion, hold and wait, no preemption, circular wait. Break any one to prevent it.",
        "Prevention: same lock order everywhere, `tryLock` with timeout, hold locks for as little time as possible.",
        "Detection: take a thread dump (`jstack <pid>`). It says 'Found one Java-level deadlock'.",
        "Livelock: threads keep reacting to each other but never make progress.",
        "Starvation: a thread never gets the CPU or lock because others keep taking it."
      ],
      code: `void transfer(Account a, Account b, long amount) {
  Account first  = a.id() < b.id() ? a : b;   // same order for every thread
  Account second = a.id() < b.id() ? b : a;
  synchronized (first) {
    synchronized (second) { /* debit a, credit b */ }
  }
}`,
      ask: [
        ["What is a deadlock?", "A situation where two or more threads wait forever, each holding a lock the other needs. Example: thread 1 holds lock A and waits for B, while thread 2 holds B and waits for A."],
        ["How do you prevent deadlocks?", "Always acquire locks in the same order, use `tryLock` with a timeout, avoid holding one lock while asking for another when possible, and keep locked sections short."],
        ["Write a program that causes a deadlock.", "Thread 1: lock A, sleep a bit, lock B. Thread 2: lock B, sleep a bit, lock A. Each ends up holding one lock and waiting for the other."]
      ],
      follow: [
        ["How would you find a deadlock in production?", "Take thread dumps with `jstack <pid>` or `jcmd <pid> Thread.print`. The dump lists deadlocked threads and which locks they hold and wait for. Take 2–3 dumps a few seconds apart to also spot threads stuck in the same place."],
        ["What is the difference between deadlock, livelock and starvation?", "Deadlock: threads are stuck waiting and do nothing. Livelock: threads are active but keep stepping aside for each other, so nothing progresses. Starvation: one thread never gets a turn because others keep getting the resource."]
      ]
    },
    {
      id: "t-utils", p: 2,
      title: "CountDownLatch, CyclicBarrier, Semaphore",
      line: "CountDownLatch waits for N events (one time). CyclicBarrier makes N threads wait for each other (reusable). Semaphore lets at most N threads in at once.",
      pts: [
        "CountDownLatch(n): threads call `countDown()`; `await()` returns once the count reaches 0. Can't be reset.",
        "CyclicBarrier(n): n threads call `await()` and all continue together once everyone arrives. Can be reused.",
        "Semaphore(n): `acquire()` takes a permit, `release()` returns it. Limits concurrent access, e.g. max 10 calls to a slow API."
      ],
      code: `CountDownLatch ready = new CountDownLatch(services.size());
for (Service s : services) {
  pool.submit(() -> {
    try { s.init(); } finally { ready.countDown(); }   // always count down
  });
}
ready.await();   // continue once all services are ready`,
      ask: [
        ["What is the difference between CountDownLatch and CyclicBarrier?", "CountDownLatch: one or more threads wait until other threads have done N things; it's used once. CyclicBarrier: a fixed group of threads wait for each other at a common point; it can be reused."],
        ["What is a Semaphore?", "A counter of permits that limits how many threads can use a resource at the same time. A thread calls `acquire()` before using it and `release()` after."]
      ],
      follow: [],
      gotcha: "Put `countDown()` in finally. If a task throws before counting down, `await()` waits forever."
    },
    {
      id: "t-tl", p: 2,
      title: "ThreadLocal",
      line: "ThreadLocal gives each thread its own separate copy of a variable. With thread pools you must call remove() or data leaks to the next request.",
      pts: [
        "Used for request-specific data: logged-in user, trace ID in logs (MDC), Spring's transaction and security context.",
        "Pool threads are reused, so always call `remove()` in finally.",
        "Forgetting `remove()` can cause memory leaks and one user's data showing up in another request."
      ],
      code: `private static final ThreadLocal<String> CURRENT_USER = new ThreadLocal<>();

try {
  CURRENT_USER.set(userId);
  handleRequest();
} finally {
  CURRENT_USER.remove();   // pool threads are reused
}`,
      ask: [
        ["What is ThreadLocal and when would you use it?", "It stores a value that is separate for each thread. Use it for per-request data like the current user or a trace ID, so you don't have to pass it through every method."]
      ],
      follow: [
        ["How can ThreadLocal cause a memory leak?", "In a thread pool the threads never die, so values stored in ThreadLocal are never cleaned up unless you call `remove()`."],
        ["Why is the logged-in user missing inside an @Async method?", "Spring Security keeps the user in a ThreadLocal, and @Async runs on a different thread. You need to pass it along, for example with `DelegatingSecurityContextAsyncTaskExecutor`."]
      ]
    },
    {
      id: "t-virtual", p: 1,
      title: "Virtual threads (Java 21)",
      line: "Virtual threads are very cheap threads managed by the JVM. When one blocks on IO, it steps aside so its carrier thread can do other work.",
      pts: [
        "Many virtual threads run on a few real (platform) threads called carriers.",
        "When a virtual thread waits for IO (DB, HTTP), it's unmounted and the carrier runs another one. So you can have hundreds of thousands.",
        "Create one per task with `Executors.newVirtualThreadPerTaskExecutor()`. Don't pool them.",
        "They don't make CPU-heavy work faster.",
        "On Java 21–23, blocking inside `synchronized` 'pins' the carrier thread. This was fixed in Java 24.",
        "Spring Boot 3.2+: turn on with `spring.threads.virtual.enabled=true`."
      ],
      code: `try (var exec = Executors.newVirtualThreadPerTaskExecutor()) {
  for (int i = 0; i < 10_000; i++) {
    exec.submit(() -> callRemoteService());   // blocking is cheap now
  }
}   // close() waits for all tasks`,
      ask: [
        ["What are virtual threads?", "Lightweight threads added in Java 21, managed by the JVM instead of the OS. They are cheap to create and block, so you can write simple blocking code (one thread per request) and still handle a huge number of concurrent requests."],
        ["What is the difference between virtual threads and platform threads?", "A platform thread is tied 1:1 to an OS thread and uses a big fixed stack, so you can only have a few thousand. A virtual thread is scheduled by the JVM on top of a few platform threads, its stack is small and grows as needed, so you can have millions."]
      ],
      follow: [
        ["When should you not use virtual threads?", "For CPU-heavy work (no benefit), code that blocks inside synchronized on Java 21 (pinning), and code that stores large objects in ThreadLocal (one copy per virtual thread)."],
        ["Virtual threads vs reactive programming (WebFlux)?", "Both handle many concurrent IO calls well. Virtual threads let you keep normal blocking code with readable stack traces, which is much easier to write and debug."]
      ],
      gotcha: "Putting virtual threads in a fixed-size pool removes their whole benefit. To limit load on a database, use a Semaphore."
    },
    {
      id: "t-bq", p: 2,
      title: "BlockingQueue & producer–consumer",
      line: "put() waits when the queue is full and take() waits when it's empty — the simplest way to build producer–consumer.",
      pts: [
        "ArrayBlockingQueue: fixed size, backed by an array.",
        "LinkedBlockingQueue: optionally bounded, separate locks for put and take (faster).",
        "PriorityBlockingQueue, DelayQueue, SynchronousQueue (no storage — hands each item directly to a consumer)."
      ],
      code: `BlockingQueue<Order> queue = new ArrayBlockingQueue<>(100);

pool.submit(() -> { while (running) queue.put(nextOrder()); });   // producer
pool.submit(() -> {                                                 // consumer
  while (true) {
    Order o = queue.take();
    if (o == POISON_PILL) break;    // special object to stop
    process(o);
  }
});`,
      ask: [
        ["What is the producer-consumer problem and how do you solve it in Java?", "Producers add items and consumers take them, at different speeds. A BlockingQueue solves it: `put()` waits if the queue is full and `take()` waits if it's empty, so no manual wait/notify is needed."]
      ],
      follow: [
        ["How do you stop consumers cleanly?", "Put a special 'poison pill' object in the queue (one per consumer). When a consumer takes it, it exits its loop."]
      ]
    },
    {
      id: "t-fj", p: 2,
      title: "ForkJoinPool & parallel streams",
      line: "ForkJoinPool splits big tasks into small ones and idle threads steal work from busy ones. Parallel streams use the shared common pool.",
      pts: [
        "RecursiveTask (returns a value) / RecursiveAction: split the work, `fork()`, then `join()` the results.",
        "Work stealing: an idle thread takes tasks from another thread's queue.",
        "The common pool has (cores − 1) threads and is shared by parallel streams and CompletableFuture.",
        "Parallel streams help only for large, CPU-heavy work on data that splits easily (ArrayList, arrays)."
      ],
      ask: [
        ["When should you use parallel streams?", "For large amounts of CPU-heavy work on data that splits easily, with no shared state. Avoid them for small lists, database or HTTP calls, or inside web servers where all requests share the same common pool."]
      ],
      follow: [
        ["What is work stealing?", "Each thread has its own task queue. When a thread runs out of work, it takes tasks from the end of another thread's queue, which keeps all threads busy."]
      ],
      gotcha: "`parallelStream().forEach(list::add)` into an ArrayList loses elements or throws. Use `collect` instead."
    }
  ]
};
