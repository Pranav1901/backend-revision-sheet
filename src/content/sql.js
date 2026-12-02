// SQL — queries and the classic interview query questions
// Same card format as java.js. Wrap code words in `backticks` inside text.
// Optional `tip` field: a real-work tip, shown as "At work".

export default {
  id: "sql",
  name: "SQL",
  cards: [
    {
      id: "q-joins", p: 1,
      title: "Joins",
      line: "INNER keeps only matches, LEFT keeps every left row (NULLs where nothing matches), FULL keeps everything. A self join compares rows in the same table.",
      pts: [
        "`INNER JOIN`: rows that match in both tables.",
        "`LEFT JOIN`: all rows from the left table; right-side columns are NULL when there's no match. `RIGHT JOIN` is the mirror.",
        "`FULL OUTER JOIN`: all rows from both sides. `CROSS JOIN`: every combination (rows × rows).",
        "Self join: the same table twice with two aliases — employee and manager.",
        "Anti-join ('rows with no match'): `LEFT JOIN ... WHERE right.id IS NULL`, or `NOT EXISTS`."
      ],
      code: `-- employees with their department (employees without one are kept)
SELECT e.name, d.name AS dept
FROM employee e
LEFT JOIN department d ON d.id = e.dept_id;

-- customers who never ordered (anti-join)
SELECT c.*
FROM customer c
LEFT JOIN orders o ON o.customer_id = c.id
WHERE o.id IS NULL;

-- keep the filter on the right table in ON, not WHERE, or LEFT becomes INNER
SELECT c.name, o.id
FROM customer c
LEFT JOIN orders o ON o.customer_id = c.id AND o.status = 'PAID';`,
      ask: [
        ["What are the different types of joins?", "INNER JOIN returns only rows that match in both tables. LEFT JOIN returns all rows from the left table, with NULLs where the right side has no match; RIGHT JOIN is the mirror. FULL OUTER JOIN returns all rows from both sides, and CROSS JOIN returns every combination."],
        ["What is a self join? Give an example.", "A table joined with itself using two aliases. Employees and managers in one table is the classic case: `FROM employee e JOIN employee m ON e.manager_id = m.id` puts each employee next to their manager."],
        ["How do you find rows in one table that have no match in another?", "An anti-join: `LEFT JOIN` and keep rows where the right side's key `IS NULL`, or use `NOT EXISTS`. For example, customers with no orders. Avoid `NOT IN` if the subquery can return NULL."],
        ["What is the difference between JOIN and UNION?", "A JOIN puts columns from two tables side by side, matching rows on a condition. A UNION stacks the rows of two queries with the same columns on top of each other."]
      ],
      follow: [
        ["You filter the right table in the WHERE clause of a LEFT JOIN. What happens?", "Unmatched rows have NULL in the right table's columns, so a condition like `o.status = 'PAID'` in WHERE removes them — the LEFT JOIN quietly becomes an INNER JOIN. Put that condition in the ON clause to keep the unmatched left rows."],
        ["A join returns more rows than you expected. Why?", "The join key isn't unique on one side, so each left row matches several right rows and is repeated. That also inflates SUMs and COUNTs. Check the keys, or aggregate the 'many' side in a subquery before joining."],
        ["How does the database actually execute a join?", "Mainly three ways: a nested loop (good when one side is small and the other has an index on the join key), a hash join (builds a hash table of the smaller side; good for large unsorted sets), or a merge join (both sides sorted on the key). The optimizer picks one from table sizes, indexes and statistics, and EXPLAIN shows which."]
      ],
      gotcha: "`NOT IN (SELECT customer_id FROM orders)` returns no rows at all if any `customer_id` is NULL. Use `NOT EXISTS`."
    },
    {
      id: "q-groupby", p: 1,
      title: "GROUP BY, HAVING and the order SQL runs in",
      line: "SQL runs FROM → WHERE → GROUP BY → HAVING → SELECT → ORDER BY → LIMIT. That order explains most 'why doesn't this work?' questions.",
      pts: [
        "WHERE filters rows before grouping; HAVING filters groups after aggregation.",
        "Every column in SELECT must be in GROUP BY or inside an aggregate (MySQL enforces this with `ONLY_FULL_GROUP_BY`, on by default).",
        "`COUNT(*)` counts rows; `COUNT(col)` skips NULLs; `COUNT(DISTINCT col)` counts unique non-null values.",
        "Aggregates (`SUM`, `AVG`, `MIN`, `MAX`) ignore NULLs.",
        "A SELECT alias can't be used in WHERE (it doesn't exist yet), but can be used in ORDER BY."
      ],
      code: `-- departments with more than 5 employees earning over 50k, biggest first
SELECT dept_id, COUNT(*) AS headcount, AVG(salary) AS avg_salary
FROM employee
WHERE salary > 50000          -- row filter, before grouping
GROUP BY dept_id
HAVING COUNT(*) > 5           -- group filter, after grouping
ORDER BY headcount DESC;      -- alias is allowed here

-- employees per department, including empty departments
SELECT d.name, COUNT(e.id) AS headcount   -- COUNT(e.id) gives 0, COUNT(*) would give 1
FROM department d
LEFT JOIN employee e ON e.dept_id = d.id
GROUP BY d.name;`,
      ask: [
        ["What is the difference between WHERE and HAVING?", "WHERE filters individual rows before they're grouped, so it can't use aggregates. HAVING filters groups after GROUP BY, so conditions like `COUNT(*) > 5` go there. Put plain row conditions in WHERE — fewer rows get grouped, so it's faster."],
        ["What is the logical order of execution of a SQL query?", "FROM and JOINs, then WHERE, GROUP BY, HAVING, SELECT, DISTINCT, ORDER BY, and finally LIMIT/OFFSET. That's why a SELECT alias can't be used in WHERE but can be used in ORDER BY."],
        ["COUNT(*) vs COUNT(column) vs COUNT(1)?", "`COUNT(*)` and `COUNT(1)` both count all rows and perform the same. `COUNT(column)` counts only rows where that column isn't NULL. `COUNT(DISTINCT column)` counts unique non-null values."],
        ["Count employees in each department, including departments with none.", "LEFT JOIN from department to employee and count a column from the employee side, like `COUNT(e.id)`. Empty departments then get 0; `COUNT(*)` would wrongly give 1, because the unmatched row still exists."]
      ],
      follow: [
        ["How do aggregates treat NULL?", "They ignore it. `AVG(bonus)` averages only the employees who have a bonus, which isn't the same as total bonus divided by all employees. Use `COALESCE(bonus, 0)` if NULL should count as zero."],
        ["How do you turn rows into columns (pivot)?", "Conditional aggregation: `SUM(CASE WHEN status = 'PAID' THEN amount ELSE 0 END) AS paid`, one expression per column, with `GROUP BY customer_id`. It works in every database, unlike vendor-specific PIVOT syntax."]
      ],
      gotcha: "`WHERE COUNT(*) > 5` is an error — aggregates aren't calculated yet at the WHERE step. That's HAVING's job."
    },
    {
      id: "q-subqueries", p: 2,
      title: "Subqueries, CTEs, EXISTS vs IN",
      line: "A subquery is a query inside another. A CTE (`WITH`) is a named subquery that makes long queries readable, and a recursive CTE can walk a hierarchy.",
      pts: [
        "A non-correlated subquery runs once. A correlated subquery uses the outer row, so logically it runs once per row.",
        "`EXISTS` stops at the first match; `IN` compares with a list. Modern optimizers often run both as the same semi-join.",
        "`NOT IN` with a NULL in the list returns nothing — prefer `NOT EXISTS`.",
        "CTEs (`WITH x AS (...)`) name each step. A recursive CTE handles trees like org charts or category hierarchies.",
        "Many subqueries can be rewritten as joins; check EXPLAIN when speed matters."
      ],
      code: `-- employees earning more than their department's average (correlated)
SELECT e.name, e.salary
FROM employee e
WHERE e.salary > (SELECT AVG(salary) FROM employee x WHERE x.dept_id = e.dept_id);

-- everyone under manager 1, at any depth (recursive CTE)
WITH RECURSIVE reports AS (
  SELECT id, name, manager_id, 1 AS lvl FROM employee WHERE manager_id = 1
  UNION ALL
  SELECT e.id, e.name, e.manager_id, r.lvl + 1
  FROM employee e JOIN reports r ON e.manager_id = r.id
)
SELECT * FROM reports;`,
      ask: [
        ["What is the difference between a subquery and a join?", "A join combines columns from two tables row by row. A subquery computes a value or a set that the outer query uses, like `salary > (SELECT AVG(salary) ...)`. Many subqueries can be written as joins; use whichever is clearer, and check the plan if it's slow."],
        ["What is a correlated subquery?", "A subquery that uses a column from the outer query, so logically it runs once for each outer row — like comparing each employee's salary with their own department's average. It can be slow on big tables; a join with a grouped subquery or a window function is often faster."],
        ["EXISTS vs IN?", "`IN` checks whether a value is in a list or subquery result. `EXISTS` checks whether the subquery returns any row, and can stop at the first one. With modern optimizers they often perform the same; the real difference is `NOT IN` vs `NOT EXISTS` when NULLs are involved."],
        ["What is a CTE and why use it?", "A Common Table Expression is a named temporary result defined with `WITH` and used by the query that follows. It makes complex queries readable step by step, can be referenced more than once, and the recursive form can walk hierarchies."]
      ],
      follow: [
        ["How do you get all reports under a manager, at any depth?", "A recursive CTE: an anchor query for the direct reports, then `UNION ALL` a recursive part that joins employees to the rows found so far, until no new rows appear. PostgreSQL and MySQL need `WITH RECURSIVE`; SQL Server and Oracle use plain `WITH`."],
        ["Is a CTE stored or inlined?", "It depends on the database. Since PostgreSQL 12, a CTE used once is usually inlined into the main query, and you can force either with `MATERIALIZED` or `NOT MATERIALIZED`. Older PostgreSQL always materialized CTEs, which sometimes made them slower than subqueries."]
      ],
      gotcha: "A subquery used as a single value must return at most one row. If it can return two, the query fails at runtime."
    },
    {
      id: "q-window", p: 1,
      title: "Window functions",
      line: "Window functions calculate across related rows — rank, running total, previous value — without collapsing them like GROUP BY does.",
      pts: [
        "Syntax: `func() OVER (PARTITION BY ... ORDER BY ...)`. PARTITION BY = the groups; ORDER BY = the order inside each group.",
        "`ROW_NUMBER` gives 1, 2, 3, 4. `RANK` gives 1, 2, 2, 4 (gaps after ties). `DENSE_RANK` gives 1, 2, 2, 3 (no gaps).",
        "`LAG` / `LEAD` read the previous / next row — for 'change since last month'.",
        "`SUM(x) OVER (ORDER BY d)` is a running total. Add a frame like `ROWS BETWEEN 6 PRECEDING AND CURRENT ROW` for a moving average.",
        "You can't use a window function in WHERE — compute it in a CTE or subquery and filter outside."
      ],
      code: `SELECT order_date, amount,
  SUM(amount) OVER (ORDER BY order_date)                      AS running_total,
  amount - LAG(amount) OVER (ORDER BY order_date)             AS change_vs_prev,
  AVG(amount) OVER (ORDER BY order_date
                    ROWS BETWEEN 6 PRECEDING AND CURRENT ROW)  AS avg_7_rows
FROM daily_sales;

-- month-over-month growth %
SELECT month, revenue,
  ROUND(100.0 * (revenue - LAG(revenue) OVER (ORDER BY month))
        / NULLIF(LAG(revenue) OVER (ORDER BY month), 0), 2) AS mom_pct
FROM monthly_revenue;`,
      ask: [
        ["What are window functions, and how are they different from GROUP BY?", "Window functions calculate a value over a set of related rows but keep every row in the result. GROUP BY collapses each group into one row. So with a window function you can show each employee's salary next to their department's average in the same row."],
        ["ROW_NUMBER vs RANK vs DENSE_RANK?", "All three number rows in order. For salaries 100, 90, 90, 80: ROW_NUMBER gives 1, 2, 3, 4; RANK gives 1, 2, 2, 4, skipping after the tie; DENSE_RANK gives 1, 2, 2, 3, with no gaps. For 'Nth highest salary' you usually want DENSE_RANK."],
        ["How do you calculate a running total?", "`SUM(amount) OVER (ORDER BY order_date)`. Add `PARTITION BY customer_id` to restart the total for each customer."],
        ["How do you compare a row with the previous row?", "`LAG(col) OVER (ORDER BY ...)` returns the previous row's value, and LEAD returns the next. For example, `revenue - LAG(revenue) OVER (ORDER BY month)` gives the change from last month."]
      ],
      follow: [
        ["Why can't you use ROW_NUMBER() in WHERE?", "Window functions are calculated after WHERE, GROUP BY and HAVING, in the SELECT step. So compute it in a CTE or subquery and filter in the outer query: `WITH r AS (SELECT ..., ROW_NUMBER() OVER (...) AS rn FROM t) SELECT * FROM r WHERE rn = 1`."],
        ["What's the difference between ROWS and RANGE in a window frame?", "ROWS counts physical rows — '6 preceding rows'. RANGE works on the values of the ORDER BY column, so rows with the same value are treated together. The default frame with ORDER BY is RANGE up to the current row, which is why a running total jumps for rows with the same date."]
      ],
      gotcha: "A running total over `ORDER BY order_date` gives the same total to every row with the same date, because of the default RANGE frame. Add a unique tiebreaker to ORDER BY, or use `ROWS UNBOUNDED PRECEDING`.",
      tip: "Window functions are handy for checking migrated data: `ROW_NUMBER() OVER (PARTITION BY account_id ORDER BY posted_at DESC)` gives the latest balance per account to compare with the mainframe extract."
    },
    {
      id: "q-nth-salary", p: 1,
      title: "Nth highest salary and top N per group",
      line: "Use DENSE_RANK in a CTE and filter on it. It handles ties, works for any N, and extends to 'per department' with PARTITION BY.",
      pts: [
        "Second highest, simplest: `SELECT MAX(salary) FROM employee WHERE salary < (SELECT MAX(salary) FROM employee)`.",
        "Nth highest: `DENSE_RANK() OVER (ORDER BY salary DESC)` and keep rank = N.",
        "`ORDER BY salary DESC LIMIT 1 OFFSET N-1` on DISTINCT salaries also works (`OFFSET ... FETCH` in SQL Server and Oracle).",
        "Per department: add `PARTITION BY dept_id`.",
        "Decide what ties mean: DENSE_RANK = the Nth distinct salary; ROW_NUMBER = exactly N rows."
      ],
      code: `-- Nth highest salary (here N = 3), ties handled
WITH ranked AS (
  SELECT salary, DENSE_RANK() OVER (ORDER BY salary DESC) AS rnk
  FROM employee
)
SELECT DISTINCT salary FROM ranked WHERE rnk = 3;

-- top 2 earners in each department
WITH ranked AS (
  SELECT e.*, DENSE_RANK() OVER (PARTITION BY dept_id ORDER BY salary DESC) AS rnk
  FROM employee e
)
SELECT dept_id, name, salary FROM ranked WHERE rnk <= 2;

-- without window functions: the salary with exactly N-1 higher distinct salaries
SELECT DISTINCT salary FROM employee e1
WHERE 2 = (SELECT COUNT(DISTINCT salary) FROM employee e2 WHERE e2.salary > e1.salary);`,
      ask: [
        ["Find the second highest salary.", "Simplest: `SELECT MAX(salary) FROM employee WHERE salary < (SELECT MAX(salary) FROM employee)`. It returns NULL if there's no second salary, which is usually the right answer. With window functions, take the rows where `DENSE_RANK() = 2`."],
        ["Find the Nth highest salary.", "Rank salaries with `DENSE_RANK() OVER (ORDER BY salary DESC)` in a CTE, then select where the rank is N. Or use `SELECT DISTINCT salary ... ORDER BY salary DESC LIMIT 1 OFFSET N-1`. DENSE_RANK makes ties clear: two people on the top salary are both rank 1."],
        ["Find the highest-paid employee in each department.", "`DENSE_RANK() OVER (PARTITION BY dept_id ORDER BY salary DESC)` in a CTE, keeping rank 1 — that returns everyone tied for the top. Or join to `SELECT dept_id, MAX(salary) FROM employee GROUP BY dept_id`."],
        ["Find the top 3 products by sales in each category.", "Aggregate sales per product first, then rank with `ROW_NUMBER` or `DENSE_RANK` over `PARTITION BY category ORDER BY total DESC`, and keep rank ≤ 3. Use ROW_NUMBER if you need exactly 3 rows even with ties."]
      ],
      follow: [
        ["How would you do it without window functions or LIMIT?", "With a correlated subquery: the Nth highest salary is the one with exactly N−1 distinct salaries above it — `WHERE N-1 = (SELECT COUNT(DISTINCT salary) FROM employee e2 WHERE e2.salary > e1.salary)`. It's slow on big tables, but it shows you understand the logic."],
        ["What should the query return if there's no Nth salary?", "Ask the interviewer — usually NULL rather than no rows. Wrapping it as a scalar subquery, `SELECT (SELECT ...) AS nth_salary`, returns one row with NULL when nothing matches."]
      ],
      gotcha: "`ORDER BY salary DESC LIMIT 1 OFFSET 1` without DISTINCT returns the top salary again if two people share it."
    },
    {
      id: "q-duplicates", p: 1,
      title: "Finding and deleting duplicates",
      line: "Find duplicates with GROUP BY ... HAVING COUNT(*) > 1. Delete them by numbering the rows in each duplicate group with ROW_NUMBER and removing all but the first.",
      pts: [
        "Find: group by the columns that define a duplicate and keep groups with `COUNT(*) > 1`.",
        "See the full rows: join back to the table, or use `COUNT(*) OVER (PARTITION BY ...)`.",
        "Delete: `ROW_NUMBER() OVER (PARTITION BY dup_cols ORDER BY id)` and delete where it's > 1 — this keeps the oldest row.",
        "Then add a UNIQUE constraint so duplicates can't come back.",
        "No unique id? PostgreSQL has the hidden `ctid` column, or copy the distinct rows into a new table."
      ],
      code: `-- find duplicate emails
SELECT email, COUNT(*) AS copies
FROM customer
GROUP BY email
HAVING COUNT(*) > 1;

-- delete duplicates, keep the row with the smallest id
-- (the extra nesting also makes it work in MySQL)
DELETE FROM customer
WHERE id IN (
  SELECT id FROM (
    SELECT id, ROW_NUMBER() OVER (PARTITION BY email ORDER BY id) AS rn
    FROM customer
  ) t
  WHERE rn > 1
);

ALTER TABLE customer ADD CONSTRAINT uq_customer_email UNIQUE (email);`,
      ask: [
        ["How do you find duplicate records in a table?", "Group by the columns that make a row a duplicate and keep groups with more than one row: `SELECT email, COUNT(*) FROM customer GROUP BY email HAVING COUNT(*) > 1`."],
        ["How do you delete duplicate rows but keep one?", "Number the rows in each duplicate group with `ROW_NUMBER() OVER (PARTITION BY email ORDER BY id)`, then delete the rows numbered greater than 1. The ORDER BY decides which copy survives — here, the one with the smallest id."],
        ["How do you stop duplicates from coming back?", "After cleaning up, add a UNIQUE constraint or unique index on those columns. In the app, handle the constraint violation, or use an upsert like PostgreSQL's `INSERT ... ON CONFLICT DO NOTHING`."]
      ],
      follow: [
        ["What if the table has no unique id column?", "In PostgreSQL you can use the hidden `ctid` column to tell identical rows apart. Otherwise create a new table with `SELECT DISTINCT *`, swap the tables, and add a key. On a large production table, do it in batches to avoid long locks."],
        ["DISTINCT vs GROUP BY for removing duplicates from a result?", "For simply removing duplicate rows from a result they're equivalent and usually produce the same plan. Use GROUP BY when you also need aggregates per group."]
      ],
      gotcha: "Deleting duplicates from a big live table in one statement can lock it for a long time and flood the transaction log. Delete in batches.",
      tip: "Duplicates are common after a mainframe data load — the same record in two extract files. Load into a staging table first, dedupe with ROW_NUMBER, then insert into the real table with unique constraints in place."
    },
    {
      id: "q-classic", p: 1,
      title: "Classic SQL query questions",
      line: "A handful of patterns come up again and again: self join, anti-join, max per group, conditional counts, and consecutive days. Know them by heart.",
      pts: [
        "Employee earning more than their manager → self join on `manager_id`.",
        "Customers with no orders → `NOT EXISTS`, or LEFT JOIN ... IS NULL.",
        "Department with the most employees → count per department, compare with the MAX count (keeps ties).",
        "Conditional counts → `SUM(CASE WHEN ... THEN 1 ELSE 0 END)`, or `COUNT(*) FILTER (WHERE ...)` in PostgreSQL.",
        "Consecutive days (streaks) → the 'date minus ROW_NUMBER' trick, also called gaps and islands."
      ],
      code: `-- 1. employees who earn more than their manager
SELECT e.name
FROM employee e JOIN employee m ON e.manager_id = m.id
WHERE e.salary > m.salary;

-- 2. customers who never placed an order
SELECT c.name FROM customer c
WHERE NOT EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.id);

-- 3. department(s) with the most employees, ties included
WITH counts AS (SELECT dept_id, COUNT(*) AS n FROM employee GROUP BY dept_id)
SELECT dept_id, n FROM counts WHERE n = (SELECT MAX(n) FROM counts);

-- 4. users who logged in on 3+ consecutive days (PostgreSQL)
WITH d AS (
  SELECT DISTINCT user_id, login_date FROM logins
), g AS (
  SELECT user_id, login_date,
         login_date - CAST(ROW_NUMBER() OVER (PARTITION BY user_id ORDER BY login_date) AS int) AS grp
  FROM d
)
SELECT DISTINCT user_id FROM g GROUP BY user_id, grp HAVING COUNT(*) >= 3;`,
      ask: [
        ["Find employees who earn more than their managers.", "Join the employee table to itself on `e.manager_id = m.id`, then filter `e.salary > m.salary`. The two aliases let you treat the same table as 'employee' and 'manager'."],
        ["Find customers who have never placed an order.", "`SELECT c.* FROM customer c WHERE NOT EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.id)`. A LEFT JOIN with `WHERE o.id IS NULL` works too. Avoid NOT IN in case `customer_id` has NULLs."],
        ["Find the department with the most employees.", "Count per department with GROUP BY, then pick the maximum. `ORDER BY COUNT(*) DESC LIMIT 1` is fine if you mention it drops ties; to keep ties, compare against the MAX of the counts in a CTE."],
        ["Count paid and refunded orders per customer in one query.", "Conditional aggregation: `SUM(CASE WHEN status = 'PAID' THEN 1 ELSE 0 END) AS paid`, and the same for refunded, with `GROUP BY customer_id`. PostgreSQL also supports `COUNT(*) FILTER (WHERE status = 'PAID')`."]
      ],
      follow: [
        ["Find users who logged in on 3 or more consecutive days.", "Number each user's distinct login dates with ROW_NUMBER and subtract that number from the date. Consecutive dates give the same result, so group by user and that value and keep groups with 3 or more rows. It's called the gaps-and-islands technique."],
        ["Swap every 'M' with 'F' and 'F' with 'M' in one UPDATE.", "`UPDATE employee SET gender = CASE gender WHEN 'M' THEN 'F' WHEN 'F' THEN 'M' ELSE gender END`. A single statement with CASE avoids needing a temporary value."]
      ],
      gotcha: "When asked for 'the department with the most employees', ask about ties. `LIMIT 1` quietly drops them."
    },
    {
      id: "q-basics", p: 2,
      title: "SQL basics that still get asked",
      line: "DELETE vs TRUNCATE vs DROP, UNION vs UNION ALL, primary vs unique key, NULL handling — quick questions that open many interviews.",
      pts: [
        "DELETE removes chosen rows one by one and fires triggers. TRUNCATE empties the whole table quickly and usually resets identity counters. DROP removes the table itself.",
        "UNION removes duplicate rows (an extra sort or hash); UNION ALL keeps every row and is faster.",
        "Primary key: unique + NOT NULL, one per table. Unique key: unique, allows NULLs, many per table.",
        "Foreign key: the value must exist in the parent table; `ON DELETE CASCADE / SET NULL / RESTRICT` decides what happens on delete.",
        "Command groups: DDL (CREATE, ALTER, DROP), DML (INSERT, UPDATE, DELETE), DQL (SELECT), DCL (GRANT, REVOKE), TCL (COMMIT, ROLLBACK)."
      ],
      ask: [
        ["DELETE vs TRUNCATE vs DROP?", "DELETE removes rows matching a WHERE clause, row by row, fires triggers, and can be rolled back. TRUNCATE removes all rows at once by deallocating the data pages, so it's much faster and usually resets identity counters. DROP removes the table structure along with its data."],
        ["Can TRUNCATE be rolled back?", "It depends on the database. In PostgreSQL and SQL Server, a TRUNCATE inside a transaction can be rolled back. In MySQL and Oracle it's DDL with an implicit commit, so it can't."],
        ["UNION vs UNION ALL?", "Both stack the results of two queries with the same columns. UNION removes duplicate rows, which costs a sort or hash; UNION ALL keeps everything and is faster. Use UNION ALL unless you really need duplicates removed."],
        ["Primary key vs unique key?", "Both enforce uniqueness. A primary key can't be NULL and there's only one per table; it identifies the row, and foreign keys usually point to it. A table can have many unique keys, and they allow NULLs."]
      ],
      follow: [
        ["What does ON DELETE CASCADE do, and is it a good idea?", "When a parent row is deleted, the child rows that reference it are deleted too. It's handy for real parts of a whole, like order lines with their order. For anything else it's risky — one delete can silently wipe a lot of data."],
        ["How many NULLs can a unique column hold?", "In PostgreSQL, MySQL and Oracle, many — NULLs aren't considered equal to each other (PostgreSQL 15+ can change that with `NULLS NOT DISTINCT`). SQL Server allows only one NULL in a unique constraint."]
      ],
      gotcha: "`WHERE col = NULL` is never true. Use `IS NULL` — NULL means 'unknown', and comparing anything with it gives unknown."
    },
    {
      id: "q-views", p: 2,
      title: "Views, materialized views, stored procedures, triggers",
      line: "A view is a saved query. A materialized view stores the result and must be refreshed. Stored procedures and triggers run logic inside the database.",
      pts: [
        "View: stores no data of its own; its query runs every time. Used to simplify queries and hide columns.",
        "Materialized view: stores the result for fast reads; refresh it on a schedule (`REFRESH MATERIALIZED VIEW` in PostgreSQL).",
        "Stored procedure: multi-statement logic called with `CALL`. Function: returns a value and can be used inside a query.",
        "Trigger: runs automatically on INSERT, UPDATE or DELETE — audit columns, history tables.",
        "In Spring apps most business logic lives in Java; keep procedures and triggers small and well known."
      ],
      ask: [
        ["What is a view and why use one?", "A named, saved query that you can select from like a table. It simplifies complex joins, hides sensitive columns, and gives a stable interface if the underlying tables change. It doesn't store data — its query runs each time."],
        ["View vs materialized view?", "A normal view runs its query on every read, so it's always current but can be slow. A materialized view stores the result like a table, so reads are fast, but the data is only as fresh as the last refresh. Good for dashboards and reports."],
        ["Stored procedure vs function?", "A function returns a value and can be used inside a SELECT. A procedure is called on its own, can return nothing or several results, and in most databases can control transactions. Functions are for calculations; procedures for multi-step operations."],
        ["What is a trigger, and when would you use one?", "Code the database runs automatically before or after an INSERT, UPDATE or DELETE. Good uses are audit trails, history tables and `updated_at` columns. Avoid business rules in triggers — they're hidden from the app code, and hard to test and debug."]
      ],
      follow: [
        ["Can you update data through a view?", "Simple views over one table, without aggregates, DISTINCT or GROUP BY, are usually updatable. Views with joins or aggregates generally aren't, unless you add INSTEAD OF triggers."],
        ["Why do many teams avoid business logic in stored procedures?", "It's harder to version, test, review and deploy than application code, it ties you to one database vendor, and it splits the logic across two places. Procedures still make sense for heavy set-based processing close to the data."]
      ],
      gotcha: "In PostgreSQL, refreshing a materialized view blocks reads of it unless you use `REFRESH MATERIALIZED VIEW CONCURRENTLY`, which needs a unique index on the view.",
      tip: "Mainframe systems often keep heavy logic in DB2 stored procedures. During migration, decide per procedure: port it to Java if it's business logic, keep it in the database if it's bulk set-based processing."
    }
  ]
};
