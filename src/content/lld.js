// Low-level design — design patterns, SOLID in practice, classic LLD problems
// Same card format as java.js. Wrap code words in `backticks` inside text.
// Optional `tip` field: a real-work tip, shown as "At work".

export default {
  id: "lld",
  name: "LLD",
  cards: [
    {
      id: "l-approach", p: 1,
      title: "How to approach an LLD interview",
      line: "Clarify the requirements, find the entities and their relationships, design the classes and interfaces, then code one flow end to end. Show it's extensible and thread-safe.",
      pts: [
        "1. Clarify scope: the core use cases, what's out of scope, scale, and concurrency.",
        "2. Find entities (nouns) and actions (verbs): `ParkingSpot`, `Ticket`, `park()`, `exit()`.",
        "3. Define relationships: is-a vs has-a. Prefer composition.",
        "4. Put an interface wherever behaviour varies (pricing, allocation) — that's the Strategy pattern.",
        "5. Code the core classes and one end-to-end flow; protect shared state that changes.",
        "6. Discuss extensions: a new vehicle type or payment method should mean a new class, not edits everywhere."
      ],
      ask: [
        ["How do you approach a low-level design problem?", "I start by clarifying the requirements and listing the main use cases. Then I identify the entities and their relationships, define the classes and interfaces with their responsibilities, and use patterns where behaviour varies. Finally I code the core flow and talk about concurrency, edge cases and how the design extends."],
        ["What do interviewers look for in an LLD round?", "Clear responsibilities, with each class doing one thing; sensible use of interfaces and patterns without overengineering; correct handling of shared state under concurrency; and a design that's easy to extend. Working, readable code matters more than perfect UML."],
        ["Composition vs inheritance in LLD?", "Prefer composition: a `ParkingSpot` holds a `Vehicle`, and a `Vehicle` has a type, instead of deep inheritance trees. Use inheritance only for a real is-a relationship with shared behaviour. Composition plus interfaces keeps classes swappable and testable."]
      ],
      follow: [
        ["How do you handle concurrency in an LLD problem?", "Find the shared mutable state — free spots, seat availability, an account balance — and make the check-then-act on it atomic: `synchronized` or a lock around the critical section, atomic classes, or concurrent collections. If the real system runs on several servers, push it down to the database with row locks or unique constraints."],
        ["How many design patterns should you use?", "Only where they solve a real variation point — Strategy for pricing that changes, Factory for creating different types, Observer for updating display boards. Naming patterns without a reason looks like overengineering."]
      ],
      gotcha: "Jumping straight into code without agreeing on the requirements is the most common LLD mistake — you end up designing the wrong thing."
    },
    {
      id: "l-singleton", p: 1,
      title: "Singleton (thread-safe)",
      line: "One instance for the whole JVM. In modern Java use an enum or the holder idiom; if you use double-checked locking, the field must be volatile.",
      pts: [
        "Eager: `private static final Config INSTANCE = new Config();` — simple and thread-safe, created when the class loads.",
        "Holder idiom (Bill Pugh): a nested static class holds the instance; class loading makes it lazy and thread-safe.",
        "Double-checked locking: check, lock, check again. The field needs `volatile`, or another thread can see a half-built object.",
        "Enum singleton: thread-safe and safe against serialization and reflection — Effective Java's recommendation.",
        "In Spring apps you rarely write one yourself — beans are singletons by default."
      ],
      code: `// Double-checked locking
public final class Config {
  private static volatile Config instance;    // volatile is required
  private Config() {}

  public static Config get() {
    if (instance == null) {                    // 1st check, no lock
      synchronized (Config.class) {
        if (instance == null) {                // 2nd check, with the lock
          instance = new Config();
        }
      }
    }
    return instance;
  }
}

// Holder idiom — lazy and thread-safe, no locking
public final class Registry {
  private Registry() {}
  private static class Holder { static final Registry INSTANCE = new Registry(); }
  public static Registry get() { return Holder.INSTANCE; }
}

// Enum — simplest and safest
public enum AppClock { INSTANCE; public Instant now() { return Instant.now(); } }`,
      ask: [
        ["How do you create a thread-safe singleton?", "The simplest ways are an enum with one value, or the holder idiom — a static nested class holding the instance, which the JVM creates lazily and safely on first use. Eager creation with a static final field also works if creating it is cheap. Double-checked locking works too, but only with a `volatile` field."],
        ["Why does double-checked locking need volatile?", "`instance = new Config()` isn't one step: allocate memory, run the constructor, assign the reference. Without volatile these can be reordered, so another thread could see a non-null reference to an object whose constructor hasn't finished. Volatile prevents that reordering and makes the write visible to other threads."],
        ["How can a singleton be broken?", "Reflection can call the private constructor, deserialization creates a new instance, and cloning can copy it. Guard the constructor (throw if an instance exists), add `readResolve()` to return the existing instance, and don't implement Cloneable — or just use an enum, which handles all three."]
      ],
      follow: [
        ["Why is the enum singleton the safest?", "The JVM guarantees each enum constant is created exactly once, thread-safely. Enum serialization is handled specially, so no new instance is created, and reflection can't create enum instances. The downsides: it can't extend another class, and it isn't lazy."],
        ["Is Singleton good design?", "Often not: it's global state, it hides dependencies, and it makes unit testing hard because you can't swap it for a mock. In Spring, let the container manage a singleton bean and inject it instead."]
      ],
      gotcha: "A singleton with mutable state shared between threads still needs synchronization. Being a singleton doesn't make its methods thread-safe."
    },
    {
      id: "l-creational", p: 1,
      title: "Factory, Abstract Factory and Builder",
      line: "Factories hide which concrete class gets created. A Builder creates objects with many optional fields step by step, instead of a huge constructor.",
      pts: [
        "Simple factory: one method picks the class from an input — `NotifierFactory.create(EMAIL)`.",
        "Factory Method: subclasses (or the input) decide which object to create.",
        "Abstract Factory: creates families of related objects that must match (like matching AWS or Azure clients).",
        "Builder: readable creation for objects with many optional fields; it can validate in `build()`. Lombok's `@Builder` generates it.",
        "In Spring the container is the factory: inject `Map<String, Notifier>` and pick by key."
      ],
      code: `// Builder
public final class RequestSpec {
  private final String url;
  private final Duration timeout;
  private final Map<String, String> headers;

  private RequestSpec(Builder b) { url = b.url; timeout = b.timeout; headers = Map.copyOf(b.headers); }
  public static Builder builder(String url) { return new Builder(url); }

  public static final class Builder {
    private final String url;
    private Duration timeout = Duration.ofSeconds(2);   // sensible default
    private final Map<String, String> headers = new HashMap<>();
    private Builder(String url) { this.url = url; }
    public Builder timeout(Duration t) { this.timeout = t; return this; }
    public Builder header(String k, String v) { headers.put(k, v); return this; }
    public RequestSpec build() {
      if (timeout.isNegative()) throw new IllegalArgumentException("timeout");
      return new RequestSpec(this);
    }
  }
}
var spec = RequestSpec.builder("https://api").timeout(Duration.ofSeconds(1)).header("X-Id", "42").build();

// Factory via Spring: keys are bean names, e.g. @Component("email") class EmailNotifier
@Service
class NotificationService {
  private final Map<String, Notifier> notifiers;
  NotificationService(Map<String, Notifier> notifiers) { this.notifiers = notifiers; }
  void send(String channel, Message m) { notifiers.get(channel).send(m); }
}`,
      ask: [
        ["What is the Factory pattern, and why use it?", "A factory creates objects without the caller knowing the concrete class — you ask for 'a notifier for SMS' and get an `SmsNotifier`. The creation logic lives in one place, so adding a new type changes the factory, not every caller."],
        ["Factory Method vs Abstract Factory?", "Factory Method is one method that creates one product, and subclasses or the input decide the concrete type. Abstract Factory is an interface with several creation methods for a family of related products that must be used together — like a UI kit that creates matching buttons and checkboxes."],
        ["When do you use the Builder pattern?", "When an object has many fields, especially optional ones. Instead of a constructor with eight parameters in a confusing order, you set named fields step by step and call `build()`, which can validate and return an immutable object. Lombok's `@Builder` generates one for you."]
      ],
      follow: [
        ["Builder vs telescoping constructors vs setters?", "Telescoping constructors (many overloads) are hard to read and easy to call with arguments in the wrong order. Setters make the object mutable and possibly half-initialized. A builder gives readable, named steps and an immutable, validated result."],
        ["Where does Spring use factories?", "The ApplicationContext is itself a big factory. `@Bean` methods are factory methods, `FactoryBean` lets a bean produce other objects, and injecting `Map<String, SomeInterface>` gives you a ready-made factory keyed by bean name."]
      ],
      gotcha: "A factory with a giant `switch` that you edit for every new type breaks Open/Closed. Register the implementations instead — Spring map injection, or a map filled at startup."
    },
    {
      id: "l-strategy-state", p: 1,
      title: "Strategy and State",
      line: "Strategy swaps an algorithm behind an interface — pricing, discounts, routing. State changes an object's behaviour as its state changes — like an order's lifecycle.",
      pts: [
        "Strategy: the client picks (or is configured with) one of several interchangeable algorithms.",
        "It replaces if/else or switch chains over types: new behaviour = a new class.",
        "State: each state knows which actions and transitions are allowed; the object delegates to its current state.",
        "Strategy is chosen from outside; State changes from inside, as events happen.",
        "For a simple lifecycle, an enum with allowed transitions is often enough."
      ],
      code: `// Strategy: pricing can change without touching the parking code
interface PricingStrategy { BigDecimal price(Duration parked); }

class HourlyPricing implements PricingStrategy {
  public BigDecimal price(Duration d) {
    long hours = Math.max(1, d.toHours());
    return BigDecimal.valueOf(hours * 40);
  }
}

// State as an enum with allowed transitions
enum OrderStatus {
  CREATED, PAID, SHIPPED, DELIVERED, CANCELLED;

  boolean canMoveTo(OrderStatus next) {
    return switch (this) {
      case CREATED -> next == PAID || next == CANCELLED;
      case PAID    -> next == SHIPPED || next == CANCELLED;
      case SHIPPED -> next == DELIVERED;
      case DELIVERED, CANCELLED -> false;
    };
  }
}`,
      ask: [
        ["What is the Strategy pattern? Give a real example.", "It puts a family of algorithms behind one interface so you can swap them at runtime. For example, a `PaymentStrategy` with UPI, card and net-banking implementations, or different pricing rules. It replaces a growing if/else chain with one class per behaviour."],
        ["What is the State pattern?", "An object changes its behaviour when its internal state changes, by delegating to a state object. Each state handles the actions allowed in that state and decides the next state — like an order that can be cancelled while CREATED, but not once SHIPPED."],
        ["Strategy vs State?", "They look alike in code — both delegate to an interface. The difference is intent: with Strategy, the client picks the algorithm and it usually doesn't change by itself. With State, the object moves between states on its own as events happen, and each state knows the valid next states."]
      ],
      follow: [
        ["How do you implement Strategy in Spring?", "Make each strategy a bean that implements the interface, inject them all as a `List` or `Map<String, Strategy>`, and choose one at runtime by key. Adding a new strategy is just adding a new `@Component`."],
        ["How do you stop invalid state transitions in a real system?", "Check the transition in the domain model (`canMoveTo`), and enforce it in the database with a conditional update: `UPDATE orders SET status = 'SHIPPED' WHERE id = ? AND status = 'PAID'`. If 0 rows change, someone else moved it first or the move isn't allowed."]
      ],
      gotcha: "Don't build a full class hierarchy of State objects for a three-state lifecycle. An enum with a transition check is simpler and easier to read.",
      tip: "Payment and order flows in event-driven systems are state machines. Rejecting events that would cause an invalid transition (like `Shipped` before `Paid`) also protects you from out-of-order Kafka messages."
    },
    {
      id: "l-observer", p: 2,
      title: "Observer and in-process events",
      line: "Observer lets one object notify many listeners when something happens, without knowing who they are. Spring application events are the built-in version.",
      pts: [
        "The subject keeps a list of observers and calls them on change — the publisher and listeners stay loosely coupled.",
        "Spring: `ApplicationEventPublisher.publishEvent(...)` plus `@EventListener` methods.",
        "Listeners run synchronously in the same thread by default; add `@Async` to run them in the background.",
        "`@TransactionalEventListener(phase = AFTER_COMMIT)` runs only after the transaction commits.",
        "In-process events are lost if the app crashes. For other services, or events that must not be lost, use Kafka with an outbox."
      ],
      code: `record OrderPlaced(long orderId, String email) {}

@Service
class OrderService {
  private final ApplicationEventPublisher events;
  OrderService(ApplicationEventPublisher events) { this.events = events; }

  @Transactional
  public void place(Order o) {
    // ... save the order
    events.publishEvent(new OrderPlaced(o.getId(), o.getEmail()));
  }
}

@Component
class OrderEmails {
  @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)   // only if the order really saved
  void onPlaced(OrderPlaced e) { mailer.sendConfirmation(e.email()); }
}`,
      ask: [
        ["What is the Observer pattern?", "A one-to-many relationship: when the subject changes, it notifies all registered observers. The subject only knows the observer interface, so you can add listeners — email, audit, analytics — without changing it. Java event listeners, Spring events and pub/sub messaging all follow this idea."],
        ["How do Spring application events work?", "You publish any object with `ApplicationEventPublisher.publishEvent()`, and every bean method annotated with `@EventListener` for that type gets called. By default they run synchronously in the publisher's thread and transaction; `@Async` and `@TransactionalEventListener` change that."],
        ["Observer vs pub/sub with a message broker?", "Observer is in-process: the subject calls the listeners directly, and if the app dies, pending notifications are gone. Pub/sub goes through a broker like Kafka, so publishers and subscribers can be separate services, messages are stored, and subscribers can be offline for a while. Use Kafka when other services must react or the event must not be lost."]
      ],
      follow: [
        ["What is @TransactionalEventListener for?", "It delays the listener until the surrounding transaction reaches a phase — usually AFTER_COMMIT. So you don't send a confirmation email for an order that then rolls back. But if the app crashes right after the commit, the event is lost, so critical events need an outbox."]
      ],
      gotcha: "A slow synchronous `@EventListener` slows down the publisher's request, and if it throws, it can roll back the publisher's transaction. Make side-effect listeners async or after-commit."
    },
    {
      id: "l-structural", p: 1,
      title: "Adapter, Decorator, Proxy, Facade",
      line: "Four structural patterns that all wrap something. Adapter changes the interface, Decorator adds behaviour, Proxy controls access, Facade simplifies a whole subsystem.",
      pts: [
        "Adapter: makes an existing class fit the interface you need — like wrapping a legacy client behind your own `AccountLookup` interface.",
        "Decorator: same interface, adds behaviour around the call, and can be stacked — `new BufferedInputStream(new FileInputStream(f))`.",
        "Proxy: same interface, controls access — lazy loading, caching, security, remote calls. Spring AOP and Hibernate lazy entities are proxies.",
        "Facade: one simple entry point over many classes — like `CheckoutService` over cart, pricing, payment and inventory.",
        "The code shape is similar; the intent is what differs."
      ],
      code: `// Adapter: legacy mainframe client → our interface
interface AccountLookup { Account find(String id); }

class MainframeAccountAdapter implements AccountLookup {
  private final CicsClient cics;                    // old API we can't change
  MainframeAccountAdapter(CicsClient cics) { this.cics = cics; }

  public Account find(String id) {
    String rec = cics.call("ACCTINQ", id);          // fixed-width response
    return AccountRecord.parse(rec).toDomain();
  }
}

// Decorator: add caching without touching the adapter
class CachingAccountLookup implements AccountLookup {
  private final AccountLookup inner;
  private final Map<String, Account> cache = new ConcurrentHashMap<>();
  CachingAccountLookup(AccountLookup inner) { this.inner = inner; }

  public Account find(String id) { return cache.computeIfAbsent(id, inner::find); }
}`,
      ask: [
        ["What is the Adapter pattern?", "It converts one interface into another that the client expects, so classes with incompatible interfaces can work together. For example, wrapping a third-party SDK or a legacy client behind your own `PaymentGateway` interface, so the rest of the code never sees the vendor's API."],
        ["What is the Decorator pattern? Give a Java example.", "A decorator implements the same interface as the object it wraps and adds behaviour before or after delegating to it. Decorators can be stacked. Java I/O is the classic example: `new BufferedReader(new InputStreamReader(new FileInputStream(f)))`."],
        ["Decorator vs Proxy?", "Both wrap an object behind the same interface. A decorator adds features, is usually put together by the client, and is often stacked. A proxy controls access to the real object — lazy loading, caching, security checks, remote calls — and the client usually doesn't know it's there."],
        ["What is the Facade pattern?", "One simple interface over a complex subsystem. A `CheckoutService.checkout(cart)` method might coordinate pricing, inventory, payment and notifications, so controllers don't need to know about all of them."]
      ],
      follow: [
        ["Where are proxies used in Spring and Hibernate?", "Spring wraps beans in proxies for `@Transactional`, `@Async`, `@Cacheable` and method security. Hibernate returns proxies for lazy relations and `getReferenceById`, loading the real data on first access. That's why self-calls skip `@Transactional`, and why lazy access can fail outside a session."]
      ],
      gotcha: "The caching decorator above never removes entries — fine for a demo, but in real code use Caffeine with a size limit and a TTL, or you'll leak memory.",
      tip: "Adapter plus an anti-corruption layer is exactly how new services talk to the mainframe during a migration. When the mainframe call is retired, you replace one adapter class."
    },
    {
      id: "l-behavioral", p: 2,
      title: "Template Method, Chain of Responsibility, Command",
      line: "Template Method fixes the steps and lets subclasses fill some in. Chain of Responsibility passes a request along a line of handlers. Command wraps a request as an object.",
      pts: [
        "Template Method: a base class defines the algorithm; subclasses override specific steps — batch-job skeletons, `JdbcTemplate`-style callbacks.",
        "Chain of Responsibility: each handler processes the request or passes it on — servlet filters, Spring Security's filter chain, validation pipelines.",
        "Command: an action as an object with `execute()` — so you can queue it, log it, retry it or undo it.",
        "Iterator (`Iterable`) and Visitor come up too, but less often."
      ],
      code: `// Chain of Responsibility: payment validation pipeline
interface PaymentCheck { void check(Payment p); }   // throws if invalid

@Component @Order(1)
class AmountCheck implements PaymentCheck {
  public void check(Payment p) { if (p.amount().signum() <= 0) throw new InvalidPaymentException("amount"); }
}

@Component @Order(2)
class DailyLimitCheck implements PaymentCheck {
  public void check(Payment p) { /* compare with today's total */ }
}

@Service
class PaymentValidator {
  private final List<PaymentCheck> checks;           // Spring injects them in @Order order
  PaymentValidator(List<PaymentCheck> checks) { this.checks = checks; }
  void validate(Payment p) { checks.forEach(c -> c.check(p)); }
}`,
      ask: [
        ["What is the Template Method pattern?", "A base class defines the steps of an algorithm in one method and leaves some steps abstract for subclasses to fill in. For example, a file-import job with fixed steps — read, validate, transform, write — where each file type supplies its own parsing."],
        ["What is Chain of Responsibility? Where is it used?", "A request passes through a chain of handlers; each one handles it, changes it, or passes it to the next. Servlet filters and Spring Security's filter chain work this way, and so do validation pipelines where each rule is its own class."],
        ["What is the Command pattern?", "It turns a request into an object with an `execute()` method. Because the action is now an object, you can queue it, log it, retry it or undo it. Job queues and undo features use it."]
      ],
      follow: [
        ["Template Method vs Strategy?", "Template Method uses inheritance: the base class controls the flow and subclasses override steps. Strategy uses composition: you pass in the varying behaviour as an object. Strategy is more flexible and easier to test, so it's usually preferred in new code."]
      ],
      gotcha: "Template Method ties subclasses tightly to the base class — a change in the base flow affects every subclass. Prefer Strategy unless the fixed skeleton really is the point.",
      tip: "Converting a COBOL batch program often maps neatly onto Template Method: the old fixed flow (open files, read loop, process record, write, close) becomes the skeleton, and each program supplies its own record processing."
    },
    {
      id: "l-solid-practice", p: 2,
      title: "SOLID in practice: spotting violations",
      line: "Interviewers show you code and ask what's wrong. Look for god classes, growing type switches, subclasses that break the parent's contract, fat interfaces, and `new` inside business logic.",
      pts: [
        "SRP violation: an `OrderService` that validates, calculates tax, saves, sends email and builds PDFs.",
        "OCP violation: a `switch (type)` that grows with every new type. Use polymorphism or a strategy map.",
        "LSP violation: a subclass that throws `UnsupportedOperationException` for an inherited method.",
        "ISP violation: an interface where most implementers leave half the methods empty.",
        "DIP violation: `new MySqlOrderRepo()` inside a service. Depend on an interface and inject it."
      ],
      code: `// Before: one class, many reasons to change, a growing switch
class ReportService {
  byte[] export(Report r, String format) {
    switch (format) {
      case "PDF": /* 80 lines of PDF code */ break;
      case "CSV": /* 40 lines of CSV code */ break;
      // every new format means editing this class
    }
    return null;
  }
}

// After: one exporter per format, chosen by key
interface ReportExporter { String format(); byte[] export(Report r); }

@Service
class ExportService {
  private final Map<String, ReportExporter> byFormat;
  ExportService(List<ReportExporter> all) {
    byFormat = all.stream().collect(Collectors.toMap(ReportExporter::format, e -> e));
  }
  byte[] export(Report r, String format) { return byFormat.get(format).export(r); }
}`,
      ask: [
        ["How do you recognise a Single Responsibility violation?", "The class has many unrelated reasons to change — business rules, persistence, formatting, notifications — and a long list of injected dependencies. It's usually large, and its tests need lots of mocks. Split it by responsibility: a calculator, a repository, a notifier."],
        ["Give an example of a Liskov violation in real code.", "A subclass that throws `UnsupportedOperationException` for a method it inherited — like a read-only list that extends `ArrayList` and throws on `add()`. Code that receives a `List` reasonably expects `add` to work and breaks at runtime."],
        ["How does Spring help with Dependency Inversion?", "Services depend on interfaces, and Spring injects the implementation. You can swap a real repository or client for a fake in tests, or switch implementations by profile, without changing the service."]
      ],
      follow: [
        ["Can you take SOLID too far?", "Yes. An interface for every class, tiny classes for every line of logic, and factories everywhere make code harder to follow. Apply the principles where change is actually expected — YAGNI ('you aren't gonna need it') balances SOLID."]
      ],
      gotcha: "Have a real Liskov example ready, not just `Square extends Rectangle` — interviewers often ask for one from your own code."
    },
    {
      id: "l-parking-lot", p: 1,
      title: "Design a parking lot",
      line: "Floors have spots of different sizes. A vehicle gets the nearest fitting free spot and a ticket on entry, and pays by duration on exit. Allocation and pricing are strategies, and taking a spot must be thread-safe.",
      pts: [
        "Entities: `ParkingLot`, `Floor`, `ParkingSpot` (size), `Vehicle` (type), `Ticket`, `EntryGate`, `ExitGate`, `Payment`.",
        "`PricingStrategy` (hourly, flat, weekend) and `SpotAllocationStrategy` (nearest first) as interfaces.",
        "Free spots per size in a concurrent structure, so two gates can never hand out the same spot.",
        "A vehicle fits a spot of its size or larger (bike → small, car → medium, truck → large).",
        "Extensions: EV charging spots, reservations, display boards (Observer), multiple payment modes."
      ],
      code: `enum SpotSize { SMALL, MEDIUM, LARGE }
enum VehicleType {
  BIKE(SpotSize.SMALL), CAR(SpotSize.MEDIUM), TRUCK(SpotSize.LARGE);
  final SpotSize minSize;
  VehicleType(SpotSize s) { minSize = s; }
}
record Vehicle(String plate, VehicleType type) {}
record ParkingSpot(String id, int floor, SpotSize size) {}
record Ticket(String id, Vehicle vehicle, ParkingSpot spot, Instant entry) {}

class ParkingLot {
  // one PriorityBlockingQueue per size, ordered by floor → nearest spot first
  private final Map<SpotSize, Queue<ParkingSpot>> free = new EnumMap<>(SpotSize.class);
  private final Map<String, Ticket> active = new ConcurrentHashMap<>();
  private final PricingStrategy pricing;

  ParkingLot(PricingStrategy pricing) { this.pricing = pricing; }

  public Ticket park(Vehicle v) {
    for (SpotSize s : SpotSize.values()) {
      if (s.compareTo(v.type().minSize) < 0) continue;     // spot too small
      ParkingSpot spot = free.get(s).poll();               // atomic: two gates never get the same spot
      if (spot != null) {
        Ticket t = new Ticket(UUID.randomUUID().toString(), v, spot, Instant.now());
        active.put(t.id(), t);
        return t;
      }
    }
    throw new LotFullException();
  }

  public BigDecimal exit(String ticketId) {
    Ticket t = active.remove(ticketId);
    if (t == null) throw new InvalidTicketException(ticketId);
    BigDecimal fee = pricing.price(Duration.between(t.entry(), Instant.now()));
    free.get(t.spot().size()).offer(t.spot());             // the spot is free again
    return fee;
  }
}`,
      ask: [
        ["Design a parking lot system.", "Main classes: a ParkingLot with Floors, ParkingSpots of different sizes, Vehicles with a type, and Tickets. On entry we find the nearest free spot that fits, take it, and issue a ticket; on exit we compute the fee from the duration with a PricingStrategy and free the spot. Allocation and pricing are interfaces, so the rules can change without touching the core."],
        ["How do you make sure two cars don't get the same spot?", "Taking a spot must be atomic. In memory, keep free spots in a concurrent queue per size and `poll()` one — only one thread can get each spot. If several servers share a database, use a conditional update (`UPDATE spot SET taken = true WHERE id = ? AND taken = false`) or `SELECT ... FOR UPDATE SKIP LOCKED`."],
        ["Which design patterns did you use?", "Strategy for pricing and spot allocation, Factory to create vehicles or spots from input, Singleton (or a single Spring bean) for the lot, and Observer to update display boards when free counts change."]
      ],
      follow: [
        ["How would you add EV charging spots?", "Add a charging feature to spots and an allocation rule that gives EVs a charging spot when they ask for one. Pricing adds an energy charge through another PricingStrategy. The core park and exit flow doesn't change — that's the test of a good design."],
        ["How would you support several entry gates and a display board?", "All gates share one ParkingLot object, which is already thread-safe. The lot publishes 'spot taken' and 'spot freed' events, and display boards subscribe as observers to show free counts per floor and size."]
      ],
      gotcha: "Don't create a subclass with no behaviour for every vehicle (`class Car extends Vehicle {}`). An enum type with its required spot size is simpler and just as extensible here."
    },
    {
      id: "l-lru", p: 1,
      title: "Design an LRU cache",
      line: "LRU evicts the least recently used entry when full. A HashMap gives O(1) lookup and a doubly linked list gives O(1) reordering and eviction — or use LinkedHashMap in access order.",
      pts: [
        "Both `get` and `put` must be O(1).",
        "HashMap: key → node. Doubly linked list: most recent at the head, least recent at the tail.",
        "On get: move the node to the head. On put: add or update at the head; if over capacity, remove the tail.",
        "Java shortcut: `new LinkedHashMap<>(capacity, 0.75f, true)` and override `removeEldestEntry`.",
        "Thread safety: lock around get and put, or use Caffeine in production."
      ],
      code: `// Interview version: HashMap + doubly linked list
class LRUCache<K, V> {
  private final class Node { K key; V val; Node prev, next; Node(K k, V v) { key = k; val = v; } }
  private final int capacity;
  private final Map<K, Node> map = new HashMap<>();
  private final Node head = new Node(null, null), tail = new Node(null, null);   // sentinels

  LRUCache(int capacity) { this.capacity = capacity; head.next = tail; tail.prev = head; }

  public synchronized V get(K key) {
    Node n = map.get(key);
    if (n == null) return null;
    unlink(n); addFirst(n);                   // now the most recently used
    return n.val;
  }

  public synchronized void put(K key, V val) {
    Node n = map.get(key);
    if (n != null) { n.val = val; unlink(n); addFirst(n); return; }
    if (map.size() == capacity) {             // evict the least recently used
      Node lru = tail.prev;
      unlink(lru); map.remove(lru.key);
    }
    n = new Node(key, val);
    addFirst(n); map.put(key, n);
  }

  private void unlink(Node n) { n.prev.next = n.next; n.next.prev = n.prev; }
  private void addFirst(Node n) { n.next = head.next; n.prev = head; head.next.prev = n; head.next = n; }
}

// Shortcut version
class LruMap<K, V> extends LinkedHashMap<K, V> {
  private final int capacity;
  LruMap(int capacity) { super(capacity, 0.75f, true); this.capacity = capacity; }   // true = access order
  @Override protected boolean removeEldestEntry(Map.Entry<K, V> e) { return size() > capacity; }
}`,
      ask: [
        ["Design an LRU cache with O(1) get and put.", "Combine a HashMap and a doubly linked list. The map finds the node for a key in O(1); the list keeps the usage order, with the most recent at the head. On get, move the node to the head; on put, insert at the head and, if over capacity, remove the tail node and its map entry."],
        ["Why a doubly linked list, not a singly linked one?", "To remove a node from the middle in O(1) you need its previous node. In a doubly linked list each node knows its prev, so unlinking takes constant time; with a singly linked list you'd have to walk the list to find it."],
        ["How do you build an LRU cache quickly in Java?", "Extend `LinkedHashMap`, pass `accessOrder = true` to the constructor, and override `removeEldestEntry` to return `size() > capacity`. Every `get` moves the entry to the end, and the eldest — least recently used — entry is removed after an insert."],
        ["How do you make it thread-safe?", "The simple way is to synchronize `get` and `put`, since even `get` changes the order. That becomes a bottleneck under heavy load, so in production I'd use Caffeine, which is built for concurrency and uses a smarter eviction policy."]
      ],
      follow: [
        ["LRU vs LFU?", "LRU evicts what hasn't been used for the longest time — good when recently used items are likely to be used again. LFU evicts the least frequently used — better when some keys are always popular, but slow to adapt when popularity changes. Caffeine's W-TinyLFU policy combines both ideas."],
        ["How would you add expiry (TTL)?", "Store an expiry time in each node and treat expired entries as missing on `get`, removing them. Optionally, a background task or each write can clean up a few expired entries. Caffeine and Redis do this for you."]
      ],
      gotcha: "With `LinkedHashMap` in access order, `get()` changes the map's structure — so even 'read-only' calls need synchronization when the map is shared between threads."
    },
    {
      id: "l-rate-limiter", p: 1,
      title: "Design a rate limiter",
      line: "Limit how many requests a client can make in a period. Token bucket is the usual answer: tokens refill at a steady rate, each request spends one, and short bursts are allowed up to the bucket size.",
      pts: [
        "Fixed window: count per minute. Simple, but allows twice the limit around a window boundary.",
        "Sliding window log: store every timestamp. Exact, but uses a lot of memory.",
        "Sliding window counter: weighs the previous window's count. Good accuracy, little memory.",
        "Token bucket: a capacity and a refill rate; allows short bursts. Used by most API gateways.",
        "Leaky bucket: requests drain at a fixed rate, smoothing traffic into a steady flow.",
        "Reject with 429 Too Many Requests and `Retry-After`. Key the limit by user, API key or IP."
      ],
      code: `class TokenBucket {
  private final long capacity;
  private final double refillPerNano;
  private double tokens;
  private long lastRefill;

  TokenBucket(long capacity, long refillPerSecond) {
    this.capacity = capacity;
    this.refillPerNano = refillPerSecond / 1e9;
    this.tokens = capacity;
    this.lastRefill = System.nanoTime();
  }

  synchronized boolean tryAcquire() {
    long now = System.nanoTime();
    tokens = Math.min(capacity, tokens + (now - lastRefill) * refillPerNano);   // refill lazily
    lastRefill = now;
    if (tokens >= 1) { tokens -= 1; return true; }
    return false;                                                              // → HTTP 429
  }
}

// one bucket per client: 100 burst, 10 requests/second on average
Map<String, TokenBucket> buckets = new ConcurrentHashMap<>();
boolean allowed = buckets.computeIfAbsent(apiKey, k -> new TokenBucket(100, 10)).tryAcquire();`,
      ask: [
        ["Design a rate limiter.", "I'd use a token bucket per client key: the bucket holds up to N tokens, refills at R tokens per second, and each request takes a token or is rejected with 429. It allows short bursts but enforces the average rate. In one JVM it's a synchronized object in a ConcurrentHashMap; across many servers the state lives in Redis."],
        ["Compare the rate limiting algorithms.", "Fixed window counts requests per calendar minute — simple, but a client can send twice the limit across a boundary. Sliding window log stores every timestamp — exact but memory-hungry. Sliding window counter estimates from the previous window's count — a good balance. Token bucket and leaky bucket control the rate smoothly; token bucket allows bursts, leaky bucket outputs a constant rate."],
        ["What should an API return when a client is rate limited?", "HTTP 429 Too Many Requests, with a `Retry-After` header saying when to try again. Many APIs also return headers with the limit, the remaining requests and the reset time, so well-behaved clients can slow down before hitting the limit."]
      ],
      follow: [
        ["How do you rate limit across many servers?", "Keep the counters in a shared store like Redis, and do the check and update atomically — a Lua script that refills and takes a token in one step, or `INCR` plus `EXPIRE` for a fixed window. Decide in advance what happens if Redis is down: fail open (allow) or fail closed (reject)."],
        ["Where should rate limiting happen?", "Usually at the edge — the API gateway — so excess traffic never reaches your services. Services can add their own limits to protect expensive operations or a downstream system, like a partner API that only allows 50 calls per second."],
        ["Why is 'read the count, then increment' in Redis wrong?", "Two servers can read the same count at the same moment and both allow a request, so the limit is exceeded. The read and the update must be one atomic operation — `INCR`, which returns the new value, or a Lua script."]
      ],
      gotcha: "Rate limiting by IP alone punishes everyone behind one corporate NAT or mobile carrier. Prefer the API key or user id when you have one."
    },
    {
      id: "l-booking", p: 2,
      title: "Design a seat booking system (like BookMyShow)",
      line: "The hard part is concurrency: many users try to book the same seats. Hold seats briefly while the user pays, and let the database guarantee a seat is never sold twice.",
      pts: [
        "Entities: `Movie`, `Theatre`, `Screen`, `Show`, `Seat`, `ShowSeat` (status per show), `Booking`, `Payment`.",
        "Seat states: AVAILABLE → HELD (with an expiry) → BOOKED, or back to AVAILABLE when the hold expires.",
        "Hold seats with one conditional UPDATE that only succeeds for seats still available — all of them or none.",
        "A unique constraint on `(show_id, seat_id)` in bookings is the final safety net.",
        "Expired holds are released by a scheduled job, or simply treated as available once `held_until` has passed.",
        "Payment success moves HELD → BOOKED; failure or timeout releases the seats."
      ],
      code: `-- hold 2 seats for 10 minutes; succeeds only if BOTH are still free
UPDATE show_seat
SET status = 'HELD', user_id = :user, held_until = now() + interval '10 minutes'
WHERE show_id = :show AND seat_id IN (:s1, :s2)
  AND (status = 'AVAILABLE' OR (status = 'HELD' AND held_until < now()));
-- app: rows updated must equal 2, otherwise ROLLBACK and tell the user`,
      ask: [
        ["Design a ticket booking system like BookMyShow.", "Model Movie, Theatre, Screen, Show, and a ShowSeat row for each seat in each show with a status. Booking has two steps: hold the selected seats for a few minutes with an atomic conditional update, then take payment and mark them booked. If payment fails or the hold expires, the seats go back to available."],
        ["How do you prevent two users from booking the same seat?", "The database decides atomically: the hold update only succeeds where the seat is still available, and I check that the number of updated rows equals the number of seats requested — otherwise I roll back. A unique constraint on (show, seat) in the bookings table catches anything that slips through."],
        ["How do you release seats that were held but never paid for?", "Each hold has an expiry time. A scheduled job resets expired holds to available, and the booking query also treats `held_until < now()` as available, so seats free up on time even if the job runs late."]
      ],
      follow: [
        ["Would you use Redis for seat holds?", "It's a common alternative: `SET seat:{show}:{seat} user NX EX 600` gives an atomic hold with automatic expiry, and it takes load off the database during a rush. The final booking should still be confirmed in the database, which is the source of truth."],
        ["Optimistic or pessimistic locking here?", "The conditional update works like optimistic locking — no lock is held while the user thinks. `SELECT ... FOR UPDATE` would hold row locks during the user's payment, which is far too long. Short holds plus atomic updates scale much better."]
      ],
      gotcha: "Checking availability with a SELECT and then updating in a separate step is a race — two users can both see the seat as free. Do the check inside the UPDATE."
    }
  ]
};
