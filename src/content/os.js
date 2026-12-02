// Operating systems — processes, threads, synchronization, memory, I/O, Linux
// Same card format as java.js. Wrap code words in `backticks` inside text.
// Optional `tip` field: a real-work tip, shown as "At work".

export default {
  id: "os",
  name: "OS",
  cards: [
    {
      id: "o-process-thread", p: 1,
      title: "Process vs thread",
      line: "A process is a running program with its own memory. Threads are units of execution inside a process that share its memory, so they're cheaper to create and switch — but they need synchronization.",
      pts: [
        "Process: its own address space (code, heap, stack), file handles and resources. One crashing process doesn't corrupt another.",
        "Thread: shares the process's heap and resources, but has its own stack, registers and program counter.",
        "Context switch: the OS saves one thread's state and loads another's. Switching between processes is more expensive (memory mappings change, caches go cold).",
        "The OS tracks each process in a Process Control Block (PCB): id, state, registers, memory info, open files.",
        "Process states: new → ready → running → waiting (blocked) → terminated.",
        "A JVM is one process; Java platform threads map 1:1 to OS threads, while virtual threads (Java 21) are scheduled by the JVM on a few OS threads."
      ],
      ask: [
        ["What is the difference between a process and a thread?", "A process is an independent running program with its own memory space and resources. A thread runs inside a process and shares the process's memory with other threads, but has its own stack and registers. Threads are cheaper to create and switch, and can share data easily — which is also why they need locks."],
        ["What is a context switch, and why is it expensive?", "When the CPU switches from one thread to another, the OS saves the current thread's registers and state and loads the next one's. It costs time directly, and indirectly because CPU caches and the TLB lose useful data. Switching between processes costs more than between threads of one process, because the memory mappings change too."],
        ["What is the difference between multiprocessing and multithreading?", "Multiprocessing runs several processes, often on several CPUs, each with its own memory — strong isolation, but sharing data needs IPC. Multithreading runs several threads inside one process sharing memory — cheaper and easier data sharing, but a bug in one thread can affect the whole process."]
      ],
      follow: [
        ["What are zombie and orphan processes?", "A zombie has finished, but its parent hasn't read its exit status yet, so its entry stays in the process table. An orphan's parent has died while it's still running; it gets adopted by init (PID 1), which cleans up after it. Many zombies usually mean a parent process that doesn't wait for its children."],
        ["User-level threads vs kernel-level threads?", "Kernel threads are known to and scheduled by the OS, so they can run on several cores and one blocking doesn't block the others. User-level threads are managed by a library or runtime without the OS knowing; they're very cheap but need care with blocking calls. Java's virtual threads are a modern take on user-level threads, scheduled by the JVM on top of kernel threads."]
      ],
      gotcha: "Each Java platform thread is a real OS thread with its own stack (around 1 MB by default), so 10,000 platform threads use a lot of memory. That's the problem virtual threads solve."
    },
    {
      id: "o-scheduling", p: 2,
      title: "CPU scheduling",
      line: "The scheduler decides which ready thread runs next on each CPU. Algorithms trade off throughput, fairness and response time.",
      pts: [
        "Preemptive: the OS can interrupt a running thread (time slices). Non-preemptive: a thread runs until it blocks or finishes.",
        "FCFS: first come, first served — simple, but a long job delays everyone (convoy effect).",
        "SJF / SRTF: shortest job first — minimal average waiting time, but long jobs can starve and job length must be guessed.",
        "Round Robin: each thread gets a fixed time slice in turn — fair, good response time.",
        "Priority scheduling: higher priority first; aging slowly raises the priority of waiting threads to prevent starvation.",
        "Linux uses a fairness-based scheduler (CFS, replaced by EEVDF in kernel 6.6) that gives each task a fair share of CPU time."
      ],
      ask: [
        ["What CPU scheduling algorithms do you know?", "First-come-first-served, shortest job first (and its preemptive version, shortest remaining time first), round robin with time slices, and priority scheduling. Real operating systems combine ideas — multi-level feedback queues, or Linux's fairness-based scheduler."],
        ["Preemptive vs non-preemptive scheduling?", "With preemptive scheduling, the OS can take the CPU away from a running thread when its time slice ends or a higher-priority thread is ready. With non-preemptive scheduling, a thread keeps the CPU until it blocks or finishes. Modern general-purpose operating systems are preemptive, so one busy thread can't freeze the machine."],
        ["What is starvation, and how do you prevent it?", "A thread waits indefinitely because others always get chosen first — for example, a low-priority thread when high-priority work keeps arriving. Aging prevents it: the longer a thread waits, the higher its priority becomes."]
      ],
      follow: [
        ["What are throughput, turnaround time, waiting time and response time?", "Throughput is jobs finished per unit of time. Turnaround time is from submission to completion; waiting time is the part of that spent in the ready queue. Response time is from submission to the first response — what matters most for interactive systems."]
      ]
    },
    {
      id: "o-sync", p: 1,
      title: "Race conditions, mutex vs semaphore",
      line: "When threads share data, a race condition gives wrong results. A mutex lets one thread at a time into a critical section; a semaphore lets up to N in.",
      pts: [
        "Race condition: the result depends on the timing of threads — like two threads doing `count++` and losing an update.",
        "Critical section: code that touches shared data and must not run in two threads at once.",
        "Mutex: a lock with an owner; only the thread that locked it can unlock it.",
        "Semaphore: a counter of permits. Binary semaphore (0/1) is like a mutex without ownership; a counting semaphore allows N concurrent users.",
        "Monitor: a lock plus condition variables bundled with the data — Java's `synchronized` with `wait`/`notify`.",
        "Spinlock: busy-waits instead of sleeping — good only for very short waits."
      ],
      code: `// Semaphore: at most 10 concurrent calls to a partner API
private final Semaphore permits = new Semaphore(10);

Response callPartner(Request r) throws InterruptedException {
  permits.acquire();          // blocks if 10 calls are already in flight
  try {
    return partnerClient.send(r);
  } finally {
    permits.release();
  }
}`,
      ask: [
        ["What is a race condition?", "A bug where the result depends on the timing of threads accessing shared data. `count++` is really read, add, write — two threads can both read 5 and both write 6, losing an update. Fix it by making the operation atomic: a lock, an atomic class, or not sharing the data."],
        ["What is the difference between a mutex and a semaphore?", "A mutex lets exactly one thread into a critical section and has an owner — the thread that locked it must unlock it. A semaphore is a counter of permits that lets up to N threads in, and any thread can release a permit. Use a mutex to protect data, and a semaphore to limit concurrent access to a resource, like a connection pool."],
        ["What is a critical section?", "A piece of code that accesses shared data and must not be run by more than one thread at the same time. You protect it with a lock so threads take turns."]
      ],
      follow: [
        ["What happens if a thread locks a non-reentrant mutex twice?", "It deadlocks on itself — it waits for a lock that only it can release. Java's `synchronized` and `ReentrantLock` are reentrant, so the same thread can take them again, which avoids this."],
        ["Spinlock vs sleeping lock?", "A spinlock keeps the thread busy in a loop until the lock is free, which avoids the cost of sleeping and waking but burns CPU. It only makes sense when locks are held for a very short time on multi-core machines. Most application locks sleep instead."],
        ["What is the producer-consumer problem?", "Producers add items to a bounded buffer and consumers remove them; producers must wait when it's full and consumers when it's empty. The classic solution uses a mutex plus two semaphores or condition variables. In Java, a `BlockingQueue` solves it for you."]
      ],
      gotcha: "`volatile` doesn't fix `count++` — it makes the latest value visible, but the read-add-write still isn't atomic. Use `AtomicInteger` or a lock."
    },
    {
      id: "o-deadlock", p: 1,
      title: "Deadlock",
      line: "Threads wait forever for each other's resources. It needs four conditions at once; break any one and deadlock can't happen.",
      pts: [
        "Mutual exclusion: a resource can be held by only one thread.",
        "Hold and wait: a thread holds one resource while waiting for another.",
        "No preemption: resources can't be taken away; they're only released voluntarily.",
        "Circular wait: T1 waits for T2, T2 waits for T1 (or a longer cycle).",
        "Handling: prevention (break a condition — usually a global lock order), avoidance (Banker's algorithm), detection and recovery (databases kill a victim), or ignore it.",
        "Livelock: threads keep reacting to each other and change state, but make no progress."
      ],
      code: `// Deadlock-prone: transfer(a, b) and transfer(b, a) lock in opposite orders
// Fix: always lock the account with the smaller id first
void transfer(Account from, Account to, BigDecimal amt) {
  Account first  = from.id() < to.id() ? from : to;
  Account second = from.id() < to.id() ? to : from;
  synchronized (first) {
    synchronized (second) {
      from.debit(amt);
      to.credit(amt);
    }
  }
}`,
      ask: [
        ["What is a deadlock?", "Two or more threads each hold a resource and wait for a resource another one holds, so none of them can ever continue. For example, thread A locks account 1 and waits for account 2, while thread B locks account 2 and waits for account 1."],
        ["What are the four necessary conditions for deadlock?", "Mutual exclusion, hold and wait, no preemption, and circular wait. All four must hold at the same time, so preventing any one of them prevents deadlock."],
        ["How do you prevent deadlocks in practice?", "The most practical way is to break circular wait with a global lock order — always lock resources in the same order, like by id. Also use `tryLock` with a timeout so a thread can back off, hold locks for as short a time as possible, and avoid calling unknown code while holding a lock."]
      ],
      follow: [
        ["What is the Banker's algorithm?", "A deadlock-avoidance algorithm: before granting a resource, the OS checks whether the system would still be in a 'safe state' — one where every process can still finish in some order. If not, the request waits. It's rarely used in real systems because it needs to know every process's maximum needs in advance."],
        ["How do you find a deadlock in a running Java app?", "Take a thread dump with `jstack <pid>` (or `jcmd <pid> Thread.print`). The JVM detects Java-level deadlocks and prints 'Found one Java-level deadlock' with the threads and the locks each holds and waits for."],
        ["Deadlock vs livelock vs starvation?", "In a deadlock, threads are blocked and do nothing. In a livelock, threads keep running and responding to each other — like two people stepping aside the same way in a corridor — but make no progress. In starvation, some threads progress while one never gets the resource it needs."]
      ],
      tip: "The same lock-ordering rule applies to database rows: when a batch updates many accounts, update them in id order and you avoid most database deadlocks."
    },
    {
      id: "o-memory", p: 1,
      title: "Virtual memory, paging, page faults",
      line: "Each process sees its own large, private address space. The OS maps it to physical memory in fixed-size pages, loading pages from disk only when they're needed.",
      pts: [
        "Virtual memory: isolation between processes, and programs can use more memory than is physically free.",
        "Paging: memory is split into fixed-size pages (often 4 KB) mapped to physical frames through a page table.",
        "TLB: a small CPU cache of recent page-table lookups, so translation is fast.",
        "Page fault: the page isn't in RAM; the OS loads it from disk (or swap) and retries the instruction.",
        "Page replacement when RAM is full: LRU, FIFO, Clock. Thrashing = so much paging that little real work gets done.",
        "Segmentation: variable-size logical segments (code, stack, heap); paging avoids its external fragmentation."
      ],
      ask: [
        ["What is virtual memory?", "A technique where each process gets its own private address space, which the OS maps to physical RAM using page tables. It isolates processes from each other, and lets the OS keep only the pages in use in RAM, moving others to disk. A process can use more memory than is physically free."],
        ["What is paging, and what is a page fault?", "Paging splits virtual and physical memory into fixed-size blocks — pages and frames — and a page table maps one to the other. A page fault happens when a program touches a page that isn't currently in RAM: the CPU traps to the OS, which loads the page from disk, updates the page table and resumes the program."],
        ["What is thrashing?", "When the system spends most of its time swapping pages in and out instead of doing work, because the active processes need more memory than is available. CPU use drops while disk activity is at its maximum. Fix it by reducing the number of running processes or their memory use, or adding RAM."]
      ],
      follow: [
        ["Paging vs segmentation?", "Paging uses fixed-size pages, which avoids external fragmentation but can waste space inside the last page (internal fragmentation). Segmentation uses variable-size segments that match logical parts of a program, but free memory gets fragmented between them. Modern systems mainly rely on paging."],
        ["What is the TLB?", "The Translation Lookaside Buffer is a small, fast cache in the CPU holding recent virtual-to-physical page translations. Without it, every memory access would need extra memory reads to walk the page table. A TLB miss means the page table has to be walked, which is slower."],
        ["Internal vs external fragmentation?", "Internal fragmentation is wasted space inside an allocated block — like a 4 KB page holding only 1 KB of data. External fragmentation is free memory split into small pieces between allocations, so a large request fails even though there's enough free memory in total."]
      ],
      gotcha: "If a server starts swapping, Java gets very slow — GC touches the whole heap, so it ends up reading swapped pages back in. Size the heap so the JVM plus its other memory fits in RAM."
    },
    {
      id: "o-io", p: 2,
      title: "System calls, user vs kernel mode, blocking vs non-blocking I/O",
      line: "Apps ask the kernel to do privileged work (files, network) through system calls. With blocking I/O the thread waits; with non-blocking I/O and epoll, one thread can serve thousands of connections.",
      pts: [
        "User mode: normal app code, limited access. Kernel mode: full hardware access. A system call switches into kernel mode.",
        "Blocking I/O: `read()` puts the thread to sleep until data arrives. Simple, but one thread per connection.",
        "Non-blocking I/O + multiplexing (`select`, `poll`, `epoll` on Linux): one thread watches many sockets and only reads those that are ready.",
        "Java NIO, Netty, Spring WebFlux and Tomcat's NIO connector are built on this.",
        "Virtual threads give you blocking-style code with similar scalability: the JVM parks the virtual thread instead of holding an OS thread.",
        "Interrupts tell the CPU a device needs attention; DMA lets devices copy data to memory without the CPU."
      ],
      ask: [
        ["What is a system call?", "The way a user program asks the kernel to do something it isn't allowed to do directly — read a file, open a socket, create a process, allocate memory. The CPU switches from user mode to kernel mode, the kernel does the work, and control returns to the program."],
        ["User mode vs kernel mode?", "In user mode, code can't touch hardware or other processes' memory directly; a bug crashes only that process. In kernel mode, code has full access to the hardware and all memory. The split protects the system from buggy or malicious programs."],
        ["Blocking vs non-blocking I/O?", "With blocking I/O, a thread calling `read` waits until data is available, so you need one thread per connection. With non-blocking I/O, the call returns immediately if there's no data, and a mechanism like epoll tells one thread which of thousands of connections are ready. That's how Netty and WebFlux handle many connections with few threads."]
      ],
      follow: [
        ["How do virtual threads compare with reactive programming?", "Both handle many concurrent I/O-bound requests without one OS thread each. Reactive code (WebFlux) does it with non-blocking APIs and callback-style chains, which are harder to read and debug. Virtual threads let you write plain blocking code; when it blocks on I/O, the JVM parks the virtual thread and reuses the OS thread."],
        ["What is zero-copy?", "Sending file data to a socket without copying it through user space — the kernel moves it directly, for example with `sendfile`. It saves CPU and memory bandwidth, and it's one reason Kafka can serve consumers so fast."]
      ]
    },
    {
      id: "o-ipc", p: 2,
      title: "Inter-process communication",
      line: "Processes don't share memory by default, so they talk through IPC: pipes, sockets, shared memory, message queues or signals.",
      pts: [
        "Pipes: one-way byte stream between related processes (`ls | grep x`). Named pipes (FIFOs) work between unrelated ones.",
        "Sockets: two-way, on one machine (Unix domain sockets) or across the network (TCP/UDP).",
        "Shared memory: the fastest — both processes map the same memory — but they need their own synchronization.",
        "Message queues: the OS stores messages between sender and receiver.",
        "Signals: small notifications like SIGTERM (please stop), SIGKILL (stop now), SIGINT (Ctrl+C)."
      ],
      ask: [
        ["What IPC mechanisms do you know?", "Pipes and named pipes, sockets, shared memory, message queues, signals, and memory-mapped files. Between services on different machines it's almost always sockets — HTTP, gRPC or a broker like Kafka."],
        ["Which IPC is fastest, and why?", "Shared memory, because once it's set up, processes read and write the same memory with no kernel involvement or copying. The cost is that you must synchronize access yourself, with semaphores or similar."],
        ["SIGTERM vs SIGKILL?", "SIGTERM asks a process to stop; it can catch the signal and shut down cleanly — finish requests, close connections, flush data. SIGKILL can't be caught or ignored; the kernel ends the process immediately. Always send SIGTERM first and give the app time before SIGKILL."]
      ],
      follow: [
        ["How does Kubernetes stop a pod, in signal terms?", "It sends SIGTERM to the container's main process, waits up to `terminationGracePeriodSeconds` (30 seconds by default), then sends SIGKILL. Spring Boot handles SIGTERM with a graceful shutdown that stops taking new requests and finishes in-flight ones."]
      ],
      gotcha: "If your container starts Java through a shell script without `exec`, the shell is PID 1 and may not forward SIGTERM to Java — the app gets SIGKILLed with no graceful shutdown. Use `exec java ...` or ENTRYPOINT in exec form."
    },
    {
      id: "o-linux", p: 1,
      title: "Linux commands for debugging a backend service",
      line: "When a service misbehaves on a server, a handful of commands tell you about CPU, memory, disk, network, logs and the JVM itself.",
      pts: [
        "CPU and processes: `top` / `htop`, `ps -ef | grep java`, `top -H -p <pid>` for per-thread CPU.",
        "Memory and disk: `free -h`, `df -h` (disk full?), `du -sh *` (what's big?).",
        "Network: `ss -tlnp` (what's listening), `ss -s` (connection counts), `curl -v`, `nc -zv host port`, `dig` / `nslookup`.",
        "Files and logs: `tail -f`, `grep -i error app.log | tail`, `less`, `lsof -p <pid>` (open files and sockets).",
        "JVM: `jcmd <pid> Thread.print`, `jstack`, `jcmd <pid> GC.heap_info`, `jmap -dump`.",
        "Limits: `ulimit -n` (open files); 'Too many open files' usually means a leak or a low limit."
      ],
      code: `top -H -p 4242                            # which threads of PID 4242 use CPU?
printf '%x\\n' 4251                         # thread id → hex, to find it in the thread dump
jcmd 4242 Thread.print > threads.txt       # thread dump (look for nid=0x109b)
ss -tan | awk '{print $1}' | sort | uniq -c   # count connections by state (TIME-WAIT, ESTAB...)
lsof -p 4242 | wc -l                       # how many files/sockets are open?
grep -c "ERROR" app.log                    # how many errors?
df -h && du -sh /var/log/*                 # is the disk full, and what's filling it?`,
      ask: [
        ["A Java service is using 100% CPU. How do you investigate?", "Find the process with `top`, then the hot threads with `top -H -p <pid>`. Convert the busy thread ids to hex and find them (as `nid`) in a thread dump from `jcmd <pid> Thread.print`, which shows what code they're running. Often it's an infinite loop, heavy GC (check GC logs), or a regex or serialization hotspot."],
        ["How do you check which process is listening on a port?", "`ss -tlnp | grep 8080` (or the older `netstat -tlnp`) shows listening TCP sockets with the owning process. `lsof -i :8080` works too."],
        ["How do you find what's filling the disk?", "`df -h` shows which filesystem is full, then `du -sh /path/*` drills into the biggest directories. Usual suspects are logs without rotation, heap dumps, and old Docker images."],
        ["What does 'Too many open files' mean?", "The process hit its file descriptor limit — and sockets count as files. Check the limit with `ulimit -n` and how many are open with `lsof -p <pid>`. Usually it's a leak, like streams or HTTP connections not being closed; sometimes the limit is just too low for a busy server."]
      ],
      follow: [
        ["What is the difference between kill, kill -9 and kill -15?", "`kill <pid>` sends SIGTERM (15) by default, which lets the process shut down cleanly. `kill -9` sends SIGKILL, which ends it immediately with no cleanup. Use -9 only when the process won't respond to SIGTERM."],
        ["What does load average mean?", "The average number of tasks running or waiting to run (and on Linux, waiting on disk I/O) over 1, 5 and 15 minutes. Compare it with the number of CPU cores: a load of 8 on 4 cores means work is queuing."]
      ],
      gotcha: "Many TIME_WAIT connections usually point to an HTTP client opening a new connection per request. Reuse connections with a pooled client instead of tuning kernel settings first."
    }
  ]
};
