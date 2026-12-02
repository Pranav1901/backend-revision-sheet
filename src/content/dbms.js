// DBMS — transactions, isolation, locking, indexes, design, scaling
// Same card format as java.js. Wrap code words in `backticks` inside text.
// Optional `tip` field: a real-work tip, shown as "At work".

export default {
  id: "dbms",
  name: "DBMS",
  cards: [
    {
      id: "d-acid", p: 1,
      title: "ACID transactions",
      line: "A transaction is all-or-nothing (Atomicity), keeps the rules intact (Consistency), doesn't see other transactions' half-done work (Isolation), and survives crashes once committed (Durability).",
      pts: [
        "Atomicity: all statements succeed or none do — a rollback undoes partial work.",
        "Consistency: constraints (keys, checks, foreign keys) hold before and after the transaction.",
        "Isolation: concurrent transactions don't interfere — how strictly depends on the isolation level.",
        "Durability: once committed, the data survives a crash, because the write-ahead log is flushed to disk at commit.",
        "Bank transfer: the debit from A and the credit to B both happen, or neither does."
      ],
      code: `BEGIN;
UPDATE account SET balance = balance - 500 WHERE id = 'A' AND balance >= 500;
-- the app checks that 1 row was updated; if not → ROLLBACK (not enough money)
UPDATE account SET balance = balance + 500 WHERE id = 'B';
INSERT INTO ledger (from_acct, to_acct, amount) VALUES ('A', 'B', 500);
COMMIT;   -- all three changes become visible and durable together`,
      ask: [
        ["What are the ACID properties?", "Atomicity: a transaction completes fully or not at all. Consistency: it moves the database from one valid state to another, respecting all constraints. Isolation: concurrent transactions don't see each other's uncommitted work. Durability: once committed, the change survives crashes."],
        ["Explain ACID with a bank transfer.", "Moving 500 from A to B is two updates. Atomicity means we never debit A without crediting B, and consistency means a rule like 'balance ≥ 0' is never broken. Isolation means no other transaction sees the money missing from both accounts, and durability means that once the user sees 'success', a crash won't undo it."],
        ["How does a database guarantee durability?", "With a write-ahead log: every change is first written to a sequential log on disk, and the commit is only confirmed after the log is flushed. After a crash, the database replays the log on restart to redo committed changes and undo uncommitted ones."]
      ],
      follow: [
        ["Is the C in ACID the same as the C in CAP?", "No. ACID consistency means the data follows the database's rules and constraints. CAP consistency means every replica returns the latest write — it's about copies of data in a distributed system."],
        ["Do NoSQL databases support ACID?", "Many do now, at least partly — MongoDB has multi-document transactions since 4.0, and DynamoDB has transactions. But many NoSQL designs favour single-record atomicity and eventual consistency across nodes for scale. Always check what scope the guarantee covers."]
      ],
      gotcha: "JDBC has autocommit on by default, so each statement commits on its own. Two updates without an explicit transaction (or `@Transactional`) aren't atomic."
    },
    {
      id: "d-isolation", p: 1,
      title: "Isolation levels and read anomalies",
      line: "Isolation levels trade safety for concurrency. Higher levels block more anomalies — dirty, non-repeatable and phantom reads — but cause more waiting or retries.",
      pts: [
        "Dirty read: you see another transaction's uncommitted change.",
        "Non-repeatable read: you read the same row twice and get different values, because someone committed in between.",
        "Phantom read: you run the same query twice and new rows appear.",
        "Levels: READ UNCOMMITTED < READ COMMITTED < REPEATABLE READ < SERIALIZABLE.",
        "Defaults: PostgreSQL, Oracle and SQL Server use READ COMMITTED; MySQL (InnoDB) uses REPEATABLE READ.",
        "Lost updates and write skew can still happen below SERIALIZABLE — use locks or a version column."
      ],
      code: `Level              Dirty read   Non-repeatable   Phantom
READ UNCOMMITTED   possible     possible         possible
READ COMMITTED     -            possible         possible
REPEATABLE READ    -            -                possible (standard)*
SERIALIZABLE       -            -                -
* PostgreSQL and MySQL InnoDB mostly prevent phantoms at REPEATABLE READ too

// Spring: set it per method
@Transactional(isolation = Isolation.REPEATABLE_READ)
public Report monthEndReport() { /* several queries, one consistent snapshot */ }`,
      ask: [
        ["What are the isolation levels?", "READ UNCOMMITTED allows dirty reads. READ COMMITTED only shows committed data, but a row can change between two reads. REPEATABLE READ guarantees rows you've read don't change during the transaction. SERIALIZABLE makes transactions behave as if they ran one after another."],
        ["What are dirty reads, non-repeatable reads and phantom reads?", "A dirty read is seeing another transaction's uncommitted data, which might be rolled back. A non-repeatable read is reading the same row twice and getting different values because someone committed a change in between. A phantom read is running the same query twice and getting new rows that someone else inserted."],
        ["What is the default isolation level?", "READ COMMITTED in PostgreSQL, Oracle and SQL Server; REPEATABLE READ in MySQL with InnoDB. In Spring, `Isolation.DEFAULT` means 'use whatever the database's default is'."],
        ["Which isolation level do you use, and why?", "READ COMMITTED for most work — it's the default and gives good concurrency. Where a read-modify-write must be safe, like balances or stock, I add a row lock (`SELECT ... FOR UPDATE`) or optimistic locking, instead of raising the isolation level for everything."]
      ],
      follow: [
        ["What is a lost update, and does READ COMMITTED prevent it?", "Two transactions read the same balance, both add to it, and the second write overwrites the first. READ COMMITTED doesn't prevent it. Fix it with an atomic update (`SET balance = balance + 100`), `SELECT ... FOR UPDATE`, or a version column."],
        ["What is write skew?", "Two transactions read the same data, each makes a decision based on it, and they update different rows — together breaking a rule. The classic example: two doctors each check that another doctor is on call, and both go off call. Snapshot-based REPEATABLE READ doesn't catch it; SERIALIZABLE or explicit locks do."],
        ["What happens at SERIALIZABLE in PostgreSQL when transactions conflict?", "PostgreSQL uses Serializable Snapshot Isolation: it doesn't block, but when it detects a dangerous pattern it aborts one transaction with a serialization failure (SQLSTATE 40001). The app must retry the whole transaction, so retry logic is part of using SERIALIZABLE."]
      ],
      gotcha: "Setting SERIALIZABLE everywhere 'to be safe' leads to lots of aborted transactions under load, unless the app retries them."
    },
    {
      id: "d-locking", p: 1,
      title: "Locking: pessimistic vs optimistic, deadlocks",
      line: "Pessimistic locking locks the row before you change it, so others wait. Optimistic locking lets everyone proceed and rejects a write if the row changed in the meantime.",
      pts: [
        "Shared (read) locks can be held by many transactions; exclusive (write) locks by one.",
        "Pessimistic: `SELECT ... FOR UPDATE` — others trying to lock or update the row wait until you commit. In JPA: `@Lock(PESSIMISTIC_WRITE)`.",
        "Optimistic: a `version` column, and `UPDATE ... WHERE id = ? AND version = ?`. 0 rows updated means someone else won. In JPA: `@Version`.",
        "Optimistic suits low contention; pessimistic suits hot rows with many writers.",
        "Deadlock: two transactions each hold a lock the other needs. The database kills one, and the app retries.",
        "Avoid deadlocks by locking rows in a consistent order and keeping transactions short."
      ],
      code: `@Entity
class Account {
  @Id Long id;
  BigDecimal balance;
  @Version long version;   // optimistic: Hibernate adds "AND version = ?" to every update
}

interface AccountRepository extends JpaRepository<Account, Long> {
  @Lock(LockModeType.PESSIMISTIC_WRITE)            // SELECT ... FOR UPDATE
  @Query("select a from Account a where a.id = :id")
  Account lockById(Long id);
}`,
      ask: [
        ["Optimistic vs pessimistic locking?", "Pessimistic locking locks the row when you read it (`SELECT ... FOR UPDATE`), so others wait until you commit — safe, but it reduces concurrency. Optimistic locking takes no lock; it checks a version number at update time and fails if someone else changed the row. Optimistic is better when conflicts are rare; pessimistic when the same rows are updated constantly."],
        ["How does @Version work in JPA?", "Hibernate adds the version to the WHERE clause of every update and increments it: `UPDATE ... SET ..., version = 6 WHERE id = ? AND version = 5`. If no row matches, someone else updated it first, and Hibernate throws an optimistic lock exception. You then reload and retry, or tell the user."],
        ["What is a deadlock, and how do you handle it?", "Two transactions each hold a lock the other is waiting for, so neither can continue. The database detects the cycle and aborts one of them. Prevent it by always locking rows in the same order (for example by id) and keeping transactions short; handle it by retrying the aborted transaction."],
        ["Two users try to book the last seat at the same time. How do you stop a double booking?", "Let the database decide. Lock the seat row with `SELECT ... FOR UPDATE` before checking and booking, or use a version column so the second update fails, or put a unique constraint on (show_id, seat_id) in the bookings table. The loser gets a clear 'seat taken' response."]
      ],
      follow: [
        ["What is SELECT ... FOR UPDATE SKIP LOCKED used for?", "It locks the rows it can and skips rows other transactions have locked, instead of waiting. That turns a table into a job queue: several workers each grab different pending rows without blocking each other."],
        ["Row-level vs table-level locks?", "Row locks block only the rows touched, so many transactions can work on one table at once — PostgreSQL and InnoDB use row locks for normal inserts, updates and deletes. Table locks block the whole table; some DDL like ALTER TABLE takes them. That's why schema changes on big tables need care in production."],
        ["How do you retry after an optimistic lock failure in Spring?", "Catch `ObjectOptimisticLockingFailureException` around the whole transactional method and retry a few times — with Spring Retry's `@Retryable` or a simple loop. The retry must start a new transaction and reload the entity, so put it outside the `@Transactional` method."]
      ],
      gotcha: "In MySQL at REPEATABLE READ, `SELECT ... FOR UPDATE` on a range or a missing row can take gap locks that block other inserts — a surprising source of deadlocks.",
      tip: "For balances in a ledger service, an atomic `UPDATE account SET balance = balance - :amt WHERE id = :id AND balance >= :amt` avoids both the read-then-write race and an explicit lock."
    },
    {
      id: "d-mvcc", p: 2,
      title: "MVCC: how readers and writers don't block each other",
      line: "With MVCC, the database keeps old versions of rows so each transaction reads a consistent snapshot. Readers don't block writers, and writers don't block readers.",
      pts: [
        "An update creates a new row version; old versions stay until no transaction needs them.",
        "Each transaction (or each statement, at READ COMMITTED) reads a snapshot of committed data.",
        "Writers still block other writers on the same row.",
        "PostgreSQL keeps old versions in the table and cleans them with VACUUM (autovacuum). InnoDB keeps them in undo logs.",
        "Long-running transactions keep old versions alive → table bloat in PostgreSQL, a long undo history in MySQL."
      ],
      ask: [
        ["What is MVCC?", "Multi-Version Concurrency Control: instead of overwriting a row in place, the database keeps several versions. Each transaction sees a snapshot as of when it (or its statement) started. So a long report can read consistent data while others keep updating, with no locks between readers and writers."],
        ["How does MVCC relate to isolation levels?", "At READ COMMITTED, each statement gets a fresh snapshot, so a later query can see newly committed data. At REPEATABLE READ, the whole transaction uses one snapshot taken at its first query, so repeated reads return the same data."],
        ["What is VACUUM in PostgreSQL?", "PostgreSQL leaves old row versions (dead tuples) in the table after updates and deletes. VACUUM marks that space as reusable and updates visibility information, and autovacuum runs it automatically. If it can't keep up, tables bloat and queries slow down."]
      ],
      follow: [
        ["Why are long-running transactions bad in an MVCC database?", "Old row versions can't be cleaned up while any open transaction might still need them. One transaction left open for hours — even an idle one — causes bloat and slows the whole database. Set timeouts such as PostgreSQL's `idle_in_transaction_session_timeout`."]
      ],
      gotcha: "An app that opens a transaction and then waits on a slow REST call is creating a long-running transaction too. Keep external calls out of transactions."
    },
    {
      id: "d-indexes", p: 1,
      title: "Indexes: B-tree, clustered, composite, covering",
      line: "An index is a sorted structure that lets the database find rows without scanning the whole table. It speeds up reads and slows down writes.",
      pts: [
        "The default type is a B-tree (balanced and sorted): good for `=`, ranges, `ORDER BY`, and prefix `LIKE 'abc%'`.",
        "Clustered index: the table rows themselves are stored in index order, so there's one per table (InnoDB's primary key, SQL Server's clustered index). A non-clustered index is a separate structure pointing to the rows.",
        "Composite index `(a, b, c)` follows the leftmost-prefix rule: it helps `a`, `a,b` and `a,b,c` — not `b` alone.",
        "Covering index: holds every column a query needs, so the table isn't touched (an index-only scan; `INCLUDE` columns in PostgreSQL and SQL Server).",
        "Each index costs disk space and slows INSERT, UPDATE and DELETE. Don't index everything.",
        "Other types: hash (equality only), GIN (JSONB, arrays, full-text in PostgreSQL), bitmap (Oracle, analytics)."
      ],
      code: `-- query: recent orders of one customer
SELECT id, status, total FROM orders
WHERE customer_id = 42 AND created_at > now() - interval '30 days'
ORDER BY created_at DESC;

-- equality column first, then the range/sort column; INCLUDE makes it covering
CREATE INDEX idx_orders_cust_created
  ON orders (customer_id, created_at DESC) INCLUDE (status, total);`,
      ask: [
        ["What is an index, and how does it work?", "A separate data structure, usually a B-tree, that keeps a column's values sorted with pointers to the rows. The database can find matching rows in a few page reads instead of scanning the whole table — like the index at the back of a book. The cost is extra storage and slower writes, since every index is updated on insert, update and delete."],
        ["Clustered vs non-clustered index?", "A clustered index sets the physical order of the table's rows — the data lives in the index itself — so there's only one per table; in MySQL InnoDB it's the primary key. A non-clustered index is a separate structure holding the key and a pointer (or the primary key) to the row, and a table can have many."],
        ["What is a composite index and the leftmost prefix rule?", "An index on several columns, like `(customer_id, created_at)`. It's sorted by the first column, then by the second within it, so it helps queries on `customer_id`, or on `customer_id` and `created_at`, but not on `created_at` alone. Put equality columns first and range or sort columns after."],
        ["When should you NOT add an index?", "On small tables; on columns with very few distinct values, like a boolean or status, unless combined with other columns; on write-heavy tables where the extra write cost hurts; and on columns never used in WHERE, JOIN or ORDER BY. Every index should be justified by a real query."]
      ],
      follow: [
        ["What is a covering index?", "An index that includes every column a query needs, so the database can answer from the index alone without reading the table — an index-only scan. In PostgreSQL and SQL Server you can add non-key columns with `INCLUDE`."],
        ["Why does InnoDB prefer a short, increasing primary key?", "Every secondary index stores the primary key as its pointer to the row, so a long key makes every index bigger. And because the table is clustered on the primary key, random keys like UUIDv4 insert all over the tree and cause page splits. An auto-increment or time-ordered id, like UUIDv7, appends at the end."],
        ["B-tree vs hash index?", "A hash index only supports equality lookups, in a single step. A B-tree supports equality, ranges, sorting and prefix matches, so it's the default for almost everything."]
      ],
      gotcha: "An index on `(created_at, customer_id)` can't be used efficiently for `WHERE customer_id = 42`. Column order in a composite index matters.",
      tip: "Migrated mainframe data often keeps a long composite natural key (branch + account + sequence). Add a surrogate bigint primary key plus a unique index on the natural key — joins and secondary indexes stay small."
    },
    {
      id: "d-query-opt", p: 1,
      title: "Query optimisation and EXPLAIN",
      line: "Find the slow queries, read the plan with EXPLAIN ANALYZE, then fix the cause — a missing index, a condition that can't use an index, too much data, or N+1 from the app.",
      pts: [
        "`EXPLAIN` shows the plan; `EXPLAIN ANALYZE` runs the query and shows real times and row counts.",
        "Look for full scans on big tables, estimated rows far from actual rows, and expensive sorts or loops over many rows.",
        "Conditions that block an index: a function on the column (`WHERE LOWER(email) = ...`), a leading wildcard (`LIKE '%abc'`), a type cast.",
        "Select only the columns you need; paginate with keyset instead of large OFFSETs.",
        "Keep statistics fresh (`ANALYZE`); the optimizer chooses plans from them.",
        "Find slow queries with `pg_stat_statements`, MySQL's slow query log, or APM traces."
      ],
      code: `EXPLAIN ANALYZE
SELECT * FROM orders WHERE LOWER(email) = 'a@b.com';   -- Seq Scan: the function hides the index

-- fix: index the expression
CREATE INDEX idx_orders_email_lower ON orders (LOWER(email));

-- keyset pagination instead of OFFSET 100000
SELECT id, total FROM orders
WHERE id > :last_seen_id
ORDER BY id
LIMIT 50;`,
      ask: [
        ["How do you optimise a slow SQL query?", "First measure: find the query in the slow log or `pg_stat_statements` and run `EXPLAIN ANALYZE`. Then fix what the plan shows — add or adjust an index, rewrite conditions that can't use an index, fetch fewer rows and columns, or remove N+1 calls in the app. Measure again after each change."],
        ["What does EXPLAIN show?", "The execution plan: how each table is read (full scan or index scan), the join methods and order, and the estimated rows and cost. With ANALYZE it also runs the query and shows actual rows and time per step, so you see where the time goes and where the estimates are wrong."],
        ["Why isn't my index being used?", "Common reasons: a function or cast on the indexed column, a leading `%` in LIKE, filtering on a column that isn't first in a composite index, or a filter that matches so many rows that a full scan is cheaper. Stale statistics can also mislead the optimizer."],
        ["Why is OFFSET pagination slow on deep pages?", "The database still reads and throws away all the skipped rows, so `OFFSET 100000` reads 100,050 rows to return 50. Keyset pagination — `WHERE id > :last_id ORDER BY id LIMIT 50` — jumps straight to the right place through the index, so every page is equally fast."]
      ],
      follow: [
        ["What is a sargable condition?", "One the database can answer with an index ('Search ARGument ABLE'). `WHERE created_at >= '2026-01-01'` is sargable; `WHERE YEAR(created_at) = 2026` isn't, because the function has to run on every row. Rewrite such conditions as ranges on the raw column, or index the expression."],
        ["Why is SELECT * a bad idea?", "It reads and sends columns you don't need, wasting I/O and network, it prevents index-only scans, and it can break code when columns are added. List the columns explicitly, especially in hot queries."],
        ["The plan estimates 10 rows, but the real count is 1 million. What does that mean?", "The statistics are stale, or they can't capture the data's shape, such as correlated columns. The optimizer picked a plan meant for 10 rows, like a nested loop, which is terrible for a million. Run ANALYZE, and consider extended statistics on correlated columns."]
      ],
      gotcha: "Comparing a VARCHAR column with a number (`WHERE account_no = 12345`) can force a cast on every row and skip the index. Match the types.",
      tip: "Batch jobs ported from COBOL often do row-by-row lookups in a loop, like the old READ by key. Rewrite them as one set-based query or batched `IN (...)` lookups — often 10–100× faster."
    },
    {
      id: "d-normalization", p: 1,
      title: "Normalization and denormalization",
      line: "Normalization splits data so each fact is stored once, which avoids update anomalies. Denormalization copies data back for faster reads, and you accept the work of keeping the copies in sync.",
      pts: [
        "1NF: single values in each column, no repeating groups (no `phone1, phone2, phone3`, no comma lists).",
        "2NF: 1NF + every non-key column depends on the whole key (matters with composite keys).",
        "3NF: 2NF + no non-key column depends on another non-key column (no `zip → city` inside the orders table).",
        "BCNF: every column that determines another must be a candidate key — a stricter 3NF.",
        "Avoids update, insert and delete anomalies.",
        "Denormalize for read-heavy paths: reporting tables, cached totals, read models."
      ],
      code: `-- Not normalized: customer details repeated on every order
-- orders(id, customer_id, customer_name, customer_city, amount)

-- 3NF: each fact stored once
CREATE TABLE customer (id BIGINT PRIMARY KEY, name TEXT, city TEXT);
CREATE TABLE orders   (id BIGINT PRIMARY KEY,
                       customer_id BIGINT REFERENCES customer(id),
                       amount NUMERIC(12,2));`,
      ask: [
        ["What is normalization, and why do it?", "Organising tables so each fact is stored in exactly one place, by splitting data into related tables. It prevents anomalies — like changing a customer's address on one order but not the others — and saves space. Most transactional schemas aim for 3NF."],
        ["Explain 1NF, 2NF and 3NF.", "1NF: each column holds a single value and there are no repeating groups. 2NF: every non-key column depends on the whole primary key, not just part of a composite key. 3NF: non-key columns depend only on the key, not on other non-key columns — 'the key, the whole key, and nothing but the key'."],
        ["What is denormalization, and when do you use it?", "Deliberately duplicating data to avoid joins and make reads faster — like storing `customer_name` on orders in a reporting table, or an `order_count` on customer. Use it on read-heavy paths where joins are a measured bottleneck, and accept that you must keep the copies in sync."],
        ["What are insert, update and delete anomalies?", "Update anomaly: the same fact is stored in many rows, and changing only some of them leaves the data inconsistent. Insert anomaly: you can't record one fact without another, like a new product before its first order. Delete anomaly: deleting one fact removes another, like losing a customer's details when their last order is deleted."]
      ],
      follow: [
        ["What is BCNF, and how is it different from 3NF?", "In BCNF, every column that determines another column must be a candidate key. 3NF allows an exception when the determined column is part of a key; BCNF doesn't. In practice, most 3NF schemas are already in BCNF."],
        ["Would you normalize a reporting or analytics database?", "Usually not fully. Analytics schemas often use a star schema — a fact table plus denormalized dimension tables — because queries scan and aggregate lots of data and joins are expensive. Transactional databases stay normalized; the warehouse is shaped for reads."]
      ],
      gotcha: "Storing comma-separated ids in one column (`'12,45,78'`) breaks 1NF and makes joins, indexes and constraints impossible. Use a join table.",
      tip: "COBOL records often use OCCURS (repeating groups) and REDEFINES. When moving to a relational schema, an OCCURS usually becomes a child table — 1NF in action."
    },
    {
      id: "d-keys", p: 2,
      title: "Keys and constraints",
      line: "Keys identify rows and link tables. Constraints let the database itself reject bad data, which is safer than relying on application code alone.",
      pts: [
        "Super key ⊇ candidate key (a minimal unique set). One candidate becomes the primary key; the others are alternate keys.",
        "Natural key (email, PAN number) vs surrogate key (a generated id). Surrogate keys are stable and small.",
        "Foreign key: links a child row to its parent and makes sure the parent exists.",
        "Composite key: several columns together, like `(order_id, line_no)`.",
        "Constraints: `NOT NULL`, `UNIQUE`, `CHECK (amount > 0)`, `FOREIGN KEY`, `DEFAULT`."
      ],
      ask: [
        ["What are the different types of keys?", "A super key is any set of columns that uniquely identifies a row, and a candidate key is a minimal super key. The primary key is the candidate key you choose, and the rest are alternate keys. A foreign key is a column that references the primary key of another table."],
        ["Natural key vs surrogate key?", "A natural key comes from the data, like an email or account number. A surrogate key is generated, like an auto-increment id or a UUID, with no business meaning. I prefer a surrogate primary key plus a unique constraint on the natural key, because business identifiers can change and are often long."],
        ["Why use database constraints if the app already validates?", "The app isn't the only writer — batch jobs, scripts, other services and manual fixes also change the data. NOT NULL, UNIQUE, CHECK and foreign keys guarantee the rules hold no matter who writes. They also catch race conditions that app-level checks miss."]
      ],
      follow: [
        ["Auto-increment vs UUID primary keys?", "Auto-increment is small, fast and ordered, but it reveals counts and needs the database to generate it. UUIDs can be generated anywhere — handy in distributed systems and in public URLs — but random UUIDv4 values fragment B-tree indexes. Time-ordered UUIDv7 gives you both benefits."],
        ["Do foreign keys hurt performance?", "A little: each insert or update checks the parent, and deleting a parent checks the children — so index the foreign key columns. You can't have foreign keys across microservices' databases, but inside one service they're worth it."]
      ],
      gotcha: "PostgreSQL doesn't index foreign key columns automatically (MySQL InnoDB does). Without an index, deleting a parent row scans the whole child table."
    },
    {
      id: "d-sql-nosql", p: 1,
      title: "SQL vs NoSQL",
      line: "SQL databases give a fixed schema, joins and strong transactions. NoSQL databases trade some of that for flexible schemas, easier scaling out, or a data model built for one access pattern.",
      pts: [
        "Relational (PostgreSQL, MySQL, Oracle): tables, schema, joins, ACID. The default choice for business data.",
        "Document (MongoDB): JSON-like documents with a flexible schema; good when you read a whole aggregate at once.",
        "Key-value (Redis, DynamoDB): very fast lookups by key.",
        "Wide-column (Cassandra): huge write volume; tables designed around the partition key and the queries.",
        "Graph (Neo4j): relationships are first-class — recommendations, fraud rings.",
        "Choose by access patterns, consistency needs and scale."
      ],
      ask: [
        ["What is the difference between SQL and NoSQL databases?", "SQL databases store data in tables with a fixed schema, support joins and strong ACID transactions, and usually scale up on one primary. NoSQL databases use other models — documents, key-value, wide-column, graph — with flexible schemas, and are built to scale out across many machines, often with eventual consistency. The right choice depends on the data's shape and how it's accessed."],
        ["When would you choose NoSQL over SQL?", "When the data is naturally a document read and written as one unit, when write volume or size needs easy horizontal scaling (event or time-series data in Cassandra), when you need very low-latency key lookups (Redis), or when the schema changes often. For core business data with relationships and transactions — orders, payments — I'd start with SQL."],
        ["What are the types of NoSQL databases?", "Document stores like MongoDB, key-value stores like Redis and DynamoDB, wide-column stores like Cassandra, and graph databases like Neo4j. Each is optimised for a different access pattern."]
      ],
      follow: [
        ["How do you design a Cassandra table?", "Query first: start from the queries, not the entities. Each table serves one query, the partition key decides which node holds the data and must spread the load evenly, and clustering columns set the sort order inside a partition. Data is duplicated across tables on purpose, because there are no joins."],
        ["Can PostgreSQL replace a document database?", "Often yes, at moderate scale: JSONB columns with GIN indexes give you flexible documents plus SQL, transactions and joins in the same database. Choose a dedicated document store when you need its scale-out or specific features."]
      ],
      gotcha: "'NoSQL scales, SQL doesn't' is too simple. A well-indexed PostgreSQL with read replicas handles most apps, and NoSQL's scale comes with limits on queries and transactions."
    },
    {
      id: "d-replication", p: 2,
      title: "Replication, partitioning and connection pools",
      line: "Replicas copy data for read scaling and failover. Partitioning splits a big table into smaller pieces. A connection pool reuses expensive database connections.",
      pts: [
        "Primary–replica: writes go to the primary; replicas apply its log and serve reads.",
        "Async replication means replica lag (reads can be stale). Sync replication means no data loss on failover, but slower writes.",
        "Table partitioning (inside one database): by range (month), list (region) or hash. Queries on the partition key touch fewer partitions, and old data is dropped by dropping a partition.",
        "Sharding = partitioning across separate database servers (see the HLD topic).",
        "HikariCP is Spring Boot's default pool, with 10 connections by default. More connections isn't always faster."
      ],
      ask: [
        ["What is database replication, and why use it?", "Keeping copies of the data on other servers. The primary takes the writes and streams changes to the replicas, which can serve read queries and take over if the primary fails. It gives you read scaling and high availability."],
        ["What is replication lag, and how do you deal with it?", "With async replication, replicas are slightly behind the primary — usually milliseconds, sometimes seconds. A user who just saved something might not see it if the next read goes to a replica. Fix it by reading a user's own recent writes from the primary, or by sending reads that need fresh data to the primary."],
        ["What is table partitioning?", "Splitting one big table into smaller physical pieces by a key — like one partition per month — while queries still see one table. Queries that filter on the key only scan the relevant partitions, and deleting old data becomes dropping a partition instead of a huge DELETE."],
        ["What is a connection pool, and why use one?", "Opening a database connection is slow — network round trips, authentication, memory on the server. A pool keeps a set of open connections and lends them to threads, so requests don't pay that cost each time. Spring Boot uses HikariCP by default."]
      ],
      follow: [
        ["How big should the connection pool be?", "Smaller than most people think. A database can only run as many queries in parallel as its CPU and disks allow, so a few dozen active connections in total is often the sweet spot. Remember the total is pool size × number of app instances — 50 pods with 20 connections each is 1,000 connections."],
        ["Sync vs async replication?", "Synchronous: the primary waits for a replica to confirm before committing, so no committed data is lost on failover, but every write is slower and a slow replica slows everything. Asynchronous: the primary commits immediately — faster, but a crash can lose the last few transactions. Many setups use one sync replica and the rest async."]
      ],
      gotcha: "Scaling from 5 to 50 app pods with the same pool size can exceed the database's `max_connections` and bring it down. Plan the total, or put a pooler like PgBouncer in front."
    }
  ]
};
