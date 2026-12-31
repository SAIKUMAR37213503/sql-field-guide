/* ---------- the wider course: data types to performance ---------- */
const LISTX=(u,h)=>({k:'list',u:'helpdesk.example/admin/'+u,h}),BARX=(u,h)=>({k:'bars',u:'helpdesk.example/admin/'+u,h});
const LS2=[
/* ---------- data types and functions ---------- */
{id:'data-types',t:'Data types and CAST',app:LISTX('schema','Columns'),tables:['agents'],steps:[
 {t:'Every column has a type',k:'idea',fig:()=>types2(),p:`<p>A <b>data type</b> says what a column can hold and how SQL Server compares it. Pick the smallest type that fits: it saves space and blocks nonsense values.</p><p>Use <code>DECIMAL</code> for money, never <code>FLOAT</code>, which stores approximations. Use <code>NVARCHAR</code> when text can contain any language.</p>`},
 {t:'Ask the database for its types',q:`SELECT COLUMN_NAME, DATA_TYPE, IS_NULLABLE
FROM INFORMATION_SCHEMA.COLUMNS
WHERE TABLE_NAME = 'agents';`,p:`<p><code>INFORMATION_SCHEMA</code> is a set of built-in views that describe your own database. Here: the columns of <code>agents</code>, their types and whether they accept NULL.</p>`},
 {t:'CAST changes a value’s type',q:`SELECT agent, hourly_rate,
  CAST(hourly_rate AS INT) AS whole,
  'Hired ' + CAST(hire_year AS VARCHAR(4)) AS label
FROM agents;`,app:SHELF,p:`<p><code>CAST(value AS type)</code> converts. Turning a decimal into <code>INT</code> cuts the decimals off (14.99 becomes 14). A number must become text before <code>+</code> can join it to other text.</p><p><code>CONVERT(type, value, style)</code> does the same and adds date styles: <code>CONVERT(VARCHAR(10), opened, 103)</code> gives 14/01/2025.</p>`},
 {t:'TRY_CAST avoids the error',q:`SELECT TRY_CAST('42' AS INT) AS good,
  TRY_CAST('forty' AS INT) AS bad,
  TRY_CAST('2025-02-30' AS DATE) AS no_such_day;`,app:DASH,p:`<p><code>CAST('forty' AS INT)</code> stops the whole query with error 245. <code>TRY_CAST</code> returns NULL instead, which is what you want when cleaning imported data.</p><p class="note">Change <code>TRY_CAST</code> to <code>CAST</code> on the second line and press Run to see the error.</p>`}],
 task:'Show each agent’s name and their hourly rate as a whole number (an INT).',st:'SELECT agent, \nFROM agents;',sol:'SELECT agent, CAST(hourly_rate AS INT) AS whole_rate FROM agents;',h:'<code>CAST(hourly_rate AS INT)</code>'},
{id:'text-functions',t:'Text functions',app:LISTC,steps:[
 {t:'Length and case',q:`SELECT name, LEN(name) AS letters,
  UPPER(city) AS city, LOWER(name) AS login
FROM customers;`,p:`<p><code>LEN</code> counts characters, <code>UPPER</code> and <code>LOWER</code> change the case. A function runs once for every row, and NULL in gives NULL out: look at Hana.</p>`},
 {t:'Cut out a piece',q:`SELECT name,
  LEFT(name, 3) AS first_3,
  RIGHT(name, 3) AS last_3,
  SUBSTRING(name, 2, 4) AS from_2nd,
  CHARINDEX(' ', name) AS space_at
FROM customers;`,p:`<p><code>LEFT</code>, <code>RIGHT</code> and <code>SUBSTRING(text, start, length)</code> cut pieces. Counting starts at 1. <code>CHARINDEX(' ', name)</code> finds where the space is.</p>`},
 {t:'Combine them',q:`SELECT name,
  LEFT(name, CHARINDEX(' ', name) - 1) AS first_name,
  SUBSTRING(name, CHARINDEX(' ', name) + 1, 50) AS last_name
FROM customers;`,p:`<p>Find the space, then take everything before it and everything after it. Functions nest: the inner one runs first.</p>`},
 {t:'Replace, trim and join',q:`SELECT
  REPLACE('555-0142', '-', '') AS digits,
  TRIM('  Austin  ') AS trimmed,
  CONCAT_WS(', ', name, city) AS label
FROM customers;`,p:`<p><code>REPLACE</code> swaps text, <code>TRIM</code> removes spaces at both ends. <code>CONCAT_WS(', ', …)</code> joins with a separator and skips NULLs, so Hana doesn't get a stray comma.</p><p class="note">Text also joins with <code>+</code>, and since SQL Server 2025 with <code>||</code>. With both, one NULL makes the whole text NULL.</p>`}],
 task:'Show each customer’s name and their first name (everything before the space).',st:'SELECT name, \nFROM customers;',sol:"SELECT name, LEFT(name, CHARINDEX(' ', name) - 1) AS first_name FROM customers;",h:"<code>LEFT(name, CHARINDEX(' ', name) - 1)</code>"},
{id:'date-functions',t:'Date functions',app:ORD,steps:[
 {t:'Take a date apart',q:`SELECT id, opened, status,
  YEAR(opened) AS y, MONTH(opened) AS m,
  DATENAME(weekday, opened) AS day_name,
  DATEPART(quarter, opened) AS quarter
FROM tickets;`,p:`<p><code>YEAR</code>, <code>MONTH</code> and <code>DAY</code> return numbers. <code>DATEPART</code> returns any part as a number, <code>DATENAME</code> as a word.</p>`},
 {t:'The distance between two dates',q:`SELECT id, status, opened, first_reply,
  DATEDIFF(day, opened, first_reply) AS days_waited
FROM tickets;`,p:`<p><code>DATEDIFF(unit, start, end)</code> counts the unit boundaries crossed. Units include <code>day</code>, <code>week</code>, <code>month</code>, <code>hour</code>. No reply yet means NULL.</p><p class="note">It counts boundaries, not full periods: from 31 January to 1 February is 1 month.</p>`},
 {t:'Add time to a date',q:`SELECT id, status, opened,
  DATEADD(day, 3, opened) AS reply_due,
  EOMONTH(opened) AS month_end
FROM tickets;`,p:`<p><code>DATEADD(day, 3, opened)</code> gives the reply deadline. Use a negative number to go back. <code>EOMONTH</code> returns the last day of that month.</p>`},
 {t:'Today, and nice formats',q:`SELECT CAST(GETDATE() AS DATE) AS today,
  FORMAT(GETDATE(), 'dd MMM yyyy') AS pretty,
  DATEADD(day, -30, CAST(GETDATE() AS DATE)) AS a_month_ago;`,app:LISTX('today','Today'),p:`<p><code>GETDATE()</code> is now, date and time. Cast it to <code>DATE</code> to drop the time. A common filter: <code>WHERE opened &gt;= DATEADD(day, -30, GETDATE())</code>, the last 30 days.</p>`}],
 task:'For every ticket, show its id and the date a reply is due: 3 days after it was opened.',st:'SELECT id, \nFROM tickets;',sol:'SELECT id, DATEADD(day, 3, opened) AS reply_due FROM tickets;',h:'<code>DATEADD(day, 3, opened)</code>'},
{id:'number-functions',t:'Numbers: division and rounding',app:SHELF,steps:[
 {t:'7 divided by 2 is 3',q:'SELECT 7 / 2 AS int_math,\n  7 / 2.0 AS decimal_math,\n  7 % 2 AS remainder;',app:DASH,p:`<p>When both numbers are integers, SQL Server does integer division and drops the remainder. Make one of them a decimal (<code>2.0</code>) to keep it. This is the most common reason a percentage shows as 0.</p>`},
 {t:'Round the way you need',q:`SELECT agent, hourly_rate,
  ROUND(hourly_rate, 0) AS nearest,
  CEILING(hourly_rate) AS up,
  FLOOR(hourly_rate) AS down
FROM agents;`,p:`<p><code>ROUND(x, 1)</code> keeps one decimal, <code>ROUND(x, 0)</code> none. <code>CEILING</code> always goes up, <code>FLOOR</code> always down.</p>`},
 {t:'Dividing by zero stops the query',q:'SELECT agent, 100 / open_tickets AS share\nFROM agents;',p:`<p>Dev Malhotra has 0 open tickets, so this row divides by zero and SQL Server stops the whole query with error 8134.</p>`},
 {t:'NULLIF is the guard',q:'SELECT agent, open_tickets,\n  100.0 / NULLIF(open_tickets, 0) AS share\nFROM agents;',p:`<p><code>NULLIF(open_tickets, 0)</code> turns a 0 into NULL, and dividing by NULL gives NULL instead of an error. Wrap it in <code>ISNULL(…, 0)</code> if you'd rather show 0.</p>`}],
 task:'Show each agent’s name and their hourly rate divided by their open tickets. Agents with 0 open tickets should show NULL, not an error.',st:'SELECT agent, \nFROM agents;',sol:'SELECT agent, hourly_rate / NULLIF(open_tickets, 0) AS rate_per_ticket FROM agents;',h:'<code>hourly_rate / NULLIF(open_tickets, 0)</code>'},
/* ---------- joins, aggregation ---------- */
{id:'many-tables',t:'Many tables and CROSS JOIN',app:ORD,steps:[
 {t:'One join at a time',q:`SELECT t.id, a.agent AS name, w.hours, t.status
FROM tickets t
JOIN ticket_work w ON w.ticket_id = t.id
JOIN agents a ON a.id = w.agent_id;`,pick:{tickets:'*',ticket_work:'*',agents:'id IN (SELECT agent_id FROM ticket_work)'},p:`<p>To go from tickets to agents you pass through <code>ticket_work</code>, the table that links them. A <b>many-to-many</b> relationship always needs a linking table like this one.</p><p>Each <code>JOIN … ON</code> adds one more table to the row built so far.</p>`},
 {t:'Mix INNER and LEFT',q:`SELECT t.id, c.name, a.agent, t.status
FROM tickets t
LEFT JOIN customers c ON c.id = t.customer_id
JOIN ticket_work w ON w.ticket_id = t.id
JOIN agents a ON a.id = w.agent_id;`,tables:['tickets','customers','ticket_work'],pick:{tickets:'*',customers:'id IN (SELECT customer_id FROM tickets)',ticket_work:'*'},p:`<p>Ticket 115 has no customer, so the customer join is a <code>LEFT JOIN</code> and the ticket survives. Once you start with a <code>LEFT JOIN</code>, keep later joins on that branch <code>LEFT</code> too, or an inner join will throw the NULL rows away again.</p>`},
 {t:'CROSS JOIN: every combination',q:`SELECT h.city, s.status
FROM support_hubs h
CROSS JOIN (SELECT DISTINCT status FROM tickets) AS s;`,app:LISTX('grid','Every hub × every status'),tables:['support_hubs','tickets'],p:`<p>No <code>ON</code>: every row of one side meets every row of the other. 4 hubs × 5 statuses = 20 rows. It's how you build a complete grid.</p>`},
 {t:'A grid shows the zeros',q:`SELECT s.team, y.hire_year, COUNT(a.id) AS hired
FROM (SELECT DISTINCT team FROM agents) AS s
CROSS JOIN (SELECT DISTINCT hire_year FROM agents WHERE hire_year >= 2020) AS y
LEFT JOIN agents a ON a.team = s.team AND a.hire_year = y.hire_year
GROUP BY s.team, y.hire_year
ORDER BY s.team, y.hire_year;`,app:LISTX('hiring','Hiring by team and year'),pick:{agents:'hire_year >= 2020'},p:`<p>A plain <code>GROUP BY</code> can't show a team and year with no hires, because no row exists to count. Build the grid first, then <code>LEFT JOIN</code> the facts: missing combinations count as 0.</p>`}],
 task:'List every worked ticket’s id, the customer’s name and the agent’s name (tickets with a customer only).',st:'SELECT t.id, c.name, a.agent\nFROM tickets t\n',sol:'SELECT t.id, c.name, a.agent FROM tickets t JOIN customers c ON c.id = t.customer_id JOIN ticket_work w ON w.ticket_id = t.id JOIN agents a ON a.id = w.agent_id;',h:'Three joins: customers on <code>t.customer_id</code>, ticket_work on <code>w.ticket_id</code>, agents on <code>w.agent_id</code>.'},
{id:'string-agg',t:'STRING_AGG: rows into one text',app:LISTX('teams','Teams'),steps:[
 {t:'A list in one cell',q:"SELECT team, STRING_AGG(agent, ', ') AS members\nFROM agents\nGROUP BY team;",pick:{agents:'*'},p:`<p><code>STRING_AGG(column, separator)</code> is an aggregate like <code>SUM</code>, but it joins text. One row per team, all its names in one cell.</p>`},
 {t:'Choose the order',q:"SELECT team,\n  STRING_AGG(agent, ', ')\n    WITHIN GROUP (ORDER BY hourly_rate DESC) AS by_rate\nFROM agents\nGROUP BY team;",pick:{agents:'*'},p:`<p><code>WITHIN GROUP (ORDER BY …)</code> decides the order inside the list. Without it the order isn't guaranteed.</p>`},
 {t:'Across a join',q:"SELECT t.id, t.status,\n  STRING_AGG(a.agent, ' + ') AS worked_by\nFROM tickets t\nJOIN ticket_work w ON w.ticket_id = t.id\nJOIN agents a ON a.id = w.agent_id\nGROUP BY t.id, t.status;",app:ORD,tables:['ticket_work','agents'],p:`<p>Two agents worked on ticket 101. The join makes two rows; <code>STRING_AGG</code> folds them back into one.</p>`}],
 task:'For each city, list the customers’ names in alphabetical order, joined with a comma and a space. Skip customers with no city.',st:"SELECT city, \nFROM customers\n",sol:"SELECT city, STRING_AGG(name, ', ') WITHIN GROUP (ORDER BY name) AS customers FROM customers WHERE city IS NOT NULL GROUP BY city;",h:"<code>STRING_AGG(name, ', ') WITHIN GROUP (ORDER BY name)</code>, with <code>GROUP BY city</code>"},
/* ---------- DML ---------- */
{id:'insert-select',t:'INSERT many rows, INSERT … SELECT',app:LISTX('queue','Work queue'),setup:'CREATE TABLE work_queue (id INT IDENTITY(1,1) PRIMARY KEY, ticket_id INT NOT NULL, note VARCHAR(40) DEFAULT \'from triage\');',tables:['work_queue'],steps:[
 {t:'Several rows in one INSERT',k:'change',q:"INSERT INTO work_queue (ticket_id, note)\nVALUES (112, 'call back'),\n       (113, 'needs a log file'),\n       (115, 'unknown sender');",aq:'SELECT * FROM work_queue;',p:`<p>List several <code>(…)</code> groups after <code>VALUES</code>. It's one statement: either all three rows go in, or none do.</p><p>Always name the columns. Without the list, the insert breaks as soon as someone adds a column.</p>`},
 {t:'Leave out what has a default',k:'change',q:'INSERT INTO work_queue (ticket_id)\nVALUES (110);',aq:'SELECT * FROM work_queue;',p:`<p><code>id</code> is an <code>IDENTITY</code> column, so it numbers itself. <code>note</code> has a <code>DEFAULT</code>, so it fills in <i>from triage</i>.</p>`},
 {t:'Insert the result of a query',k:'change',q:"INSERT INTO work_queue (ticket_id, note)\nSELECT id, 'status: ' + status\nFROM tickets\nWHERE status IN ('escalated', 'reopened')\n  AND id NOT IN (SELECT ticket_id FROM work_queue);",tables:['work_queue','tickets'],aq:'SELECT * FROM work_queue;',p:`<p><code>INSERT … SELECT</code> copies rows straight from a query, without sending them to the app and back. The <code>NOT IN</code> keeps tickets that are already queued from going in twice, so you can run it again safely.</p>`}],
 task:'Add every ticket that has no first reply to work_queue. Give only ticket_id, so the note uses its default.',st:'INSERT INTO work_queue (ticket_id)\n',sol:'INSERT INTO work_queue (ticket_id) SELECT id FROM tickets WHERE first_reply IS NULL;',vt:'SELECT ticket_id, note FROM work_queue ORDER BY ticket_id;',h:'<code>INSERT INTO work_queue (ticket_id) SELECT id FROM tickets WHERE …</code>'},
{id:'update-delete-join',t:'UPDATE and DELETE with a join',app:ORD,steps:[
 {t:'Update from another table',k:'change',q:"UPDATE t\nSET t.status = 'resolved'\nFROM tickets t\nJOIN customers c ON c.id = t.customer_id\nWHERE c.city = 'Denver' AND t.status = 'open';",aq:'SELECT t.id, c.name, t.opened, t.status FROM tickets t LEFT JOIN customers c ON c.id = t.customer_id ORDER BY t.id DESC;',tables:['tickets','customers'],p:`<p>The condition is about the customer, but the change is on the ticket. SQL Server lets <code>UPDATE</code> have a <code>FROM</code> with joins. After <code>UPDATE</code> comes the <b>alias</b> of the table to change.</p>`},
 {t:'Copy a computed value',k:'change',q:`UPDATE a
SET a.open_tickets = ISNULL(w.n, 0)
FROM agents a
LEFT JOIN (
  SELECT tw.agent_id, COUNT(*) AS n
  FROM ticket_work tw
  JOIN tickets t ON t.id = tw.ticket_id
  WHERE t.status = 'open'
  GROUP BY tw.agent_id
) AS w ON w.agent_id = a.id;`,app:SHELF,tables:['agents'],aq:'SELECT * FROM agents;',p:`<p>Aggregate first in a derived table, then join it to the table you're updating. Here every agent's counter is rebuilt from the real tickets. The <code>LEFT JOIN</code> with <code>ISNULL</code> gives 0 to agents with none.</p>`},
 {t:'Delete with a join',k:'change',q:"DELETE w\nFROM ticket_work w\nJOIN tickets t ON t.id = w.ticket_id\nWHERE t.status = 'duplicate';",tables:['ticket_work','tickets'],aq:'SELECT ticket_id AS id, agent_id, hours FROM ticket_work;',app:LISTX('work','Hours worked'),p:`<p>The same shape: <code>DELETE alias FROM … JOIN …</code>. Only the rows of the named table go.</p><p class="note">Test it first: replace <code>DELETE w</code> with <code>SELECT w.*</code> and look at what comes back.</p>`},
 {t:'Work in small batches',k:'change',q:'DELETE TOP (4)\nFROM csat;',tables:['csat'],aq:'SELECT * FROM csat;',app:LISTX('csat','Surveys'),p:`<p><code>TOP (n)</code> limits how many rows one statement touches. Deleting millions of rows 5,000 at a time keeps locks short and the log small. Which rows go first isn't guaranteed.</p>`}],
 task:'Set the status to resolved for every escalated ticket raised by a customer in Austin.',st:'UPDATE t\nSET \nFROM tickets t\n',sol:"UPDATE t SET t.status = 'resolved' FROM tickets t JOIN customers c ON c.id = t.customer_id WHERE c.city = 'Austin' AND t.status = 'escalated';",vt:'SELECT id, status FROM tickets ORDER BY id;',h:"<code>UPDATE t SET t.status = 'resolved' FROM tickets t JOIN customers c ON … WHERE …</code>"},
{id:'output-clause',t:'OUTPUT: see what changed',app:LISTX('changes','Change report'),steps:[
 {t:'Return the rows you inserted',k:'change',q:"INSERT INTO support_hubs (id, city)\nOUTPUT inserted.id, inserted.city\nVALUES (11, 'Miami'), (12, 'Dallas');",p:`<p><code>OUTPUT</code> makes a data change return rows, like a <code>SELECT</code>. <code>inserted</code> holds the new version of each row. Apps use this to get back a new <code>IDENTITY</code> value in one trip.</p>`},
 {t:'Before and after an update',k:'change',q:"UPDATE agents\nSET hourly_rate = hourly_rate * 1.10\nOUTPUT inserted.agent,\n  deleted.hourly_rate AS old_rate,\n  inserted.hourly_rate AS new_rate\nWHERE team = 'Onboarding';",p:`<p>An update has two versions of each row: <code>deleted</code> is the old one, <code>inserted</code> the new one. You get a change report without a second query.</p>`},
 {t:'Archive what you delete',k:'change',q:'CREATE TABLE csat_archive (ticket_id INT, score INT);\n\nDELETE FROM csat\nOUTPUT deleted.ticket_id, deleted.score\n  INTO csat_archive (ticket_id, score)\nWHERE score <= 3;\n\nSELECT * FROM csat_archive;',tables:['csat','csat_archive'],p:`<p><code>OUTPUT … INTO</code> writes the rows to a table instead of returning them. Move-to-archive becomes one atomic statement: a row can't be deleted without being archived.</p>`}],
 task:'Delete the surveys with a score of 1 or 2, and return the ticket_id and score of each deleted row in the same statement.',st:'DELETE FROM csat\n',sol:'DELETE FROM csat OUTPUT deleted.ticket_id, deleted.score WHERE score <= 2;',h:'<code>OUTPUT deleted.ticket_id, deleted.score</code> goes between the table name and <code>WHERE</code>.'},
{id:'merge',t:'MERGE: insert, update or delete in one',app:SHELF,setup:"CREATE TABLE new_rates (agent_id INT PRIMARY KEY, agent VARCHAR(50), rate DECIMAL(5,2)); INSERT INTO new_rates VALUES (1,'Aisha Rahman',16.50),(2,'Bruno Costa',18.50),(13,'Mei Tanaka',15.00),(14,'Omar Haddad',12.75);",tables:['new_rates','agents'],steps:[
 {t:'A list arrives from HR',q:'SELECT n.agent, n.rate, a.hourly_rate AS current_rate\nFROM new_rates n\nLEFT JOIN agents a ON a.id = n.agent_id;',app:LISTX('hr','HR file'),p:`<p>HR sends a file of rates. Some agents exist and changed, some are the same, some are new. You want the table to match the file: update some rows, insert others. That job is called an <b>upsert</b>.</p>`},
 {t:'MERGE does it in one statement',k:'change',q:`MERGE agents AS a
USING new_rates AS n
  ON a.id = n.agent_id
WHEN MATCHED AND a.hourly_rate <> n.rate THEN
  UPDATE SET hourly_rate = n.rate
WHEN NOT MATCHED BY TARGET THEN
  INSERT (id, agent, team, hourly_rate)
  VALUES (n.agent_id, n.agent, 'Billing', n.rate);`,aq:'SELECT * FROM agents;',p:`<p>The <b>target</b> (<code>agents</code>) is compared with the <b>source</b> (<code>new_rates</code>) using <code>ON</code>. Rows found in both are updated, but only if the rate changed. Rows missing from the target are inserted.</p><p>A <code>MERGE</code> must end with a semicolon.</p>`},
 {t:'See what it did',k:'change',q:`MERGE support_hubs AS h
USING (VALUES (1, 'Austin'), (9, 'Miami')) AS s(id, city)
  ON h.id = s.id
WHEN MATCHED THEN UPDATE SET city = s.city
WHEN NOT MATCHED BY TARGET THEN INSERT (id, city) VALUES (s.id, s.city)
WHEN NOT MATCHED BY SOURCE THEN DELETE
OUTPUT $action, inserted.city AS now_city, deleted.city AS old_city;`,tables:['support_hubs'],app:LISTX('sync','Sync report'),p:`<p><code>WHEN NOT MATCHED BY SOURCE</code> removes rows the source no longer has, so the table becomes an exact copy. <code>$action</code> tells you what happened to each row.</p><p class="note">Many teams write a separate <code>UPDATE</code> then <code>INSERT</code> in a transaction instead: <code>MERGE</code> has some known bugs and needs <code>WITH (HOLDLOCK)</code> to be safe when several sessions run it at once.</p>`}],
 task:'Use MERGE to sync support_hubs with these two rows: (2, Portland) and (7, Miami). Update the city when the id exists, insert the row when it doesn’t. Leave other rows alone.',st:"MERGE support_hubs AS h\nUSING (VALUES (2, 'Portland'), (7, 'Miami')) AS s(id, city)\n  ON h.id = s.id\n",sol:"MERGE support_hubs AS h USING (VALUES (2, 'Portland'), (7, 'Miami')) AS s(id, city) ON h.id = s.id WHEN MATCHED THEN UPDATE SET city = s.city WHEN NOT MATCHED THEN INSERT (id, city) VALUES (s.id, s.city);",vt:'SELECT id, city FROM support_hubs ORDER BY id;',h:'<code>WHEN MATCHED THEN UPDATE SET …</code>, <code>WHEN NOT MATCHED THEN INSERT … VALUES …</code>, and a semicolon at the end.'},
/* ---------- DDL ---------- */
{id:'create-table',t:'CREATE TABLE',app:LISTX('notes','Internal notes'),tables:['notes'],steps:[
 {t:'Name the columns and their types',k:'change',q:'CREATE TABLE notes (\n  id INT IDENTITY(1,1) PRIMARY KEY,\n  ticket_id INT NOT NULL REFERENCES tickets(id),\n  body NVARCHAR(200) NOT NULL,\n  pinned BIT NOT NULL DEFAULT 0,\n  created DATETIME2 NOT NULL DEFAULT SYSDATETIME()\n);',aq:'SELECT * FROM notes;',p:`<p><b>DDL</b> (data definition language) creates and changes the structures: <code>CREATE</code>, <code>ALTER</code>, <code>DROP</code>.</p><p>Each column gets a name, a type and its rules. <code>IDENTITY(1,1)</code> numbers rows from 1 in steps of 1. <code>DEFAULT</code> fills a value in when the insert doesn't give one.</p>`},
 {t:'The defaults go to work',k:'change',q:"INSERT INTO notes (ticket_id, body)\nVALUES (112, N'Customer prefers email'),\n       (113, N'Waiting for a log file');\n\nSELECT id, ticket_id, body, pinned FROM notes;",p:`<p>Only two columns were given. <code>id</code>, <code>pinned</code> and <code>created</code> filled themselves in.</p>`},
 {t:'A column that computes itself',k:'change',q:"CREATE TABLE invoice_lines (\n  id INT IDENTITY(1,1) PRIMARY KEY,\n  hours INT NOT NULL,\n  rate DECIMAL(6,2) NOT NULL,\n  total AS (hours * rate)\n);\n\nINSERT INTO invoice_lines (hours, rate)\nVALUES (3, 20.50), (8, 14.00);\n\nSELECT * FROM invoice_lines;",tables:['invoice_lines'],app:LISTX('billing','Invoice lines'),p:`<p><code>total AS (hours * rate)</code> is a <b>computed column</b>: SQL Server works it out on read, so it can never disagree with the other two. Add <code>PERSISTED</code> to store the value.</p>`},
 {t:'Check what you built',q:"SELECT COLUMN_NAME, DATA_TYPE, IS_NULLABLE\nFROM INFORMATION_SCHEMA.COLUMNS\nWHERE TABLE_NAME = 'notes';",p:`<p>The catalog now lists your table. <code>EXEC sp_help 'notes';</code> shows the same plus the constraints: try it in the playground.</p>`}],
 task:'Create a table named skills with three columns: id (INT that numbers itself, primary key), agent_id (INT, required, references agents) and skill (VARCHAR(30), required).',st:'CREATE TABLE skills (\n  \n);',sol:'CREATE TABLE skills (id INT IDENTITY(1,1) PRIMARY KEY, agent_id INT NOT NULL REFERENCES agents(id), skill VARCHAR(30) NOT NULL);',vt:"INSERT INTO skills (agent_id, skill) VALUES (1, 'SQL'); SELECT s.id, s.agent_id, s.skill, c.is_identity, (SELECT COUNT(*) FROM INFORMATION_SCHEMA.TABLE_CONSTRAINTS WHERE TABLE_NAME = 'skills') AS rules FROM skills s CROSS JOIN sys.columns c WHERE c.object_id = OBJECT_ID('skills') AND c.name = 'id';",h:'<code>id INT IDENTITY(1,1) PRIMARY KEY, agent_id INT NOT NULL REFERENCES agents(id), skill VARCHAR(30) NOT NULL</code>'},
{id:'alter-table',t:'ALTER TABLE',app:LISTC,steps:[
 {t:'Add a column',k:'change',q:"ALTER TABLE customers\nADD plan_name VARCHAR(20) NOT NULL\n  DEFAULT 'free';",tables:['customers'],aq:'SELECT name, plan_name FROM customers;',p:`<p>The table already has rows, so a <code>NOT NULL</code> column needs a <code>DEFAULT</code>: that value goes into every existing row. Without a default, SQL Server refuses (error 4901).</p>`},
 {t:'Change a column’s type',k:'change',q:'ALTER TABLE customers\nALTER COLUMN city VARCHAR(60) NULL;',tables:['customers'],aq:"SELECT COLUMN_NAME, DATA_TYPE, CHARACTER_MAXIMUM_LENGTH AS max_length FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'customers';",p:`<p>Making text longer is always safe. Making it shorter fails if a stored value no longer fits. State <code>NULL</code> or <code>NOT NULL</code> every time, or the column may change without you noticing.</p>`},
 {t:'Add a rule to existing data',k:'change',q:'ALTER TABLE agents\nADD CONSTRAINT CK_agents_rate\n  CHECK (hourly_rate BETWEEN 5 AND 100);',tables:['agents'],app:SHELF,aq:'SELECT * FROM agents;',p:`<p>Give constraints a name, so error messages are readable and you can drop the rule later. SQL Server checks every stored row first and refuses the rule if one breaks it.</p>`},
 {t:'Remove a rule or a column',k:'change',q:'ALTER TABLE agents\nDROP CONSTRAINT CK_agents_rate;\n\nALTER TABLE agents\nDROP COLUMN hire_year;',tables:['agents'],app:SHELF,aq:'SELECT * FROM agents;',p:`<p>A column can't be dropped while a constraint or index uses it: drop those first. To rename, use a procedure: <code>EXEC sp_rename 'agents.lead', 'team_lead', 'COLUMN';</code></p>`}],
 task:'Add a column named email, VARCHAR(100), to customers. Then add a constraint named UQ_customers_name that makes customer names unique.',st:'ALTER TABLE customers\n',sol:'ALTER TABLE customers ADD email VARCHAR(100); ALTER TABLE customers ADD CONSTRAINT UQ_customers_name UNIQUE (name);',vt:"SELECT COLUMN_NAME AS part, DATA_TYPE + '(' + CAST(CHARACTER_MAXIMUM_LENGTH AS VARCHAR(5)) + ')' AS detail FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'customers' AND COLUMN_NAME = 'email' UNION ALL SELECT CONSTRAINT_NAME, CONSTRAINT_TYPE FROM INFORMATION_SCHEMA.TABLE_CONSTRAINTS WHERE CONSTRAINT_NAME = 'UQ_customers_name';",h:'Two statements: <code>ALTER TABLE customers ADD email VARCHAR(100);</code> and <code>ALTER TABLE customers ADD CONSTRAINT … UNIQUE (name);</code>'},
{id:'drop-truncate',t:'DELETE, TRUNCATE or DROP',app:LISTX('log','Import log'),setup:"CREATE TABLE import_log (id INT IDENTITY(1,1) PRIMARY KEY, line VARCHAR(40)); INSERT INTO import_log (line) VALUES ('read 120 rows'),('skipped 3 rows'),('wrote 117 rows'),('done');",tables:['import_log'],steps:[
 {t:'Three ways to remove',k:'idea',fig:()=>remove3(),p:`<p><code>DELETE</code> removes rows, <code>TRUNCATE</code> empties the table, <code>DROP</code> removes the table itself. They look similar and behave very differently.</p>`},
 {t:'DELETE picks rows',k:'change',q:"DELETE FROM import_log\nWHERE line LIKE 'skipped%';",aq:'SELECT * FROM import_log;',p:`<p><code>DELETE</code> can have a <code>WHERE</code>, fires triggers and logs every row. The identity counter carries on from where it was.</p>`},
 {t:'TRUNCATE empties it at once',k:'change',q:"TRUNCATE TABLE import_log;\n\nINSERT INTO import_log (line) VALUES ('fresh start');\n\nSELECT * FROM import_log;",p:`<p><code>TRUNCATE TABLE</code> has no <code>WHERE</code>. It frees whole pages instead of logging rows, so it's fast on huge tables, and it <b>resets the identity</b>: the new row is number 1 again.</p><p>It isn't allowed when a foreign key points at the table. Inside a transaction it can still be rolled back.</p>`},
 {t:'DROP removes the table',k:'change',q:'DROP TABLE IF EXISTS import_log;\n\nSELECT TABLE_NAME\nFROM INFORMATION_SCHEMA.TABLES;',tables:['support_hubs'],app:LISTX('tables','Tables left'),p:`<p>Structure, rows, indexes and permissions all go. <code>IF EXISTS</code> keeps a script from failing when the table isn't there, so it can be run twice.</p>`}],
 task:'Empty import_log with the statement that also resets the identity, then insert one row with the line new run.',st:'',sol:"TRUNCATE TABLE import_log; INSERT INTO import_log (line) VALUES ('new run');",vt:'SELECT id, line FROM import_log;',h:"<code>TRUNCATE TABLE import_log;</code> then an <code>INSERT</code>. With <code>DELETE</code> the new id would be 5."},
{id:'select-into',t:'SELECT INTO: a table from a query (CTAS)',app:LISTX('copies','New table'),steps:[
 {t:'Query in, table out',k:'change',q:"SELECT id, customer_id, opened\nINTO open_tickets_copy\nFROM tickets\nWHERE status = 'open';\n\nSELECT * FROM open_tickets_copy;",tables:['tickets','open_tickets_copy'],p:`<p>Other databases call this <b>CTAS</b>: <code>CREATE TABLE … AS SELECT</code>. SQL Server writes it as <code>SELECT … INTO new_table</code>. The new table gets its column names and types from the query.</p>`},
 {t:'Summary tables for reports',k:'change',q:"SELECT FORMAT(opened, 'yyyy-MM') AS month,\n  COUNT(*) AS tickets\nINTO monthly_tickets\nFROM tickets\nGROUP BY FORMAT(opened, 'yyyy-MM');\n\nSELECT * FROM monthly_tickets;",tables:['monthly_tickets'],app:BARX('reports','Tickets per month'),p:`<p>A heavy report can run once at night into a table, and the dashboard reads the small table all day. Every computed column needs an alias, because it becomes a column name.</p>`},
 {t:'Copy the shape, not the rows',k:'change',q:'SELECT *\nINTO agents_empty\nFROM agents\nWHERE 1 = 0;\n\nSELECT COUNT(*) AS rows_copied FROM agents_empty;',tables:['agents','agents_empty'],app:DASH,p:`<p><code>WHERE 1 = 0</code> is never true, so no rows match, but the table is still created with all its columns.</p>`},
 {t:'What doesn’t come along',k:'idea',fig:()=>ctas(),p:`<p><code>SELECT INTO</code> copies columns and rows. It does <b>not</b> copy the primary key, foreign keys, checks, defaults or indexes. Add the ones you need with <code>ALTER TABLE</code>.</p><p>The real <code>CREATE TABLE … AS SELECT</code> exists in Azure Synapse and Microsoft Fabric warehouses, not in SQL Server itself.</p>`}],
 task:'Create a table named busy_agents from a query: the agent and open_tickets of every agent with more than 7 open tickets.',st:'SELECT agent, open_tickets\n',sol:'SELECT agent, open_tickets INTO busy_agents FROM agents WHERE open_tickets > 7;',vt:'SELECT agent, open_tickets FROM busy_agents ORDER BY agent;',h:'<code>INTO busy_agents</code> goes between the column list and <code>FROM</code>.'},
{id:'normalization',t:'Normalization: a place for every fact',app:LISTC,tables:['customers'],steps:[
 {t:'One wide table',k:'idea',fig:()=>nforms(0),p:`<p>A spreadsheet-style table repeats the customer's city on every ticket. When Ava moves, you must find and change every copy. Miss one and the data disagrees with itself: an <b>update anomaly</b>.</p>`},
 {t:'1NF: one value per cell',k:'idea',fig:()=>nforms(1),p:`<p><b>First normal form</b>: no lists inside a cell. “Aisha, Isha” can't be joined, counted or indexed. Split it into rows.</p>`},
 {t:'2NF and 3NF: facts about the key only',k:'idea',fig:()=>nforms(2),p:`<p><b>Second</b> and <b>third normal form</b>: every column describes the table's key, the whole key and nothing but the key. City is a fact about the customer, not about the ticket, so it moves to <code>customers</code>.</p>`},
 {t:'The result: our help desk',q:'SELECT t.id, c.name, c.city, t.status\nFROM tickets t\nJOIN customers c ON c.id = t.customer_id;',tables:['tickets','customers'],app:ORD,p:`<p>Each fact is stored once, and a join puts the wide table back together whenever you need it. Reporting databases sometimes repeat data on purpose to read faster: that's <b>denormalization</b>, a choice you make after measuring.</p>`}],
 task:'Give cities their own table. Create a table named cities with id (INT that numbers itself, primary key) and name (VARCHAR(30), required, unique), then fill it with the distinct customer cities, leaving out NULL.',st:'CREATE TABLE cities (\n  \n);\n\nINSERT INTO cities (name)\n',sol:'CREATE TABLE cities (id INT IDENTITY(1,1) PRIMARY KEY, name VARCHAR(30) NOT NULL UNIQUE); INSERT INTO cities (name) SELECT DISTINCT city FROM customers WHERE city IS NOT NULL;',vt:"SELECT name, (SELECT COUNT(*) FROM INFORMATION_SCHEMA.TABLE_CONSTRAINTS WHERE TABLE_NAME = 'cities') AS rules FROM cities ORDER BY name;",h:'<code>INSERT INTO cities (name) SELECT DISTINCT city FROM customers WHERE city IS NOT NULL;</code>'},
/* ---------- CTEs, windows ---------- */
{id:'recursive-ctes',t:'Recursive CTEs',app:LISTX('numbers','Generated rows'),tables:['staff'],setup:"CREATE TABLE staff (id INT PRIMARY KEY, name VARCHAR(30), boss_id INT); INSERT INTO staff VALUES (1,'Priya Nair',NULL),(2,'Mara Quinn',1),(3,'Leo Hart',1),(4,'Aisha Rahman',2),(5,'Elena Novak',2),(6,'Bruno Costa',3),(7,'Tom Reyes',4);",steps:[
 {t:'A query that calls itself',q:'WITH n AS (\n  SELECT 1 AS num          -- anchor: start here\n  UNION ALL\n  SELECT num + 1 FROM n    -- repeat, one more\n  WHERE num < 5            -- until this is false\n)\nSELECT num FROM n;',tables:['staff'],p:`<p>A recursive CTE has two halves. The <b>anchor</b> runs once. The second half reads the CTE's own last result and adds more rows, again and again, until it returns none.</p>`},
 {t:'Walk an org chart',q:`WITH chart AS (
  SELECT id, name, 1 AS level
  FROM staff
  WHERE boss_id IS NULL
  UNION ALL
  SELECT s.id, s.name, c.level + 1
  FROM staff s
  JOIN chart c ON s.boss_id = c.id
)
SELECT level, name FROM chart
ORDER BY level, name;`,app:LISTX('org','Org chart'),p:`<p>Start with the person who has no boss. Each round joins the staff whose boss was found in the round before. You don't need to know how deep the tree goes.</p>`},
 {t:'Carry a path along',q:`WITH chart AS (
  SELECT id, CAST(name AS VARCHAR(200)) AS path
  FROM staff
  WHERE boss_id IS NULL
  UNION ALL
  SELECT s.id, CAST(c.path + ' > ' + s.name AS VARCHAR(200))
  FROM staff s
  JOIN chart c ON s.boss_id = c.id
)
SELECT path FROM chart ORDER BY path;`,app:LISTX('org','Org chart'),p:`<p>Each round can extend a value from the round before. Both halves must return exactly the same type, so both sides are cast to <code>VARCHAR(200)</code>.</p>`},
 {t:'Fill the empty months',q:`WITH m AS (
  SELECT 1 AS mon
  UNION ALL
  SELECT mon + 1 FROM m WHERE mon < 12
)
SELECT m.mon, COUNT(t.id) AS tickets
FROM m
LEFT JOIN tickets t ON MONTH(t.opened) = m.mon
GROUP BY m.mon
ORDER BY m.mon;`,tables:['tickets'],app:BARX('reports','Tickets per month'),p:`<p>Generate all 12 months, then <code>LEFT JOIN</code> the tickets. September shows 0 instead of being missing.</p><p class="note">SQL Server stops after 100 rounds unless you add <code>OPTION (MAXRECURSION 1000)</code>.</p>`}],
 task:'Use a recursive CTE to return the numbers 1 to 10 in one column.',st:'WITH n AS (\n  SELECT 1 AS num\n  UNION ALL\n  \n)\nSELECT num FROM n;',sol:'WITH n AS (SELECT 1 AS num UNION ALL SELECT num + 1 FROM n WHERE num < 10) SELECT num FROM n;',h:'The second half: <code>SELECT num + 1 FROM n WHERE num &lt; 10</code>'},
{id:'window-frames',t:'Window frames, FIRST_VALUE, NTILE',app:LISTX('csat','Survey trend'),steps:[
 {t:'A frame limits the window',q:`SELECT ticket_id, surveyed, score,
  AVG(1.0 * score) OVER (
    ORDER BY surveyed
    ROWS BETWEEN 2 PRECEDING AND CURRENT ROW
  ) AS avg_last_3
FROM csat;`,p:`<p>The <b>frame</b> says which rows around the current one take part. <code>ROWS BETWEEN 2 PRECEDING AND CURRENT ROW</code> is this row and the two before it: a moving average that smooths out single bad scores.</p>`},
 {t:'First and last in the group',q:`SELECT team, agent, hourly_rate,
  FIRST_VALUE(agent) OVER (
    PARTITION BY team ORDER BY hourly_rate DESC
  ) AS top_paid
FROM agents;`,p:`<p><code>FIRST_VALUE</code> brings the first row's value to every row of the group: the best-paid agent of each team next to each colleague.</p>`},
 {t:'The LAST_VALUE trap',q:`SELECT team, agent, hourly_rate,
  LAST_VALUE(agent) OVER (
    PARTITION BY team ORDER BY hourly_rate DESC
  ) AS wrong,
  LAST_VALUE(agent) OVER (
    PARTITION BY team ORDER BY hourly_rate DESC
    ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING
  ) AS lowest_paid
FROM agents;`,p:`<p>With <code>ORDER BY</code> and no frame, the window ends at the current row, so <code>LAST_VALUE</code> just returns the row itself. Spell out the full frame to see the real last row.</p>`},
 {t:'Split into equal groups',q:'SELECT agent, hourly_rate,\n  NTILE(4) OVER (ORDER BY hourly_rate DESC) AS quartile\nFROM agents;',p:`<p><code>NTILE(4)</code> deals the sorted rows into 4 equal buckets. Bucket 1 holds the top 25% of rates.</p>`}],
 task:'For every survey, show surveyed, score and the running average of the score so far (from the first survey up to this one). Keep the decimals.',st:'SELECT surveyed, score,\n  \nFROM csat;',sol:'SELECT surveyed, score, AVG(1.0 * score) OVER (ORDER BY surveyed ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW) AS running_avg FROM csat;',h:'<code>AVG(1.0 * score) OVER (ORDER BY surveyed ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW)</code>'},
{id:'gaps-and-islands',t:'Gaps and islands',app:LISTX('streaks','Streaks'),tables:['tickets'],steps:[
 {t:'Which months had tickets?',q:'SELECT DISTINCT MONTH(opened) AS mon\nFROM tickets\nORDER BY mon;',p:`<p>An <b>island</b> is a run of values with no hole in it, a <b>gap</b> is the hole. Streaks of active days, uptime, missing invoice numbers: they are all this problem.</p>`},
 {t:'The trick: subtract the row number',q:`WITH months AS (
  SELECT DISTINCT MONTH(opened) AS mon FROM tickets
)
SELECT mon,
  ROW_NUMBER() OVER (ORDER BY mon) AS rn,
  mon - ROW_NUMBER() OVER (ORDER BY mon) AS grp
FROM months;`,p:`<p>Within a run, the value and the row number both go up by 1, so their difference stays the same. After the hole, the difference jumps. That difference is a label for the island.</p>`},
 {t:'Group by that label',q:`WITH months AS (
  SELECT DISTINCT MONTH(opened) AS mon FROM tickets
), marked AS (
  SELECT mon, mon - ROW_NUMBER() OVER (ORDER BY mon) AS grp
  FROM months
)
SELECT MIN(mon) AS from_month, MAX(mon) AS to_month,
  COUNT(*) AS months
FROM marked
GROUP BY grp;`,p:`<p>One row per streak: January to August, then October to December. The same pattern works on dates, using <code>DATEADD(day, -rn, d)</code> instead of a subtraction.</p>`}],
 task:'Find the gaps: return the month numbers (1 to 12) in which no ticket was opened.',st:'SELECT value AS mon\nFROM GENERATE_SERIES(1, 12)\n',sol:'SELECT value AS mon FROM GENERATE_SERIES(1, 12) EXCEPT SELECT MONTH(opened) FROM tickets;',h:'All months <code>EXCEPT SELECT MONTH(opened) FROM tickets</code>. <code>GENERATE_SERIES</code> needs SQL Server 2022.'},
/* ---------- views and temp tables ---------- */
{id:'views',t:'Views: a saved query',app:ORD,tables:['tickets'],steps:[
 {t:'Save a query under a name',k:'change',q:"CREATE VIEW v_open_tickets AS\nSELECT t.id, c.name, t.opened, t.status\nFROM tickets t\nLEFT JOIN customers c ON c.id = t.customer_id\nWHERE t.status = 'open';",aq:'SELECT * FROM v_open_tickets;',p:`<p>A <b>view</b> is a stored <code>SELECT</code> with a name. It holds no rows of its own, only the query. Look at the <i>Saved objects</i> card: the view is in the database now.</p><p>Each column needs a name, and <code>ORDER BY</code> isn't allowed inside: sort when you read it.</p>`},
 {t:'Read it like a table',q:"SELECT id, name, opened, status\nFROM v_open_tickets\nWHERE opened >= '2025-11-01'\nORDER BY opened;",tables:['v_open_tickets'],p:`<p>You can filter, join and group a view like any table. The person writing this doesn't need to know about the join underneath.</p>`},
 {t:'It’s always up to date',k:'change',q:"UPDATE tickets\nSET status = 'resolved'\nWHERE id = 113;\n\nSELECT * FROM v_open_tickets;",tables:['tickets','v_open_tickets'],p:`<p>Ticket 113 is closed in the table, and it leaves the view at the same moment. A view is a window, not a copy.</p>`},
 {t:'Change it or remove it',k:'change',q:"CREATE OR ALTER VIEW v_open_tickets AS\nSELECT id, opened,\n  DATEDIFF(day, opened, '2025-12-31') AS days_open\nFROM tickets\nWHERE status = 'open';\nGO\nSELECT * FROM v_open_tickets\nORDER BY days_open DESC;",tables:['v_open_tickets'],app:LISTX('backlog','Oldest first'),p:`<p><code>CREATE OR ALTER</code> replaces the definition and keeps the permissions. <code>DROP VIEW v_open_tickets;</code> removes it; the tables are untouched.</p><p><code>GO</code> ends a batch. <code>CREATE VIEW</code> must be alone in its batch, so <code>GO</code> comes before anything else.</p>`}],
 task:'Create a view named v_team_load that shows each team and the sum of its open tickets. Name the columns team and total.',st:'CREATE VIEW v_team_load AS\n',sol:'CREATE VIEW v_team_load AS SELECT team, SUM(open_tickets) AS total FROM agents GROUP BY team;',vt:'SELECT team, total FROM v_team_load ORDER BY team;',h:'<code>CREATE VIEW v_team_load AS SELECT team, SUM(open_tickets) AS total … GROUP BY team;</code>'},
{id:'updatable-views',t:'Writing through a view',app:SHELF,tables:['agents'],steps:[
 {t:'A simple view can be updated',k:'change',q:"CREATE VIEW v_billing AS\nSELECT id, agent, team, open_tickets\nFROM agents\nWHERE team = 'Billing';\nGO\nUPDATE v_billing\nSET open_tickets = 0\nWHERE agent = 'Bruno Costa';",aq:'SELECT * FROM v_billing;',p:`<p>When a view reads one table and doesn't group, SQL Server can pass the change on to the real table. The row changed in <code>agents</code>.</p>`},
 {t:'Rows can fall out of the view',k:'change',q:"UPDATE v_billing\nSET team = 'Technical'\nWHERE agent = 'Elena Novak';\n\nSELECT * FROM v_billing;",p:`<p>Elena was in the view, you changed her team through the view, and now she's gone from it. That's allowed, but often a mistake.</p>`},
 {t:'WITH CHECK OPTION forbids it',k:'change',q:"CREATE OR ALTER VIEW v_billing AS\nSELECT id, agent, team, open_tickets\nFROM agents\nWHERE team = 'Billing'\nWITH CHECK OPTION;\nGO\nUPDATE v_billing\nSET team = 'Technical'\nWHERE agent = 'Bruno Costa';",aq:'SELECT * FROM v_billing;',p:`<p>With <code>WITH CHECK OPTION</code>, every change made through the view must leave the row inside the view. SQL Server refuses with error 550.</p>`},
 {t:'Some views are read-only',k:'change',q:'CREATE VIEW v_team_counts AS\nSELECT team, COUNT(*) AS agents\nFROM agents\nGROUP BY team;\nGO\nUPDATE v_team_counts\nSET agents = 9;',aq:'SELECT * FROM v_team_counts;',app:REP,p:`<p>What would “set the count to 9” even change? Views with <code>GROUP BY</code>, <code>DISTINCT</code> or aggregates can't be written to.</p><p class="note">An <b>indexed view</b> (a view with a unique clustered index) stores its rows and is kept up to date by SQL Server. It speeds up heavy totals and slows down writes.</p>`}],
 task:'Create a view named v_onboarding with the id, agent and open_tickets of Onboarding agents. Then, through the view, set open_tickets to 1 for Dev Malhotra.',st:'CREATE VIEW v_onboarding AS\n\nGO\n',sol:"CREATE VIEW v_onboarding AS SELECT id, agent, open_tickets FROM agents WHERE team = 'Onboarding';\nGO\nUPDATE v_onboarding SET open_tickets = 1 WHERE agent = 'Dev Malhotra';",vt:'SELECT id, agent, open_tickets FROM v_onboarding ORDER BY id;',h:'Create the view, <code>GO</code> on its own line, then <code>UPDATE v_onboarding SET …</code>'},
{id:'temp-tables',t:'Temporary tables',app:LISTX('report','Report'),steps:[
 {t:'A table just for you',k:'change',q:'CREATE TABLE #busy (\n  agent_id INT PRIMARY KEY,\n  agent VARCHAR(50),\n  open_tickets INT\n);\n\nINSERT INTO #busy\nSELECT id, agent, open_tickets\nFROM agents\nWHERE open_tickets >= 8;\n\nSELECT * FROM #busy;',tables:['agents','#busy'],p:`<p>A name that starts with <code>#</code> makes a <b>temporary table</b>. It lives in <code>tempdb</code>, only your session sees it, and it disappears when you disconnect.</p>`},
 {t:'Or straight from a query',k:'change',q:'SELECT w.agent_id, SUM(w.hours) AS hours\nINTO #hours\nFROM ticket_work w\nGROUP BY w.agent_id;\n\nSELECT * FROM #hours;',tables:['ticket_work','#hours'],p:`<p><code>SELECT … INTO #name</code> creates and fills it in one step. This is the usual way: the query decides the columns.</p>`},
 {t:'Use it again and again',q:'SELECT b.agent, b.open_tickets, h.hours\nFROM #busy b\nLEFT JOIN #hours h ON h.agent_id = b.agent_id\nORDER BY b.open_tickets DESC;',tables:['#busy','#hours'],p:`<p>Break a monster query into steps you can check one at a time. Unlike a CTE, a temp table can be read by many statements, can have indexes, and SQL Server knows how many rows it has.</p>`},
 {t:'Clean up',k:'change',q:"DROP TABLE IF EXISTS #busy, #hours;\n\nIF OBJECT_ID('tempdb..#busy') IS NULL\n  PRINT 'The temp tables are gone';",tables:['agents'],aq:'SELECT agent, open_tickets FROM agents;',p:`<p>Dropping is good manners, and it lets you run the script twice. A temp table made inside a stored procedure is dropped when the procedure ends.</p><p><code>##name</code> (two hashes) is a <b>global</b> temp table that every session can see. You rarely need one.</p>`}],
 task:'Put the id and customer_id of every ticket without a first reply into a temporary table named #waiting, then return each waiting customer’s name with the ticket id. Leave out tickets with no customer.',st:'SELECT id, customer_id\nINTO #waiting\n',sol:'SELECT id, customer_id INTO #waiting FROM tickets WHERE first_reply IS NULL; SELECT c.name, w.id FROM #waiting w JOIN customers c ON c.id = w.customer_id;',h:'First <code>SELECT … INTO #waiting FROM tickets WHERE first_reply IS NULL;</code>, then join <code>#waiting</code> to customers.'},
{id:'table-variables',t:'Table variables',app:LISTX('picks','Picked agents'),tables:['agents'],steps:[
 {t:'A table in a variable',q:"DECLARE @picked TABLE (\n  agent_id INT PRIMARY KEY,\n  reason VARCHAR(30)\n);\n\nINSERT INTO @picked VALUES (1, 'most senior'), (6, 'busiest'), (10, 'top rate');\n\nSELECT a.agent, p.reason\nFROM @picked p\nJOIN agents a ON a.id = p.agent_id;",p:`<p>A <b>table variable</b> is declared like any variable, with <code>TABLE (…)</code> as its type. Insert, update, delete and join work as usual.</p>`},
 {t:'It lasts one batch',q:"DECLARE @t TABLE (id INT);\nINSERT INTO @t VALUES (1);\nGO\nSELECT * FROM @t;",p:`<p>Variables end with their batch. After <code>GO</code> the name is unknown (error 1087). A <code>#temp</code> table would still be there.</p>`},
 {t:'Catch rows from OUTPUT',k:'change',q:"DECLARE @moved TABLE (id INT, old_status VARCHAR(20));\n\nUPDATE tickets\nSET status = 'resolved'\nOUTPUT deleted.id, deleted.status INTO @moved\nWHERE status = 'escalated';\n\nSELECT * FROM @moved;",tables:['tickets'],app:LISTX('moved','Changed tickets'),p:`<p>A common job for a table variable: hold a few rows you just changed, so the next statement can use them.</p><p class="note">Choose a table variable for a handful of rows. For thousands of rows a <code>#temp</code> table is usually faster, because SQL Server keeps statistics on it.</p>`}],
 task:'Declare a table variable named @teams with one column, team (VARCHAR(30)). Insert Billing and Technical, then return the agents (name and team) who work in those teams.',st:'DECLARE @teams TABLE (team VARCHAR(30));\n',sol:"DECLARE @teams TABLE (team VARCHAR(30)); INSERT INTO @teams VALUES ('Billing'), ('Technical'); SELECT a.agent, a.team FROM agents a JOIN @teams t ON t.team = a.team;",h:'<code>INSERT INTO @teams VALUES (…), (…);</code> then join agents to <code>@teams</code>.'},
{id:'which-one',t:'CTE, view, temp table: which one?',app:LISTX('load','Team load'),tables:['agents'],steps:[
 {t:'Compare them',k:'idea',fig:()=>which(),p:`<p>All of them give a query result a name. They differ in how long the name lives, who can see it, and whether the rows are stored.</p><p>Quick rule: used <b>once</b> in one query → CTE. Reused in <b>many queries</b> → view. A big step reused in <b>one script</b> → temp table.</p>`},
 {t:'As a CTE',q:'WITH team_load AS (\n  SELECT team, SUM(open_tickets) AS total\n  FROM agents\n  GROUP BY team\n)\nSELECT team, total\nFROM team_load\nWHERE total > 20;',p:`<p>The name exists for this one statement. Nothing is stored. If you mention the CTE twice, SQL Server runs it twice.</p>`},
 {t:'As a view',k:'change',q:'CREATE VIEW v_load AS\nSELECT team, SUM(open_tickets) AS total\nFROM agents\nGROUP BY team;\nGO\nSELECT team, total\nFROM v_load\nWHERE total > 20;',p:`<p>The definition is saved for everyone, and always reads live data. Put a rule that many reports share in a view, so there's one place to fix it.</p>`},
 {t:'As a temp table',k:'change',q:'SELECT team, SUM(open_tickets) AS total\nINTO #load\nFROM agents\nGROUP BY team;\n\nSELECT team, total FROM #load WHERE total > 20;\nSELECT MAX(total) AS highest FROM #load;',tables:['agents','#load'],p:`<p>The rows are really stored, so the sum runs once however many times you read it. The price: it's a snapshot, and won't notice later changes.</p>`}],
 task:'Using a CTE named busy that holds agents with more than 5 open tickets, return each team and how many busy agents it has.',st:'WITH busy AS (\n  \n)\n',sol:'WITH busy AS (SELECT team FROM agents WHERE open_tickets > 5) SELECT team, COUNT(*) AS busy_agents FROM busy GROUP BY team;',h:'<code>WITH busy AS (SELECT … WHERE open_tickets &gt; 5) SELECT team, COUNT(*) … GROUP BY team</code>'},
/* ---------- advanced queries ---------- */
{id:'apply',t:'CROSS APPLY and OUTER APPLY',app:LISTX('latest','Latest tickets'),tables:['customers','tickets'],steps:[
 {t:'The two latest tickets per customer',q:`SELECT c.name, x.id, x.opened
FROM customers c
CROSS APPLY (
  SELECT TOP 2 t.id, t.opened
  FROM tickets t
  WHERE t.customer_id = c.id
  ORDER BY t.opened DESC
) AS x;`,pick:{customers:'id IN (SELECT customer_id FROM tickets)',tickets:'customer_id IS NOT NULL'},p:`<p><code>APPLY</code> runs the inner query <b>once for each row</b> on its left, and the inner query can use that row's columns (<code>c.id</code>). A normal join can't do that. It's the cleanest way to write “top N per group”.</p>`},
 {t:'OUTER APPLY keeps everyone',q:`SELECT c.name, x.id AS last_ticket, x.status
FROM customers c
OUTER APPLY (
  SELECT TOP 1 t.id, t.status
  FROM tickets t
  WHERE t.customer_id = c.id
  ORDER BY t.opened DESC
) AS x;`,pick:{customers:'*',tickets:'customer_id IS NOT NULL'},p:`<p><code>CROSS APPLY</code> is like an inner join: no inner rows, no result. <code>OUTER APPLY</code> is like a left join: Ivan and Jade stay, with NULLs.</p>`},
 {t:'Name a calculation once',q:`SELECT a.agent, m.monthly, m.monthly * 12 AS yearly
FROM agents a
CROSS APPLY (
  SELECT a.hourly_rate * 160 AS monthly
) AS m
WHERE m.monthly > 3000;`,app:SHELF,p:`<p>You can't use a <code>SELECT</code> alias in <code>WHERE</code>. Put the calculation in an <code>APPLY</code> and its name works everywhere: in <code>SELECT</code>, <code>WHERE</code> and <code>ORDER BY</code>.</p>`},
 {t:'Split text into rows',q:`SELECT v.ticket_id, s.value AS tag
FROM (VALUES
  (101, 'login,password'),
  (112, 'billing')
) AS v(ticket_id, tags)
CROSS APPLY STRING_SPLIT(v.tags, ',') AS s;`,tables:['tickets'],app:LISTX('tags','Tags'),p:`<p><code>STRING_SPLIT</code> is a table function: it returns rows. <code>CROSS APPLY</code> calls it for each row, turning one comma-separated cell into several rows.</p>`}],
 task:'For every team, return the team and the agent with the highest hourly rate, using CROSS APPLY with TOP 1.',st:'SELECT t.team, x.agent\nFROM (SELECT DISTINCT team FROM agents) AS t\nCROSS APPLY (\n  \n) AS x;',sol:'SELECT t.team, x.agent FROM (SELECT DISTINCT team FROM agents) AS t CROSS APPLY (SELECT TOP 1 a.agent FROM agents a WHERE a.team = t.team ORDER BY a.hourly_rate DESC) AS x;',h:'Inside: <code>SELECT TOP 1 a.agent FROM agents a WHERE a.team = t.team ORDER BY a.hourly_rate DESC</code>'},
{id:'pivot-unpivot',t:'PIVOT and UNPIVOT',app:LISTX('matrix','Status by quarter'),tables:['tickets'],steps:[
 {t:'Rows you want as columns',q:"SELECT DATEPART(quarter, opened) AS q, status,\n  COUNT(*) AS n\nFROM tickets\nGROUP BY DATEPART(quarter, opened), status\nORDER BY q;",p:`<p>The numbers are right, but a manager wants one row per quarter and one column per status.</p>`},
 {t:'PIVOT turns them',q:`SELECT q, [resolved], [open], [escalated]
FROM (
  SELECT id, status, DATEPART(quarter, opened) AS q
  FROM tickets
) AS src
PIVOT (
  COUNT(id) FOR status IN ([resolved], [open], [escalated])
) AS p
ORDER BY q;`,p:`<p>Read it as: count the ids, spread them over <code>status</code>, make a column for each value in the list. Every other column of the source (<code>q</code>) becomes the row label, so feed <code>PIVOT</code> only the columns you need.</p>`},
 {t:'The CASE way does the same',q:`SELECT DATEPART(quarter, opened) AS q,
  SUM(CASE WHEN status = 'resolved' THEN 1 ELSE 0 END) AS resolved,
  SUM(CASE WHEN status = 'open' THEN 1 ELSE 0 END) AS [open],
  COUNT(*) AS total
FROM tickets
GROUP BY DATEPART(quarter, opened)
ORDER BY q;`,p:`<p>Many people prefer this: it's plain <code>GROUP BY</code>, works in every database, and lets you add a total or mix different calculations. Learn both; interviews ask for both.</p>`},
 {t:'UNPIVOT goes back',q:`SELECT agent, fact, amount
FROM (
  SELECT agent, hire_year, open_tickets
  FROM agents
  WHERE id <= 3
) AS src
UNPIVOT (
  amount FOR fact IN (hire_year, open_tickets)
) AS u;`,tables:['agents'],app:LISTX('facts','Facts'),p:`<p><code>UNPIVOT</code> turns columns into rows: useful for spreadsheets with a column per month. All the columns must have the same type, and NULLs are dropped.</p>`}],
 task:'With PIVOT, return one row that counts agents per team, with the columns Billing, Technical, Engineering and Onboarding in that order.',st:'SELECT [Billing], [Technical], [Engineering], [Onboarding]\nFROM (SELECT id, team FROM agents) AS src\nPIVOT (\n  \n) AS p;',sol:'SELECT [Billing], [Technical], [Engineering], [Onboarding] FROM (SELECT id, team FROM agents) AS src PIVOT (COUNT(id) FOR team IN ([Billing], [Technical], [Engineering], [Onboarding])) AS p;',h:'<code>COUNT(id) FOR team IN ([Billing], [Technical], …)</code>'},
{id:'rollup-cube',t:'ROLLUP, CUBE and GROUPING SETS',app:LISTX('totals','Totals'),tables:['agents'],steps:[
 {t:'Subtotals and a grand total',q:'SELECT team, lead, SUM(open_tickets) AS total\nFROM agents\nGROUP BY ROLLUP(team, lead);',p:`<p><code>ROLLUP(team, lead)</code> groups by team and lead, then by team alone, then by nothing. The extra rows are the subtotals and the grand total. NULL in a column means “all of them”.</p>`},
 {t:'Label the total rows',q:`SELECT
  CASE WHEN GROUPING(team) = 1 THEN 'All teams'
       ELSE team END AS team,
  COUNT(*) AS agents,
  SUM(open_tickets) AS total
FROM agents
GROUP BY ROLLUP(team)
ORDER BY GROUPING(team), team;`,p:`<p><code>GROUPING(team)</code> is 1 on a row where team was rolled up. It tells a total row apart from real data that happens to be NULL, and it sorts the grand total to the bottom.</p>`},
 {t:'CUBE: every combination',q:`SELECT status, DATEPART(quarter, opened) AS q,
  COUNT(*) AS n
FROM tickets
GROUP BY CUBE(status, DATEPART(quarter, opened));`,tables:['tickets'],p:`<p><code>CUBE(a, b)</code> gives totals by both, by a alone, by b alone, and overall: everything a cross-tab report needs.</p>`},
 {t:'GROUPING SETS: pick your own',q:`SELECT team, hire_year, COUNT(*) AS n
FROM agents
GROUP BY GROUPING SETS (
  (team),
  (hire_year),
  ()
);`,p:`<p>List exactly the groupings you want. One pass over the table replaces three queries glued together with <code>UNION ALL</code>.</p>`}],
 task:'Count tickets per status and add a grand total row, using ROLLUP. Return status and the count.',st:'SELECT status, COUNT(*) AS tickets\nFROM tickets\n',sol:'SELECT status, COUNT(*) AS tickets FROM tickets GROUP BY ROLLUP(status);',h:'<code>GROUP BY ROLLUP(status)</code>'},
{id:'json',t:'JSON in SQL Server',app:LISTX('api','API data'),tables:['customers'],steps:[
 {t:'Rows out as JSON',q:"SELECT id, name, city\nFROM customers\nWHERE city = 'Austin'\nFOR JSON PATH;",p:`<p>Web apps speak JSON. <code>FOR JSON PATH</code> turns the result into one JSON text: an array with an object per row. Column names become the keys.</p>`},
 {t:'Nested objects and lists',q:`SELECT c.id, c.name,
  (SELECT t.id, t.status
   FROM tickets t
   WHERE t.customer_id = c.id
   FOR JSON PATH) AS tickets
FROM customers c
WHERE c.id <= 2
FOR JSON PATH;`,tables:['customers','tickets'],p:`<p>A subquery with its own <code>FOR JSON PATH</code> becomes a nested array: each customer with their tickets, ready for the app, from a single query.</p>`},
 {t:'JSON in as rows',q:`DECLARE @j NVARCHAR(MAX) = N'[
  {"ticket": 112, "tag": "email", "urgent": true},
  {"ticket": 113, "tag": "billing"}
]';

SELECT ticket, tag, urgent
FROM OPENJSON(@j) WITH (
  ticket INT,
  tag VARCHAR(20),
  urgent BIT
);`,p:`<p><code>OPENJSON … WITH (…)</code> reads a JSON array as a table: name the keys and give them types. A missing key is NULL. Now you can join it or insert it.</p>`},
 {t:'Read one value',q:`DECLARE @j NVARCHAR(MAX) =
  N'{"user": {"name": "Ava", "langs": ["en", "hi"]}}';

SELECT JSON_VALUE(@j, '$.user.name') AS name,
  JSON_VALUE(@j, '$.user.langs[1]') AS second_lang,
  JSON_QUERY(@j, '$.user.langs') AS all_langs,
  ISJSON(@j) AS is_valid;`,app:DASH,p:`<p>A <b>path</b> starts at <code>$</code>, the whole document. <code>JSON_VALUE</code> returns one value, <code>JSON_QUERY</code> a whole object or array. List positions start at 0.</p>`}],
 task:'Return the id and agent of every Technical agent as one JSON text.',st:"SELECT id, agent\nFROM agents\n",sol:"SELECT id, agent FROM agents WHERE team = 'Technical' FOR JSON PATH;",h:'Add <code>FOR JSON PATH</code> at the very end.'},
/* ---------- T-SQL programming ---------- */
{id:'variables',t:'Variables',app:LISTX('script','Script output'),tables:['agents'],steps:[
 {t:'Declare, set, use',q:"DECLARE @team VARCHAR(30) = 'Billing';\nDECLARE @min INT = 5;\n\nSELECT agent, open_tickets\nFROM agents\nWHERE team = @team AND open_tickets > @min;",p:`<p>T-SQL is also a programming language. A <b>variable</b> starts with <code>@</code> and holds one value of a type. Change the value in one place and the whole script follows.</p><p>The <i>Run log</i> on the canvas shows each statement and what the variables held after it.</p>`},
 {t:'Fill it from a query',q:"DECLARE @open INT, @oldest DATE;\n\nSELECT @open = COUNT(*), @oldest = MIN(opened)\nFROM tickets\nWHERE status = 'open';\n\nPRINT CONCAT(@open, ' open, oldest from ', @oldest);",tables:['tickets'],p:`<p><code>SELECT @x = …</code> stores a query's value instead of returning rows. <code>PRINT</code> writes to the Messages pane.</p><p>If the query returns several rows, the variable keeps the last one. If it returns none, the variable keeps its old value.</p>`},
 {t:'Compute step by step',q:"DECLARE @total INT = (SELECT COUNT(*) FROM csat);\nDECLARE @happy INT = (\n  SELECT COUNT(*) FROM csat WHERE score >= 4\n);\nDECLARE @pct DECIMAL(5,1);\n\nSET @pct = 100.0 * @happy / @total;\n\nSELECT @happy AS happy, @total AS total, @pct AS csat_pct;",tables:['csat'],app:DASH,p:`<p><code>SET</code> gives a variable a new value. <code>SET @n += 1</code> is short for <code>SET @n = @n + 1</code>. The value is converted to the variable's type, so <code>DECIMAL(5,1)</code> rounds to one decimal.</p>`},
 {t:'How many rows did that touch?',k:'change',q:"UPDATE agents\nSET open_tickets = open_tickets + 1\nWHERE team = 'Technical';\n\nDECLARE @n INT = @@ROWCOUNT;\n\nPRINT CONCAT(@n, ' agents changed');",p:`<p><code>@@ROWCOUNT</code> is a built-in value: the rows affected by the statement just before. Save it right away, because the very next statement resets it.</p>`}],
 task:'Declare a variable @limit (INT) with the value 8 and use it to return the agent and open_tickets of agents with more open tickets than @limit.',st:'DECLARE @limit INT = 8;\n\n',sol:'DECLARE @limit INT = 8; SELECT agent, open_tickets FROM agents WHERE open_tickets > @limit;',h:'<code>WHERE open_tickets &gt; @limit</code>'},
{id:'if-while',t:'IF … ELSE and WHILE',app:LISTX('script','Script output'),tables:['tickets'],steps:[
 {t:'IF decides',q:"DECLARE @open INT = (\n  SELECT COUNT(*) FROM tickets WHERE status = 'open'\n);\n\nIF @open > 5\n  PRINT 'Call in extra help';\nELSE\n  PRINT CONCAT('All calm: ', @open, ' open');",p:`<p><code>IF</code> runs the next statement only when the condition is true, <code>ELSE</code> when it isn't. Unlike <code>CASE</code>, which returns a value inside a query, <code>IF</code> chooses which <b>statements</b> run.</p>`},
 {t:'BEGIN … END groups statements',k:'change',q:"IF EXISTS (\n  SELECT 1 FROM tickets\n  WHERE status = 'open' AND opened < '2025-11-15'\n)\nBEGIN\n  UPDATE tickets\n  SET status = 'escalated'\n  WHERE status = 'open' AND opened < '2025-11-15';\n\n  PRINT CONCAT(@@ROWCOUNT, ' old tickets escalated');\nEND\nELSE\n  PRINT 'Nothing to escalate';",p:`<p><code>IF</code> controls exactly one statement. To run several, wrap them in <code>BEGIN … END</code>. Forgetting it is a classic bug: the second statement then always runs.</p><p><code>IF EXISTS (…)</code> is the usual way to ask “is there any row like this?”.</p>`},
 {t:'WHILE repeats',q:"DECLARE @i INT = 1, @sum INT = 0;\n\nWHILE @i <= 5\nBEGIN\n  SET @sum += @i;\n  SET @i += 1;\nEND\n\nSELECT @sum AS sum_1_to_5;",tables:['support_hubs'],app:DASH,p:`<p><code>WHILE</code> tests the condition, runs the block, and tests again. Follow the run log to watch <code>@i</code> and <code>@sum</code> move. If you forget to change <code>@i</code>, it never ends.</p>`},
 {t:'A loop with a job: batches',k:'change',q:"DECLARE @rows INT = 1, @round INT = 0;\n\nWHILE @rows > 0\nBEGIN\n  DELETE TOP (4) FROM csat;\n  SET @rows = @@ROWCOUNT;\n  SET @round += 1;\n  IF @round > 10 BREAK;  -- safety stop\nEND\n\nPRINT CONCAT('Finished after ', @round, ' rounds');",tables:['csat'],p:`<p>Delete a few rows at a time until none are left. <code>BREAK</code> leaves the loop, <code>CONTINUE</code> jumps to the next round.</p><p class="note">Loops are for repeating a <b>process</b>. To change many rows, one set-based <code>UPDATE</code> beats a loop every time.</p>`}],
 task:'Declare @n INT = 1 and @result INT = 1. With a WHILE loop, double @result 10 times, then return @result.',st:'DECLARE @n INT = 1, @result INT = 1;\n\nWHILE \nBEGIN\n  \nEND\n\nSELECT @result AS result;',sol:'DECLARE @n INT = 1, @result INT = 1;\nWHILE @n <= 10\nBEGIN\n  SET @result = @result * 2;\n  SET @n += 1;\nEND;\nSELECT @result AS result;',h:'<code>WHILE @n &lt;= 10</code>, and inside the block both <code>SET @result = @result * 2;</code> and <code>SET @n += 1;</code>'},
{id:'error-handling',t:'TRY … CATCH and THROW',app:LISTX('script','Script output'),tables:['csat'],steps:[
 {t:'Catch the error',k:'change',q:"BEGIN TRY\n  INSERT INTO csat VALUES (101, 5, '2025-12-01');\n  PRINT 'Saved';\nEND TRY\nBEGIN CATCH\n  PRINT 'Not saved: ' + ERROR_MESSAGE();\nEND CATCH",p:`<p>Ticket 101 already has a survey, so the insert breaks the primary key. The error jumps straight to <code>CATCH</code>: <i>Saved</i> is never printed, and the script goes on instead of showing a red error.</p>`},
 {t:'Ask what went wrong',q:"BEGIN TRY\n  SELECT 1 / 0 AS oops;\nEND TRY\nBEGIN CATCH\n  SELECT ERROR_NUMBER() AS number,\n    ERROR_LINE() AS line,\n    ERROR_MESSAGE() AS message;\nEND CATCH",app:LISTX('errors','Error log'),p:`<p>Inside <code>CATCH</code>, these functions describe the error. A real application writes them to a log table.</p><p class="note">SQL Server Management Studio also shows an empty grid named <i>oops</i> first: the SELECT had started before it failed.</p>`},
 {t:'Raise your own error',k:'change',q:"DECLARE @score INT = 9;\n\nIF @score NOT BETWEEN 1 AND 5\n  THROW 50001, 'The score must be from 1 to 5.', 1;\n\nINSERT INTO csat VALUES (112, @score, '2025-12-01');",p:`<p><code>THROW number, message, state</code> stops the batch. Your own numbers start at 50000. The insert after it never runs.</p><p>You'll also see the older <code>RAISERROR('text', 16, 1)</code>, which doesn't stop the batch by itself.</p>`},
 {t:'The pattern for real work',k:'change',q:"BEGIN TRY\n  BEGIN TRANSACTION;\n\n  UPDATE agents SET open_tickets = 0 WHERE id = 1;\n  INSERT INTO csat VALUES (101, 5, '2025-12-01');\n\n  COMMIT;\nEND TRY\nBEGIN CATCH\n  IF @@TRANCOUNT > 0 ROLLBACK;\n  PRINT 'Undone: ' + ERROR_MESSAGE();\nEND CATCH",tables:['agents','csat'],p:`<p>The update works, the insert fails, and <code>CATCH</code> rolls <b>both</b> back: Aisha still has her 12 tickets. All or nothing, whatever fails.</p><p>End with <code>THROW;</code> in the <code>CATCH</code> to pass the same error on to the app.</p>`}],
 task:'Inside TRY, divide 10 by 0. In CATCH, return ERROR_NUMBER() as one column named error_number.',st:'BEGIN TRY\n  SELECT 10 / 0 AS x;\nEND TRY\n',sol:'BEGIN TRY\n  SELECT 10 / 0 AS x;\nEND TRY\nBEGIN CATCH\n  SELECT ERROR_NUMBER() AS error_number;\nEND CATCH',h:'<code>BEGIN CATCH SELECT ERROR_NUMBER() AS error_number; END CATCH</code>'},
{id:'dynamic-sql',t:'Dynamic SQL, safely',app:LISTX('script','Script output'),tables:['agents'],steps:[
 {t:'Build a query as text',q:"DECLARE @col SYSNAME = N'hourly_rate';\nDECLARE @sql NVARCHAR(MAX) =\n  N'SELECT agent, ' + QUOTENAME(@col)\n  + N' FROM agents ORDER BY ' + QUOTENAME(@col) + N' DESC;';\n\nPRINT @sql;\nEXEC sp_executesql @sql;",p:`<p>A variable can hold a value, but not a column or table name. When the user picks the column, you build the query as text and run it with <code>sp_executesql</code>.</p><p><code>QUOTENAME</code> wraps the name in brackets, so nobody can smuggle code in through it. <code>PRINT</code> the text first when something goes wrong.</p>`},
 {t:'The hole: SQL injection',q:"DECLARE @typed VARCHAR(100) = 'x'' OR 1 = 1 --';\nDECLARE @sql NVARCHAR(MAX) =\n  N'SELECT agent, lead FROM agents WHERE team = '''\n  + @typed + N''';';\n\nPRINT @sql;\nEXEC (@sql);",p:`<p>Someone typed <code>x' OR 1 = 1 --</code> into the search box. Glued into the text, it became part of the <b>code</b>: the condition is always true and every agent leaks out. This attack is still one of the most common on the web.</p>`},
 {t:'The fix: parameters',q:"DECLARE @typed VARCHAR(100) = 'x'' OR 1 = 1 --';\n\nEXEC sp_executesql\n  N'SELECT agent, lead FROM agents WHERE team = @team;',\n  N'@team VARCHAR(100)',\n  @team = @typed;",p:`<p>Now the text of the query is fixed and the value travels separately. SQL Server looks for a team literally named <code>x' OR 1 = 1 --</code> and finds none. <b>Values go in parameters, always.</b> App code follows the same rule.</p>`}],
 task:'Use sp_executesql with a parameter named @t (VARCHAR(30)) to return the agent column of the agents in team Billing.',st:"EXEC sp_executesql\n  N'SELECT agent FROM agents WHERE ',\n  N'@t VARCHAR(30)',\n  @t = '';",sol:"EXEC sp_executesql N'SELECT agent FROM agents WHERE team = @t;', N'@t VARCHAR(30)', @t = 'Billing';",h:"First text: <code>WHERE team = @t</code>. Last line: <code>@t = 'Billing'</code>"},
{id:'cursors',t:'Cursors, and why to avoid them',app:LISTX('script','Script output'),tables:['support_hubs'],steps:[
 {t:'One row at a time',q:"DECLARE @city VARCHAR(30);\nDECLARE hub_cursor CURSOR FAST_FORWARD FOR\n  SELECT city FROM support_hubs ORDER BY city;\n\nOPEN hub_cursor;\nFETCH NEXT FROM hub_cursor INTO @city;\n\nWHILE @@FETCH_STATUS = 0\nBEGIN\n  PRINT 'Visiting ' + @city;\n  FETCH NEXT FROM hub_cursor INTO @city;\nEND\n\nCLOSE hub_cursor;\nDEALLOCATE hub_cursor;",p:`<p>A <b>cursor</b> walks through a result one row at a time: declare, open, fetch until <code>@@FETCH_STATUS</code> is no longer 0, close, deallocate.</p>`},
 {t:'The slow way to update',k:'change',q:"DECLARE @id INT;\nDECLARE c CURSOR LOCAL FAST_FORWARD FOR\n  SELECT id FROM agents WHERE team = 'Billing';\nOPEN c;\nFETCH NEXT FROM c INTO @id;\nWHILE @@FETCH_STATUS = 0\nBEGIN\n  UPDATE agents SET open_tickets += 1 WHERE id = @id;\n  FETCH NEXT FROM c INTO @id;\nEND\nCLOSE c;\nDEALLOCATE c;",tables:['agents'],aq:'SELECT * FROM agents;',app:SHELF,p:`<p>Three agents, three separate updates, each with its own work. With a million rows this takes minutes or hours. Look at how long the run log is.</p>`},
 {t:'The set-based way',k:'change',q:"UPDATE agents\nSET open_tickets += 1\nWHERE team = 'Billing';",tables:['agents'],aq:'SELECT * FROM agents;',app:SHELF,p:`<p>One statement, one pass, same result. SQL thinks in <b>sets</b>: say what should be true, and let SQL Server find the fastest way.</p><p class="note">Fair uses for a cursor: calling a stored procedure once per row, or running a maintenance command for each database.</p>`}],
 task:'Do it the set-based way: with one UPDATE and no cursor, add 1 to the open_tickets of every agent in the Technical team.',st:'',sol:"UPDATE agents SET open_tickets += 1 WHERE team = 'Technical';",vt:'SELECT id, open_tickets FROM agents ORDER BY id;',h:"<code>UPDATE agents SET open_tickets += 1 WHERE team = 'Technical';</code>"},
/* ---------- procedures, functions, triggers ---------- */
{id:'stored-procedures',t:'Stored procedures',app:ORD,tables:['tickets'],steps:[
 {t:'Save statements under a name',k:'change',q:"CREATE PROCEDURE usp_open_tickets\nAS\nBEGIN\n  SET NOCOUNT ON;\n\n  SELECT t.id, c.name, t.opened, t.status\n  FROM tickets t\n  LEFT JOIN customers c ON c.id = t.customer_id\n  WHERE t.status = 'open'\n  ORDER BY t.opened;\nEND;",p:`<p>A <b>stored procedure</b> is a script saved in the database. Creating it runs nothing: look at the <i>Saved objects</i> card, the definition is stored and waiting.</p><p><code>SET NOCOUNT ON</code> turns off the “n rows affected” messages, a habit worth having.</p>`},
 {t:'Run it with EXEC',q:'EXEC usp_open_tickets;',p:`<p><code>EXEC name</code> runs it. The app sends this short text instead of the whole query, so the query can be improved without touching the app.</p><p>The run log shows the lines that ran inside the procedure.</p>`},
 {t:'Give it a parameter',k:'change',q:"CREATE OR ALTER PROCEDURE usp_tickets_by_status\n  @status VARCHAR(20)\nAS\nBEGIN\n  SET NOCOUNT ON;\n\n  SELECT id, opened, status\n  FROM tickets\n  WHERE status = @status;\nEND;\nGO\nEXEC usp_tickets_by_status 'escalated';",p:`<p><b>Parameters</b> are declared before <code>AS</code> and used like variables. One procedure now answers for any status.</p><p><code>GO</code> matters here: everything up to it belongs to the procedure. Without it, the <code>EXEC</code> would become part of the body.</p>`},
 {t:'Why teams use them',k:'idea',fig:()=>procwhy(),p:`<ul><li><b>One place</b> for a business rule, shared by every app.</li><li><b>Security</b>: users may run the procedure without any right to read the tables.</li><li><b>Safe</b> from SQL injection, because values arrive as parameters.</li><li><b>Fewer trips</b>: many statements, one call.</li></ul>`}],
 task:'Create a procedure named usp_team_agents with one parameter, @team VARCHAR(30), that returns the agent and hourly_rate of the agents in that team.',st:'CREATE PROCEDURE usp_team_agents\n  @team VARCHAR(30)\nAS\nBEGIN\n  \nEND;',sol:'CREATE PROCEDURE usp_team_agents\n  @team VARCHAR(30)\nAS\nBEGIN\n  SELECT agent, hourly_rate FROM agents WHERE team = @team;\nEND;',vt:"EXEC usp_team_agents 'Technical';",h:'Inside <code>BEGIN … END</code>: <code>SELECT agent, hourly_rate FROM agents WHERE team = @team;</code>'},
{id:'procedure-parameters',t:'Parameters: defaults, OUTPUT, RETURN',app:LISTX('calls','Call result'),tables:['agents'],steps:[
 {t:'Defaults make a parameter optional',k:'change',q:"CREATE PROCEDURE usp_find_agents\n  @team VARCHAR(30) = NULL,\n  @min_rate DECIMAL(5,2) = 0\nAS\nSELECT agent, team, hourly_rate\nFROM agents\nWHERE (@team IS NULL OR team = @team)\n  AND hourly_rate >= @min_rate;\nGO\nEXEC usp_find_agents @min_rate = 20;",p:`<p>Give a parameter a default and callers can leave it out. <code>@team IS NULL OR team = @team</code> means “no team given, so don't filter”.</p><p>Call with names, <code>@min_rate = 20</code>: it's readable, and the order doesn't matter.</p>`},
 {t:'OUTPUT sends a value back',k:'change',q:"CREATE PROCEDURE usp_team_stats\n  @team VARCHAR(30),\n  @agents INT OUTPUT,\n  @backlog INT OUTPUT\nAS\nSELECT @agents = COUNT(*), @backlog = SUM(open_tickets)\nFROM agents\nWHERE team = @team;\nGO\nDECLARE @a INT, @b INT;\nEXEC usp_team_stats 'Billing', @a OUTPUT, @b OUTPUT;\nSELECT @a AS agents, @b AS backlog;",app:DASH,p:`<p>An <code>OUTPUT</code> parameter works both ways: the procedure fills it and the caller reads it. Write <code>OUTPUT</code> in <b>both</b> places. Leave it out of the call and your variable stays NULL.</p>`},
 {t:'RETURN a status code',k:'change',q:"CREATE PROCEDURE usp_check_ticket @id INT\nAS\nBEGIN\n  IF NOT EXISTS (SELECT 1 FROM tickets WHERE id = @id)\n    RETURN 1;   -- not found\n  RETURN 0;     -- fine\nEND;\nGO\nDECLARE @rc INT;\nEXEC @rc = usp_check_ticket 999;\nSELECT @rc AS return_code;",tables:['tickets'],app:DASH,p:`<p><code>RETURN</code> ends the procedure and hands back one whole number. By convention 0 means success. Use it for a status, and <code>OUTPUT</code> or a result set for data.</p>`},
 {t:'Forget one and it tells you',q:"EXEC usp_team_stats @team = 'Billing';",p:`<p>A parameter without a default is required. SQL Server names the missing one: error 201.</p>`}],
 task:'Create a procedure named usp_count_status with an input @status VARCHAR(20) and an output @n INT that receives the number of tickets with that status.',st:'CREATE PROCEDURE usp_count_status\n  @status VARCHAR(20),\n  @n INT OUTPUT\nAS\n',sol:'CREATE PROCEDURE usp_count_status\n  @status VARCHAR(20),\n  @n INT OUTPUT\nAS\nSELECT @n = COUNT(*) FROM tickets WHERE status = @status;',vt:"DECLARE @x INT; EXEC usp_count_status 'resolved', @x OUTPUT; SELECT @x AS n;",h:'The body is one line: <code>SELECT @n = COUNT(*) FROM tickets WHERE status = @status;</code>'},
{id:'procedures-that-write',t:'A procedure that changes data',app:ORD,tables:['tickets','ticket_work','agents'],steps:[
 {t:'Check, write, commit',k:'change',q:`CREATE PROCEDURE usp_assign_ticket
  @ticket_id INT,
  @agent_id INT
AS
BEGIN
  SET NOCOUNT, XACT_ABORT ON;

  IF NOT EXISTS (SELECT 1 FROM tickets WHERE id = @ticket_id)
    THROW 50001, 'That ticket does not exist.', 1;

  BEGIN TRY
    BEGIN TRANSACTION;

    INSERT INTO ticket_work (ticket_id, agent_id, hours)
    VALUES (@ticket_id, @agent_id, 1);

    UPDATE agents
    SET open_tickets += 1
    WHERE id = @agent_id;

    COMMIT;
  END TRY
  BEGIN CATCH
    IF @@TRANCOUNT > 0 ROLLBACK;
    THROW;
  END CATCH
END;`,p:`<p>This is the shape of most procedures you'll meet at work: check the input, do the writes in one transaction, undo and pass on the error if anything fails.</p><p><code>XACT_ABORT ON</code> makes any run-time error doom the whole transaction, a safety net.</p>`},
 {t:'It works',k:'change',q:'EXEC usp_assign_ticket @ticket_id = 115, @agent_id = 4;',aq:"SELECT t.id, a.agent AS name, t.opened, t.status FROM tickets t JOIN ticket_work w ON w.ticket_id = t.id JOIN agents a ON a.id = w.agent_id WHERE t.status = 'open';",p:`<p>One call, two tables changed: a new <code>ticket_work</code> row (green) and Dev Malhotra's counter (yellow).</p>`},
 {t:'It protects the data',k:'change',q:'EXEC usp_assign_ticket @ticket_id = 115, @agent_id = 77;',aq:"SELECT t.id, a.agent AS name, t.opened, t.status FROM tickets t JOIN ticket_work w ON w.ticket_id = t.id JOIN agents a ON a.id = w.agent_id WHERE t.status = 'open';",p:`<p>There's no agent 77. The foreign key rejects the insert, <code>CATCH</code> rolls back, and <code>THROW</code> reports it. Neither table changed.</p>`}],
 task:'Create a procedure named usp_close_ticket with a parameter @id INT. If the ticket doesn’t exist, THROW error 50001 with the message No such ticket. Otherwise set its status to resolved.',st:"CREATE PROCEDURE usp_close_ticket\n  @id INT\nAS\nBEGIN\n  \nEND;",sol:"CREATE PROCEDURE usp_close_ticket\n  @id INT\nAS\nBEGIN\n  IF NOT EXISTS (SELECT 1 FROM tickets WHERE id = @id)\n    THROW 50001, 'No such ticket', 1;\n  UPDATE tickets SET status = 'resolved' WHERE id = @id;\nEND;",vt:"BEGIN TRY EXEC usp_close_ticket 999; END TRY BEGIN CATCH PRINT ERROR_MESSAGE(); IF ERROR_NUMBER() <> 50001 THROW 50002, 'The procedure must throw error 50001 when the ticket does not exist.', 1; END CATCH; EXEC usp_close_ticket 112; SELECT id, status FROM tickets ORDER BY id;",h:"<code>IF NOT EXISTS (…) THROW 50001, 'No such ticket', 1;</code> then the <code>UPDATE</code>."},
{id:'scalar-functions',t:'Scalar functions',app:SHELF,tables:['agents'],steps:[
 {t:'Your own function',k:'change',q:"CREATE FUNCTION dbo.fn_pay_band (@rate DECIMAL(5,2))\nRETURNS VARCHAR(10)\nAS\nBEGIN\n  DECLARE @band VARCHAR(10);\n\n  IF @rate < 12 SET @band = 'junior';\n  ELSE IF @rate < 20 SET @band = 'mid';\n  ELSE SET @band = 'senior';\n\n  RETURN @band;\nEND;",aq:'SELECT agent, team, hourly_rate FROM agents;',p:`<p>A <b>scalar function</b> takes values and returns one value. It must end with <code>RETURN</code>, and it can't change data.</p>`},
 {t:'Use it inside a query',q:'SELECT agent, team, hourly_rate,\n  dbo.fn_pay_band(hourly_rate) AS band\nFROM agents;',p:`<p>Call it like <code>UPPER</code> or <code>ROUND</code>, but always with its schema: <code>dbo.fn_pay_band</code>. It runs once for every row.</p>`},
 {t:'It can read tables too',k:'change',q:"CREATE FUNCTION dbo.fn_ticket_count (@customer_id INT)\nRETURNS INT\nAS\nBEGIN\n  RETURN (\n    SELECT COUNT(*) FROM tickets\n    WHERE customer_id = @customer_id\n  );\nEND;\nGO\nSELECT name, dbo.fn_ticket_count(id) AS tickets\nFROM customers;",tables:['customers','tickets'],app:BARX('customers','Tickets per customer'),p:`<p>Convenient, but this runs a query <b>for each customer</b>: 10 customers, 10 counts. On big tables a join with <code>GROUP BY</code>, or the inline functions in the next lesson, are much faster.</p>`},
 {t:'Function or procedure?',k:'idea',fig:()=>fnproc(),p:`<p>A <b>function</b> is for computing something you use inside a query. A <b>procedure</b> is for doing something: it can change data, use transactions and return several results, but you can't call it in a <code>SELECT</code>.</p>`}],
 task:'Create a function dbo.fn_yearly that takes @rate DECIMAL(5,2) and returns DECIMAL(10,2): the yearly pay for 2000 hours.',st:'CREATE FUNCTION dbo.fn_yearly (@rate DECIMAL(5,2))\nRETURNS DECIMAL(10,2)\nAS\nBEGIN\n  \nEND;',sol:'CREATE FUNCTION dbo.fn_yearly (@rate DECIMAL(5,2))\nRETURNS DECIMAL(10,2)\nAS\nBEGIN\n  RETURN @rate * 2000;\nEND;',vt:'SELECT agent, dbo.fn_yearly(hourly_rate) AS yearly FROM agents ORDER BY id;',h:'<code>RETURN @rate * 2000;</code>'},
{id:'table-functions',t:'Table functions',app:ORD,tables:['tickets'],steps:[
 {t:'A view with parameters',k:'change',q:"CREATE FUNCTION dbo.fn_customer_tickets (@customer_id INT)\nRETURNS TABLE\nAS\nRETURN (\n  SELECT id, opened, status\n  FROM tickets\n  WHERE customer_id = @customer_id\n);\nGO\nSELECT * FROM dbo.fn_customer_tickets(1);",p:`<p>An <b>inline table function</b> returns a whole result from a single <code>SELECT</code>. Think of it as a view that takes parameters. SQL Server folds it into your query, so it's fast.</p>`},
 {t:'Call it for every row',q:"SELECT c.name, f.id, f.opened, f.status\nFROM customers c\nCROSS APPLY dbo.fn_customer_tickets(c.id) AS f\nWHERE c.city = 'Austin';",tables:['customers','tickets'],p:`<p><code>CROSS APPLY</code> passes each customer's id to the function and joins the rows that come back. This pair replaces a lot of copy-pasted subqueries.</p>`},
 {t:'When one SELECT isn’t enough',k:'change',q:"CREATE FUNCTION dbo.fn_days (@from DATE, @days INT)\nRETURNS @list TABLE (day_date DATE, day_name VARCHAR(10))\nAS\nBEGIN\n  DECLARE @i INT = 0;\n  WHILE @i < @days\n  BEGIN\n    INSERT INTO @list\n    VALUES (DATEADD(day, @i, @from),\n            DATENAME(weekday, DATEADD(day, @i, @from)));\n    SET @i += 1;\n  END;\n  RETURN;\nEND;\nGO\nSELECT * FROM dbo.fn_days('2025-12-29', 5);",tables:['support_hubs'],app:LISTX('days','Calendar'),p:`<p>A <b>multi-statement</b> table function fills a table variable step by step, then returns it. It's more flexible and slower: SQL Server can't see inside it when it plans the query. Prefer the inline kind when you can.</p>`}],
 task:'Create an inline table function dbo.fn_team that takes @team VARCHAR(30) and returns the id, agent and open_tickets of that team’s agents.',st:'CREATE FUNCTION dbo.fn_team (@team VARCHAR(30))\nRETURNS TABLE\nAS\nRETURN (\n  \n);',sol:'CREATE FUNCTION dbo.fn_team (@team VARCHAR(30))\nRETURNS TABLE\nAS\nRETURN (\n  SELECT id, agent, open_tickets FROM agents WHERE team = @team\n);',vt:"SELECT id, agent, open_tickets FROM dbo.fn_team('Engineering') AS f ORDER BY id;",h:'One <code>SELECT</code> with <code>WHERE team = @team</code> inside <code>RETURN ( … )</code>.'},
{id:'triggers',t:'Triggers',app:LISTX('audit','Audit log'),setup:'CREATE TABLE status_log (id INT IDENTITY(1,1) PRIMARY KEY, ticket_id INT, old_status VARCHAR(20), new_status VARCHAR(20));',tables:['tickets','status_log'],steps:[
 {t:'Code that runs by itself',k:'change',q:"CREATE TRIGGER trg_ticket_status\nON tickets\nAFTER UPDATE\nAS\nBEGIN\n  SET NOCOUNT ON;\n\n  INSERT INTO status_log (ticket_id, old_status, new_status)\n  SELECT d.id, d.status, i.status\n  FROM deleted d\n  JOIN inserted i ON i.id = d.id\n  WHERE i.status <> d.status;\nEND;",aq:'SELECT * FROM status_log;',p:`<p>A <b>trigger</b> belongs to a table and runs whenever rows there are inserted, updated or deleted. Nobody calls it.</p><p>Inside, <code>deleted</code> holds the rows as they were and <code>inserted</code> as they are now.</p>`},
 {t:'It fires on every update',k:'change',q:"UPDATE tickets\nSET status = 'resolved'\nWHERE status = 'escalated';",aq:'SELECT * FROM status_log;',p:`<p>You only updated <code>tickets</code>, and two rows appeared in <code>status_log</code>.</p><p>The trigger ran <b>once for the statement</b>, not once per row. That's why it joins <code>inserted</code> and <code>deleted</code> instead of reading a single value into a variable: the most common trigger bug.</p>`},
 {t:'A trigger can refuse',k:'change',q:"CREATE TRIGGER trg_keep_surveys\nON csat\nAFTER DELETE\nAS\nBEGIN\n  ROLLBACK TRANSACTION;\n  THROW 50010, 'Surveys are kept for audit.', 1;\nEND;\nGO\nDELETE FROM csat WHERE score = 1;",tables:['csat'],aq:'SELECT * FROM csat;',app:LISTX('csat','Surveys'),p:`<p>A trigger runs inside the same transaction as the statement, so it can undo it. The delete is rolled back and the app gets your message.</p><p>If a <code>CHECK</code> or a foreign key can express the rule, use that instead: it's faster and easier to see.</p>`},
 {t:'Use with care',q:'SELECT name, is_disabled\nFROM sys.triggers;',tables:['tickets'],app:LISTX('triggers','Triggers in this database'),p:`<p>Triggers are invisible to whoever writes the <code>UPDATE</code>. Keep them short, and document them. Good uses: audit logs and history tables. Switch one off for a bulk load with <code>ALTER TABLE tickets DISABLE TRIGGER trg_ticket_status;</code></p>`}],
 task:'Create an AFTER INSERT trigger named trg_new_ticket on tickets that adds a row to status_log for every new ticket: ticket_id is the new id, old_status is NULL, new_status is its status.',st:'CREATE TRIGGER trg_new_ticket\nON tickets\nAFTER INSERT\nAS\nBEGIN\n  \nEND;',sol:'CREATE TRIGGER trg_new_ticket\nON tickets\nAFTER INSERT\nAS\nBEGIN\n  INSERT INTO status_log (ticket_id, old_status, new_status)\n  SELECT id, NULL, status FROM inserted;\nEND;',vt:"INSERT INTO tickets VALUES (201, 1, '2025-12-20', 'open', NULL), (202, 2, '2025-12-21', 'duplicate', NULL); SELECT ticket_id, old_status, new_status FROM status_log ORDER BY ticket_id;",h:'<code>INSERT INTO status_log (…) SELECT id, NULL, status FROM inserted;</code> It must handle several rows at once.'},
/* ---------- transactions ---------- */
{id:'savepoints',t:'Savepoints and nested transactions',app:SHELF,tables:['agents'],steps:[
 {t:'Undo only part of the work',k:'change',q:"BEGIN TRANSACTION;\n\nUPDATE agents SET open_tickets = 0 WHERE id = 1;\n\nSAVE TRANSACTION before_bruno;\n\nUPDATE agents SET open_tickets = 99 WHERE id = 2;\n\nROLLBACK TRANSACTION before_bruno;\n\nCOMMIT;",aq:'SELECT * FROM agents;',p:`<p><code>SAVE TRANSACTION name</code> drops a marker. <code>ROLLBACK TRANSACTION name</code> goes back to the marker and no further. Aisha's change is kept, Bruno's is undone.</p>`},
 {t:'Nested BEGIN only counts',k:'change',q:"BEGIN TRANSACTION;\nPRINT @@TRANCOUNT;      -- 1\n\n  BEGIN TRANSACTION;\n  PRINT @@TRANCOUNT;    -- 2\n  UPDATE agents SET open_tickets = 50 WHERE id = 3;\n  COMMIT;               -- only counts down to 1\n\nROLLBACK;               -- undoes everything\nPRINT @@TRANCOUNT;      -- 0",aq:'SELECT * FROM agents;',p:`<p><code>@@TRANCOUNT</code> counts open transactions. An inner <code>COMMIT</code> only lowers the count: nothing is final until the <b>outer</b> one commits. A plain <code>ROLLBACK</code> undoes all levels at once.</p>`},
 {t:'XACT_ABORT: stop on any error',k:'change',q:"SET XACT_ABORT ON;\n\nBEGIN TRANSACTION;\nUPDATE agents SET open_tickets = 0;\nINSERT INTO csat VALUES (101, 5, '2025-12-01');\nCOMMIT;",tables:['agents'],aq:'SELECT * FROM agents;',p:`<p>By default, a failed insert ends only that statement: the script carries on and commits the rest. With <code>XACT_ABORT ON</code>, any error rolls the whole transaction back and stops. Remove the first line and run it again to see the difference.</p>`}],
 task:'In one transaction, set agent 5’s open_tickets to 1, save a savepoint named s1, delete all rows from csat, roll back to s1, and commit.',st:'BEGIN TRANSACTION;\n\n\nCOMMIT;',sol:'BEGIN TRANSACTION; UPDATE agents SET open_tickets = 1 WHERE id = 5; SAVE TRANSACTION s1; DELETE FROM csat; ROLLBACK TRANSACTION s1; COMMIT;',vt:'SELECT (SELECT open_tickets FROM agents WHERE id = 5) AS agent_5, (SELECT COUNT(*) FROM csat) AS surveys, @@TRANCOUNT AS still_open;',h:'<code>SAVE TRANSACTION s1;</code> … <code>ROLLBACK TRANSACTION s1;</code>'},
{id:'isolation-levels',t:'Isolation levels',app:DASH,tables:['agents'],steps:[
 {t:'Dirty read',k:'idea',fig:()=>iso(0),p:`<p>Two people use the database at once. If B can see A's change <b>before</b> it's committed, and A then rolls back, B has read something that never happened. Only <code>READ UNCOMMITTED</code> (and the <code>NOLOCK</code> hint) allows it.</p>`},
 {t:'Non-repeatable read',k:'idea',fig:()=>iso(1),p:`<p>B reads the same row twice in one transaction and gets two different answers, because A committed in between. This can happen under <code>READ COMMITTED</code>, SQL Server's default.</p>`},
 {t:'Phantom rows',k:'idea',fig:()=>iso(2),p:`<p>B counts twice, and the second time there's a new row: a phantom. <code>REPEATABLE READ</code> locks the rows it read, but not the gap where a new row can appear. <code>SERIALIZABLE</code> locks the range too.</p>`},
 {t:'Choose the level',k:'idea',fig:()=>iso(3),p:`<p>Higher levels are safer and make people wait longer. <code>SNAPSHOT</code> takes another route: readers get a consistent older version and don't block writers. Many systems switch on <code>READ_COMMITTED_SNAPSHOT</code> for the whole database (Azure SQL does by default).</p><p>Set it per session: <code>SET TRANSACTION ISOLATION LEVEL SNAPSHOT;</code></p>`}],
 task:'Set the isolation level to REPEATABLE READ, then in a transaction return the total open_tickets of the Billing team, and commit.',st:'SET TRANSACTION ISOLATION LEVEL ;\nBEGIN TRANSACTION;\n\nCOMMIT;',sol:"SET TRANSACTION ISOLATION LEVEL REPEATABLE READ; BEGIN TRANSACTION; SELECT SUM(open_tickets) AS total FROM agents WHERE team = 'Billing'; COMMIT;",h:'<code>SET TRANSACTION ISOLATION LEVEL REPEATABLE READ;</code>, then <code>SELECT SUM(open_tickets) …</code> between <code>BEGIN TRANSACTION</code> and <code>COMMIT</code>.'},
{id:'locks-deadlocks',t:'Locks, blocking and deadlocks',app:DASH,tables:['agents'],steps:[
 {t:'Writers make others wait',k:'idea',fig:()=>lock(0),p:`<p>An <code>UPDATE</code> takes an <b>exclusive lock</b> on the row until the transaction ends. Anyone else who needs that row waits. That's <b>blocking</b>: normal when it's short, painful when a transaction stays open.</p>`},
 {t:'A deadlock: both wait forever',k:'idea',fig:()=>lock(1),p:`<p>A holds row 1 and wants row 2. B holds row 2 and wants row 1. Neither can move. SQL Server notices within seconds, picks a <b>victim</b>, rolls it back and gives it error <b>1205</b>.</p>`},
 {t:'The fix: same order everywhere',k:'idea',fig:()=>lock(2),p:`<p>If everyone locks the rows in the same order, the second one simply waits its turn. Also: keep transactions short, never wait for a user inside one, index the columns you search by so fewer rows get locked, and let the app <b>retry</b> on error 1205.</p>`},
 {t:'Update without a race',k:'change',q:"UPDATE agents\nSET open_tickets = open_tickets + 1\nOUTPUT inserted.open_tickets AS new_value\nWHERE id = 6;",tables:['agents'],p:`<p>Reading a counter, adding 1 in the app and writing it back loses updates when two users do it at once. One <code>UPDATE</code> that reads and writes in the same statement can't be interrupted halfway.</p>`}],
 task:'In one statement, take 1 off agent 9’s open_tickets and return the new value.',st:'UPDATE agents\n',sol:'UPDATE agents SET open_tickets = open_tickets - 1 OUTPUT inserted.open_tickets WHERE id = 9;',h:'<code>SET open_tickets = open_tickets - 1 OUTPUT inserted.open_tickets WHERE id = 9</code>'},
/* ---------- performance ---------- */
{id:'indexes',t:'Indexes: finding rows fast',app:LISTX('events','Events'),big:1,setup:"SELECT value AS id, value % 200 + 1 AS customer_id, DATEADD(hour, value, '2025-01-01') AS created, CHOOSE(value % 4 + 1, 'view', 'reply', 'close', 'open') AS kind INTO events FROM GENERATE_SERIES(1, 2000);\nALTER TABLE events ADD CONSTRAINT PK_events PRIMARY KEY (id);",tables:['events'],steps:[
 {t:'Without an index: read everything',plan:1,q:'SELECT id, kind\nFROM events\nWHERE customer_id = 42;',p:`<p><code>events</code> has 2,000 rows. Nothing tells SQL Server where customer 42's rows are, so it reads <b>all of them</b> to find 10. Look at the <i>Plan</i> card: a <b>scan</b>.</p>`},
 {t:'Create the index',k:'change',plan:1,q:'CREATE INDEX ix_events_customer\nON events (customer_id);\nGO\nSELECT id, kind\nFROM events\nWHERE customer_id = 42;',p:`<p>An <b>index</b> is a sorted copy of the column with a pointer to each row, like the index at the back of a book. The same query now does a <b>seek</b>: straight to the 10 rows.</p>`},
 {t:'How it finds a row: the B-tree',k:'idea',fig:()=>btree(),p:`<p>The index is a tree. From the top, each page says which page to read next. Even with 10 million rows it's only 3 or 4 steps to any value.</p><p>The <b>clustered index</b> (usually the primary key) <i>is</i> the table, sorted by the key: one per table. A <b>nonclustered index</b> is an extra structure beside it: you can have many.</p>`},
 {t:'What to index',plan:1,q:'SELECT id, created\nFROM events\nWHERE id = 1234;',p:`<p>The primary key already has an index. Good candidates for more: foreign keys, and columns you often filter, join or sort by.</p><p>Each index takes space and must be updated on every insert, update and delete. Add the ones your slow queries need, not one on every column.</p>`}],
 task:'Create an index named ix_events_kind on the kind column of events.',st:'CREATE INDEX ',sol:'CREATE INDEX ix_events_kind ON events (kind);',vt:"SELECT name, type_desc FROM sys.indexes WHERE object_id = OBJECT_ID('events') ORDER BY name;",h:'<code>CREATE INDEX name ON table (column);</code>'},
{id:'covering-indexes',t:'Composite and covering indexes',app:LISTX('events','Events'),big:1,setup:"SELECT value AS id, value % 200 + 1 AS customer_id, DATEADD(hour, value, '2025-01-01') AS created, CHOOSE(value % 4 + 1, 'view', 'reply', 'close', 'open') AS kind INTO events FROM GENERATE_SERIES(1, 2000);\nALTER TABLE events ADD CONSTRAINT PK_events PRIMARY KEY (id);\nCREATE INDEX ix_customer ON events (customer_id);",tables:['events'],steps:[
 {t:'The key lookup',plan:1,q:'SELECT customer_id, created, kind\nFROM events\nWHERE customer_id = 42;',p:`<p>The index finds the rows, but it only stores <code>customer_id</code>. For <code>created</code> and <code>kind</code>, SQL Server goes back to the table for every row: a <b>key lookup</b>. Fine for 10 rows, expensive for 10,000.</p>`},
 {t:'INCLUDE makes it covering',k:'change',plan:1,q:'CREATE INDEX ix_customer_covering\nON events (customer_id)\nINCLUDE (created, kind);\nGO\nDROP INDEX ix_customer ON events;\nGO\nSELECT customer_id, created, kind\nFROM events\nWHERE customer_id = 42;',p:`<p><code>INCLUDE</code> stores extra columns in the index. Now it holds everything the query needs: a <b>covering index</b>. The lookup is gone.</p>`},
 {t:'Column order matters',k:'change',plan:1,q:"CREATE INDEX ix_kind_created\nON events (kind, created);\nGO\nSELECT id, created\nFROM events\nWHERE kind = 'close' AND created >= '2025-03-01';",p:`<p>A <b>composite</b> index is sorted by the first column, then the second, like a phone book by last name then first name. Put columns tested with <code>=</code> first and the range column last.</p>`},
 {t:'The first column can’t be skipped',plan:1,q:"SELECT id, kind\nFROM events\nWHERE created >= '2025-03-20';",p:`<p>Finding everyone called “Anna” in a phone book means reading the whole book. A search on <code>created</code> alone can't seek in an index that starts with <code>kind</code>, so it's a scan.</p>`}],
 task:'Queries filter events on customer_id and kind (both with =) and return created. Create one index named ix_cover that covers them: customer_id and kind as the key, created as an included column.',st:'CREATE INDEX ix_cover\nON events (\n',sol:'CREATE INDEX ix_cover ON events (customer_id, kind) INCLUDE (created);',verify:"SELECT m.name AS index_name, i.name AS column_name FROM sqlite_master m JOIN pragma_index_info(m.name) i WHERE m.type = 'index' AND m.name = 'ix_cover' ORDER BY i.seqno",h:'<code>ON events (customer_id, kind) INCLUDE (created)</code>'},
{id:'sargable',t:'Queries that can use an index',app:LISTX('events','Events'),big:1,setup:"SELECT value AS id, value % 200 + 1 AS customer_id, DATEADD(hour, value, '2025-01-01') AS created, CONCAT('EV-', value) AS code INTO events FROM GENERATE_SERIES(1, 2000);\nALTER TABLE events ADD CONSTRAINT PK_events PRIMARY KEY (id);\nCREATE INDEX ix_created ON events (created) INCLUDE (code);\nCREATE INDEX ix_code ON events (code);",tables:['events'],steps:[
 {t:'A function hides the column',plan:1,q:'SELECT id, created\nFROM events\nWHERE MONTH(created) = 2;',p:`<p>There's an index on <code>created</code>, but the query asks about <code>MONTH(created)</code>, which isn't in it. SQL Server must compute the month for <b>every</b> row: a scan.</p>`},
 {t:'Rewrite it as a range',plan:1,q:"SELECT id, created\nFROM events\nWHERE created >= '2025-02-01'\n  AND created < '2025-03-01';",p:`<p>Same rows, but now the bare column is compared with fixed values, so the index can <b>seek</b> to 1 February and stop at 1 March. Such a condition is called <b>sargable</b> (Search ARGument able).</p>`},
 {t:'LIKE: anchor the start',plan:1,q:"SELECT id, code\nFROM events\nWHERE code LIKE '%99';",p:`<p>A pattern that starts with <code>%</code> can match anywhere, so every row is read. <code>LIKE 'EV-19%'</code> can use the index in SQL Server, because the beginning is known.</p>`},
 {t:'The checklist',k:'idea',fig:()=>sarg(),p:`<p>Keep the column alone on its side of the comparison. Move the maths, the functions and the conversions to the other side.</p>`}],
 task:'Rewrite this so it can use the index on created, and returns the same rows: SELECT id FROM events WHERE YEAR(created) = 2025 AND MONTH(created) = 1;',st:'SELECT id\nFROM events\nWHERE ',sol:"SELECT id FROM events WHERE created >= '2025-01-01' AND created < '2025-02-01';",h:"<code>created &gt;= '2025-01-01' AND created &lt; '2025-02-01'</code>",must:[/^(?![\s\S]*\b(YEAR|MONTH|DATEPART|FORMAT)\s*\()/i,'It returns the right rows, but a function around <code>created</code> still hides it from the index. Compare <code>created</code> itself with two dates.']},
{id:'execution-plans',t:'Reading an execution plan',app:ORD,tables:['tickets','customers'],steps:[
 {t:'What a plan is',plan:1,q:"SELECT t.id, c.name, t.status\nFROM tickets t\nJOIN customers c ON c.id = t.customer_id\nWHERE t.status = 'open';",p:`<p>You say <i>what</i> you want. The <b>optimizer</b> decides <i>how</i>: which index, which order, which kind of join. The <b>execution plan</b> shows its choice. In Management Studio press <kbd>Ctrl</kbd>+<kbd>M</kbd>, then run.</p><p class="note">The Plan card comes from this page's practice engine and uses SQL Server's names. A real server may choose differently, for example a scan on tables this small.</p>`},
 {t:'The operators you’ll meet',k:'idea',fig:()=>ops2(),p:`<p>Management Studio draws the plan from right to left; the card on this page goes left to right. Look for the thick arrows (many rows) and the operators with the highest cost. A scan isn't always bad: if you need most of the rows, it's the right choice.</p>`},
 {t:'Sorting costs',plan:1,q:'SELECT status, COUNT(*) AS n\nFROM tickets\nGROUP BY status\nORDER BY n DESC;',app:BARX('reports','Tickets by status'),p:`<p><code>ORDER BY</code>, <code>DISTINCT</code> and <code>GROUP BY</code> need a <b>sort</b> or a hash table in memory, unless an index already delivers the rows in order.</p>`},
 {t:'A routine for slow queries',k:'idea',fig:()=>slow(),p:`<p>Measure first: <code>SET STATISTICS IO, TIME ON;</code> prints pages read and milliseconds. Fix one thing, measure again. Old statistics and missing indexes explain most slow queries.</p>`}],
 task:'Create an index named ix_tickets_status on tickets(status), then (after GO) return the id and status of open tickets.',st:'CREATE INDEX \nGO\n',sol:"CREATE INDEX ix_tickets_status ON tickets (status);\nGO\nSELECT id, status FROM tickets WHERE status = 'open';",vt:"SELECT i.name, (SELECT COUNT(*) FROM tickets WHERE status = 'open') AS open_tickets FROM sys.indexes i WHERE i.name = 'ix_tickets_status';",h:'<code>CREATE INDEX ix_tickets_status ON tickets (status);</code>, <code>GO</code>, then the <code>SELECT</code>.'},
/* ---------- security ---------- */
{id:'permissions',t:'Users, roles and permissions',app:LISTX('access','Access'),tables:['agents'],steps:[
 {t:'Who may do what',k:'idea',fig:()=>perms(),p:`<p>A <b>login</b> gets you into the server, a <b>user</b> into one database. Put users in <b>roles</b> and give permissions to the role: when someone joins or leaves the team, you change one membership.</p>`},
 {t:'GRANT, DENY, REVOKE',k:'change',q:"CREATE ROLE reporting;\nGRANT SELECT ON tickets TO reporting;\nDENY SELECT ON agents TO reporting;\nREVOKE SELECT ON tickets FROM reporting;",p:`<p><code>GRANT</code> allows, <code>DENY</code> forbids and wins over any grant, <code>REVOKE</code> takes back whichever you gave. The rule to follow is <b>least privilege</b>: only what the job needs.</p><p class="note">This page has a single user, so it accepts these statements without enforcing them.</p>`},
 {t:'Hide columns behind a view',k:'change',q:"CREATE VIEW v_agents_public AS\nSELECT agent, team, open_tickets\nFROM agents;\nGO\nGRANT SELECT ON v_agents_public TO reporting;\nSELECT * FROM v_agents_public;",tables:['agents','v_agents_public'],p:`<p>Give people the view, not the table: they see who works where, but never the hourly rates. Stored procedures work the same way: <code>GRANT EXECUTE ON usp_close_ticket TO support;</code></p>`}],
 task:'Create a role named partner and a view named v_public_customers that shows only the id and city of customers. Then (after GO) grant the role SELECT on the view.',st:'CREATE ROLE partner;\nGO\nCREATE VIEW v_public_customers AS\n\nGO\n',sol:'CREATE ROLE partner;\nGO\nCREATE VIEW v_public_customers AS SELECT id, city FROM customers;\nGO\nGRANT SELECT ON v_public_customers TO partner;',vt:'SELECT * FROM v_public_customers ORDER BY id;',h:'The view selects <code>id, city</code>. Then <code>GRANT SELECT ON v_public_customers TO partner;</code>'}
];
/* ---------- the path through the course ---------- */
const LEVELS=['Beginner','Intermediate','Advanced','Expert'];
const PATH=[
{t:'SQL fundamentals',lv:0,w:'Read data: pick columns, filter rows, sort, handle NULL.',l:'sql-in-an-app tables-rows-columns select where combining-conditions order-by-top distinct null case'},
{t:'Data types and functions',lv:0,w:'Numbers, text and dates, and how to change them.',l:'data-types number-functions text-functions date-functions'},
{t:'Joins and relationships',lv:0,w:'Combine tables with keys.',l:'keys-and-relationships inner-join left-join right-and-full-join self-join-pairs exists many-tables'},
{t:'Grouping and aggregation',lv:0,w:'Totals, averages and the metrics a team reports.',l:'aggregate-functions group-by having string-agg join-fanout execution-order support-metrics'},
{t:'Changing data (DML)',lv:1,w:'INSERT, UPDATE, DELETE, MERGE and OUTPUT.',l:'insert-update-delete insert-select update-delete-join output-clause merge'},
{t:'Building tables (DDL)',lv:1,w:'CREATE, ALTER, DROP, constraints, CTAS and good design.',l:'create-table constraints alter-table drop-truncate select-into normalization'},
{t:'Subqueries, CTEs and sets',lv:1,w:'Break a big question into named steps.',l:'subqueries ctes recursive-ctes set-operations'},
{t:'Window functions',lv:1,w:'Rank, compare and total without losing rows.',l:'window-vs-group-by ranking lag-lead-running window-frames gaps-and-islands'},
{t:'Views and temporary tables',lv:1,w:'Save and reuse a result: views, #temp tables, table variables.',l:'views updatable-views temp-tables table-variables which-one'},
{t:'Advanced queries',lv:2,w:'APPLY, PIVOT, ROLLUP and JSON.',l:'apply pivot-unpivot rollup-cube json'},
{t:'T-SQL programming',lv:2,w:'Variables, IF, WHILE, TRY … CATCH, dynamic SQL, cursors.',l:'variables if-while error-handling dynamic-sql cursors'},
{t:'Procedures, functions, triggers',lv:2,w:'Code that lives in the database.',l:'stored-procedures procedure-parameters procedures-that-write scalar-functions table-functions triggers'},
{t:'Transactions and locking',lv:3,w:'All or nothing, and many users at once.',l:'transactions savepoints isolation-levels locks-deadlocks'},
{t:'Performance',lv:3,w:'Indexes, plans, and queries that use them.',l:'indexes covering-indexes sargable execution-plans'},
{t:'Security',lv:3,w:'Roles, permissions and least privilege.',l:'permissions'},
{t:'Interview practice',lv:3,w:'Classic questions, solved step by step.',l:'*'}];
