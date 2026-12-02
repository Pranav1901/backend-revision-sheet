// Microservices
// Same card format as java.js. Wrap code words in `backticks` inside text.
// Optional `tip` field: a real-work tip, shown as "At work".

export default {
  id: "microservices",
  name: "Microservices",
  cards: [
    {
      id: "m-basics", p: 1,
      title: "Microservices vs monolith",
      line: "Microservices split an app into small services that each own one business area and its data, and can be deployed on their own. You trade simple code for a harder distributed system.",
      pts: [
        "Each service: one business capability, its own database, deployed and scaled independently.",
        "Pros: teams release independently, you scale only the busy parts, failures stay contained, each service can use the tech that fits.",
        "Cons: network calls fail, data is only eventually consistent, debugging is harder, and you need more infrastructure (CI/CD, monitoring, tracing).",
        "Database per service: no other service reads your tables. They use your API or your events.",
        "Split by business capability (DDD bounded contexts), not by technical layer.",
        "A modular monolith is often the right start; split when team size or scaling really needs it."
      ],
      ask: [
        ["What are microservices, and how are they different from a monolith?", "A monolith is one deployable app with one database. Microservices split it into small services, each owning one business area and its data, talking over the network. You get independent deploys and scaling, but you pay with network failures, eventual consistency and more operations work."],
        ["What are the advantages and disadvantages of microservices?", "Advantages: independent deploys, scaling only what needs it, smaller codebases per team, and failures that stay isolated. Disadvantages: distributed transactions, network latency and failures, harder debugging and testing, and you need good CI/CD, monitoring and tracing in place."],
        ["How do you decide service boundaries?", "By business capability, using DDD bounded contexts — orders, payments, inventory — not by technical layer. A good boundary means most changes touch only one service, and services don't need to call each other constantly to do their job."],
        ["Why should each service have its own database?", "To keep services loosely coupled. If two services share tables, a schema change in one breaks the other, and you can't deploy them separately. Other services get your data through your API or your events."]
      ],
      follow: [
        ["When would you NOT use microservices?", "For a small team, a new product whose domain isn't clear yet, or when you don't have CI/CD and monitoring in place. A well-structured modular monolith is cheaper to run, and you can split it later along its module boundaries."],
        ["How do you show data that lives in several services, like an order with customer details?", "API composition: one service or the gateway calls both and merges the results. Or keep a local read-only copy of the customer fields you need, updated from customer events. Never join directly against another service's database."],
        ["What is a distributed monolith?", "Services that are split technically but still tightly coupled: they share a database, must be deployed together, or call each other in long synchronous chains. You get all the costs of microservices and none of the benefits."]
      ],
      gotcha: "Splitting too fine ('nanoservices') turns one business action into ten network calls. If two services always change and deploy together, they should probably be one.",
      tip: "Mainframe migrations are rarely a big-bang rewrite. The usual route is the strangler fig: move one business capability at a time into a service, starting with ones that change often or are mostly reads."
    },
    {
      id: "m-communication", p: 1,
      title: "Communication between services",
      line: "Services talk synchronously (REST, gRPC — the caller waits) or asynchronously (Kafka, RabbitMQ — send and move on). Use sync when you need an answer now, async for events and long workflows.",
      pts: [
        "Sync REST: simple and familiar, but the caller depends on the other service being up and fast.",
        "gRPC: binary Protobuf over HTTP/2 — faster and strongly typed. Good for busy internal calls.",
        "Async messaging: loose coupling, absorbs traffic spikes, and the receiver can be down for a while. The cost is eventual consistency and harder debugging.",
        "HTTP clients in Spring: `RestClient`, declarative `@HttpExchange` interfaces, or OpenFeign (now feature-complete — Spring recommends HTTP interfaces for new code).",
        "Every sync call needs a timeout, and usually retries and a circuit breaker.",
        "Avoid long chains of sync calls: availability multiplies down (99.9% across 5 services ≈ 99.5%)."
      ],
      code: `// Declarative HTTP client (Spring 6+), backed by RestClient
@HttpExchange("/customers")
interface CustomerClient {
  @GetExchange("/{id}")
  CustomerDto get(@PathVariable String id);
}

@Bean
CustomerClient customerClient(RestClient.Builder builder) {
  RestClient rc = builder.baseUrl("http://customer-service").build();   // set timeouts on the builder too
  return HttpServiceProxyFactory.builderFor(RestClientAdapter.create(rc))
      .build().createClient(CustomerClient.class);
}`,
      ask: [
        ["How do microservices communicate with each other?", "Synchronously over REST or gRPC, where the caller waits for a response, or asynchronously through a message broker like Kafka or RabbitMQ, where the sender publishes and moves on. Most systems use both."],
        ["When do you choose sync vs async communication?", "Sync when the caller needs the answer to continue — like checking stock before confirming an order. Async to announce that something happened, like `OrderPlaced`, and for long workflows. Async keeps services decoupled, so a slow or down receiver doesn't break the sender."],
        ["REST vs gRPC?", "REST with JSON is readable, works everywhere and is easy to debug — good for public APIs. gRPC uses Protobuf over HTTP/2: smaller, faster, with generated typed clients and streaming. It suits busy internal calls, but browsers can't call it without a proxy."],
        ["Have you used Feign?", "Yes — OpenFeign gives a declarative client: an interface with `@FeignClient` and Spring MVC annotations, and Spring generates the HTTP calls. It's now feature-complete, so for new code Spring recommends its own HTTP interface clients (`@HttpExchange` on top of `RestClient`), which work the same way."]
      ],
      follow: [
        ["What problems do long synchronous call chains cause?", "Latency adds up, and availability multiplies down — five services at 99.9% each give about 99.5% for the whole chain. One slow service ties up threads in every caller above it. Use async events, caching, or let a service keep its own copy of the data it needs."],
        ["How do you handle a request that takes minutes?", "Don't keep the HTTP call open. Return 202 Accepted with a job id or status URL, do the work asynchronously, and let the client poll the status or get a callback or event when it's done."]
      ],
      gotcha: "Don't trust default HTTP client timeouts — some clients wait forever. Set connect and read timeouts on every client explicitly."
    },
    {
      id: "m-discovery", p: 2,
      title: "Service discovery and load balancing",
      line: "Services find each other by name, not by hard-coded IP. A registry like Eureka, or Kubernetes DNS, keeps track of which instances are alive.",
      pts: [
        "Instances come and go (autoscaling, restarts), so IPs change. Discovery maps a service name to the current healthy instances.",
        "Client-side discovery: the client asks the registry (Eureka) and picks an instance itself, using Spring Cloud LoadBalancer.",
        "Server-side discovery: the client calls one address, and a load balancer or Kubernetes Service picks an instance.",
        "On Kubernetes you usually don't need Eureka — `http://order-service` resolves through DNS to a Service that balances across ready pods.",
        "Health checks remove dead instances; readiness probes keep a pod out of rotation until it's ready."
      ],
      ask: [
        ["What is service discovery and why do you need it?", "In microservices, instances scale up and down and their addresses change, so you can't hard-code them. Service discovery keeps a live list of instances for each service name. A caller asks for 'payment-service' and gets a healthy instance."],
        ["Client-side vs server-side discovery?", "Client-side: the caller looks up instances in a registry like Eureka and load-balances itself, with Spring Cloud LoadBalancer. Server-side: the caller hits one address and a load balancer or Kubernetes Service picks the instance. Server-side keeps clients simpler."],
        ["How does Eureka work?", "Each service registers with the Eureka server at startup and sends a heartbeat every 30 seconds. Clients fetch and cache the registry, and pick an instance through a `@LoadBalanced` client. If heartbeats stop, the instance is removed after a while."]
      ],
      follow: [
        ["Do you need Eureka on Kubernetes?", "Usually not. A Kubernetes Service gives a stable DNS name and load-balances across ready pods, so `http://payment-service:8080` just works. Eureka mostly makes sense on VMs or in mixed environments."],
        ["What is Eureka's self-preservation mode?", "If many instances stop sending heartbeats at once, Eureka assumes a network problem rather than a mass failure, and stops removing instances. It would rather serve some stale entries than wipe the registry — it chooses availability over consistency."]
      ],
      gotcha: "Clients cache the registry, so an instance that just died can still get traffic for a short time. Retrying on another instance (for idempotent calls) covers that gap."
    },
    {
      id: "m-gateway", p: 1,
      title: "API gateway",
      line: "One entry point in front of all your services. It routes requests and handles shared concerns like auth, rate limiting, CORS and logging.",
      pts: [
        "Routing: `/api/orders/**` → order-service, `/api/payments/**` → payment-service.",
        "Shared concerns: token checks, rate limiting, CORS, request ids, TLS termination.",
        "Spring Cloud Gateway: each route has predicates (path, header, method) and filters (add header, retry, circuit breaker, rate limit).",
        "Backend for Frontend (BFF): a separate gateway per client type (web, mobile), shaped for what that client needs.",
        "Keep business logic out of the gateway.",
        "Run several instances, or the gateway becomes a single point of failure."
      ],
      code: `@Bean
RouteLocator routes(RouteLocatorBuilder rlb) {
  return rlb.routes()
      .route("orders", r -> r.path("/api/orders/**")
          .filters(f -> f
              .circuitBreaker(c -> c.setName("orders").setFallbackUri("forward:/fallback/orders"))
              .requestRateLimiter(rl -> rl.setRateLimiter(redisRateLimiter())))
          .uri("lb://order-service"))        // lb:// = pick an instance through discovery
      .build();
}

@Bean
RedisRateLimiter redisRateLimiter() {
  return new RedisRateLimiter(50, 100);      // 50 requests/sec, bursts up to 100
}`,
      ask: [
        ["What is an API gateway and why use it?", "It's the single entry point for clients. It routes each request to the right service and handles shared concerns — authentication, rate limiting, CORS, logging — in one place. Clients don't need to know where each service lives."],
        ["What does Spring Cloud Gateway do?", "It's Spring's API gateway. You define routes with predicates, like a path or header match, and filters, like adding headers, retries, circuit breakers or rate limiting. With `lb://service-name` it uses service discovery to pick an instance."],
        ["What is the difference between an API gateway and a load balancer?", "A load balancer spreads traffic across instances of one service, mostly at the network level. A gateway works at the API level: it routes by path to different services, checks tokens, rate-limits and changes requests. Usually a load balancer sits in front of the gateway instances."]
      ],
      follow: [
        ["What is the Backend for Frontend (BFF) pattern?", "A separate gateway per type of client — web, mobile, partners — each shaped for what that client needs, like combining several calls into one response for mobile. It stops one shared gateway from filling up with every client's special cases."],
        ["Should the gateway check JWTs, or each service?", "Both is the safe answer. The gateway rejects bad tokens early and saves load. Each service still checks the token and its own permissions, because internal traffic can reach it without passing through the gateway."],
        ["How does rate limiting at the gateway work?", "Usually a token bucket per client or API key, stored in Redis so all gateway instances share the count. Each request takes a token, tokens refill at a fixed rate, and when the bucket is empty the gateway returns 429 Too Many Requests."]
      ],
      gotcha: "Putting business rules or data merging in the gateway turns it into a new monolith that every team has to change. Keep it thin."
    },
    {
      id: "m-circuit", p: 1,
      title: "Circuit breaker (Resilience4j)",
      line: "When a downstream service keeps failing, stop calling it for a while and return a fallback. This stops one slow service from dragging down everything that calls it.",
      pts: [
        "Closed: calls go through and failures are counted. Open: calls fail immediately, with no network call. Half-open: a few trial calls decide whether to close again.",
        "Resilience4j opens the circuit when the failure rate (or slow-call rate) in a sliding window crosses a threshold. The default is 50%.",
        "Use it with timeouts, retries with backoff and a bulkhead. In Resilience4j, Retry wraps the circuit breaker by default.",
        "Fallback: cached data, a default value, or a clear error. Never a fake success.",
        "Hystrix is in maintenance mode. Resilience4j is the standard choice with Spring Boot 3."
      ],
      code: `@Service
class PricingClient {
  @CircuitBreaker(name = "pricing", fallbackMethod = "cachedPrice")
  @Retry(name = "pricing")
  public Price getPrice(String sku) {
    return restClient.get().uri("/prices/{sku}", sku).retrieve().body(Price.class);
  }

  // same parameters + the exception; runs when the call fails or the circuit is open
  private Price cachedPrice(String sku, Throwable ex) {
    return priceCache.get(sku);
  }
}

// application.yml
// resilience4j.circuitbreaker.instances.pricing:
//   failure-rate-threshold: 50
//   sliding-window-size: 20
//   wait-duration-in-open-state: 30s
//   permitted-number-of-calls-in-half-open-state: 3`,
      ask: [
        ["What is a circuit breaker and why do you need it?", "It's a wrapper around calls to another service. If too many calls fail, it 'opens' and fails fast for a while instead of calling the broken service. That protects the caller's threads and connections, and gives the downstream service time to recover."],
        ["Explain the three states of a circuit breaker.", "Closed is normal: calls go through and failures are counted. When the failure rate crosses the threshold it goes Open, and calls are rejected straight away. After a wait time it goes Half-open and lets a few test calls through — if they succeed it closes, if not it opens again."],
        ["What is the difference between retry and circuit breaker?", "Retry repeats a failed call because the failure might be temporary, like a network blip. A circuit breaker stops calling when failures keep happening. You usually use both: retry a couple of times with backoff, and let the breaker cut off calls if the service is really down."],
        ["How have you implemented a circuit breaker in Spring Boot?", "With Resilience4j: the `resilience4j-spring-boot3` dependency plus Spring AOP, `@CircuitBreaker` with a fallback method on the client call, and the thresholds in `application.yml`. Its state and metrics show up in Actuator, so we can alert when a circuit opens."]
      ],
      follow: [
        ["What is a bulkhead?", "It limits how many calls can go to one dependency at the same time, like the separate compartments in a ship. If the pricing service hangs, only its few slots are blocked, and the threads for other calls stay free."],
        ["How do you choose timeout values?", "Base them on the downstream service's normal p99 latency, with some headroom. The timeout times the number of retries has to fit inside your own caller's timeout, or the caller gives up before you're done."],
        ["What exception do you get when the circuit is open?", "Resilience4j throws `CallNotPermittedException`. You can have a separate fallback for it, so you can tell 'circuit open' apart from a real error from the service."]
      ],
      gotcha: "Without a timeout, a slow service never 'fails', so the breaker never opens — threads just pile up waiting. Always set connect and read timeouts, or a slow-call threshold.",
      tip: "In a mainframe-to-microservices migration, the new service often still calls the mainframe (through MQ or a CICS gateway) for some data. Wrap that call in a circuit breaker. Batch windows and maintenance outages happen, and a fallback like cached data or queueing the request keeps the new API up."
    },
    {
      id: "m-saga", p: 1,
      title: "Saga pattern (transactions across services)",
      line: "A saga splits one business transaction into a chain of local transactions, one per service. If a step fails, the earlier steps are undone with compensating actions.",
      pts: [
        "Each service commits its own local transaction, then publishes an event (or replies) to trigger the next step.",
        "A compensation is a new action that undoes the effect — refund the payment, release the stock. It is not a database rollback.",
        "Choreography: services react to each other's events. No central controller. Fine for 2–4 steps.",
        "Orchestration: one orchestrator tells each service what to do and tracks where the saga is. Easier to follow and debug for longer flows.",
        "Sagas have no isolation — other requests can see half-done work. Use states like `PENDING` so they know it isn't final.",
        "Each step must publish its event reliably (outbox pattern) and handle duplicate messages (be idempotent)."
      ],
      code: `// Orchestrated order saga (simplified).
// A real orchestrator saves each step's state so it can resume after a crash.
public void placeOrder(Order o) {
  orders.save(o.withStatus(PENDING));
  inventory.reserve(o);                    // step 1
  try {
    payments.charge(o);                    // step 2
    orders.save(o.withStatus(CONFIRMED));
  } catch (PaymentFailedException e) {
    inventory.release(o);                  // compensate step 1
    orders.save(o.withStatus(CANCELLED));
  }
}`,
      ask: [
        ["How do you handle a transaction that spans multiple microservices?", "Each service owns its own database, so one ACID transaction across them isn't possible. I use the Saga pattern: each service does its local transaction and triggers the next step. If a later step fails, compensating actions undo the earlier ones, so the system ends up consistent eventually."],
        ["What is a compensating transaction?", "An action that undoes the business effect of an earlier step — for example, a refund for a charge, or releasing reserved stock. The earlier step has already committed, so you can't roll it back; you have to do the opposite action."],
        ["What is the difference between choreography and orchestration?", "In choreography there's no central controller: each service listens for events and publishes its own, like `OrderCreated` → `StockReserved` → `PaymentDone`. In orchestration, one service (the orchestrator) calls each step and decides what happens next. Choreography is simpler for short flows; orchestration is easier to understand, monitor and change when there are many steps."]
      ],
      follow: [
        ["Why not use two-phase commit (2PC) across services?", "2PC holds locks in every service until the coordinator decides, so one slow or down service blocks the others. If the coordinator crashes at the wrong moment, participants stay stuck. Also, Kafka, most NoSQL databases and REST APIs don't take part in XA transactions."],
        ["What if a compensating action itself fails?", "Retry it, so it has to be idempotent. A compensation must eventually succeed — it can't be skipped. If it keeps failing after retries, park the saga in a failed state and alert someone to fix it by hand."],
        ["How do you deal with the lack of isolation in a saga?", "Use semantic locks: mark records as `PENDING` so other flows know they aren't final. Also order the steps so the ones that can't be undone, like shipping or sending an email, run last, after everything that might fail."]
      ],
      gotcha: "Don't put a step that can't be undone (sending an SMS, calling a partner bank) early in the saga. Run it after every step that might still fail.",
      tip: "With Kafka, choreography comes naturally: `OrderCreated` → inventory reserves stock → `StockReserved` → payment charges. Use the outbox pattern so a service's DB commit and its event can never get out of step."
    },
    {
      id: "m-outbox", p: 1,
      title: "Transactional outbox (the dual-write problem)",
      line: "You can't update your database and publish to Kafka in one atomic step. So write the event to an outbox table in the same DB transaction, and publish it from there.",
      pts: [
        "Dual write: `save(order)` then `kafka.send(event)` — either can fail without the other, and the DB and consumers disagree.",
        "Outbox: insert the event row in the same transaction as the business change. Both commit, or neither does.",
        "A relay publishes outbox rows to Kafka: a polling job, or CDC (Debezium reading the database log).",
        "The relay can publish an event twice (crash after send, before marking it done), so consumers must be idempotent.",
        "Use the aggregate id (like `orderId`) as the Kafka key to keep events for one entity in order."
      ],
      code: `@Transactional
public Order placeOrder(CreateOrderRequest req) {
  Order order = orders.save(Order.from(req));
  outbox.save(new OutboxEvent(            // same transaction as the order
      UUID.randomUUID(), "Order", order.getId().toString(),
      "OrderPlaced", toAvroBytes(order)));
  return order;
}

// Relay — simple polling version. Debezium CDC is the common production choice.
@Scheduled(fixedDelay = 500)
@Transactional
public void publishPending() {
  for (OutboxEvent e : outbox.findTop100ByPublishedFalseOrderByCreatedAt()) {
    kafka.send("orders", e.getAggregateId(), e.getPayload()).join();   // wait for the broker ack
    e.markPublished();
  }
}`,
      ask: [
        ["What is the dual-write problem?", "When one operation writes to two systems — say the database and Kafka — there's no shared transaction. If the DB commit succeeds and the Kafka send fails, or the other way round, the two disagree. Retrying doesn't fully fix it, because the app can crash between the two writes."],
        ["What is the transactional outbox pattern?", "Instead of publishing directly, the service inserts the event into an outbox table in the same DB transaction as the business change. A separate relay reads the outbox and publishes to Kafka, then marks the rows as sent. So an event goes out if and only if the change committed."],
        ["How do outbox events get to Kafka?", "Either a polling publisher that reads unsent rows every few hundred milliseconds, or change data capture — Debezium reads the database's transaction log and streams new outbox rows to Kafka. CDC has lower latency and doesn't load the database with polling queries."]
      ],
      follow: [
        ["Does the outbox give exactly-once delivery?", "No, at-least-once. The relay can crash after publishing but before marking the row, so the event goes out again. Consumers must deduplicate by event id."],
        ["Why not just send to Kafka from a @TransactionalEventListener(AFTER_COMMIT)?", "It sends only after the commit, which avoids events for rolled-back data. But if the app crashes or Kafka is down at that moment, the event is lost for good. The outbox keeps the event in the database until it's really published."],
        ["How do you run a polling relay on several instances?", "Lock the rows you're publishing with `SELECT ... FOR UPDATE SKIP LOCKED` so instances don't pick the same ones, or run the job on one instance using a lock like ShedLock. Delete published rows regularly so the table stays small."]
      ],
      gotcha: "If the relay publishes in parallel or retries out of order, consumers can see `OrderShipped` before `OrderPlaced`. Publish each aggregate's events in creation order, keyed by aggregate id.",
      tip: "CDC also works on legacy databases: tools like IBM's CDC for Db2 on z/OS can stream mainframe table changes into Kafka, so new services can react to mainframe data without changing the COBOL code."
    },
    {
      id: "m-idempotency", p: 1,
      title: "Idempotency and safe retries",
      line: "Networks fail and clients retry, so the same request can arrive twice. An idempotent operation gives the same result no matter how many times it runs.",
      pts: [
        "GET, PUT and DELETE are idempotent by design. POST (create, pay) is not — you make it idempotent with an idempotency key.",
        "The client sends an `Idempotency-Key` header (a UUID). The server stores the key with the response; a repeat gets the stored response instead of doing the work again.",
        "Store the key with a unique constraint, in the same transaction as the business change.",
        "Two concurrent requests with the same key: the unique constraint lets only one win; the other waits or gets 409.",
        "Kafka consumers need the same idea: dedupe on event id, because delivery is at-least-once."
      ],
      code: `@PostMapping("/payments")
ResponseEntity<PaymentDto> pay(@RequestHeader("Idempotency-Key") UUID key,
                               @Valid @RequestBody PaymentRequest req) {
  return idempotency.find(key)
      .map(saved -> ResponseEntity.status(saved.status()).body(saved.body()))   // repeat → same answer
      .orElseGet(() -> {
        PaymentDto result = payments.charge(req, key);  // saves key + result in one transaction;
        return ResponseEntity.status(201).body(result); // a concurrent duplicate hits the unique key
      });
}`,
      ask: [
        ["What is idempotency and why does it matter in microservices?", "An operation is idempotent if doing it twice has the same effect as doing it once. In microservices requests get retried — by clients, gateways, retry libraries and Kafka redelivery — so without idempotency a timeout can mean a customer is charged twice."],
        ["How do you make a POST endpoint idempotent?", "The client sends a unique `Idempotency-Key` header. The server saves the key and the result in the same transaction as the work, with a unique constraint on the key. If the same key comes again, it returns the saved result instead of processing again."],
        ["Which HTTP methods are idempotent?", "GET, HEAD, PUT, DELETE and OPTIONS. POST isn't, and PATCH isn't guaranteed to be. Idempotent doesn't mean the same response — a second DELETE may return 404 — just that the server ends up in the same state."]
      ],
      follow: [
        ["Two requests with the same idempotency key arrive at the same time. What happens?", "Both may pass the 'already processed?' check. The unique constraint on the key makes one insert fail; that request then returns the stored result, or 409 Conflict telling the client to retry. Some teams also take a short lock on the key in Redis."],
        ["How long do you keep idempotency keys?", "As long as clients might retry — commonly 24 hours to a few days — then delete them with a cleanup job or a Redis TTL. For payments, a business reference like the order number can act as a permanent natural key."],
        ["What if the same key comes with a different request body?", "That's a client bug. Store a hash of the request with the key, and if it doesn't match, reject the request with 422 or 409 instead of returning the old response."]
      ],
      gotcha: "Checking 'already processed?' and then processing, without a unique constraint, is a race condition — two retries can both pass the check.",
      tip: "Mainframe batch jobs re-run after an abend have the same problem. Design the Java replacement so that re-running a file or replaying a Kafka topic doesn't post twice — key on the business record id."
    },
    {
      id: "m-cqrs", p: 2,
      title: "CQRS and event sourcing",
      line: "CQRS uses separate models for writes (commands) and reads (queries). Event sourcing stores every change as an event instead of only the current state. They often go together, but they're separate ideas.",
      pts: [
        "CQRS: the write side checks rules and stores changes; the read side keeps views built for queries (maybe a separate table or Elasticsearch).",
        "Read views are updated from events, so they're eventually consistent — a read right after a write might be a little stale.",
        "Event sourcing: the current state is a replay of all events (`MoneyDeposited 100`, `MoneyWithdrawn 30`). You get a full audit trail and can rebuild any past state.",
        "Snapshots save you from replaying thousands of events every time.",
        "Both add complexity. Use them where reads and writes differ a lot, or where full history really matters."
      ],
      code: `sealed interface AccountEvent permits MoneyDeposited, MoneyWithdrawn {}
record MoneyDeposited(String accountId, BigDecimal amount, Instant at) implements AccountEvent {}
record MoneyWithdrawn(String accountId, BigDecimal amount, Instant at) implements AccountEvent {}

// Event sourcing: current balance = replay of all events
BigDecimal balance(List<AccountEvent> events) {
  BigDecimal b = BigDecimal.ZERO;
  for (AccountEvent e : events) {
    b = switch (e) {
      case MoneyDeposited d -> b.add(d.amount());
      case MoneyWithdrawn w -> b.subtract(w.amount());
    };
  }
  return b;
}
// CQRS read side: a Kafka consumer keeps an account_summary table up to date for fast queries`,
      ask: [
        ["What is CQRS?", "Command Query Responsibility Segregation: one model for writes and a different one for reads. The write side handles commands and business rules; the read side keeps views shaped exactly for the screens or APIs, updated from events. Each side can be scaled and tuned separately."],
        ["What is event sourcing?", "Instead of storing the current state, you store every change as an event that never changes, and get the current state by replaying them. You get a complete audit log and can rebuild the state at any point in time. It's common in banking and ledgers."],
        ["When would you use CQRS?", "When reads and writes are very different — many complex searches over data written in simple transactions, or reads that combine data from several services. For simple CRUD it's overkill."]
      ],
      follow: [
        ["How do you deal with eventual consistency in the read model?", "Return the result of the command directly to the user who made it, or include a version number and let the client wait until the read model catches up. Show 'processing' in the UI where it matters. Most users accept a delay of a second."],
        ["How do you change an event's structure in event sourcing?", "Old events are stored forever, so you never edit them. Make compatible changes, like new optional fields, or 'upcast' old events to the new shape when reading them. Schema Registry compatibility rules help with this on Kafka."],
        ["Is Kafka a good event store?", "It's great as the log for distributing events and building read models. As the only event store it's awkward: you can't easily load all events for one entity or check versions when appending. Many teams keep events in a database and publish them to Kafka."]
      ],
      gotcha: "CQRS doesn't require event sourcing, and event sourcing doesn't require CQRS. In an interview, say clearly which one you mean.",
      tip: "Mainframe systems often already work like this: a nightly batch builds read-optimised extract files from the master files. A CQRS read model is the real-time version of that."
    },
    {
      id: "m-tracing", p: 1,
      title: "Distributed tracing and observability",
      line: "One request touches many services. A trace id passed along with every call ties their logs and timings together, so you can see where the time went and what failed.",
      pts: [
        "Trace = one request end to end. Span = one step in it (an HTTP call, a DB query, a Kafka send). Each span has the trace id and its parent span id.",
        "The ids travel in headers — W3C `traceparent` by default — on HTTP calls and Kafka messages.",
        "Boot 3: Micrometer Tracing (with an OpenTelemetry or Brave bridge) replaced Spring Cloud Sleuth. Export to Zipkin, Jaeger, Tempo and others.",
        "Put the `traceId` in every log line, so you can find all logs for one request across services.",
        "Three pillars of observability: logs, metrics, traces. Sample traces in production (for example 10%) to control cost."
      ],
      code: `// pom: spring-boot-starter-actuator + micrometer-tracing-bridge-otel + opentelemetry-exporter-otlp
// application.yml
// management.tracing.sampling.probability: 0.1      # trace 10% of requests
// spring.kafka.template.observation-enabled: true    # trace context into Kafka headers
// spring.kafka.listener.observation-enabled: true    # and continue it in the consumer

// Boot adds traceId/spanId to log lines automatically once tracing is on.
// Clients built from Boot's RestClient.Builder / WebClient.Builder pass the trace on.`,
      ask: [
        ["What is distributed tracing?", "A way to follow one request across all the services it touches. The first service creates a trace id, every call passes it on in headers, and each service records spans with timings. A tool like Zipkin or Jaeger then shows the whole request as one timeline."],
        ["What are a trace id and a span id?", "The trace id is the same for the whole request across all services. A span id identifies one operation inside it — one HTTP call or DB query — and each span records its parent, which builds the tree."],
        ["How do you set up tracing in Spring Boot 3?", "Add Actuator, a Micrometer Tracing bridge (OpenTelemetry or Brave) and an exporter, and set the sampling rate. Boot then instruments the web layer, RestClient, WebClient and Kafka, and puts the trace id in the logs. Spring Cloud Sleuth was the old way, before Boot 3."],
        ["How do you debug a slow request across services?", "Search the tracing tool or the logs by trace id, look at the timeline to find the slowest span, then dig into that service's metrics and logs. Usually it's a slow query, a retry loop, or a call made in a loop that should be one batch call."]
      ],
      follow: [
        ["How does a trace continue through Kafka?", "The producer adds the trace context to the record headers, and the consumer reads it and continues the trace. In Spring Kafka you turn on observation for the template and the listener container; then the consumer's work shows up in the same trace."],
        ["Logs vs metrics vs traces?", "Metrics are numbers over time — request rate, error rate, latency percentiles — for dashboards and alerts. Logs are detailed records of single events. Traces show the path and timing of one request across services. Alert on metrics, then use traces and logs to find the cause."]
      ],
      gotcha: "If you create a client with `RestClient.create()` instead of injecting Boot's `RestClient.Builder`, it isn't instrumented, and the trace breaks at that hop."
    },
    {
      id: "m-config", p: 2,
      title: "Centralized configuration",
      line: "With many services and environments, config lives outside the code — in a config server, or in Kubernetes ConfigMaps and Secrets. The same image runs everywhere with different settings.",
      pts: [
        "Spring Cloud Config Server serves config from a Git repo per service and profile, like `order-service-prod.yml`.",
        "Services load it at startup with `spring.config.import=configserver:http://config:8888`.",
        "`@RefreshScope` beans reload after `/actuator/refresh`; Spring Cloud Bus sends the refresh to every instance.",
        "On Kubernetes: ConfigMaps for settings, Secrets for passwords, mounted as environment variables or files.",
        "Secrets belong in Vault or a cloud secret manager, not in Git."
      ],
      ask: [
        ["How do you manage configuration across many microservices?", "Keep it outside the code. Either a Spring Cloud Config Server backed by Git, so changes are versioned and reviewed, or Kubernetes ConfigMaps and Secrets. The image is the same in every environment; only the config changes."],
        ["What is Spring Cloud Config?", "A server that hands out configuration from a Git repository (or Vault, or a database) to services at startup, by application name and profile. Services connect with `spring.config.import=configserver:`. You get central, versioned config with history."],
        ["How do you refresh config without restarting?", "Mark beans with `@RefreshScope`, change the config, and call `/actuator/refresh` — those beans are recreated with the new values, and `@ConfigurationProperties` beans are re-bound. Spring Cloud Bus can broadcast the refresh to every instance through Kafka or RabbitMQ."]
      ],
      follow: [
        ["What happens if the config server is down when a service starts?", "If you imported it as `optional:configserver:`, the service starts with only its local defaults — maybe the wrong ones. Without `optional:`, startup fails, which is usually what you want. Add retry settings and run several config server instances."]
      ],
      gotcha: "`@RefreshScope` doesn't change things that are only read once at startup, like a connection pool's size or a Kafka consumer's group id."
    },
    {
      id: "m-strangler", p: 1,
      title: "Strangler fig pattern (migrating a legacy system)",
      line: "Replace a legacy system piece by piece: put a facade in front, move one capability at a time to new services, and route traffic over until the old system can be switched off.",
      pts: [
        "A facade (gateway or proxy) sits in front of the legacy system; clients only talk to the facade.",
        "Pick one capability, build it as a new service, switch its routes over. Repeat.",
        "Anti-corruption layer (ACL): translates between the legacy model (copybooks, fixed-width records, status codes) and your clean domain model.",
        "While both run, keep data in sync: CDC from the legacy database, events, or the new service owns the data and the legacy side reads it through an API.",
        "Run old and new in parallel and compare results before you cut over.",
        "It avoids the big-bang rewrite, which usually runs late and is risky."
      ],
      code: `// Anti-corruption layer: legacy fixed-width record → clean domain object
class LegacyAccountTranslator {
  Account toDomain(String rec) {                    // e.g. a record from MQ or a flat file
    String id      = rec.substring(0, 10).trim();
    String status  = rec.substring(10, 11);         // 'A' / 'C' in the old system
    BigDecimal bal = new BigDecimal(rec.substring(11, 24).trim())
                         .movePointLeft(2);         // PIC 9(11)V99: implied 2 decimals
    return new Account(id, "A".equals(status) ? ACTIVE : CLOSED, bal);
  }
}`,
      ask: [
        ["How would you migrate a monolith or mainframe system to microservices?", "Step by step, with the strangler fig pattern. Put a facade in front, pick one well-bounded capability, build it as a service, route its traffic over, and repeat. Each step is small and reversible, and the old system keeps running until nothing uses it."],
        ["What is an anti-corruption layer?", "A translation layer between a legacy system and the new services. It converts old formats, codes and concepts into the new domain model, so the legacy design doesn't leak into the new code. When the legacy part is retired, only the ACL has to go."],
        ["How do you choose what to migrate first?", "Something valuable but low-risk with clear boundaries: a capability that changes often, a read-heavy function, or one with few dependencies. Don't start with the core posting engine that everything else depends on."]
      ],
      follow: [
        ["How do you keep data consistent while the old and new systems both run?", "Give each piece of data one owner at any time. While legacy owns it, stream its changes to the new service with CDC or events. When ownership moves, the new service publishes changes and, if the legacy side still needs the data, feeds it back. Avoid two systems writing the same data."],
        ["How do you check the new service behaves the same as the old one?", "A parallel run: send the same inputs to both, compare the outputs automatically, and look into every difference before switching. Masked production files as test data catch the edge cases — rounding, dates, special codes."]
      ],
      gotcha: "Copying the legacy data model one-to-one into the new service (a table per copybook, cryptic field names) moves the old system instead of modernising it. Translate at the ACL.",
      tip: "This card is your migration story in pattern names. In an interview, name strangler fig, anti-corruption layer and parallel run, then give a concrete example from your own project."
    }
  ]
};
