// Kafka (with Avro + Schema Registry)
// Same card format as java.js. Wrap code words in `backticks` inside text.
// Optional `tip` field: a real-work tip, shown as "At work".

export default {
  id: "kafka",
  name: "Kafka",
  cards: [
    {
      id: "k-basics", p: 1,
      title: "Core concepts: topics, partitions, brokers, replication",
      line: "A topic is a log split into partitions spread across brokers. Each partition is an ordered, append-only log, copied to other brokers for safety.",
      pts: [
        "Producers write to a topic; consumers read from it. Messages stay for the retention period (7 days by default), whether anyone has read them or not.",
        "Partitions are the unit of parallelism and of ordering. Order is guaranteed only within a partition.",
        "Each message in a partition has an offset — its position in that partition.",
        "Replication factor (usually 3): one leader handles writes, followers copy it. ISR = the replicas that are fully caught up.",
        "Kafka 4.0 removed ZooKeeper. Cluster metadata is now managed by Kafka itself, with KRaft controllers.",
        "It's fast because of sequential disk writes, the OS page cache, zero-copy transfers and batching."
      ],
      ask: [
        ["What is Kafka and where would you use it?", "Kafka is a distributed event streaming platform: a durable, replicated log that producers append to and consumers read at their own pace. It's used for event-driven microservices, data pipelines, change data capture, log collection and stream processing."],
        ["What are topics and partitions?", "A topic is a named stream of events, like `orders`. It's split into partitions, and each partition is an ordered log stored on a broker. Partitions let a topic spread across brokers and be read by several consumers in parallel."],
        ["What is an offset?", "A sequential number for each message within a partition — its position in the log. Consumers keep track of the offset they've processed, so they can stop and resume from the same place."],
        ["What are replication and ISR?", "Each partition has copies on several brokers. One copy is the leader and takes the writes; the followers copy from it. The in-sync replicas (ISR) are the ones fully caught up. If the leader dies, a new leader is chosen from the ISR, so committed data isn't lost."],
        ["Why is Kafka so fast?", "It writes to disk sequentially in an append-only log, relies on the OS page cache, uses zero-copy to send data from disk to network, and batches and compresses messages. Consumers pull data and track their own position, so the broker does very little work per message."]
      ],
      follow: [
        ["How many partitions should a topic have?", "Enough for the parallelism you need — a consumer group can have at most one active consumer per partition — plus room to grow. Too many add overhead and slower failovers. You can add partitions later, but that changes which partition each key goes to, which breaks per-key ordering for a while."],
        ["What did ZooKeeper do, and what is KRaft?", "ZooKeeper used to store the cluster metadata and choose the controller. KRaft moves that into Kafka itself, using a Raft-based group of controller nodes. Kafka 4.0 removed ZooKeeper completely, so new clusters run only in KRaft mode."],
        ["What is unclean leader election?", "If every in-sync replica is down, Kafka can make an out-of-sync replica the leader to stay available — but the messages it never received are lost. It's off by default (`unclean.leader.election.enable=false`), which favours not losing data over staying available."]
      ],
      gotcha: "Kafka doesn't delete a message when it's consumed. Retention is by time or size, so a consumer can re-read old messages, and a new consumer group can start from the beginning."
    },
    {
      id: "k-producer", p: 1,
      title: "Producer: keys, partitioning, batching",
      line: "The message key decides the partition: same key → same partition → same order. The producer batches messages per partition for throughput.",
      pts: [
        "With a key: partition = hash(key) % number of partitions (murmur2 hash).",
        "Without a key: the sticky partitioner fills a batch for one partition, then moves to another.",
        "`batch.size` and `linger.ms` trade a few milliseconds of latency for bigger batches; `compression.type` (lz4, zstd, snappy) saves network and disk.",
        "`send()` is asynchronous and returns a future. Failures arrive in the callback, not as an exception at the call.",
        "Safe defaults since Kafka 3.0: `acks=all`, `enable.idempotence=true`, and retries until `delivery.timeout.ms` (2 minutes) runs out."
      ],
      code: `// Key = accountId → all events for one account go to one partition, in order
kafkaTemplate.send("payments", event.getAccountId(), event)
    .whenComplete((result, ex) -> {
      if (ex != null) {
        log.error("Send failed for {}", event.getEventId(), ex);   // alert / retry / outbox
      } else {
        RecordMetadata m = result.getRecordMetadata();
        log.debug("Sent to {}-{}@{}", m.topic(), m.partition(), m.offset());
      }
    });

// application.yml
// spring.kafka.producer.compression-type: zstd
// spring.kafka.producer.properties.linger.ms: 10`,
      ask: [
        ["How does Kafka decide which partition a message goes to?", "If the message has a key, the default partitioner hashes the key and takes it modulo the number of partitions, so the same key always lands in the same partition. Without a key, the sticky partitioner fills a batch for one partition before switching. You can also give a partition number or write a custom partitioner."],
        ["Why are message keys important?", "They decide the partition, and order is only guaranteed within a partition. Using an entity id like `orderId` as the key keeps all events for that order in order. Keys are also needed for log compaction."],
        ["What happens when you call send()?", "The record is serialized, its partition is chosen, and it's added to an in-memory batch for that partition. A background thread sends batches to the partition leaders. `send()` returns a future that completes when the broker acknowledges the write, or fails once retries run out."]
      ],
      follow: [
        ["How do you tune a producer for throughput vs latency?", "For throughput: a bigger `batch.size`, a `linger.ms` of around 5–20 ms so batches fill up, and compression like lz4 or zstd. For the lowest latency, keep `linger.ms` low. Keep `acks=all` either way, unless losing data is genuinely fine."],
        ["What happens if the broker is down when you send?", "The producer buffers and retries until `delivery.timeout.ms` (2 minutes by default) runs out, then the future fails. If the buffer (`buffer.memory`) fills up, `send()` blocks for up to `max.block.ms` and then throws. So handle failures in the callback, and use the outbox pattern for critical events."],
        ["Can a hot key cause problems?", "Yes. Every message for one key goes to one partition, so a very busy key overloads one partition and one consumer while the others sit idle. Choose a key that spreads better, or split the hot key (key + suffix) if you don't need strict order for all its events."]
      ],
      gotcha: "Calling `kafkaTemplate.send(...)` and ignoring the returned future means failed sends are silently lost. Always handle the result.",
      tip: "Pick the key from your ordering need: in a payments pipeline, key by `accountId` so debits and credits for one account are applied in order."
    },
    {
      id: "k-consumer-groups", p: 1,
      title: "Consumer groups and scaling consumers",
      line: "Consumers with the same `group.id` share a topic's partitions — each partition goes to exactly one consumer in the group. Each different group gets every message.",
      pts: [
        "Within a group: one partition → one consumer. One consumer can own several partitions.",
        "More consumers than partitions → the extra ones sit idle. Maximum parallelism = number of partitions.",
        "Each group tracks its own offsets, so many services can read the same topic independently.",
        "Consumers pull messages with `poll()` in a loop. A `KafkaConsumer` is not thread-safe.",
        "Consumer lag = latest offset − committed offset. Growing lag means the consumers can't keep up.",
        "Spring Kafka: `concurrency` on a listener = the number of consumer threads in this instance."
      ],
      code: `@KafkaListener(topics = "orders", groupId = "invoice-service", concurrency = "3")
public void onOrder(ConsumerRecord<String, OrderPlaced> rec) {
  // 3 consumer threads per instance; with 2 instances that's 6 consumers.
  // The topic needs at least 6 partitions, or some threads sit idle.
  invoices.createFor(rec.value());
}`,
      ask: [
        ["What is a consumer group?", "A set of consumers with the same `group.id` that share the work of reading a topic. Kafka assigns each partition to exactly one consumer in the group, so each message is processed once per group. Another service with a different group id gets its own copy of every message."],
        ["What happens if there are more consumers than partitions?", "The extra consumers get no partitions and sit idle. The number of partitions is the upper limit on parallelism within one group."],
        ["How do you scale consumption?", "Add consumer instances or listener threads, up to the number of partitions. Beyond that, add partitions, keeping key ordering in mind. And make the processing itself faster — batch DB writes, and avoid slow external calls per message."],
        ["What is consumer lag and how do you monitor it?", "Lag is how far a group is behind: the latest offset in a partition minus the group's committed offset. Check it with `kafka-consumer-groups.sh --describe`, or export it as a metric to Prometheus and Grafana, and alert when it keeps growing."]
      ],
      follow: [
        ["How does Kafka act as both a queue and pub/sub?", "Inside one group, partitions are shared out, so it behaves like a queue — each message goes to one consumer. Across groups, every group gets all the messages, like pub/sub. That's how invoice-service and analytics-service can both read `orders` independently."],
        ["Your consumer is slow. What do you check?", "Lag per partition first — if only one partition lags, it's probably a hot key. Then the processing time per message: slow DB or HTTP calls inside the listener. Fixes include batch processing, more partitions and consumers, moving slow calls out, or tuning `max.poll.records`."],
        ["Is KafkaConsumer thread-safe?", "No. One consumer must be used from one thread. To process in parallel, run several consumers (Spring's `concurrency`), or hand records to a worker pool — but then you have to handle ordering and offset commits yourself."]
      ],
      gotcha: "Setting `concurrency = \"10\"` on a 3-partition topic gives you 3 working threads and 7 idle ones."
    },
    {
      id: "k-offsets", p: 1,
      title: "Offsets and commits",
      line: "The consumer commits the offset of the next message it will read. When you commit decides whether a crash loses messages or processes them twice.",
      pts: [
        "Committed offsets are stored in the internal `__consumer_offsets` topic, per group and partition.",
        "Plain Kafka client: `enable.auto.commit=true` commits every 5 seconds inside `poll()` — possibly before you've finished processing.",
        "Spring Kafka turns auto-commit off and commits after your listener returns (`AckMode.BATCH` by default). Use `MANUAL` or `MANUAL_IMMEDIATE` to call `ack.acknowledge()` yourself.",
        "`auto.offset.reset` decides where a group with no committed offset starts: `latest` (the default) or `earliest`.",
        "`commitSync` waits and retries; `commitAsync` is faster but doesn't retry.",
        "You can move a group's offsets to replay data: `kafka-consumer-groups.sh --reset-offsets`."
      ],
      code: `// Plain client: process the whole batch, then commit
while (running) {
  ConsumerRecords<String, Order> records = consumer.poll(Duration.ofMillis(500));
  for (ConsumerRecord<String, Order> r : records) {
    process(r.value());
  }
  consumer.commitSync();   // commits the offsets returned by the last poll
}`,
      ask: [
        ["What is the difference between auto commit and manual commit?", "With auto commit, the client commits offsets every 5 seconds during `poll()`, whether or not you've finished processing — so a crash can lose or repeat messages. With manual commit you commit after processing, which gives clear at-least-once behaviour. In Spring Kafka the container commits for you after the listener returns."],
        ["What does auto.offset.reset do?", "It decides where a consumer group starts when it has no committed offset, or when its committed offset no longer exists. `latest` (the default) reads only new messages; `earliest` reads from the start of the retained log. A new service that needs history should use `earliest`."],
        ["Where are offsets stored?", "In an internal compacted topic called `__consumer_offsets`, keyed by group, topic and partition. Very old Kafka versions stored them in ZooKeeper."]
      ],
      follow: [
        ["commitSync vs commitAsync?", "`commitSync` waits for the broker and retries on failure, so it's safe but slower. `commitAsync` doesn't wait and doesn't retry, because a late retry could overwrite a newer commit. A common pattern is async commits during normal processing and a final sync commit on shutdown or rebalance."],
        ["How do you replay messages from a point in time?", "Stop the consumers, then run `kafka-consumer-groups.sh --reset-offsets --to-datetime ... --execute` for the group. In code you can use `offsetsForTimes()` and `seek()`. The consumers must be idempotent, because they'll see old messages again."],
        ["What happens to a group's offsets if it's inactive for a long time?", "Once the group is empty, its committed offsets expire after `offsets.retention.minutes` (7 days by default). When it comes back, `auto.offset.reset` applies — so with `latest` it silently skips everything in between."]
      ],
      gotcha: "Handing records to another thread while auto-commit is on means offsets get committed for messages that haven't been processed yet — a crash loses them."
    },
    {
      id: "k-delivery", p: 1,
      title: "Delivery semantics: at-most-once, at-least-once, exactly-once",
      line: "Kafka gives you at-least-once by default, so duplicates can happen. Exactly-once works inside Kafka, but if you write to a database you still need an idempotent consumer.",
      pts: [
        "At-most-once: commit the offset before processing. If you crash, the message is lost.",
        "At-least-once: process first, then commit. If you crash in between, the message is processed again. This is the usual choice.",
        "Exactly-once: idempotent producer + transactions + consumers with `isolation.level=read_committed`. It covers read-from-Kafka, write-to-Kafka flows (Kafka Streams: `processing.guarantee=exactly_once_v2`).",
        "Since Kafka 3.0 the producer defaults to `acks=all` and `enable.idempotence=true`, so producer retries don't create duplicates in a partition.",
        "For database writes, make the consumer idempotent: a unique event ID with a 'processed events' table, or an upsert."
      ],
      code: `// spring.kafka.listener.ack-mode: manual
@KafkaListener(topics = "payments", groupId = "ledger-service")
public void onPayment(PaymentEvent e, Acknowledgment ack) {
  // @Transactional service: inserts e.getEventId() into processed_events (unique key)
  // and posts the ledger entry. A duplicate event hits the unique key and is skipped.
  ledgerService.postOnce(e);
  ack.acknowledge();   // commit the offset only after the DB work is done
}`,
      ask: [
        ["What are the message delivery semantics in Kafka?", "At-most-once: the offset is committed before processing, so a crash can lose a message. At-least-once: process, then commit, so a crash can cause a duplicate. Exactly-once: each message's effect happens once, using idempotent producers and transactions. At-least-once with idempotent consumers is what most systems use."],
        ["How do you achieve exactly-once in Kafka?", "Turn on the idempotent producer (on by default since 3.0), use transactions to write output and commit consumer offsets together, and set consumers to `read_committed`. Kafka Streams does all of this with `processing.guarantee=exactly_once_v2`."],
        ["What do acks=0, acks=1 and acks=all mean?", "`acks=0`: the producer doesn't wait at all, so messages can be lost. `acks=1`: the leader has written it, but it's lost if the leader dies before followers copy it. `acks=all`: every in-sync replica has it — the safest, and the default since Kafka 3.0."],
        ["How do you handle duplicate messages in a consumer?", "Make the consumer idempotent. Give every event a unique ID, and record processed IDs in the same DB transaction as the business change, with a unique constraint. If the same event comes again, the insert fails and you skip it. An upsert keyed on a business ID works too."]
      ],
      follow: [
        ["Your consumer writes to a database. Does Kafka's exactly-once cover that?", "No. Kafka transactions only cover writes to Kafka topics and offset commits. Your database isn't part of them, so you still need an idempotent consumer, or you store the offset in the same DB transaction as the data."],
        ["How does the idempotent producer work?", "The broker gives each producer an ID, and the producer numbers each message per partition. If a retry sends the same sequence number again, the broker drops the duplicate. It keeps the order with up to 5 requests in flight."],
        ["When does an at-least-once consumer process the same message twice?", "When it crashes after processing but before committing the offset. Also during a rebalance: if processing takes longer than `max.poll.interval.ms` (5 minutes by default), the consumer is removed from the group and another one gets the partition from the last committed offset."]
      ],
      gotcha: "`acks=all` alone isn't enough. With the broker default `min.insync.replicas=1`, 'all' can mean just the leader. Use replication factor 3 with `min.insync.replicas=2`.",
      tip: "For dedup, use a business event ID carried in the Avro record, not the Kafka offset. Offsets change if events are replayed into a new topic or cluster, but the event ID stays the same."
    },
    {
      id: "k-ordering", p: 1,
      title: "Message ordering",
      line: "Kafka keeps order only within a partition. To keep one entity's events in order, give them the same key — and watch out for anything that processes them in parallel or retries them later.",
      pts: [
        "Same key → same partition → consumed in the order it was written.",
        "There's no order across partitions. A single-partition topic has global order, but no parallelism.",
        "The idempotent producer keeps order even with retries and up to 5 in-flight requests.",
        "Adding partitions changes the key → partition mapping and can break ordering for existing keys.",
        "On the consumer side, processing one partition with several threads breaks order, and so do non-blocking retry topics."
      ],
      code: `// All events for order 42 go to the same partition, in this order:
template.send("order-events", "order-42", placed);
template.send("order-events", "order-42", paid);
template.send("order-events", "order-42", shipped);`,
      ask: [
        ["Does Kafka guarantee message ordering?", "Only within a partition. Messages in one partition are read in the order they were written, but there's no ordering across partitions. So if order matters for an entity, all its messages must go to the same partition."],
        ["How do you guarantee order for all events of one order or customer?", "Use the entity's id as the message key. The partitioner sends the same key to the same partition, and one consumer in the group processes that partition in order."],
        ["Can producer retries break ordering?", "Without idempotence they could: if batch 1 fails and batch 2 succeeds, the retried batch 1 lands after batch 2. With the idempotent producer, the default since Kafka 3.0, the broker uses sequence numbers to keep the order, with up to 5 requests in flight."]
      ],
      follow: [
        ["What happens to ordering when you add partitions?", "The hash modulo changes, so new messages for a key may go to a different partition than its older ones. For a while, a consumer could process a newer event before an older one still waiting in the old partition. Plan partition counts up front, or move to a new topic."],
        ["How do consumer retries affect ordering?", "Blocking retries, which retry the same record in place, keep the order but stop the whole partition while retrying. Non-blocking retry topics let other messages move on, so a retried event is processed after later events for the same key. Choose based on whether order or throughput matters more for that topic."],
        ["How would you handle events that arrive out of order anyway?", "Put a version or sequence number in each event, and have the consumer ignore anything older than what it has already applied. Or check state transitions — if `OrderShipped` arrives for an order that isn't paid yet, park it and retry later."]
      ],
      gotcha: "A single-partition topic for 'global ordering' limits you to one consumer. Usually you only need order per entity — use keys."
    },
    {
      id: "k-retries-dlq", p: 1,
      title: "Error handling: retries and dead-letter topics",
      line: "When a message fails, retry the failures that might succeed later, send the rest to a dead-letter topic, and keep the partition moving.",
      pts: [
        "Spring Kafka's `DefaultErrorHandler` retries in place: by default 9 retries with no delay (10 attempts in total), then logs the record and moves on.",
        "Give it a `DeadLetterPublishingRecoverer` to send the failed record, with exception details in its headers, to a dead-letter topic instead.",
        "Mark exceptions that will never succeed (validation errors, bad data) as not retryable, so they go straight to the DLT.",
        "Blocking retries keep order but hold up the partition. `@RetryableTopic` uses separate retry topics with delays — no hold-up, but the order is lost.",
        "Poison pill: a record that can't be deserialized. Use `ErrorHandlingDeserializer` so it reaches the error handler.",
        "A DLT needs monitoring, and a way to replay its messages after the fix."
      ],
      code: `@Bean
DefaultErrorHandler errorHandler(KafkaTemplate<Object, Object> template) {
  var recoverer = new DeadLetterPublishingRecoverer(template);    // → dead-letter topic
  var backoff = new ExponentialBackOff(1_000, 2.0);               // 1s, 2s, 4s, ...
  backoff.setMaxElapsedTime(30_000);                              // give up after about 30s
  var handler = new DefaultErrorHandler(recoverer, backoff);
  handler.addNotRetryableExceptions(ValidationException.class);   // no point retrying these
  return handler;
}`,
      ask: [
        ["How do you handle errors in a Kafka consumer?", "Split errors into temporary ones, like a DB timeout, and permanent ones, like bad data. Retry temporary errors a few times with backoff; send permanent errors, and anything that still fails, to a dead-letter topic so the partition keeps moving. Then alert on the DLT, and fix or replay those messages."],
        ["What is a dead-letter topic (DLT)?", "A separate topic where messages that couldn't be processed are parked, usually with headers holding the original topic, partition, offset and the exception. It stops one bad message from blocking the whole partition, and keeps it for investigation and replay."],
        ["What is a poison pill message and how do you handle it?", "A message the consumer can never process — usually one that can't be deserialized. Without handling, the consumer fails on the same offset again and again. Wrap the deserializer in `ErrorHandlingDeserializer` so the failure reaches the error handler, which can send the raw record to the DLT."],
        ["Blocking vs non-blocking retries?", "Blocking retries retry the same record in place: order is kept, but the partition waits while retrying. Non-blocking retries (`@RetryableTopic`) move the record to retry topics with delays, so other records carry on — but that record is now processed out of order. Use blocking for short retries or strict ordering, non-blocking for long delays."]
      ],
      follow: [
        ["How do you replay messages from the DLT?", "Fix the cause first, then re-publish the DLT records to the original topic — with a small replay tool, a DLT listener you switch on when needed, or a Kafka UI. Consumers must be idempotent, because some of those messages may have partly succeeded before."],
        ["Why keep the total time of blocking retries short?", "While retrying, the consumer processes nothing else from that partition, so lag grows. Very long retries can also go past `max.poll.interval.ms` and trigger a rebalance. Keep in-place retries short, and use retry topics for longer waits."],
        ["How many partitions does the DLT need?", "By default `DeadLetterPublishingRecoverer` sends a record to the same partition number it came from, so the DLT needs at least as many partitions as the original topic — or you configure a destination resolver that picks the partition."]
      ],
      gotcha: "Retrying a validation error 10 times just wastes time — it will fail the same way every time. Classify exceptions as retryable or not.",
      tip: "In Avro pipelines, deserialization and business-validation errors should go to the DLT straight away. Only DB or downstream timeouts deserve retries."
    },
    {
      id: "k-rebalancing", p: 1,
      title: "Rebalancing",
      line: "When consumers join, leave or die, Kafka reassigns partitions within the group. Rebalances pause processing and can cause duplicates, so you want them rare and cheap.",
      pts: [
        "Triggers: a consumer starts or stops, misses heartbeats (`session.timeout.ms`, 45s by default), doesn't call `poll()` within `max.poll.interval.ms` (5 minutes by default), or partitions are added.",
        "Eager rebalance: every consumer gives up all its partitions, then gets new ones — the whole group stops.",
        "Cooperative (incremental) rebalance: only the partitions that move are revoked. Use the `CooperativeStickyAssignor`.",
        "Kafka 4.0's new consumer group protocol (KIP-848, `group.protocol=consumer`) moves assignment to the broker and makes rebalances incremental.",
        "Static membership (`group.instance.id`) avoids a rebalance when a pod restarts quickly.",
        "Commit processed offsets when partitions are revoked, to limit duplicates."
      ],
      code: `// application.yml
// spring.kafka.consumer.properties:
//   partition.assignment.strategy: org.apache.kafka.clients.consumer.CooperativeStickyAssignor
//   group.instance.id: \${HOSTNAME}   # static membership (stable pod names, e.g. a StatefulSet)
//   max.poll.records: 100             # smaller batches, so each poll loop finishes sooner
//   max.poll.interval.ms: 300000`,
      ask: [
        ["What is a consumer rebalance and what triggers it?", "It's when Kafka redistributes partitions among the consumers in a group. It happens when a consumer joins or leaves, when one stops sending heartbeats, when one takes longer than `max.poll.interval.ms` between polls, or when partitions are added to the topic."],
        ["Why are rebalances a problem?", "With the classic eager protocol, every consumer in the group stops during the rebalance. Messages that were processed but not yet committed get processed again by the new owner. Frequent rebalances — for example from slow processing — can create a loop where the group never makes progress."],
        ["How do you reduce rebalances?", "Keep the poll loop fast — tune `max.poll.records` and move slow work out — so you stay inside `max.poll.interval.ms`. Use the cooperative sticky assignor, static membership for restarts, and on Kafka 4.0+ the new consumer group protocol."]
      ],
      follow: [
        ["session.timeout.ms vs max.poll.interval.ms?", "`session.timeout.ms` (45s by default) is about being alive: heartbeats come from a background thread, so it catches crashed or disconnected consumers. `max.poll.interval.ms` (5 minutes) is about making progress: if your code doesn't call `poll()` in time because processing is slow, the consumer leaves the group."],
        ["What is static group membership?", "Each consumer gets a fixed `group.instance.id`. If it restarts and comes back within the session timeout, it gets its old partitions back with no rebalance. Useful for rolling deploys on Kubernetes with stable pod names."],
        ["What changed with KIP-848 in Kafka 4.0?", "The new consumer group protocol moves partition assignment from the clients to the broker's group coordinator. Rebalances become incremental — consumers that aren't affected keep working — and there's no group-wide pause. Clients turn it on with `group.protocol=consumer`."]
      ],
      gotcha: "A listener that makes a slow HTTP call for each of `max.poll.records=500` records can easily take over 5 minutes per poll. The consumer is kicked out, the batch is redelivered, and the loop repeats."
    },
    {
      id: "k-avro", p: 1,
      title: "Avro and Schema Registry",
      line: "Each message carries a small schema ID, not the whole schema. The Schema Registry stores the schemas and checks that a new version won't break existing consumers.",
      pts: [
        "Avro is a compact binary format defined by a schema (an `.avsc` file). You generate Java classes from it with the Avro Maven plugin.",
        "Each message = a magic byte + a 4-byte schema ID + the Avro data. The consumer looks up the schema by ID once and caches it.",
        "When you register a new schema version, the registry checks compatibility. The default mode is `BACKWARD`.",
        "BACKWARD: the new schema can read old data → upgrade consumers first. FORWARD: old consumers can read new data → upgrade producers first. FULL: both.",
        "Safe change: add a field WITH a default. Renaming a field or changing its type breaks compatibility."
      ],
      code: `// producer
props.put(ProducerConfig.VALUE_SERIALIZER_CLASS_CONFIG, KafkaAvroSerializer.class);
props.put("schema.registry.url", "http://schema-registry:8081");
props.put("auto.register.schemas", false);   // prod: register schemas from CI, not at runtime

// consumer
props.put(ConsumerConfig.VALUE_DESERIALIZER_CLASS_CONFIG, KafkaAvroDeserializer.class);
props.put("specific.avro.reader", true);     // get the generated PaymentEvent class, not GenericRecord

// PaymentEvent.avsc v2 — safe, because the new field has a default:
// { "name": "currency", "type": "string", "default": "INR" }`,
      ask: [
        ["Why use Avro with Kafka instead of JSON?", "Avro is binary and doesn't repeat field names, so messages are much smaller. The schema is enforced, so a producer can't send a malformed event. And Schema Registry gives you rules for changing the schema safely over time."],
        ["What is Schema Registry and how does it work?", "It's a separate service that stores versioned schemas. The serializer registers or looks up the schema and puts only its ID in each message. The deserializer reads the ID, fetches that schema once, caches it, and decodes the data."],
        ["What are the schema compatibility types?", "BACKWARD (the default): consumers using the new schema can read data written with the old one, so you upgrade consumers first. FORWARD: consumers on the old schema can read new data, so you upgrade producers first. FULL means both. The `_TRANSITIVE` versions check against all old versions, not just the last one."],
        ["How do you add a new field without breaking consumers?", "Give it a default value. Then a consumer on the new schema reading an old message just uses the default, and a consumer on the old schema ignores the new field."]
      ],
      follow: [
        ["What happens if a producer sends a schema that breaks compatibility?", "The registry refuses to register it (HTTP 409), so the serializer throws and the send fails. Nothing bad reaches the topic. That's why it's better to check compatibility in CI, before deploying."],
        ["Can you put several event types in one topic?", "Not with the default `TopicNameStrategy`, which allows one value schema per topic (subject `<topic>-value`). Use `RecordNameStrategy` or `TopicRecordNameStrategy` so each record type has its own subject, or use an Avro union. Keeping all events for one entity in one topic keeps their order."],
        ["A consumer gets a message it can't deserialize. What happens?", "It's a 'poison pill'. The deserializer fails before your listener runs, and the consumer can get stuck retrying the same offset. In Spring Kafka, wrap the deserializer in `ErrorHandlingDeserializer` so the error goes to the error handler and the record can be sent to a dead-letter topic."]
      ],
      gotcha: "A nullable field isn't optional unless it has a default. `\"type\": [\"null\", \"string\"]` without `\"default\": null` still breaks backward compatibility.",
      tip: "In a COBOL-to-Java migration, copybooks map well to Avro schemas: each copybook becomes a versioned schema in the registry. Map packed-decimal (COMP-3) money fields to Avro's `decimal` logical type, never to `double`."
    },
    {
      id: "k-avro-schemas", p: 2,
      title: "Avro schemas in practice: types and safe evolution",
      line: "Know the Avro types you'll actually use, which schema changes are safe, and how a consumer reads data written with a different version.",
      pts: [
        "Primitive types: `string`, `int`, `long`, `boolean`, `double`, `bytes`. Complex types: `record`, `enum`, `array`, `map`, `union`.",
        "Optional field = a union with `null` first, plus `\"default\": null`.",
        "Logical types: `decimal` (money), `timestamp-millis`, `date`, `uuid`.",
        "SpecificRecord = classes generated from the schema (type-safe, the normal choice). GenericRecord = read fields by name, for generic tools.",
        "Adding an enum symbol breaks consumers on the old schema, unless their enum has a `default` symbol.",
        "Generate classes with `avro-maven-plugin` from `src/main/avro`, and register schemas from CI."
      ],
      code: `{
  "type": "record", "name": "PaymentEvent", "namespace": "com.acme.payments.avro",
  "fields": [
    {"name": "eventId",   "type": {"type": "string", "logicalType": "uuid"}},
    {"name": "accountId", "type": "string"},
    {"name": "amount",    "type": {"type": "bytes", "logicalType": "decimal", "precision": 15, "scale": 2}},
    {"name": "status",    "type": {"type": "enum", "name": "Status",
                                   "symbols": ["PENDING", "DONE", "UNKNOWN"], "default": "UNKNOWN"}},
    {"name": "note",      "type": ["null", "string"], "default": null},
    {"name": "createdAt", "type": {"type": "long", "logicalType": "timestamp-millis"}}
  ]
}`,
      ask: [
        ["How do you make a field optional in Avro?", "Make it a union with null, with null listed first, and give it `\"default\": null`. The default is what makes it safe to add or remove the field later."],
        ["SpecificRecord vs GenericRecord?", "SpecificRecord means Java classes generated from the schema — type-safe getters and compile errors if you misuse a field. GenericRecord is a map-like object where you read fields by name; it's useful for generic tools, like a DLT replayer that handles any schema. For normal services, use SpecificRecord with `specific.avro.reader=true`."],
        ["How do you represent money and timestamps in Avro?", "Money as the `decimal` logical type, with a precision and scale — never `double`, because of rounding errors. Timestamps as a `long` with `timestamp-millis` (or micros), which map to `Instant` in the generated Java classes."],
        ["Which schema changes are safe under BACKWARD compatibility?", "Adding a field with a default, and removing a field. Not safe: adding a field without a default, renaming a field, or changing a type incompatibly, like string to int. Some type promotions are allowed, like int to long."]
      ],
      follow: [
        ["How do you rename a field safely?", "Avro aliases on the reader schema can map an old name to a new one, but many teams avoid renames altogether. The safe route is: add the new field with a default, have producers fill both, move consumers to the new field, then remove the old one."],
        ["What is BACKWARD_TRANSITIVE and when do you need it?", "BACKWARD only checks the new schema against the latest version. BACKWARD_TRANSITIVE checks it against every previous version. You need it when consumers may read very old data — like replaying a topic from the start, or a compacted topic with years of records."],
        ["How does the consumer read a message written with an older schema?", "The schema ID in the message tells the deserializer which schema the producer used (the writer schema). Avro then resolves it against the consumer's own schema (the reader schema, your generated class): it fills in defaults for missing fields and drops fields the reader doesn't know."]
      ],
      gotcha: "Adding a new enum symbol looks harmless, but consumers on the old schema fail when they see it — unless the enum has a `default` symbol. Add one from day one.",
      tip: "Keep `.avsc` files in a shared schema repo or module, with a CI step that runs the registry compatibility check on every pull request. Breaking changes are caught before they reach any environment."
    },
    {
      id: "k-retention", p: 2,
      title: "Retention and log compaction",
      line: "Kafka deletes old data by time or size — or, with compaction, keeps only the latest value for each key. A compacted topic works like a table you can rebuild state from.",
      pts: [
        "`cleanup.policy=delete` (the default): remove old data after `retention.ms` (7 days by default) or `retention.bytes`.",
        "`cleanup.policy=compact`: keep at least the latest record for each key; older values for the same key are removed in the background.",
        "Tombstone = a record with a key and a null value. It deletes that key, and is itself removed after `delete.retention.ms`.",
        "Compaction needs keys. It suits current state: customer profiles, reference data, and Kafka's own `__consumer_offsets`.",
        "Data is deleted a whole segment at a time, so some messages stay a bit longer than the retention setting."
      ],
      ask: [
        ["How long does Kafka keep messages?", "Until the retention limit, whether or not they've been consumed — 7 days by default (`retention.ms`), plus an optional size limit (`retention.bytes`). It's set per topic. Consumers can re-read anything still retained."],
        ["What is log compaction?", "A cleanup policy that keeps at least the latest message for each key and removes older ones. The topic then holds the current value per key, like a changelog of a table. A new consumer can read it from the start and rebuild the full current state."],
        ["What is a tombstone?", "A message with a key and a null value on a compacted topic. It tells compaction to remove that key; the tombstone itself is cleaned up after `delete.retention.ms`."]
      ],
      follow: [
        ["When would you use a compacted topic?", "For state rather than events: customer or product reference data that other services cache locally, Kafka Streams state-store changelogs, and Kafka's own `__consumer_offsets`. A service can rebuild its local cache from the topic at startup instead of calling another service."],
        ["Can a topic use both delete and compact?", "Yes. `cleanup.policy=compact,delete` keeps the latest value per key, but also drops anything older than the retention time. Useful when old keys should eventually disappear."]
      ],
      gotcha: "Compaction isn't instant — consumers may still see several older values for a key. Always treat the last one you read as the current value.",
      tip: "A compacted topic of reference data (branch codes, product tables) is a neat replacement for the mainframe's nightly reference-file extracts — services keep a local copy that stays current."
    },
    {
      id: "k-vs-mq", p: 1,
      title: "Kafka vs RabbitMQ (log vs queue)",
      line: "Kafka is a durable log that many consumers read at their own pace and can replay. RabbitMQ is a broker that routes messages to queues and deletes them once they're acknowledged.",
      pts: [
        "Kafka: messages kept for the retention period; each consumer group tracks its own offset; replay is easy; very high throughput; order per partition.",
        "RabbitMQ: a smart broker with exchanges (direct, topic, fanout, headers) and routing keys; a message is removed after it's acked; per-message acks, priorities and TTLs.",
        "Kafka consumers pull; RabbitMQ pushes to consumers, limited by a prefetch count.",
        "Kafka scales consumers with partitions; RabbitMQ by adding more consumers on a queue.",
        "RabbitMQ now also has Streams (a Kafka-like log), but its classic use is task queues."
      ],
      ask: [
        ["Kafka vs RabbitMQ — when do you use which?", "Kafka for event streaming: high volume, many independent consumers, replay, event sourcing and data pipelines. RabbitMQ for task queues and flexible routing: per-message acks, priorities, delayed messages and request/reply. If you need to re-read history or feed several systems from one stream, choose Kafka."],
        ["Why would a project choose Kafka?", "Several services consume the same events independently, you need replay after a bug or for a new consumer, throughput is high, and you need order per key. With Schema Registry and Avro you also get enforced, versioned event contracts."],
        ["Is Kafka a message queue?", "Not exactly — it's a distributed log. Within one consumer group it behaves like a queue, since each message goes to one consumer, but messages aren't deleted after reading, and every group gets all of them. Newer Kafka versions add share groups (KIP-932) for true queue-style consumption."]
      ],
      follow: [
        ["How is consumption tracked differently?", "In RabbitMQ the broker tracks each message and deletes it once a consumer acks it. In Kafka the broker just stores the log, and each consumer group tracks one offset per partition. That's why replay is cheap in Kafka, and per-message handling is easy in RabbitMQ."]
      ],
      gotcha: "Using Kafka as a job queue for slow jobs that take very different times is painful — one slow message holds up its whole partition. That's where RabbitMQ (or Kafka's share groups) fit better.",
      tip: "If you know IBM MQ from the mainframe world, it's queue-style like RabbitMQ. Moving those flows to Kafka changes the mindset: messages stay after they're read, and each consumer tracks its own position."
    }
  ]
};
