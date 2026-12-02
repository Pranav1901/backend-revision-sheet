// High-level design — scaling building blocks and classic system designs
// Same card format as java.js. Wrap code words in `backticks` inside text.
// Optional `tip` field: a real-work tip, shown as "At work".

export default {
  id: "hld",
  name: "HLD",
  cards: [
    {
      id: "h-approach", p: 1,
      title: "How to approach a system design interview",
      line: "Clarify requirements, estimate the scale, define the API and data model, draw the high-level design, then go deep on the hardest parts and talk through the trade-offs.",
      pts: [
        "Functional requirements (what it does) and non-functional ones (scale, latency, availability, consistency).",
        "Back-of-the-envelope: 1 day ≈ 86,400 s ≈ 10⁵ s, so 1M requests/day ≈ 12/s on average; peak ≈ 2–5× average.",
        "API first (the main endpoints), then the data model and storage choice.",
        "High-level boxes: client → load balancer / gateway → services → cache → database, plus queues for async work.",
        "Deep dive on one or two bottlenecks: hot keys, fan-out, consistency, failure handling.",
        "Always state the trade-offs — there's no single right answer."
      ],
      code: `Rough numbers worth remembering
  Main memory access            ~100 ns       Same-datacenter round trip    ~0.5 ms
  SSD random read               ~100 µs       Cross-continent round trip    ~100-150 ms
  Redis GET over the network    < 1 ms        Indexed DB query              ~1-10 ms

  1M/day ≈ 12/s      100M/day ≈ 1,200/s      1 KB × 100M/day ≈ 100 GB/day ≈ 36 TB/year`,
      ask: [
        ["How do you approach a system design question?", "First I clarify the functional and non-functional requirements and the expected scale. Then I estimate traffic and storage, sketch the API and data model, and draw a high-level design. After that I go deep on the hardest parts — the bottleneck, consistency, failures — and explain the trade-offs of each choice."],
        ["What are functional and non-functional requirements?", "Functional requirements are what the system does — 'users can shorten a URL and get redirected'. Non-functional requirements are how well it does it — latency, availability (like 99.9%), consistency, durability, scale and cost. The non-functional ones usually drive the architecture."],
        ["How do you do back-of-the-envelope estimation?", "Start from users and actions: daily active users × actions per user gives requests per day. Divide by about 100,000 seconds for requests per second, and multiply by 2–5 for the peak. Multiply by object size for storage per day and per year, and round aggressively — the point is the order of magnitude."]
      ],
      follow: [
        ["What would you add with more time?", "Name the next risks: monitoring and alerting, failure scenarios (a region down, a slow dependency), security and abuse, data retention and cost. It shows you think beyond the happy path."]
      ],
      gotcha: "Drawing boxes before asking about scale and requirements. A design for 100 requests per second and one for 100,000 look very different."
    },
    {
      id: "h-scaling", p: 1,
      title: "Scaling and load balancing",
      line: "Scaling up (a bigger machine) is simple but limited. Scaling out (more machines) needs stateless services and a load balancer in front.",
      pts: [
        "Vertical scaling: more CPU and RAM. Easy, but there's a ceiling and it's a single point of failure.",
        "Horizontal scaling: more instances. Needs stateless services — sessions in Redis or tokens, files in object storage.",
        "L4 load balancer: routes by IP and port (fast). L7: routes by HTTP path, headers or cookies (smarter).",
        "Algorithms: round robin, weighted, least connections, IP hash or consistent hashing.",
        "Health checks remove bad instances; autoscaling adds instances based on CPU, latency or queue length.",
        "Scale the database with caching, then read replicas, then partitioning or sharding."
      ],
      ask: [
        ["Vertical vs horizontal scaling?", "Vertical scaling means a bigger machine — more CPU or memory. It's simple and needs no code changes, but it has a hard limit and one machine is a single point of failure. Horizontal scaling adds more machines behind a load balancer; it scales further and survives failures, but the app must be stateless and data must be shared or partitioned."],
        ["What does a load balancer do, and which algorithms does it use?", "It spreads incoming requests across healthy instances and takes failed ones out using health checks. Common algorithms are round robin, weighted round robin, least connections, and hashing on the client IP or a key when the same client should reach the same server."],
        ["L4 vs L7 load balancing?", "L4 works at the transport level — it sees IPs and ports and forwards TCP connections, so it's very fast. L7 understands HTTP — it can route by path or header, terminate TLS and add headers. Most web apps use L7, like an AWS ALB, NGINX or a Kubernetes ingress."],
        ["How do you make a service stateless?", "Don't keep user data in server memory between requests. Store sessions in Redis or use JWTs, put uploaded files in object storage like S3, and keep caches shared or safe to lose. Then any instance can serve any request, and you can add or remove instances freely."]
      ],
      follow: [
        ["What are sticky sessions, and why avoid them?", "The load balancer sends a user to the same server every time, usually via a cookie, so in-memory sessions keep working. But the load becomes uneven, and if that server dies the user's session is lost. Moving state out of the server is better."],
        ["How does autoscaling decide when to scale?", "From metrics: CPU, memory, request latency, or for consumers the queue length or Kafka lag. Scale out quickly when a threshold is crossed and scale in slowly to avoid flapping. And check that the database and downstream services can handle the extra instances."]
      ],
      gotcha: "Adding app instances doesn't help if the database is the bottleneck — and it can make things worse by opening more connections."
    },
    {
      id: "h-caching", p: 1,
      title: "Caching strategies",
      line: "Caching keeps hot data in fast storage to cut latency and database load. The hard parts are keeping it fresh and surviving misses under heavy load.",
      pts: [
        "Cache-aside: the app reads the cache, and on a miss reads the database and fills the cache. The most common pattern.",
        "Write-through: write to cache and database together. Write-behind: write to the cache and flush to the database later (fast, but can lose data).",
        "Invalidation: a TTL, delete-on-write, or events. Delete the cache entry after updating the database, rather than updating it.",
        "Eviction policies: LRU, LFU, TTL-based.",
        "Layers: browser → CDN → app (Caffeine) → distributed cache (Redis) → database.",
        "Cache stampede: a hot key expires and thousands of requests hit the database at once — use a lock or early refresh, and add jitter to TTLs."
      ],
      code: `// Cache-aside with Spring
@Cacheable(cacheNames = "product", key = "#id")       // read: cache first, database on a miss
public Product find(long id) { return repo.findById(id).orElseThrow(); }

@CacheEvict(cacheNames = "product", key = "#p.id")     // write: update the DB, then drop the entry
@Transactional
public Product update(Product p) { return repo.save(p); }

// application.yml: spring.cache.type=redis, spring.cache.redis.time-to-live=10m`,
      ask: [
        ["What caching strategies do you know?", "Cache-aside: the app checks the cache, and on a miss loads from the database and stores the result — the most common. Write-through: every write goes to the cache and the database together, so the cache stays fresh. Write-behind: writes go to the cache and are flushed to the database later — fast, but data can be lost. Read-through is like cache-aside, except the cache library loads from the database itself."],
        ["How do you keep the cache consistent with the database?", "Give entries a TTL so stale data eventually expires, and delete the cache entry whenever the data changes, after the database write commits. For data changed by other services, invalidate from change events (Kafka or CDC). Accept that a cache is eventually consistent, and don't cache data that must always be exact, like balances."],
        ["What is a cache stampede, and how do you prevent it?", "When a popular key expires, many requests miss at the same moment and all hit the database together. Let only one request rebuild the key (a lock or request coalescing) while the others wait or get the old value, refresh hot keys before they expire, and add random jitter to TTLs so keys don't all expire together."],
        ["What should you cache, and what shouldn't you?", "Cache data that's read often, changes rarely, and is expensive to compute or fetch — product details, config, reference data, rendered pages. Don't cache data that changes constantly, must always be exact, or is rarely read twice."]
      ],
      follow: [
        ["Why delete the cache entry on update instead of writing the new value?", "With two concurrent updates, the cache writes can happen in a different order from the database writes, leaving the older value in the cache. Deleting is safer: the next read loads whatever is committed. A small race still exists, so a TTL is a good safety net."],
        ["Local cache vs distributed cache?", "A local in-process cache like Caffeine is the fastest — no network — but each instance has its own copy, so they can disagree, and memory is duplicated. A distributed cache like Redis is shared across instances, at the cost of a network hop. Many systems use both: a small local cache in front of Redis."],
        ["What is a CDN?", "A content delivery network caches static content — images, JavaScript, CSS, video — and sometimes API responses on servers close to users. It cuts latency and takes a huge load off your own servers."]
      ],
      gotcha: "Cache 'not found' results too, with a short TTL. Otherwise repeated lookups for ids that don't exist all go straight to the database (cache penetration)."
    },
    {
      id: "h-redis", p: 1,
      title: "Redis",
      line: "Redis is an in-memory data store with rich data structures. It's used as a cache, session store, rate limiter, leaderboard, distributed lock and lightweight queue.",
      pts: [
        "Data types: string, hash, list, set, sorted set (leaderboards, feeds), stream, plus bitmaps and HyperLogLog.",
        "Commands run one at a time on a single thread (network I/O can use extra threads since Redis 6), so each command is atomic. Use Lua scripts or `MULTI/EXEC` for multi-step atomicity.",
        "Persistence: RDB snapshots and/or AOF (an append-only log). It's still mainly a cache — plan for data loss.",
        "When memory is full: `noeviction` (the default), `allkeys-lru`, `allkeys-lfu`, `volatile-ttl` and others.",
        "Scaling: replicas plus Sentinel for failover; Redis Cluster spreads keys over 16,384 hash slots.",
        "Redis changed its license in 2024; Valkey is the open-source fork that many cloud providers now offer."
      ],
      code: `SET session:abc123 "{...}" EX 1800        # value with a 30-minute TTL
INCR rate:user42:202611301205              # counter for a fixed-window rate limit
EXPIRE rate:user42:202611301205 60
ZADD leaderboard 4200 "player:7"           # sorted set: score → member
ZREVRANGE leaderboard 0 9 WITHSCORES       # top 10
SET lock:order:42 <random-token> NX PX 30000   # lock only if absent, expires in 30 s`,
      ask: [
        ["What is Redis, and what have you used it for?", "An in-memory key-value store with data structures like hashes, lists, sets and sorted sets, and sub-millisecond latency. I've used it as a cache in front of the database, for sessions, for rate-limit counters, and for distributed locks."],
        ["Why is Redis so fast, and is it single-threaded?", "All data is in memory, the data structures are simple and efficient, and commands run on a single thread, so there's no locking overhead. Since Redis 6, network I/O can use extra threads, but commands still run one at a time — which also makes each command atomic."],
        ["How does Redis persist data?", "Two options. RDB takes point-in-time snapshots — compact and fast to restart from, but you lose the writes since the last snapshot. AOF logs every write and replays it on restart — more durable (fsync every second is common) but larger. Many setups use both."],
        ["Redis vs Memcached?", "Memcached is a simple, multi-threaded cache for strings. Redis has rich data types, persistence, replication, clustering, pub/sub, Lua scripting and streams. Today Redis (or Valkey) is the usual choice unless you only need a plain cache."]
      ],
      follow: [
        ["How do you build a distributed lock with Redis?", "`SET lock:key <random-token> NX PX 30000` sets the key only if it's absent, with an expiry so a crashed holder can't block forever. Release it with a Lua script that deletes the key only if the token still matches, so you never delete someone else's lock. Redisson implements this properly, including lock renewal."],
        ["What are the limits of a Redis lock?", "If the holder pauses longer than the TTL — a long GC pause or a network stall — the lock expires and someone else gets it, so two processes think they hold it. For correctness-critical work, also use a fencing token or a database constraint so the second writer is rejected."],
        ["How does Redis Cluster distribute keys?", "Keys are hashed into 16,384 slots, and the slots are spread across the primary nodes, each with replicas. Commands on several keys only work when all the keys are in one slot — use hash tags like `{user42}:cart` to keep related keys together."]
      ],
      gotcha: "`KEYS *` on a production Redis blocks the single command thread while it scans everything. Use `SCAN` instead."
    },
    {
      id: "h-cap", p: 1,
      title: "CAP theorem and consistency models",
      line: "In a distributed system, when the network splits you must choose: refuse some requests to stay consistent (CP), or keep answering and risk stale data (AP).",
      pts: [
        "C: every read sees the latest write. A: every request gets a non-error response. P: the system keeps working through network partitions.",
        "Partitions will happen, so the real choice during one is C or A.",
        "CP examples: ZooKeeper and etcd. AP examples: Cassandra and DynamoDB (in their default modes), DNS.",
        "PACELC: if Partition → A or C; Else → Latency or Consistency. Strong consistency costs latency even without failures.",
        "Consistency models: strong, read-your-writes, monotonic reads, eventual.",
        "Many databases let you tune it per query — Cassandra `QUORUM` vs `ONE`."
      ],
      ask: [
        ["What is the CAP theorem?", "It says a distributed data system can't guarantee Consistency, Availability and Partition tolerance all at once. Network partitions can't be avoided, so when one happens you choose: stay consistent by rejecting some requests, or stay available and possibly return stale data."],
        ["Give examples of CP and AP systems.", "CP: ZooKeeper and etcd — without a majority they stop accepting writes rather than risk inconsistency. AP: Cassandra and DynamoDB in their default modes — every node keeps answering and replicas catch up later. A banking ledger leans CP; a social feed or a shopping cart can be AP."],
        ["What is eventual consistency?", "If no new writes happen, all replicas eventually return the same value — but for a short time, different replicas can give different answers. It's fine for likes, feeds and view counts; not for account balances or stock counts at checkout."]
      ],
      follow: [
        ["What is PACELC?", "An extension of CAP: if there's a Partition, choose Availability or Consistency; Else, in normal operation, choose Latency or Consistency. It captures that strong consistency costs latency even when nothing is broken, because replicas have to coordinate."],
        ["What is read-your-writes consistency, and how do you provide it?", "A user always sees their own updates, even if other users see them a bit later. Route that user's reads to the primary for a short time after a write, or pass the write's version and read from a replica that has caught up to it."],
        ["What are quorum reads and writes?", "With N replicas, a write waits for W acknowledgements and a read asks R replicas. If R + W > N, every read overlaps with the latest write, giving strong consistency — for example N=3, W=2, R=2. Lower values are faster and more available but can return stale data."]
      ],
      gotcha: "CAP's 'consistency' isn't ACID's 'consistency'. CAP is about replicas agreeing; ACID is about constraints holding."
    },
    {
      id: "h-sharding", p: 1,
      title: "Sharding and consistent hashing",
      line: "Sharding splits data across several databases by a shard key, so each holds part of the data and takes part of the load. Choosing the key is the most important decision.",
      pts: [
        "Range sharding (by date or id range): easy range queries, but recent data can make one shard hot.",
        "Hash sharding (`hash(key) % N`): an even spread, but range queries hit every shard and changing N moves most keys.",
        "Directory-based: a lookup table maps keys to shards — flexible, but the directory must be fast and reliable.",
        "Consistent hashing: keys and nodes on a ring; adding a node moves only about 1/N of the keys. Virtual nodes even out the load.",
        "A good shard key has many distinct values, spreads traffic evenly, and appears in most queries (like `user_id`).",
        "Costs: cross-shard joins and transactions, resharding, operational complexity. Try simpler options first."
      ],
      code: `// Consistent hashing with virtual nodes
class HashRing {
  private final TreeMap<Long, String> ring = new TreeMap<>();
  private final int vnodes = 100;

  void addNode(String node) {
    for (int i = 0; i < vnodes; i++) ring.put(hash(node + "#" + i), node);
  }
  void removeNode(String node) {
    for (int i = 0; i < vnodes; i++) ring.remove(hash(node + "#" + i));
  }
  String nodeFor(String key) {
    Map.Entry<Long, String> e = ring.ceilingEntry(hash(key));    // first node clockwise
    return (e != null ? e : ring.firstEntry()).getValue();       // wrap around the ring
  }
  private long hash(String s) { /* use a good hash, e.g. 64-bit murmur3 */ return s.hashCode(); }
}`,
      ask: [
        ["What is sharding, and when do you need it?", "Splitting one dataset across several database servers by a key, so each server stores and serves part of the data. You need it when a single database can't handle the write volume or data size, even after indexing, caching and read replicas. It's a big step, so it usually comes last."],
        ["How do you choose a shard key?", "Pick a key with many distinct values that spreads both data and traffic evenly, and that most queries include, so a query goes to just one shard. In multi-tenant or social apps, `tenant_id` or `user_id` is common. Avoid keys like a timestamp or country, where a few values get most of the traffic."],
        ["What is consistent hashing?", "Both servers and keys are hashed onto a ring, and each key belongs to the next server clockwise. When a server is added or removed, only the keys next to it move — about 1/N — instead of almost all keys, as with `hash % N`. Each server gets many virtual positions on the ring to keep the load even."],
        ["Partitioning vs sharding?", "Partitioning splits a table into pieces, often inside one database server. Sharding is partitioning across separate servers, so each shard is its own database. Sharding scales writes and storage further, but brings cross-shard query and transaction problems."]
      ],
      follow: [
        ["How do you handle queries that need data from every shard?", "Scatter-gather: send the query to every shard and merge the results — fine for rare admin queries, too slow for hot paths. Better to design so hot queries hit one shard, and feed a separate read store, like a search index or a data warehouse, for cross-shard reporting."],
        ["What is a hot shard, and how do you fix it?", "One shard gets far more traffic than the others — because of a celebrity user or a skewed key. Fix it by choosing a better key, splitting the hot key with a suffix, caching the hot data, or moving that tenant to its own shard."],
        ["How do you add shards without downtime?", "With consistent hashing or a directory, only some keys move. Copy those keys to the new shard while still writing to the old one (dual writes or CDC), switch reads and writes once it has caught up, then delete the old copies. Tools like Vitess or Citus automate much of this."]
      ],
      gotcha: "`hash(key) % N` looks fine until you go from 4 to 5 shards and about 80% of the keys have to move. Plan for resharding from the start."
    },
    {
      id: "h-unique-id", p: 2,
      title: "Unique ID generation in distributed systems",
      line: "You need ids that are unique across many servers, fast to generate, and ideally sortable by time. Snowflake-style ids and UUIDv7 are the usual answers.",
      pts: [
        "Database auto-increment: simple, but one database becomes a bottleneck and a single point of failure.",
        "UUIDv4: generated anywhere with no coordination, but 128 bits and random, so B-tree indexes suffer.",
        "UUIDv7 (RFC 9562): a time-ordered UUID — sortable and index-friendly.",
        "Snowflake (64 bits): 41 bits of timestamp (ms) + 10 bits of machine id + 12 bits of sequence → 4,096 ids per ms per machine.",
        "Ranges: each server reserves a block of ids from a central counter."
      ],
      code: `// Snowflake-style id:  | 41 bits time | 10 bits machine | 12 bits sequence |
class Snowflake {
  private static final long EPOCH = 1_704_067_200_000L;   // custom epoch: 2024-01-01
  private final long machineId;                            // 0..1023, unique per instance
  private long lastMs = -1, seq = 0;

  Snowflake(long machineId) { this.machineId = machineId; }

  synchronized long next() {
    long now = System.currentTimeMillis();
    if (now < lastMs) throw new IllegalStateException("clock moved backwards");
    if (now == lastMs) {
      seq = (seq + 1) & 4095;
      if (seq == 0) {                                      // 4,096 ids used this ms: wait for the next
        while ((now = System.currentTimeMillis()) <= lastMs) { }
      }
    } else {
      seq = 0;
    }
    lastMs = now;
    return ((now - EPOCH) << 22) | (machineId << 12) | seq;
  }
}`,
      ask: [
        ["How do you generate unique ids across many servers?", "Options: UUIDs (no coordination, but big and random), a central database sequence handed out in ranges, or Snowflake-style 64-bit ids built from a timestamp, a machine id and a per-millisecond counter. For most services I'd use Snowflake ids or UUIDv7, since both are unique without coordination and sortable by time."],
        ["How does Twitter's Snowflake work?", "A 64-bit id made of 41 bits of milliseconds since a custom epoch, 10 bits of machine id, and a 12-bit sequence that counts within the same millisecond. Each machine can make 4,096 ids per millisecond with no coordination, and the ids sort roughly by creation time."],
        ["Why not just use UUIDv4 as a primary key?", "It works, but it's 16 bytes and completely random. Inserts land all over the B-tree index, causing page splits and poor cache use, which slows writes on large tables. UUIDv7 keeps the benefits of a UUID but is time-ordered, so inserts append like an auto-increment."]
      ],
      follow: [
        ["What happens if the clock goes backwards?", "A Snowflake generator could produce duplicate ids. Detect it — the current time is less than the last timestamp — and either wait until the clock catches up or refuse to generate ids and alert. Run NTP so clocks drift smoothly instead of jumping."],
        ["How do you assign machine ids?", "From configuration, from a coordination service like ZooKeeper or etcd at startup, or from the pod's number in a Kubernetes StatefulSet. Two running instances must never share one."]
      ],
      gotcha: "Sequential ids in public URLs reveal how many orders or users you have. Use opaque ids in public APIs."
    },
    {
      id: "h-url-shortener", p: 1,
      title: "Design a URL shortener (like bit.ly)",
      line: "Generate a short unique code for each long URL, store the mapping, and redirect fast. It's read-heavy (often 100:1), so caching is the key to the redirect path.",
      pts: [
        "APIs: `POST /urls {longUrl}` → `{shortUrl}`; `GET /{code}` → a 301 or 302 redirect.",
        "Code: Base62 (a–z, A–Z, 0–9); 7 characters ≈ 3.5 trillion combinations.",
        "Id generation: a counter handed out in ranges per server (or Snowflake ids), then Base62-encoded. Or hash the URL, take 7 characters, and handle collisions.",
        "Storage: a key-value style table `code → long_url, created_at, expires_at, owner`. Easy to shard by code.",
        "Redirect path: CDN/edge → Redis cache → database. A small set of hot links gets most of the hits.",
        "Analytics: publish click events to Kafka asynchronously, so the redirect stays fast."
      ],
      code: `static final String ALPHABET = "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ";

static String toBase62(long id) {
  StringBuilder sb = new StringBuilder();
  do {
    sb.append(ALPHABET.charAt((int) (id % 62)));
    id /= 62;
  } while (id > 0);
  return sb.reverse().toString();
}
// id 125 → "21";  ids up to 62^7 ≈ 3.5 trillion fit in 7 characters`,
      ask: [
        ["Design a URL shortener.", "Two APIs: create a short URL, and redirect from the code to the long URL. I generate a unique numeric id (counter ranges per server or Snowflake ids), Base62-encode it to a 7-character code, and store code → long URL in a key-value table. Redirects go through a Redis cache since reads far outnumber writes, and click analytics go to Kafka asynchronously."],
        ["How do you generate unique short codes?", "Counter-based: each app server takes a block of ids, say 1,000 at a time, from a central counter or database sequence and Base62-encodes them — no collisions and no coordination per request. Hash-based: hash the long URL and take the first 7 characters, checking for collisions and retrying with a salt. Counters are simpler and collision-free; hashing gives the same code for the same URL."],
        ["301 or 302 redirect?", "301 (permanent) lets browsers cache the redirect, which saves load, but repeat clicks never reach you, so you lose analytics. 302 (temporary) sends every click through your service. Most shorteners use 302 when they track clicks."],
        ["How do you scale the redirect path?", "Cache hot codes in Redis, and even at a CDN edge, since a few links get most of the traffic. The database only sees cache misses, and since every lookup is by one key, it shards easily by code. Add read replicas if needed."]
      ],
      follow: [
        ["How do you handle custom aliases and expiry?", "Custom aliases go into the same table; insert with a unique constraint and reject the request if the alias is taken. Store an expiry date, return 404 or 410 for expired codes, and clean them up with a background job."],
        ["How do you stop abuse?", "Rate-limit creation per user or IP, require login for high volume, and check long URLs against malware and phishing lists before shortening. Sequential codes are guessable, so if links should be private, add randomness to the code."],
        ["How would you estimate the storage?", "Say 100M new URLs a month at about 500 bytes each with metadata: that's 50 GB a month, about 600 GB a year, and a few TB over 5 years. A sharded key-value store, or even a well-partitioned relational database, handles that easily."]
      ],
      gotcha: "Using auto-increment ids directly makes codes predictable — anyone can walk through all your links. Shuffle the ids or add random bits if links shouldn't be discoverable."
    },
    {
      id: "h-notification", p: 1,
      title: "Design a notification system",
      line: "Services ask a notification service to notify a user. It checks preferences, renders the template, and pushes the message through queues to channel workers (email, SMS, push) that retry on failure.",
      pts: [
        "API: `POST /notifications {userId, type, data, channels, idempotencyKey}` — callers don't know about providers.",
        "Notification service: validate, check user preferences and opt-outs, rate-limit per user, render the template.",
        "One Kafka topic (or queue) per channel → workers call the providers: email (SES, SendGrid), SMS gateways, push (FCM, APNs).",
        "Retries with backoff on provider failures, a DLQ after the last attempt, and a backup provider if one is down.",
        "An idempotency key so a retried request doesn't send twice.",
        "Store each notification's status (queued, sent, delivered, failed) for tracking and in-app inboxes."
      ],
      ask: [
        ["Design a notification system.", "Other services call a notification API with the user, the event type and data. The service checks the user's preferences and limits, renders the right template, and publishes one message per channel to Kafka. Channel workers consume them and call the providers — email, SMS, push — with retries and a DLQ, and record the delivery status."],
        ["How do you make sure notifications aren't lost or sent twice?", "Save the request (or use an outbox) before acknowledging it, so nothing is lost if a service crashes. Kafka gives at-least-once delivery to the workers, so workers dedupe by notification id before calling the provider. The idempotency key on the API protects against callers retrying."],
        ["How do you handle a provider that's down or slow?", "Retry with exponential backoff and wrap provider calls in a circuit breaker. If one provider is down, fail over to a backup — a second SMS gateway, for example. Messages that still fail go to a DLQ for investigation."]
      ],
      follow: [
        ["How do you handle priorities, like OTPs vs marketing emails?", "Separate topics or queues per priority, with more consumers on the high-priority ones, so a big marketing campaign never delays an OTP. Time-sensitive messages also get a TTL — an OTP that arrives 10 minutes late is useless, so drop it."],
        ["How do you avoid spamming users?", "Respect preferences and opt-outs, rate-limit per user and channel, respect quiet hours in the user's time zone, and batch low-priority notifications into digests."],
        ["How do you send a campaign to 10 million users?", "Don't call the API 10 million times synchronously. A campaign job expands the audience in batches and publishes to Kafka, and the channel workers scale out — limited by the providers' rate limits, which you must respect with throttling."]
      ],
      gotcha: "Calling the email provider synchronously inside the user's request (like registration) makes the request slow, and makes it fail whenever the provider fails. Always go through a queue."
    },
    {
      id: "h-chat", p: 1,
      title: "Design a chat system (like WhatsApp)",
      line: "Clients keep a WebSocket open to chat servers. Messages are stored, routed to the recipient's server if they're online or sent as a push notification if not, with delivery receipts.",
      pts: [
        "WebSockets for real-time two-way messaging; a load balancer spreads connections across chat servers.",
        "Routing: a registry in Redis maps `userId → chat server`; servers forward messages to each other through a message bus.",
        "Storage: a write-heavy store (Cassandra or similar), partitioned by `conversation_id`, ordered by a time-sortable message id.",
        "Order within a conversation comes from server-assigned ids (Snowflake or a per-conversation sequence).",
        "Offline users: store the message, send a push via FCM/APNs, and deliver from the last seen id on reconnect.",
        "Receipts: sent → delivered → read, sent back to the sender as small events."
      ],
      ask: [
        ["Design a chat application like WhatsApp.", "Clients connect to chat servers over WebSockets. When A sends a message, the server assigns an id, stores it in a message store partitioned by conversation, and looks up which server B is connected to; it forwards the message there, or sends a push notification if B is offline. B acknowledges it, and a 'delivered' receipt goes back to A."],
        ["Why WebSockets and not HTTP polling?", "Chat needs the server to push messages instantly. Polling either wastes requests or adds delay, and long polling is clumsy at scale. A WebSocket is one long-lived two-way connection, so messages flow both ways with very little overhead."],
        ["How do you store the messages?", "In a write-heavy, horizontally scalable store like Cassandra, with the conversation id as the partition key and a time-sortable message id as the clustering key. Loading a chat is then a single-partition read of the latest N messages, which is fast."],
        ["How do you keep messages in order?", "Order only matters within a conversation. The server gives each message an increasing id (Snowflake or a per-conversation sequence), and clients sort by it. Client timestamps aren't reliable, because device clocks differ."]
      ],
      follow: [
        ["How do group chats work?", "For small groups, the server fans out: it looks up the members and routes the message to each member's server, while storing the message once for the conversation. For very large groups or channels, members pull from the conversation instead of getting a push per member."],
        ["How does a client catch up after being offline?", "It remembers the last message id it received in each conversation and asks for everything after it when it reconnects. Because ids are ordered, that's a simple range query on the conversation's partition."],
        ["How do you show online status?", "Clients send heartbeats over the WebSocket, and the server keeps `lastSeen` in Redis with a TTL — the user is online while the key exists. Status changes are sent only to the user's contacts, and they're throttled, because status flips very often."]
      ],
      gotcha: "Holding millions of WebSocket connections makes chat servers stateful. Plan for reconnect storms when a server restarts — clients should reconnect after a random delay."
    },
    {
      id: "h-news-feed", p: 2,
      title: "Design a news feed (like Twitter or Instagram)",
      line: "The key decision is fan-out: build each follower's feed when a post is created (push), or when the feed is read (pull). Real systems mix both.",
      pts: [
        "Fan-out on write (push): when someone posts, add the post id to every follower's feed list. Fast reads, expensive writes for accounts with many followers.",
        "Fan-out on read (pull): when the feed is read, fetch recent posts from everyone the user follows and merge them. Cheap writes, slow reads.",
        "Hybrid: push for normal users, pull for celebrities, merged at read time.",
        "Feed cache: a Redis sorted set of post ids per user, scored by time, trimmed to the latest few hundred.",
        "Load the full posts from a post cache by id; paginate with a cursor (the last post id).",
        "Ranking can be added later by scoring candidate posts at read time."
      ],
      ask: [
        ["Design a news feed.", "Posts are stored by a post service. When someone posts, a fan-out worker (fed by Kafka) adds the post id to each follower's feed cache — a Redis sorted set ordered by time. Reading the feed fetches the top ids from Redis and loads the post details from a cache. For celebrities with millions of followers we skip the push and merge their posts in at read time."],
        ["Fan-out on write vs fan-out on read?", "Fan-out on write builds each follower's feed when a post is made, so reads are fast, but one celebrity post means millions of writes. Fan-out on read builds the feed when the user opens it, so writes are cheap but reads are slow for users who follow many accounts. The hybrid uses push for most users and pull for very popular accounts."],
        ["How do you paginate a feed?", "With a cursor: return the last post's id or score, and the next request asks for items after it. Offset pagination breaks when new posts arrive at the top — you'd see duplicates or skip items."]
      ],
      follow: [
        ["What about users who haven't logged in for months?", "Don't keep feeds warm for inactive users — it wastes memory and fan-out work. Skip them during fan-out, and build their feed on demand (pull) when they come back."],
        ["How would you add ranking?", "Fetch a few hundred candidate posts from the feed cache, score them with a ranking model using signals like recency, engagement and how much the user interacts with the author, then sort and return the top ones. Ranking happens at read time, so the fan-out stays simple."]
      ],
      gotcha: "Storing full post objects in every follower's feed multiplies storage and makes edits and deletes painful. Store only ids in feeds, and load the posts separately."
    },
    {
      id: "h-payment", p: 1,
      title: "Design a payment system",
      line: "Correctness beats speed: never charge twice, never lose money. Use idempotency keys, a state machine per payment, a double-entry ledger, and reconciliation with the payment provider.",
      pts: [
        "Flow: client → payment service (idempotency key) → payment saved as `PENDING` → call the provider (Stripe, Razorpay, a bank) → `SUCCEEDED` or `FAILED` from the response or a webhook.",
        "Idempotency at every hop: client → our API, our API → the provider (send our payment id as their idempotency key), and webhook handling.",
        "Double-entry ledger: every movement is a debit and a credit that sum to zero. Entries are append-only, never updated.",
        "Unknown outcomes (timeouts) stay `PENDING` until you ask the provider or get its webhook — never retry blindly with a new id.",
        "Daily reconciliation: compare our ledger with the provider's settlement file and flag mismatches.",
        "Events like `PaymentSucceeded` go out through an outbox to Kafka, for orders, notifications and accounting."
      ],
      code: `-- double-entry: a 500 payment from a customer to a merchant
INSERT INTO ledger_entry (txn_id, account, direction, amount) VALUES
  ('t-9f2', 'customer:42', 'DEBIT',  500.00),
  ('t-9f2', 'merchant:7',  'CREDIT', 500.00);
-- rule: for every txn_id, total debits = total credits; balances are derived from the entries`,
      ask: [
        ["Design a payment system.", "The payment service takes requests with an idempotency key, saves a payment as PENDING, and calls the payment provider with our payment id as their idempotency key. The result — from the response or a webhook — moves the payment to SUCCEEDED or FAILED, writes double-entry ledger records, and publishes an event through the outbox. A daily job reconciles our records with the provider's settlement report."],
        ["How do you avoid charging a customer twice?", "Idempotency end to end: the client sends an idempotency key, we store it with a unique constraint and return the saved result for repeats, and we pass our payment id to the provider so their side dedupes too. On a timeout we never create a new charge; we ask the provider for the status of the same payment."],
        ["What is a double-entry ledger, and why use it?", "Every money movement is recorded as at least two entries — a debit from one account and a credit to another — that sum to zero. Entries are only ever added, so there's a full audit trail, and balances are calculated from them. If the books don't balance, you know straight away that something is wrong."],
        ["What happens if the call to the payment provider times out?", "The outcome is unknown — the customer may or may not have been charged. Keep the payment PENDING, then check its status with the provider (polling with backoff) or wait for the webhook. Only mark it succeeded or failed once you have a definite answer."]
      ],
      follow: [
        ["How do you handle webhooks from the provider?", "Verify the signature, store the raw event, and process it idempotently by event id, because providers retry webhooks. Webhooks can arrive out of order, or even before our own API call returns, so apply them through the payment's state machine and ignore invalid transitions."],
        ["What is reconciliation?", "Comparing our records with an external source of truth — the provider's or bank's settlement files — usually daily. It catches payments stuck in PENDING, amount mismatches, and money movements we don't know about. Mismatches go to a queue for the finance team or automated fixes."],
        ["Why store money as BigDecimal or as integer minor units?", "Floating-point types like `double` can't represent many decimal amounts exactly, so totals drift by fractions of a paisa. Use `BigDecimal` with explicit rounding, or store amounts as `long` minor units (paise or cents), together with a currency code."]
      ],
      gotcha: "Updating a `balance` column in place without a ledger leaves no history — when it's wrong, you can't explain why. Derive balances from append-only entries, and cache them if needed.",
      tip: "Banking mainframes have done double-entry bookkeeping and nightly reconciliation for decades. When migrating, keep those controls — and use the old system's reconciliation reports to prove the new system matches."
    }
  ]
};
