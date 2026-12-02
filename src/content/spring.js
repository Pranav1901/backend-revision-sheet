// Spring Boot
// Same card format as java.js. Wrap code words in `backticks` inside text.
// Optional `tip` field: a real-work tip, shown as "At work".

export default {
  id: "spring",
  name: "Spring Boot",
  cards: [
    {
      id: "s-boot", p: 1,
      title: "Spring vs Spring Boot, starters, @SpringBootApplication",
      line: "Spring Boot is Spring with sensible defaults: starters for dependencies, auto-configuration, and an embedded server, so the app runs with `java -jar`.",
      pts: [
        "Spring Framework gives you DI, MVC, transactions and data access. Boot sits on top and removes most of the setup work.",
        "Starters are dependency bundles: `spring-boot-starter-web` brings Spring MVC, Jackson and embedded Tomcat, with versions that work together.",
        "`@SpringBootApplication` = `@SpringBootConfiguration` + `@EnableAutoConfiguration` + `@ComponentScan` (the main class's package and below).",
        "Boot builds an executable 'fat' jar with the server inside — no WAR file deployed to an external Tomcat.",
        "Spring Boot 3 needs Java 17+ and moved from `javax.*` to `jakarta.*` packages."
      ],
      code: `@SpringBootApplication   // config + auto-configuration + component scan from this package down
public class PaymentsApplication {
  public static void main(String[] args) {
    SpringApplication.run(PaymentsApplication.class, args);  // builds the context, starts Tomcat
  }
}`,
      ask: [
        ["What is the difference between Spring and Spring Boot?", "Spring is the framework: DI, MVC, data access, transactions. Spring Boot is built on top of it and adds defaults — starters, auto-configuration, an embedded server and production features like Actuator. With plain Spring you write a lot of configuration yourself; with Boot you mostly just add a dependency."],
        ["What does @SpringBootApplication do?", "It combines three annotations: `@SpringBootConfiguration` (marks a configuration class), `@EnableAutoConfiguration` (sets up beans based on the classpath), and `@ComponentScan` (finds beans in this package and its sub-packages)."],
        ["What are Spring Boot starters?", "Ready-made dependency sets for one feature. Add `spring-boot-starter-data-jpa` and you get Spring Data JPA, Hibernate and the HikariCP pool, with versions managed by Boot. You don't have to pick and match each library version yourself."],
        ["What happens when you run a Spring Boot application?", "`SpringApplication.run` creates the ApplicationContext, loads properties and profiles, runs auto-configuration and creates the beans, then starts the embedded server. Finally it calls any `CommandLineRunner` or `ApplicationRunner` beans, and the app is ready."]
      ],
      follow: [
        ["What changed in Spring Boot 3?", "It needs Java 17 or newer and is built on Spring Framework 6. Packages moved from `javax.*` to `jakarta.*`, so `javax.persistence` became `jakarta.persistence`. It also added GraalVM native image support and Micrometer-based observability, which replaced Spring Cloud Sleuth."],
        ["Why is a bean in another package not picked up?", "Component scanning starts at the package of the `@SpringBootApplication` class. A class in a sibling package, like `com.acme.shared` next to `com.acme.payments`, isn't scanned. Keep the main class in the root package, or set `scanBasePackages`."],
        ["How do you change the server port or the embedded server?", "Port: `server.port=8081`. To swap Tomcat for Jetty, exclude `spring-boot-starter-tomcat` from the web starter and add `spring-boot-starter-jetty`."]
      ],
      gotcha: "Put the main class in the root package (`com.acme.payments`), not in a sub-package — otherwise beans in other packages are silently not found."
    },
    {
      id: "s-autoconfig", p: 1,
      title: "How auto-configuration works",
      line: "Boot looks at what's on the classpath and which properties you set, and creates the beans you'd probably want — but backs off as soon as you define your own.",
      pts: [
        "`@EnableAutoConfiguration` loads the classes listed in `META-INF/spring/org.springframework.boot.autoconfigure.AutoConfiguration.imports` (Boot 3; older versions used `spring.factories`).",
        "Each one is guarded by conditions: `@ConditionalOnClass`, `@ConditionalOnMissingBean`, `@ConditionalOnProperty` and others.",
        "`@ConditionalOnMissingBean` is why your own bean wins: define a `DataSource` and Boot's default one is skipped.",
        "Start with `--debug`, or call `/actuator/conditions`, to see which auto-configurations matched and why.",
        "Turn one off with `@SpringBootApplication(exclude = DataSourceAutoConfiguration.class)`."
      ],
      code: `@AutoConfiguration
@ConditionalOnClass(KafkaTemplate.class)            // only if spring-kafka is on the classpath
@EnableConfigurationProperties(AuditProperties.class)
public class AuditAutoConfiguration {

  @Bean
  @ConditionalOnMissingBean                          // back off if the app defines its own
  @ConditionalOnProperty(prefix = "audit", name = "enabled", havingValue = "true", matchIfMissing = true)
  AuditPublisher auditPublisher(KafkaTemplate<String, Object> kafka, AuditProperties props) {
    return new AuditPublisher(kafka, props.topic());
  }
}
// listed in META-INF/spring/org.springframework.boot.autoconfigure.AutoConfiguration.imports`,
      ask: [
        ["How does Spring Boot auto-configuration work?", "Boot ships many auto-configuration classes. At startup it loads them and checks their conditions — is a class on the classpath, is a property set, does a bean already exist. If the conditions pass, it creates default beans. So the JPA starter plus a datasource URL gives you a DataSource, EntityManagerFactory and transaction manager with no config of your own."],
        ["How do you override or disable an auto-configured bean?", "Define your own bean of the same type. Most auto-configured beans are `@ConditionalOnMissingBean`, so Boot backs off. To turn off a whole auto-configuration, use `exclude` on `@SpringBootApplication` or the `spring.autoconfigure.exclude` property."],
        ["How do you see which auto-configurations were applied?", "Start the app with `--debug` to print the condition evaluation report, or call the Actuator `/actuator/conditions` endpoint. Both list what matched, what didn't, and why."]
      ],
      follow: [
        ["How would you write your own starter?", "Create a module with an `@AutoConfiguration` class guarded by conditions, list it in the `AutoConfiguration.imports` file, and add `@ConfigurationProperties` for its settings. The starter module then just depends on it plus the needed libraries. Teams do this for shared things like logging, auditing or a common Kafka setup."],
        ["What is the difference between @ConditionalOnClass and @ConditionalOnBean?", "`@ConditionalOnClass` checks whether a class is on the classpath — whether a library is present. `@ConditionalOnBean` checks whether a bean already exists in the context. Bean conditions depend on the order beans are registered, so they're meant for auto-configuration classes, which are processed after your own beans."]
      ],
      gotcha: "In Boot 3, an auto-configuration class listed only in `spring.factories` is ignored — it must be in the `AutoConfiguration.imports` file.",
      tip: "A shared internal starter (common Avro serializer setup, error format, tracing) keeps 20 microservices consistent — each service just adds one dependency."
    },
    {
      id: "s-di", p: 1,
      title: "IoC and dependency injection",
      line: "You don't create your dependencies with `new`. Spring creates the objects (beans), wires them together, and gives each class what it needs.",
      pts: [
        "IoC (Inversion of Control): the Spring container creates and connects objects, not your code. Dependency injection is how it hands them over.",
        "Three ways to inject: constructor, setter, field. Use constructor injection.",
        "If a class has only one constructor, you don't need `@Autowired` on it (since Spring 4.3).",
        "Two beans of the same type? Mark one `@Primary`, or choose with `@Qualifier(\"name\")`. Inject `List<T>` to get all of them.",
        "`ApplicationContext` is the container you actually use. It extends `BeanFactory` and adds events, profiles and messages, and it creates singletons at startup."
      ],
      code: `@Service
class PaymentService {
  private final PaymentGateway gateway;   // final: set once, never null
  private final AuditLog audit;

  // only one constructor → Spring uses it, no @Autowired needed
  PaymentService(@Qualifier("upiGateway") PaymentGateway gateway, AuditLog audit) {
    this.gateway = gateway;
    this.audit = audit;
  }
}

// unit test — no Spring context needed
var service = new PaymentService(mock(PaymentGateway.class), mock(AuditLog.class));`,
      ask: [
        ["What is IoC and dependency injection?", "IoC means my code doesn't create its own dependencies; the Spring container does. Dependency injection is how the container hands them over — through the constructor, a setter or a field. This keeps classes loosely coupled and easy to test."],
        ["Constructor, setter or field injection — which do you use and why?", "Constructor injection. The fields can be `final`, the object can't be created without its dependencies, and in a unit test I can just call `new` with mocks. Setter injection is fine for optional dependencies. Field injection hides what a class needs and makes testing harder."],
        ["What is the difference between BeanFactory and ApplicationContext?", "BeanFactory is the basic container and creates beans only when asked. ApplicationContext extends it, adds events, profiles, messages and AOP support, and creates singleton beans at startup so errors show up early. In Spring Boot you always work with ApplicationContext."],
        ["What is the difference between @Component, @Service, @Repository and @Controller?", "All four make a class a Spring bean. `@Service` just says 'this is business logic'. `@Repository` also converts database exceptions into Spring's `DataAccessException`. `@Controller` (or `@RestController`) is picked up by Spring MVC to handle web requests."],
        ["Two beans implement the same interface. Which one does Spring inject?", "Neither — startup fails with `NoUniqueBeanDefinitionException`. Mark one `@Primary` as the default, or name the one you want with `@Qualifier`. If you need all of them, inject a `List<T>`, or a `Map<String, T>` keyed by bean name."]
      ],
      follow: [
        ["What is the difference between @Bean and @Component?", "`@Component` goes on your own class, and component scanning finds it. `@Bean` goes on a method inside a `@Configuration` class; you use it for objects you can't annotate, like a third-party `ObjectMapper` or `RestClient`, or when creating the object needs some logic."],
        ["What happens if two beans depend on each other?", "With constructor injection Spring can't create either one, and startup fails with `BeanCurrentlyInCreationException`. Since Spring Boot 2.6, circular references are blocked by default for all injection types. The real fix is a redesign — usually move the shared logic into a third bean. `@Lazy` on one side works, but it's a workaround."]
      ],
      gotcha: "If you create a bean yourself with `new PaymentService(...)`, Spring doesn't manage it — so no injection, no `@Transactional`, no proxies."
    },
    {
      id: "s-scopes", p: 1,
      title: "Bean scopes",
      line: "By default every bean is a singleton: one instance shared by the whole app. Prototype gives a new instance each time; request and session scopes live for one HTTP request or session.",
      pts: [
        "`singleton` (default): one instance per Spring container.",
        "`prototype`: a new instance every time it's injected or fetched. Spring doesn't call its destroy methods.",
        "Web scopes: `request`, `session`, `application`, `websocket`.",
        "Singleton doesn't mean thread-safe. Keep singletons stateless — no mutable fields holding per-request data.",
        "A prototype injected into a singleton is created only once. Use `ObjectProvider<T>` to get a fresh one each time."
      ],
      code: `@Component
@Scope("prototype")
class ReportBuilder {
  private final List<String> rows = new ArrayList<>();   // per-use state, so not a singleton
}

@Service
class ReportService {
  private final ObjectProvider<ReportBuilder> builders;
  ReportService(ObjectProvider<ReportBuilder> builders) { this.builders = builders; }

  Report build() {
    ReportBuilder b = builders.getObject();   // a new instance on every call
    return b.build();
  }
}`,
      ask: [
        ["What bean scopes does Spring support?", "Singleton (the default, one instance per container), prototype (a new instance each time it's requested), and the web scopes: request, session, application and websocket."],
        ["Is a singleton bean thread-safe?", "No. Spring only makes sure there's one instance; many request threads call it at the same time. It's safe as long as the bean is stateless — only final dependencies, no mutable fields. Per-request data belongs in local variables or method parameters."],
        ["What is the difference between a Spring singleton and the Singleton design pattern?", "The classic Singleton pattern means one instance per classloader, enforced by the class itself with a private constructor. A Spring singleton means one instance per Spring container; the class is a normal class, and you could still create more with `new`."]
      ],
      follow: [
        ["You inject a prototype bean into a singleton. What happens?", "You get only one prototype instance, because injection happens once, when the singleton is created. To get a new one each time, inject `ObjectProvider<T>` and call `getObject()`, use a `@Lookup` method, or use a scoped proxy."],
        ["How can a singleton use a request-scoped bean?", "Through a proxy. `@RequestScope` creates a proxy by default. The singleton holds the proxy, and each call is routed to the bean for the current request."],
        ["Does Spring call @PreDestroy on prototype beans?", "No. Spring creates a prototype bean, hands it over and forgets it. Cleaning it up is the caller's job."]
      ],
      gotcha: "A `SimpleDateFormat` or `StringBuilder` field in a `@Service` is shared by every request thread — a classic production bug. Use `DateTimeFormatter` (immutable) or local variables."
    },
    {
      id: "s-lifecycle", p: 2,
      title: "Bean lifecycle",
      line: "Spring creates the bean, injects dependencies, runs init callbacks, wraps it in a proxy if needed, and calls destroy callbacks when the context shuts down.",
      pts: [
        "Order: constructor → dependency injection → `Aware` callbacks → `BeanPostProcessor` (before init) → `@PostConstruct` → `afterPropertiesSet()` → custom init method → `BeanPostProcessor` (after init) → ready.",
        "Shutdown: `@PreDestroy` → `destroy()` → custom destroy method.",
        "Proxies for `@Transactional`, `@Async` and `@Cacheable` are created in the after-init `BeanPostProcessor` step.",
        "In Boot 3 the annotations are `jakarta.annotation.PostConstruct` and `PreDestroy`.",
        "For work that should run once the app is fully started, use `ApplicationRunner` or `@EventListener(ApplicationReadyEvent.class)`."
      ],
      code: `@Component
class RatesCache {
  private final RatesClient client;
  private volatile Map<String, BigDecimal> rates = Map.of();

  RatesCache(RatesClient client) { this.client = client; }   // 1. constructor + DI

  @PostConstruct                  // 2. dependencies are set, safe to use them
  void load() { rates = client.fetchAll(); }

  @PreDestroy                     // 3. on context shutdown
  void close() { client.close(); }
}`,
      ask: [
        ["Explain the Spring bean lifecycle.", "Spring calls the constructor and injects dependencies. Then it runs init callbacks — `@PostConstruct`, `afterPropertiesSet`, or a custom init method — with BeanPostProcessors running before and after. Then the bean is ready, possibly wrapped in a proxy. On shutdown it runs `@PreDestroy` and the other destroy callbacks."],
        ["What is @PostConstruct used for?", "Setup that needs the injected dependencies, like loading a cache or checking config. With field or setter injection, the dependencies aren't set yet when the constructor runs, so this is the first safe place."],
        ["What is a BeanPostProcessor?", "A hook that sees every bean before and after its initialization and can change or replace it. Spring uses it internally — for example, to wrap beans in AOP proxies for `@Transactional`."]
      ],
      follow: [
        ["Why doesn't @Transactional work when called from @PostConstruct?", "`@PostConstruct` runs on the raw object, before the proxy exists, and the call goes through `this` anyway. So there's no transaction. Do that work in an `ApplicationRunner` or on `ApplicationReadyEvent`, when proxied beans are ready."],
        ["What is the difference between BeanFactoryPostProcessor and BeanPostProcessor?", "A BeanFactoryPostProcessor runs before any beans are created and changes bean definitions — for example, resolving `${...}` placeholders. A BeanPostProcessor runs on each bean instance after it's created."]
      ],
      gotcha: "Slow work in `@PostConstruct`, like calling a remote service, slows startup and can stop the whole app from starting. Make it lazy or move it to `ApplicationReadyEvent` if it isn't essential."
    },
    {
      id: "s-aop", p: 2,
      title: "AOP and proxies",
      line: "AOP adds behaviour like logging, transactions or security around methods without touching their code. Spring does it with proxies — which is why some calls skip it.",
      pts: [
        "Aspect = the extra logic. Advice = when it runs (`@Before`, `@After`, `@AfterReturning`, `@AfterThrowing`, `@Around`). Pointcut = which methods. Join point = one method call.",
        "Spring AOP is proxy-based: it only works on calls to Spring beans that come from outside the bean.",
        "JDK dynamic proxy: implements the bean's interfaces. CGLIB: creates a subclass. Spring Boot uses CGLIB by default.",
        "CGLIB can't proxy `final` classes or `final` methods; calls to them skip the aspect.",
        "Built on AOP: `@Transactional`, `@Async`, `@Cacheable`, `@PreAuthorize`, Resilience4j's `@Retry`."
      ],
      code: `@Aspect
@Component
class TimingAspect {
  @Around("@annotation(com.acme.Timed)")   // any method annotated with @Timed
  Object time(ProceedingJoinPoint pjp) throws Throwable {
    long start = System.nanoTime();
    try {
      return pjp.proceed();                 // call the real method
    } finally {
      log.info("{} took {} ms", pjp.getSignature().toShortString(),
               (System.nanoTime() - start) / 1_000_000);
    }
  }
}`,
      ask: [
        ["What is AOP and where have you used it?", "AOP handles cross-cutting concerns — logic needed in many places, like logging, timing, security or transactions. You write it once in an aspect and apply it with a pointcut. I've used it for request logging and timing service calls, and Spring uses it for `@Transactional`."],
        ["What are aspect, advice, pointcut and join point?", "An aspect is the class holding the cross-cutting logic. Advice is the method that runs, and when — before, after or around. A pointcut is the expression that picks which methods. A join point is the actual method call where the advice runs."],
        ["What is the difference between a JDK dynamic proxy and a CGLIB proxy?", "A JDK proxy implements the same interfaces as the bean, so it only works through an interface. CGLIB creates a subclass at runtime, so it works on classes without interfaces, but not on final classes or methods. Spring Boot uses CGLIB by default."]
      ],
      follow: [
        ["Spring AOP vs AspectJ?", "Spring AOP uses runtime proxies, so it only intercepts external calls to Spring beans. AspectJ weaves code in at compile or load time, so it also catches self-calls, private methods, constructors and field access. Spring AOP is enough for most apps."],
        ["Why doesn't my aspect run when a method calls another method in the same class?", "Same reason as `@Transactional`: the inner call goes through `this`, not the proxy. Move the method to another bean, or use AspectJ weaving."]
      ],
      gotcha: "An `@Around` advice that calls `pjp.proceed()` but forgets to `return` its result makes every intercepted method return null."
    },
    {
      id: "s-config", p: 1,
      title: "Configuration and profiles",
      line: "Settings live outside the code — in YAML, environment variables or command-line args. Profiles switch sets of settings and beans per environment.",
      pts: [
        "`application.yml` plus `application-{profile}.yml`. Activate with `spring.profiles.active=prod` or the `SPRING_PROFILES_ACTIVE` environment variable.",
        "Precedence, highest first: command-line args > environment variables > profile-specific files > `application.yml`. Files outside the jar beat those inside.",
        "`@Value(\"${x}\")` for one value. `@ConfigurationProperties(prefix = \"x\")` for a group — type-safe, validated, and works with records.",
        "`@Profile(\"dev\")` on a bean or `@Configuration` class creates it only when that profile is active.",
        "Secrets don't go in the YAML: use environment variables, Vault, or Kubernetes Secrets."
      ],
      code: `@ConfigurationProperties(prefix = "payments.gateway")
@Validated
record GatewayProperties(@NotBlank String url, Duration timeout, int maxRetries) {}
// enable with @ConfigurationPropertiesScan on the main class

// application.yml                    application-prod.yml
// payments.gateway:                  payments.gateway:
//   url: http://localhost:9090         url: https://gw.internal
//   timeout: 2s                        timeout: 800ms
//   max-retries: 3`,
      ask: [
        ["How do profiles work in Spring Boot?", "A profile is a named set of config, like dev, test or prod. Boot loads `application.yml`, then `application-prod.yml` on top when `prod` is active, so profile values override the defaults. `@Profile` can also switch beans on or off per profile."],
        ["@Value vs @ConfigurationProperties?", "`@Value` injects one property — fine for a single value. `@ConfigurationProperties` binds a whole group into a typed object, with relaxed names (`max-retries` → `maxRetries`), validation and IDE autocompletion. For more than a couple of settings I use `@ConfigurationProperties`."],
        ["What is the order of property sources in Spring Boot?", "Roughly, highest wins: command-line arguments, then environment variables, then profile-specific config files, then the default `application.yml`. Config files outside the jar override the ones packaged inside. That's why you can override anything at deploy time with an environment variable."]
      ],
      follow: [
        ["How do you change config without rebuilding the app?", "Keep one image and supply config at deploy time — environment variables, a mounted config file, Kubernetes ConfigMaps, or a config server. To change values without even a restart, use Spring Cloud Config with `@RefreshScope`, though most teams just do a rolling restart."],
        ["How do you keep secrets out of config files?", "Use placeholders like `${DB_PASSWORD}` and supply the values from environment variables, Kubernetes Secrets, or a vault like HashiCorp Vault or AWS Secrets Manager. Never commit them to Git."]
      ],
      gotcha: "Environment variables use relaxed binding: `payments.gateway.max-retries` becomes `PAYMENTS_GATEWAY_MAXRETRIES` — dots become underscores and dashes are dropped."
    },
    {
      id: "s-rest", p: 1,
      title: "REST controllers and validation",
      line: "`@RestController` methods return objects that Jackson turns into JSON. Validate input with Bean Validation and return the right status codes.",
      pts: [
        "`@RestController` = `@Controller` + `@ResponseBody`.",
        "`@PathVariable` for ids in the path (`/orders/{id}`), `@RequestParam` for filters (`?status=PAID`), `@RequestBody` for the JSON body.",
        "Validation: add `spring-boot-starter-validation`, then `@Valid` on the body. Failures throw `MethodArgumentNotValidException` → 400.",
        "Use `ResponseEntity` to control status and headers — 201 Created with a `Location` header after a POST.",
        "GET, PUT and DELETE are idempotent; POST is not.",
        "For outgoing calls in Boot 3.2+, use `RestClient`. `RestTemplate` is in maintenance mode; `WebClient` is for reactive code."
      ],
      code: `@RestController
@RequestMapping("/api/v1/orders")
class OrderController {
  private final OrderService service;
  OrderController(OrderService service) { this.service = service; }

  @GetMapping("/{id}")
  OrderDto get(@PathVariable long id) { return service.find(id); }

  @PostMapping
  ResponseEntity<OrderDto> create(@Valid @RequestBody CreateOrderRequest req) {
    OrderDto created = service.create(req);
    return ResponseEntity.created(URI.create("/api/v1/orders/" + created.id())).body(created);
  }
}

record CreateOrderRequest(@NotBlank String customerId, @Positive BigDecimal amount) {}`,
      ask: [
        ["What is the difference between @Controller and @RestController?", "`@Controller` returns view names for server-rendered pages unless you add `@ResponseBody`. `@RestController` adds `@ResponseBody` to every method, so return values are written straight to the response as JSON."],
        ["@PathVariable vs @RequestParam?", "`@PathVariable` reads part of the URL path and usually identifies a resource: `/orders/42`. `@RequestParam` reads query parameters, used for filtering, sorting and paging: `/orders?status=PAID&page=2`."],
        ["How do you validate a request body?", "Add `spring-boot-starter-validation`, put constraints like `@NotBlank` and `@Positive` on the DTO fields, and mark the parameter `@Valid`. If validation fails, Spring throws `MethodArgumentNotValidException`, which becomes a 400; I map it in a `@RestControllerAdvice` to list the bad fields."],
        ["What is the difference between PUT and PATCH? Which HTTP methods are idempotent?", "PUT replaces the whole resource; PATCH changes only some fields. GET, PUT and DELETE are idempotent — repeating them leaves the server in the same state. POST isn't, because each call can create a new resource."],
        ["Which status codes do you return?", "200 for a normal read or update, 201 with a Location header for a create, 204 when there's no body. 400 for invalid input, 401 when not logged in, 403 when not allowed, 404 when not found, 409 for conflicts like a duplicate, and 500 for unexpected errors."]
      ],
      follow: [
        ["How do you version a REST API?", "Most common is a version in the URL, `/api/v1/orders`, because it's visible and easy to route at the gateway. Others use a header or the media type. Only add fields within a version; breaking changes go into a new version, and the old one gets a deprecation period."],
        ["How do you paginate?", "Accept `page`, `size` and `sort` — with Spring Data, take a `Pageable` parameter and return a page of DTOs. For big or fast-changing tables use keyset pagination (`WHERE id > :lastId LIMIT 50`), because OFFSET gets slow on deep pages."],
        ["Why not return JPA entities directly from a controller?", "It exposes your table structure as your API, can trigger lazy loading or `LazyInitializationException` while writing JSON, and can loop forever on two-way relationships. Map to DTOs — records work well — so the API and the database can change separately."]
      ],
      gotcha: "Constraints inside a nested object are only checked if the nested field is also marked `@Valid`. Without it, only the top-level fields are validated.",
      tip: "When replacing a CICS transaction or mainframe screen with a REST API, design the resources around business entities (`/accounts/{id}/transactions`), not the old transaction codes."
    },
    {
      id: "s-exceptions", p: 1,
      title: "Exception handling in REST APIs",
      line: "Handle errors in one place with `@RestControllerAdvice`, and return one consistent error body — in Boot 3, `ProblemDetail`.",
      pts: [
        "`@ExceptionHandler` methods map an exception to a response. Put them in a `@RestControllerAdvice` class to cover all controllers.",
        "`@RestControllerAdvice` = `@ControllerAdvice` + `@ResponseBody`.",
        "`ProblemDetail` (Spring 6) follows RFC 9457: `type`, `title`, `status`, `detail`, `instance`, plus your own fields.",
        "Set `spring.mvc.problemdetails.enabled=true` (or extend `ResponseEntityExceptionHandler`) to get ProblemDetail for Spring's own exceptions too.",
        "Log 5xx errors with the stack trace; never put stack traces or SQL in the response."
      ],
      code: `@RestControllerAdvice
class ApiErrors {

  @ExceptionHandler(OrderNotFoundException.class)
  ProblemDetail notFound(OrderNotFoundException ex) {
    ProblemDetail pd = ProblemDetail.forStatusAndDetail(HttpStatus.NOT_FOUND, ex.getMessage());
    pd.setTitle("Order not found");
    return pd;
  }

  @ExceptionHandler(MethodArgumentNotValidException.class)
  ProblemDetail invalid(MethodArgumentNotValidException ex) {
    ProblemDetail pd = ProblemDetail.forStatus(HttpStatus.BAD_REQUEST);
    pd.setProperty("errors", ex.getBindingResult().getFieldErrors().stream()
        .map(f -> f.getField() + ": " + f.getDefaultMessage()).toList());
    return pd;
  }
}`,
      ask: [
        ["How do you handle exceptions globally in Spring Boot?", "With a `@RestControllerAdvice` class that has `@ExceptionHandler` methods. Each one maps an exception type to a status and an error body, so controllers stay clean and every error has the same format."],
        ["What is the difference between @ControllerAdvice and @RestControllerAdvice?", "`@RestControllerAdvice` is `@ControllerAdvice` plus `@ResponseBody`, so whatever the handlers return is written as JSON. Use it for REST APIs."],
        ["What is ProblemDetail?", "A Spring 6 class for the standard 'problem details' error format, RFC 9457 (which replaced RFC 7807). It has type, title, status, detail and instance, and you can add your own fields. Returning it gives clients one consistent error shape."],
        ["@ResponseStatus vs @ExceptionHandler?", "`@ResponseStatus` on an exception class fixes its status code — quick, but you don't control the body. `@ExceptionHandler` lets you build the whole response, so it's better for APIs."]
      ],
      follow: [
        ["If both the controller and the advice handle the same exception, which one runs?", "The one in the controller. Local `@ExceptionHandler` methods take priority over `@ControllerAdvice`. Between several advice classes, you set the order with `@Order`."],
        ["How do you handle exceptions thrown in a filter, like a JWT filter?", "Controller advice doesn't see them, because filters run before Spring MVC. In Spring Security, use an `AuthenticationEntryPoint` for 401 and an `AccessDeniedHandler` for 403, or write the error response in the filter itself."],
        ["Not found: 404, or 200 with an empty body?", "For a single resource by id, 404. For a search or list that finds nothing, 200 with an empty list — the collection exists, it's just empty."]
      ],
      gotcha: "A catch-all `@ExceptionHandler(Exception.class)` also catches Spring's own exceptions, like 405 Method Not Allowed or 415 Unsupported Media Type, and turns them into 500s — unless you handle those first."
    },
    {
      id: "s-transactional", p: 1,
      title: "@Transactional and its pitfalls",
      line: "Spring wraps your bean in a proxy that starts a transaction before the method and commits or rolls back after it. Most bugs happen when the call doesn't go through that proxy.",
      pts: [
        "The proxy opens the transaction, calls your method, then commits. If a `RuntimeException` or `Error` comes out of the method, it rolls back instead.",
        "Checked exceptions do NOT roll back by default. Use `rollbackFor = Exception.class` if they should.",
        "Self-invocation: calling another `@Transactional` method of the same class goes through `this`, not the proxy, so no transaction starts.",
        "Put it on public methods of a Spring bean. On a `private` method it is silently ignored.",
        "Default propagation is `REQUIRED`: join the current transaction or start one. `REQUIRES_NEW` pauses the current one and runs a separate transaction that commits on its own.",
        "Use `readOnly = true` on read-only methods. Hibernate then skips dirty checking."
      ],
      code: `@Service
class OrderService {
  private final OrderRepository orders;
  private final PaymentService payments;   // another bean → its calls go through a proxy

  public void placeAll(List<Order> list) {
    list.forEach(this::place);   // WRONG: self-call, @Transactional on place() is ignored
  }

  @Transactional
  public void place(Order o) {
    orders.save(o);
    payments.charge(o);   // REQUIRED: joins this same transaction
  }                       // commit here, or roll back on RuntimeException
}`,
      ask: [
        ["How does @Transactional work internally?", "Spring creates a proxy around the bean. When someone calls the method, the proxy gets a DB connection, starts a transaction, calls the real method, then commits. If a runtime exception comes out, it rolls back instead."],
        ["Why doesn't @Transactional work when I call the method from the same class?", "The call goes through `this`, not through the proxy, so Spring never sees it and never starts a transaction. Fix it by moving the method into another bean, or by wrapping that code in a `TransactionTemplate`."],
        ["Does @Transactional roll back on checked exceptions?", "No. By default it only rolls back on `RuntimeException` and `Error`. Add `rollbackFor = Exception.class` if a checked exception should also roll back."],
        ["What propagation types are there, and which have you used?", "`REQUIRED` is the default: join the current transaction or start a new one. `REQUIRES_NEW` suspends the current transaction and runs in a fresh one — useful for an audit log that must be saved even if the main work fails. The others are `SUPPORTS`, `MANDATORY`, `NOT_SUPPORTED`, `NEVER` and `NESTED`."]
      ],
      follow: [
        ["The inner method throws, the outer method catches it, but you still get UnexpectedRollbackException. Why?", "The inner method is in another bean with `REQUIRED`, so it shares the outer transaction. When its exception passes through the proxy, Spring marks the whole transaction 'rollback-only'. Catching the exception in the outer method doesn't undo that, so the commit at the end fails. Use `REQUIRES_NEW` on the inner method if it should be allowed to fail on its own."],
        ["Why should you avoid slow calls inside a transaction?", "The transaction holds a DB connection the whole time. A slow REST call inside it keeps that connection busy, and under load the pool runs out — HikariCP only has 10 connections by default. Make external calls before or after the transaction."],
        ["You save an order and send a Kafka event in the same @Transactional method. What can go wrong?", "The Kafka send isn't part of the DB transaction. If the DB commit fails after the send, consumers get an event for an order that doesn't exist. If you send after the commit and the app crashes in between, the event is lost. The usual fix is the transactional outbox: save the event to an outbox table in the same transaction, and publish it from there."],
        ["What does readOnly = true actually do?", "It's a hint to the transaction manager. With Hibernate it turns off dirty checking and flushing, which saves memory and time on large reads. Some setups also use it to send queries to a read replica."]
      ],
      gotcha: "If you catch the exception inside the `@Transactional` method and only log it, nothing rolls back — the proxy only reacts to exceptions that leave the method.",
      tip: "When porting a COBOL batch job, don't wrap a million rows in one transaction. Commit in chunks (Spring Batch's chunk size), just like the old program's checkpoint/restart — a failure then only redoes the last chunk."
    },
    {
      id: "s-jpa", p: 1,
      title: "Spring Data JPA and Hibernate basics",
      line: "JPA is the specification, Hibernate is the implementation, and Spring Data JPA writes the repository code for you from method names and `@Query`.",
      pts: [
        "`JpaRepository<T, ID>` gives you CRUD, paging and sorting. Derived queries: `findByStatusAndCreatedAtAfter(...)`.",
        "`@Query` for JPQL or native SQL; add `@Modifying` for updates and deletes.",
        "Entity states: transient (new), managed (tracked by the persistence context), detached, removed.",
        "Dirty checking: change a managed entity inside a transaction and Hibernate writes the UPDATE when it flushes — no `save()` needed.",
        "The persistence context is a first-level cache per transaction: loading the same id twice returns the same object.",
        "Open Session in View is on by default in Boot (it logs a warning). Turn it off with `spring.jpa.open-in-view=false`."
      ],
      code: `interface OrderRepository extends JpaRepository<Order, Long> {
  List<Order> findByStatusAndCreatedAtAfter(Status status, Instant since);   // derived query

  @Query("select o from Order o where o.customer.id = :customerId and o.total > :min")
  Page<Order> bigOrders(long customerId, BigDecimal min, Pageable page);

  @Modifying
  @Query("update Order o set o.status = :status where o.createdAt < :cutoff")
  int expireOld(Status status, Instant cutoff);
}

@Transactional
public void markPaid(long id) {
  Order o = repo.findById(id).orElseThrow();
  o.setStatus(PAID);   // no save() needed: dirty checking writes the UPDATE on commit
}`,
      ask: [
        ["What is the difference between JPA, Hibernate and Spring Data JPA?", "JPA is the specification — the annotations and the EntityManager API. Hibernate is the most common implementation of it. Spring Data JPA sits on top and generates repository implementations, so you write an interface and get the queries."],
        ["CrudRepository vs JpaRepository?", "`CrudRepository` has basic CRUD. `JpaRepository` adds paging and sorting, batch operations, and JPA-specific methods like `flush`, `saveAndFlush` and `getReferenceById`. I usually extend `JpaRepository`."],
        ["How do derived query methods work?", "Spring Data parses the method name — `findByEmailAndActiveTrue` — and builds the query from the property names. If a name doesn't match a field, the app fails at startup. For anything complex I switch to `@Query`."],
        ["What are the entity states in JPA?", "Transient: a new object Hibernate doesn't know about. Managed: loaded or saved in the current persistence context, so changes are tracked. Detached: it was managed, but the context has closed. Removed: scheduled to be deleted on flush."],
        ["What is dirty checking?", "When the transaction commits, Hibernate compares each managed entity with the snapshot it took when loading it. Changed fields become UPDATE statements automatically, so you don't need to call `save()` on managed entities."]
      ],
      follow: [
        ["findById vs getReferenceById?", "`findById` queries the database and returns an `Optional`. `getReferenceById` returns a lazy proxy without a query — handy for setting a foreign key, like `order.setCustomer(repo.getReferenceById(id))`. If the row doesn't exist, you only find out when the proxy is used."],
        ["What does save() do for a new entity vs an existing one?", "If the entity is new (its id is null), it calls `persist`. Otherwise it calls `merge`, which may first run a SELECT. With ids you assign yourself, Spring Data thinks every entity already exists — implement `Persistable` to fix that."],
        ["What is Open Session in View and why turn it off?", "It keeps the Hibernate session open until the HTTP response is written, so lazy fields can load in the controller or during JSON writing. That hides N+1 queries and holds a DB connection for the whole request. Turning it off forces you to fetch what you need in the service layer."]
      ],
      gotcha: "`@Modifying` queries go straight to the database — entities already loaded in the persistence context still show the old values. Use `@Modifying(clearAutomatically = true)` or reload them.",
      tip: "For big batch inserts (like loading mainframe extract files), set `hibernate.jdbc.batch_size` and use SEQUENCE ids. With IDENTITY ids, Hibernate can't batch inserts."
    },
    {
      id: "s-nplus1", p: 1,
      title: "N+1 problem, fetch types and LazyInitializationException",
      line: "Loading N parents and then touching a lazy relation on each one runs 1 + N queries. Fix it by fetching what you need in one query.",
      pts: [
        "Defaults: `@ManyToOne` and `@OneToOne` are EAGER; `@OneToMany` and `@ManyToMany` are LAZY.",
        "Make everything LAZY, then fetch per use case: `JOIN FETCH`, `@EntityGraph`, or a DTO projection.",
        "`@BatchSize` or `hibernate.default_batch_fetch_size` turns N queries into a few `IN (...)` queries.",
        "EAGER doesn't fix N+1 — with JPQL and derived queries it often causes it, because the eager relations are loaded with separate selects.",
        "`LazyInitializationException`: you touched a lazy field after the session closed. Fetch it in the query; don't switch to EAGER to hide it.",
        "Hibernate 6 removes duplicate parents from `JOIN FETCH` results automatically, so `distinct` is no longer needed."
      ],
      code: `// N+1: 1 query for orders + 1 query per order for its items
List<Order> orders = repo.findByStatus(PAID);
for (Order o : orders) {
  o.getItems().size();   // each call → SELECT ... FROM item WHERE order_id = ?
}

// Fix 1: JOIN FETCH
@Query("select o from Order o join fetch o.items where o.status = :status")
List<Order> findWithItems(Status status);

// Fix 2: entity graph on a derived query
@EntityGraph(attributePaths = "items")
List<Order> findByStatus(Status status);`,
      ask: [
        ["What is the N+1 select problem?", "You run one query to load a list of N entities, then accessing a lazy relation on each one fires another query — N more. With 500 orders that's 501 queries instead of one or two. It's usually invisible in dev and slow in production."],
        ["How do you fix N+1 in Spring Data JPA?", "Fetch the relation in the same query with `JOIN FETCH` or `@EntityGraph`. Or set a batch fetch size so Hibernate loads relations in groups with `IN` queries. For read-only screens, a DTO projection that selects only the needed columns is often best."],
        ["What is the difference between FetchType.LAZY and EAGER?", "LAZY loads the relation only when you first access it; EAGER loads it with the parent every time. I keep everything LAZY — including `@ManyToOne`, which is EAGER by default — and choose what to fetch per query."],
        ["What causes LazyInitializationException and how do you fix it?", "Accessing a lazy relation after the transaction and session have closed — often in the controller or while writing JSON. Fix it by fetching what you need inside the service's transaction, with JOIN FETCH, an entity graph or a DTO. Switching to EAGER or relying on Open Session in View only hides the problem."]
      ],
      follow: [
        ["What goes wrong with JOIN FETCH on a collection plus pagination?", "The join returns one row per child, so the database can't apply LIMIT to parents. Hibernate loads everything and paginates in memory, with a warning (HHH90003004). Fix: page the parent ids first, then fetch those parents with their children in a second query."],
        ["Can you JOIN FETCH two collections at once?", "Two `List` collections throw `MultipleBagFetchException`. Even with `Set`s you get a Cartesian product, so rows multiply. Fetch one collection per query, or use batch fetching for the second one."],
        ["How do you catch N+1 before production?", "Turn on SQL logging in dev, and in tests assert the number of queries — for example with Hibernate statistics — so a new N+1 fails the build."]
      ],
      gotcha: "A `@ManyToOne` without `fetch = LAZY` means every `findAll()` also loads all the parents — often one extra query per distinct parent."
    },
    {
      id: "s-security", p: 1,
      title: "Spring Security: filter chain and JWT",
      line: "Every request passes through a chain of security filters. For a stateless REST API, a filter checks the JWT on each request and sets the logged-in user.",
      pts: [
        "`DelegatingFilterProxy` → `FilterChainProxy` → your `SecurityFilterChain` bean. Each filter does one job: CORS, CSRF, authentication, authorization, error handling.",
        "Authentication = who are you (401 if missing or invalid). Authorization = what can you do (403 if not allowed).",
        "Spring Security 6 removed `WebSecurityConfigurerAdapter`. Define a `SecurityFilterChain` bean and use `authorizeHttpRequests` with `requestMatchers`.",
        "The logged-in user is kept in the `SecurityContextHolder`, which is thread-local per request.",
        "Method security: `@EnableMethodSecurity` + `@PreAuthorize(\"hasRole('ADMIN')\")`.",
        "Passwords: `BCryptPasswordEncoder` (or `DelegatingPasswordEncoder`), never plain text or MD5."
      ],
      code: `@Configuration
@EnableMethodSecurity
class SecurityConfig {
  @Bean
  SecurityFilterChain api(HttpSecurity http) throws Exception {
    return http
        .csrf(csrf -> csrf.disable())                                  // stateless API, bearer tokens
        .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
        .authorizeHttpRequests(auth -> auth
            .requestMatchers("/actuator/health/**").permitAll()
            .requestMatchers(HttpMethod.DELETE, "/api/**").hasRole("ADMIN")
            .anyRequest().authenticated())
        .oauth2ResourceServer(o -> o.jwt(Customizer.withDefaults()))   // check the JWT on every request
        .build();
  }
}
// application.yml: spring.security.oauth2.resourceserver.jwt.issuer-uri: https://auth.example.com`,
      ask: [
        ["How does Spring Security work internally?", "It's a chain of servlet filters. `DelegatingFilterProxy` hands each request to `FilterChainProxy`, which runs the matching `SecurityFilterChain`. The filters authenticate the request, store the user in the `SecurityContext`, and then the authorization filter checks whether that user may access the URL."],
        ["What is the difference between authentication and authorization?", "Authentication checks who you are — a password, token or certificate. Authorization checks what you're allowed to do — roles or permissions. Failed authentication is 401; a logged-in user without permission gets 403."],
        ["What is a JWT and how is it structured?", "A JSON Web Token has three Base64URL parts: a header (the algorithm), a payload (claims like `sub`, `exp` and roles), and a signature. The server checks the signature and expiry, so it doesn't need a session lookup. It's signed, not encrypted — anyone can read the payload."],
        ["How does JWT authentication work in your service?", "The client logs in with the identity provider and gets a token, then sends `Authorization: Bearer <token>` on each call. Our service is an OAuth2 resource server: it checks the signature with the issuer's public keys (JWKS), checks expiry and audience, and maps scopes or roles to authorities."],
        ["Why disable CSRF for a REST API?", "CSRF attacks rely on the browser sending cookies automatically. A stateless API that only accepts bearer tokens in the Authorization header isn't exposed to that. If your API uses session cookies, keep CSRF protection on."]
      ],
      follow: [
        ["How do you log out or revoke a JWT?", "You can't really revoke a self-contained token before it expires. So keep access tokens short-lived (5–15 minutes) and use refresh tokens, which the server can revoke. For urgent blocking, keep a denylist of token ids (`jti`) in Redis and check it."],
        ["Symmetric vs asymmetric JWT signing?", "HS256 uses one shared secret to sign and to verify, so every service that verifies tokens could also forge them. RS256 or ES256 sign with a private key only the auth server has; services verify with the public key. Use asymmetric signing across microservices."],
        ["@Secured vs @PreAuthorize?", "`@Secured` only checks role names. `@PreAuthorize` takes an expression, so you can write `hasRole('ADMIN') or #userId == authentication.name`. `@EnableMethodSecurity` turns on `@PreAuthorize`; `@Secured` also needs `securedEnabled = true`."]
      ],
      gotcha: "`hasRole(\"ADMIN\")` looks for the authority `ROLE_ADMIN`. JWT scopes become `SCOPE_xxx` authorities, so `hasRole` won't match them — use `hasAuthority(\"SCOPE_orders.write\")` or map the claims."
    },
    {
      id: "s-oauth2", p: 2,
      title: "OAuth2 and OpenID Connect",
      line: "OAuth2 is about access: a client gets an access token to call an API. OpenID Connect adds login on top: an ID token that says who the user is.",
      pts: [
        "Roles: resource owner (the user), client (the app), authorization server (Keycloak, Okta, Entra ID), resource server (your API).",
        "Authorization Code + PKCE: for users logging in through a browser or mobile app.",
        "Client Credentials: for service-to-service calls, with no user involved.",
        "The Implicit and Password grants are deprecated — don't use them.",
        "Access token = to call APIs. ID token (OIDC) = tells the client who logged in. Refresh token = gets new access tokens.",
        "In Spring: `oauth2-resource-server` for APIs, `oauth2-client` for apps that log users in or call APIs, Spring Authorization Server to run your own."
      ],
      code: `// Resource server: only callers with the ledger.write scope may post entries
@PostMapping("/entries")
@PreAuthorize("hasAuthority('SCOPE_ledger.write')")
ResponseEntity<Void> post(@Valid @RequestBody EntryRequest req, @AuthenticationPrincipal Jwt jwt) {
  log.info("entry posted by {}", jwt.getSubject());   // who called us, from the token
  ledger.post(req);
  return ResponseEntity.accepted().build();
}`,
      ask: [
        ["What is OAuth2?", "An authorization framework that lets a client get limited access to an API without handling the user's password. The authorization server issues an access token with scopes, and the API (the resource server) checks that token on each request."],
        ["What is the difference between OAuth2 and OpenID Connect?", "OAuth2 is only about access — it gives an access token for calling APIs. OIDC is a layer on top that adds authentication: an ID token (a JWT) that says who the user is, plus a userinfo endpoint. 'Login with Google' is OIDC."],
        ["Which grant types do you know, and when do you use each?", "Authorization Code with PKCE for users logging in from a web or mobile app. Client Credentials for service-to-service calls with no user. Refresh Token to get new access tokens without logging in again. Implicit and Password grants are deprecated."]
      ],
      follow: [
        ["What is PKCE and why is it needed?", "Proof Key for Code Exchange. The client creates a random secret, sends its hash with the login request, and must send the original when swapping the code for tokens. A stolen authorization code is useless without that secret, so it protects apps that can't keep a client secret, like SPAs and mobile apps."],
        ["How do you secure calls between microservices?", "Each service gets its own client in the authorization server and uses Client Credentials to get a token with narrow scopes. The receiving service checks the token and the scope. If the call is on behalf of a user, pass the user's token along or use token exchange. A service mesh with mTLS adds another layer inside the cluster."]
      ],
      gotcha: "Check the `aud` (audience) claim too, not just the signature — otherwise a token issued for another service is accepted by yours. In Boot, set `spring.security.oauth2.resourceserver.jwt.audiences`."
    },
    {
      id: "s-actuator", p: 2,
      title: "Actuator and health checks",
      line: "Actuator adds production endpoints — health, metrics, info — so Kubernetes and your monitoring tools can see inside the app.",
      pts: [
        "Only `/actuator/health` is exposed over HTTP by default. Expose more with `management.endpoints.web.exposure.include`.",
        "Useful endpoints: `health`, `info`, `metrics`, `prometheus`, `loggers` (change log levels at runtime), `env`, `conditions`, `threaddump`, `heapdump`.",
        "`/actuator/health/liveness` and `/actuator/health/readiness` map to Kubernetes probes (switched on automatically when running on Kubernetes).",
        "Metrics go through Micrometer, so you can export to Prometheus, Datadog and others by adding a dependency.",
        "Custom health check: implement `HealthIndicator`.",
        "Secure it: put management on a separate port, or require auth for everything except health."
      ],
      code: `@Component
class MainframeGatewayHealth implements HealthIndicator {
  private final GatewayClient client;
  MainframeGatewayHealth(GatewayClient client) { this.client = client; }

  @Override
  public Health health() {
    return client.ping()
        ? Health.up().build()
        : Health.down().withDetail("gateway", "no response").build();
  }
}
// application.yml
// management.endpoints.web.exposure.include: health,info,prometheus`,
      ask: [
        ["What is Spring Boot Actuator?", "A module that adds production-ready endpoints for health checks, metrics, environment info, log levels and more. Ops tools and Kubernetes use them to monitor and manage the app."],
        ["Which Actuator endpoints have you used?", "`health` for load balancers and Kubernetes probes, `prometheus` for metrics scraping, `loggers` to turn on DEBUG for one package in production without a restart, and `info` for the build version."],
        ["How do you secure Actuator endpoints?", "Expose only what you need, put management on a separate internal port, and require authentication for everything except health. Endpoints like `env` and `heapdump` can leak secrets."],
        ["How do you write a custom health check?", "Implement `HealthIndicator` and return `Health.up()` or `Health.down()` with details. Spring adds it to the overall health status automatically."]
      ],
      follow: [
        ["What is the difference between a liveness and a readiness probe?", "Liveness says the app is alive; if it fails, Kubernetes restarts the pod. Readiness says the app can take traffic; if it fails, the pod is taken out of the load balancer but not restarted. Don't put database checks in liveness — a DB outage would restart every pod for nothing."],
        ["How do you add a custom metric?", "Inject `MeterRegistry` and create a counter, timer or gauge — for example `registry.counter(\"orders.created\", \"type\", type).increment()`. Keep tag values to a small fixed set; putting user ids in tags creates millions of time series."]
      ],
      gotcha: "Exposing every endpoint with `include: \"*\"` on a public port leaks config and lets anyone download a heap dump."
    },
    {
      id: "s-testing", p: 1,
      title: "Testing Spring Boot apps",
      line: "Unit-test services with plain JUnit and Mockito. Use slice tests for one layer, and `@SpringBootTest` with Testcontainers for full integration tests.",
      pts: [
        "Unit tests: no Spring context — create the class with `new` and mocks. They're fast, and most of your tests should be these.",
        "`@WebMvcTest`: only the web layer, tested with `MockMvc`. `@DataJpaTest`: only JPA, and each test rolls back.",
        "`@SpringBootTest`: the whole context. Slowest — use it for integration tests.",
        "`@MockitoBean` (Spring Framework 6.2) replaces Boot's `@MockBean`, which was deprecated in Boot 3.4 and removed in Boot 4.",
        "Testcontainers runs real Postgres or Kafka in Docker. With `@ServiceConnection` (Boot 3.1+) the connection properties are set for you.",
        "Every different context setup (different mocks or profiles) starts a new Spring context, which makes the test suite slow."
      ],
      code: `@WebMvcTest(OrderController.class)
class OrderControllerTest {
  @Autowired MockMvc mvc;
  @MockitoBean OrderService service;   // replaces the real bean in the test context

  @Test
  void returns404WhenMissing() throws Exception {
    when(service.find(42L)).thenThrow(new OrderNotFoundException(42L));
    mvc.perform(get("/api/v1/orders/42"))
       .andExpect(status().isNotFound());
  }
}

@SpringBootTest
@Testcontainers
class OrderFlowIT {
  @Container @ServiceConnection
  static PostgreSQLContainer<?> db = new PostgreSQLContainer<>("postgres:16");
  // real repositories against a real Postgres
}`,
      ask: [
        ["@SpringBootTest vs @WebMvcTest vs @DataJpaTest?", "`@SpringBootTest` loads the full application context, for integration tests. `@WebMvcTest` loads only controllers, advice and MVC config with `MockMvc`, and you mock the services. `@DataJpaTest` loads only JPA repositories and rolls back each test's transaction."],
        ["@Mock vs @MockitoBean (@MockBean)?", "`@Mock` is plain Mockito — a mock for a unit test, with no Spring involved. `@MockitoBean` puts a mock into the Spring context in place of the real bean, so other beans get the mock injected. Since Boot 3.4 use `@MockitoBean`; `@MockBean` is deprecated."],
        ["How do you test the database layer?", "With `@DataJpaTest` against a real database in Testcontainers rather than H2. H2 behaves differently from Postgres or Oracle in SQL syntax, locking and constraints, so a test can pass on H2 and fail in production."],
        ["How do you test a REST controller?", "With `@WebMvcTest` and `MockMvc`: send a request, then check the status, headers and JSON with `jsonPath`. The service is a `@MockitoBean`, so I'm testing just the web layer — mapping, validation and error handling."]
      ],
      follow: [
        ["Why are Spring tests slow, and how do you speed them up?", "Every different context setup starts a new context — different `@MockitoBean` sets, profiles or properties all count. Share one base class for integration tests, prefer slice tests and plain unit tests, and reuse Testcontainers instances across tests."],
        ["How do you test a Kafka listener?", "An integration test with a Kafka Testcontainer (or `@EmbeddedKafka`): send a record with `KafkaTemplate`, then wait with Awaitility until the expected DB row or output message appears. Test the listener's business logic separately as a plain unit test."]
      ],
      gotcha: "`@Transactional` on a test rolls back at the end — but code running on another thread, like a Kafka listener, can't see your uncommitted test data, so the test fails in confusing ways.",
      tip: "In a migration, golden-file tests are very useful: feed the same input file to the old COBOL job and the new Java code, and compare the outputs field by field."
    }
  ]
};
