const SEED=`
CREATE TABLE customers(id INTEGER PRIMARY KEY, name TEXT NOT NULL, city TEXT, joined DATE);
INSERT INTO customers VALUES
(1,'Ava Patel','Austin','2024-02-11'),(2,'Ben Okafor','Denver','2024-03-05'),(3,'Chloe Martin','Austin','2024-05-19'),
(4,'Diego Ruiz','Seattle','2024-07-02'),(5,'Emma Chen','Boston','2024-08-23'),(6,'Farah Khan','Denver','2024-11-14'),
(7,'Gabe Silva','Seattle','2025-01-09'),(8,'Hana Sato',NULL,'2025-03-30'),(9,'Ivan Petrov','Boston','2025-06-12'),
(10,'Jade Wilson','Chicago','2025-09-01');
CREATE TABLE agents(id INTEGER PRIMARY KEY, agent TEXT NOT NULL, lead TEXT, team TEXT, hourly_rate REAL, hire_year INTEGER, open_tickets INTEGER);
INSERT INTO agents VALUES
(1,'Aisha Rahman','Mara Quinn','Technical',14.99,2019,12),(2,'Bruno Costa','Leo Hart','Billing',18.50,2016,4),
(3,'Carmen Diaz','Priya Nair','Engineering',24.00,2021,7),(4,'Dev Malhotra','Sam Cole','Onboarding',11.25,2015,0),
(5,'Elena Novak','Mara Quinn','Billing',16.75,2022,9),(6,'Felix Wong','Dana Brooks','Engineering',13.40,2020,15),
(7,'Grace Kim','Leo Hart','Onboarding',9.99,2012,3),(8,'Hugo Laurent','Omar Fadel','Technical',21.00,2024,6),
(9,'Isha Verma','June Park','Billing',8.95,2013,20),(10,'Jonas Berg','Priya Nair','Engineering',29.90,2023,5),
(11,'Kofi Mensah','Sam Cole','Onboarding',12.60,2018,8),(12,'Lina Haddad','Omar Fadel','Technical',17.30,2011,2);
CREATE TABLE tickets(id INTEGER PRIMARY KEY, customer_id INTEGER REFERENCES customers(id), opened DATE, status TEXT, first_reply DATE);
INSERT INTO tickets VALUES
(101,1,'2025-01-14','resolved','2025-01-16'),(102,2,'2025-01-20','resolved','2025-01-23'),(103,1,'2025-02-02','resolved','2025-02-04'),
(104,3,'2025-02-18','resolved','2025-02-21'),(105,4,'2025-03-03','resolved','2025-03-06'),(106,5,'2025-03-27','reopened','2025-03-30'),
(107,2,'2025-04-09','resolved','2025-04-11'),(108,6,'2025-05-15','resolved','2025-05-18'),(109,1,'2025-06-01','resolved','2025-06-03'),
(110,7,'2025-07-22','escalated','2025-07-24'),(111,3,'2025-08-30','escalated','2025-09-01'),(112,8,'2025-10-05','open',NULL),
(113,2,'2025-11-11','open',NULL),(114,5,'2025-11-28','duplicate',NULL),(115,NULL,'2025-12-01','open',NULL);
CREATE TABLE ticket_work(ticket_id INTEGER REFERENCES tickets(id), agent_id INTEGER REFERENCES agents(id), hours INTEGER);
INSERT INTO ticket_work VALUES
(101,1,1),(101,9,2),(102,3,1),(103,5,1),(103,2,1),(104,7,1),(105,8,1),(105,1,1),(106,10,1),(107,6,2),
(108,4,1),(108,11,1),(109,3,1),(109,10,1),(110,2,1),(111,9,3),(112,5,1),(113,8,2),(114,6,1),(115,11,1);
CREATE TABLE csat(ticket_id INTEGER PRIMARY KEY REFERENCES tickets(id), score INTEGER, surveyed DATE);
INSERT INTO csat VALUES
(101,5,'2025-01-17'),(102,4,'2025-01-24'),(103,5,'2025-02-05'),(104,3,'2025-02-22'),(105,4,'2025-03-07'),(106,1,'2025-03-31'),
(107,5,'2025-04-12'),(108,4,'2025-05-19'),(109,5,'2025-06-04'),(110,2,'2025-07-25'),(111,3,'2025-09-02');
CREATE TABLE support_hubs(id INTEGER PRIMARY KEY, city TEXT);
INSERT INTO support_hubs VALUES (1,'Austin'),(2,'Chicago'),(3,'Portland'),(4,'Seattle');`;
const CHEAT=[
 {h:'Read',c:"SELECT DISTINCT col1, col2 AS alias\nFROM t\nWHERE cond\nORDER BY col1 DESC\nLIMIT 10 OFFSET 20;"},
 {h:'Conditions',c:"a = 1 AND (b <> 2 OR c > 3)\ncol IN ('x', 'y')\ncol BETWEEN 1 AND 10\ncol LIKE 'A%'   -- % any, _ one\ncol IS NULL / IS NOT NULL"},
 {h:'Aggregate and group',c:"SELECT g, COUNT(*), SUM(x), AVG(x),\n  MIN(x), MAX(x), COUNT(DISTINCT y)\nFROM t\nWHERE row_cond\nGROUP BY g\nHAVING COUNT(*) > 1;"},
 {h:'Support metrics',c:"-- CSAT %: share of surveys scoring 4 or 5\nROUND(100.0 * SUM(score >= 4) / COUNT(*), 1)\n-- days to first reply\nJULIANDAY(first_reply) - JULIANDAY(opened)\n-- backlog: tickets still open\nCOUNT(*) FILTER (WHERE status = 'open')"},
 {h:'Joins',c:"FROM a\nJOIN b ON b.a_id = a.id        -- matches only\nLEFT JOIN c ON c.a_id = a.id   -- all of a\nRIGHT JOIN d ON d.a_id = a.id  -- all of d\nFULL JOIN e ON e.a_id = a.id   -- all of both"},
 {h:'Set operations',c:"SELECT x FROM a UNION SELECT x FROM b;\nSELECT x FROM a UNION ALL SELECT x FROM b;\nSELECT x FROM a INTERSECT SELECT x FROM b;\nSELECT x FROM a EXCEPT SELECT x FROM b;"},
 {h:'Expressions',c:"hourly_rate * 1.05, ROUND(x, 2), ABS(x)\nUPPER(s), LOWER(s), LENGTH(s), TRIM(s)\nSUBSTR(s, start, len), s1 || s2\nCOALESCE(x, fallback), NULLIF(a, b)\nCAST(x AS INTEGER)\nCASE WHEN c1 THEN v1 ELSE v2 END"},
 {h:'Dates (SQLite)',c:"DATE('now'), DATE(d, '+7 days')\nSTRFTIME('%Y-%m', d)\nJULIANDAY(d2) - JULIANDAY(d1)"},
 {h:'Subqueries and CTEs',c:"WHERE x > (SELECT AVG(x) FROM t)\nWHERE id IN (SELECT a_id FROM b)\nWHERE EXISTS (SELECT 1 FROM b WHERE b.a_id = a.id)\n\nWITH s AS (SELECT …)\nSELECT * FROM s;"},
 {h:'Window functions',c:"ROW_NUMBER() OVER (ORDER BY x)\nRANK() OVER (PARTITION BY g ORDER BY x DESC)\nSUM(x) OVER (ORDER BY d)   -- running total\nLAG(x) OVER (ORDER BY d)\nAVG(x) OVER (PARTITION BY g)"},
 {h:'Change data',c:"INSERT INTO t (a, b) VALUES (1, 'x');\nUPDATE t SET a = a + 1 WHERE cond;\nDELETE FROM t WHERE cond;\nBEGIN; … COMMIT;   -- or ROLLBACK;"},
 {h:'Define tables',c:"CREATE TABLE t (\n  id INTEGER PRIMARY KEY,\n  name TEXT NOT NULL UNIQUE,\n  n INTEGER DEFAULT 0 CHECK (n >= 0),\n  o_id INTEGER REFERENCES o(id)\n);\nALTER TABLE t ADD COLUMN c TEXT;\nCREATE INDEX idx_t_name ON t(name);\nDROP TABLE t;"}
];
const SAMPLES=["SELECT agent, team, open_tickets FROM agents ORDER BY open_tickets DESC;","SELECT status, COUNT(*) FROM tickets GROUP BY status;","SELECT a.team,\n  ROUND(AVG(s.score), 2) AS avg_csat,\n  ROUND(100.0 * SUM(s.score >= 4) / COUNT(*), 1) AS csat_pct\nFROM csat s\nJOIN ticket_work w ON w.ticket_id = s.ticket_id\nJOIN agents a ON a.id = w.agent_id\nGROUP BY a.team\nORDER BY csat_pct DESC;","SELECT STRFTIME('%Y-%m', opened) AS month, COUNT(*) AS tickets,\n  ROUND(AVG(JULIANDAY(first_reply) - JULIANDAY(opened)), 1) AS avg_days_to_reply\nFROM tickets GROUP BY month;"];
