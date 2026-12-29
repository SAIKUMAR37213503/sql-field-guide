/* ---------- playground example library ---------- */
const EX=[
['Start here',[['Look at a table',"SELECT * FROM agents;"],['Busiest agents',SAMPLES[0]],['Tickets per status',SAMPLES[1]],['CSAT per team',SAMPLES[2]],['Reply time per month',SAMPLES[3]]]],
['Joins, CTEs, windows',[
 ['Customers with no tickets',"SELECT c.name\nFROM customers c\nLEFT JOIN tickets t ON t.customer_id = c.id\nWHERE t.id IS NULL;"],
 ['Top agent per team',"WITH ranked AS (\n  SELECT team, agent, open_tickets,\n    ROW_NUMBER() OVER (PARTITION BY team ORDER BY open_tickets DESC) AS rn\n  FROM agents\n)\nSELECT team, agent, open_tickets\nFROM ranked\nWHERE rn = 1;"],
 ['Latest 2 tickets per customer (APPLY)',"SELECT c.name, x.id, x.opened, x.status\nFROM customers c\nOUTER APPLY (\n  SELECT TOP 2 t.id, t.opened, t.status\n  FROM tickets t\n  WHERE t.customer_id = c.id\n  ORDER BY t.opened DESC\n) AS x;"],
 ['Every month, also the empty ones',"WITH m AS (\n  SELECT 1 AS mon\n  UNION ALL\n  SELECT mon + 1 FROM m WHERE mon < 12\n)\nSELECT m.mon, COUNT(t.id) AS tickets\nFROM m\nLEFT JOIN tickets t ON MONTH(t.opened) = m.mon\nGROUP BY m.mon\nORDER BY m.mon;"],
 ['Pivot: status by quarter',"SELECT q, [resolved], [open], [escalated]\nFROM (\n  SELECT id, status, DATEPART(quarter, opened) AS q\n  FROM tickets\n) AS src\nPIVOT (COUNT(id) FOR status IN ([resolved], [open], [escalated])) AS p\nORDER BY q;"],
 ['Subtotals with ROLLUP',"SELECT ISNULL(team, 'All teams') AS team, SUM(open_tickets) AS total\nFROM agents\nGROUP BY ROLLUP(team);"]]],
['Tables and data',[
 ['Create, insert, query',"CREATE TABLE notes (\n  id INT IDENTITY(1,1) PRIMARY KEY,\n  ticket_id INT NOT NULL REFERENCES tickets(id),\n  body VARCHAR(200) NOT NULL,\n  created DATETIME2 DEFAULT SYSDATETIME()\n);\n\nINSERT INTO notes (ticket_id, body)\nVALUES (112, 'Call back on Monday'), (113, 'Needs the log file');\n\nSELECT * FROM notes;"],
 ['Change a table (ALTER)',"ALTER TABLE tickets\nADD priority VARCHAR(10) NOT NULL DEFAULT 'normal';\nGO\nUPDATE tickets SET priority = 'high' WHERE status = 'escalated';\n\nSELECT id, status, priority FROM tickets;"],
 ['Table from a query (CTAS)',"SELECT team, COUNT(*) AS agents, SUM(open_tickets) AS open_total\nINTO team_report\nFROM agents\nGROUP BY team;\n\nSELECT * FROM team_report;"],
 ['MERGE (upsert)',"MERGE support_hubs AS h\nUSING (VALUES (2, 'Miami'), (9, 'Boston')) AS s(id, city)\n  ON h.id = s.id\nWHEN MATCHED THEN UPDATE SET city = s.city\nWHEN NOT MATCHED THEN INSERT (id, city) VALUES (s.id, s.city)\nOUTPUT $action, inserted.id, deleted.city AS old_city, inserted.city AS new_city;"],
 ['Before and after (OUTPUT)',"UPDATE agents\nSET hourly_rate = hourly_rate * 1.05\nOUTPUT inserted.agent, deleted.hourly_rate AS old_rate, inserted.hourly_rate AS new_rate\nWHERE team = 'Billing';"]]],
['Views and temp tables',[
 ['View',"CREATE OR ALTER VIEW v_open_tickets AS\nSELECT t.id, c.name, t.opened\nFROM tickets t\nLEFT JOIN customers c ON c.id = t.customer_id\nWHERE t.status = 'open';\nGO\nSELECT * FROM v_open_tickets ORDER BY opened;"],
 ['Temp table',"DROP TABLE IF EXISTS #load;\n\nSELECT team, SUM(open_tickets) AS total\nINTO #load\nFROM agents\nGROUP BY team;\n\nSELECT * FROM #load WHERE total > 20;"],
 ['Table variable',"DECLARE @busy TABLE (id INT PRIMARY KEY, agent VARCHAR(50));\n\nINSERT INTO @busy\nSELECT id, agent FROM agents WHERE open_tickets > 8;\n\nSELECT * FROM @busy;"]]],
['T-SQL programming',[
 ['Stored procedure',"CREATE OR ALTER PROCEDURE usp_customer_history\n  @customer_id INT,\n  @tickets INT OUTPUT\nAS\nBEGIN\n  SET NOCOUNT ON;\n\n  SELECT id, opened, status\n  FROM tickets\n  WHERE customer_id = @customer_id\n  ORDER BY opened;\n\n  SET @tickets = @@ROWCOUNT;\nEND;\nGO\nDECLARE @n INT;\nEXEC usp_customer_history @customer_id = 1, @tickets = @n OUTPUT;\nPRINT CONCAT('Customer 1 has ', @n, ' tickets');"],
 ['Function',"CREATE OR ALTER FUNCTION dbo.fn_days_waiting (@opened DATE, @replied DATE)\nRETURNS INT\nAS\nBEGIN\n  RETURN DATEDIFF(day, @opened, ISNULL(@replied, '2025-12-31'));\nEND;\nGO\nSELECT id, status, dbo.fn_days_waiting(opened, first_reply) AS days\nFROM tickets\nORDER BY days DESC;"],
 ['Trigger with an audit table',"CREATE TABLE status_log (\n  id INT IDENTITY(1,1) PRIMARY KEY,\n  ticket_id INT, old_status VARCHAR(20), new_status VARCHAR(20)\n);\nGO\nCREATE TRIGGER trg_status ON tickets\nAFTER UPDATE\nAS\nBEGIN\n  INSERT INTO status_log (ticket_id, old_status, new_status)\n  SELECT d.id, d.status, i.status\n  FROM deleted d\n  JOIN inserted i ON i.id = d.id\n  WHERE i.status <> d.status;\nEND;\nGO\nUPDATE tickets SET status = 'resolved' WHERE status = 'escalated';\nSELECT * FROM status_log;"],
 ['Loop',"DECLARE @i INT = 1;\n\nWHILE @i <= 5\nBEGIN\n  PRINT CONCAT(@i, ' squared is ', @i * @i);\n  SET @i += 1;\nEND"],
 ['TRY … CATCH with a transaction',"BEGIN TRY\n  BEGIN TRANSACTION;\n  UPDATE agents SET open_tickets = 0 WHERE id = 1;\n  INSERT INTO csat VALUES (101, 5, '2025-12-01');   -- fails\n  COMMIT;\nEND TRY\nBEGIN CATCH\n  IF @@TRANCOUNT > 0 ROLLBACK;\n  PRINT 'Undone: ' + ERROR_MESSAGE();\nEND CATCH\n\nSELECT id, agent, open_tickets FROM agents WHERE id = 1;"],
 ['Dynamic SQL',"DECLARE @col SYSNAME = N'open_tickets';\nDECLARE @sql NVARCHAR(MAX) =\n  N'SELECT TOP (@n) agent, ' + QUOTENAME(@col)\n  + N' FROM agents ORDER BY ' + QUOTENAME(@col) + N' DESC;';\n\nPRINT @sql;\nEXEC sp_executesql @sql, N'@n INT', @n = 3;"],
 ['Cursor',"DECLARE @city VARCHAR(30);\nDECLARE c CURSOR FAST_FORWARD FOR\n  SELECT city FROM support_hubs ORDER BY city;\nOPEN c;\nFETCH NEXT FROM c INTO @city;\nWHILE @@FETCH_STATUS = 0\nBEGIN\n  PRINT 'Hub: ' + @city;\n  FETCH NEXT FROM c INTO @city;\nEND\nCLOSE c;\nDEALLOCATE c;"]]],
['JSON and performance',[
 ['Rows to JSON',"SELECT c.name,\n  (SELECT t.id, t.status FROM tickets t\n   WHERE t.customer_id = c.id FOR JSON PATH) AS tickets\nFROM customers c\nWHERE c.id <= 2\nFOR JSON PATH;"],
 ['JSON to rows',"DECLARE @j NVARCHAR(MAX) = N'[{\"id\":1,\"tag\":\"vip\"},{\"id\":2,\"tag\":\"new\"}]';\n\nSELECT c.name, j.tag\nFROM OPENJSON(@j) WITH (id INT, tag VARCHAR(20)) AS j\nJOIN customers c ON c.id = j.id;"],
 ['Index: compare the plans',"-- run this first and open the Plan tab\nSELECT id, status FROM tickets WHERE status = 'open';\n\n-- then run these lines and look again\n-- CREATE INDEX ix_status ON tickets (status);\n-- GO\n-- SELECT id, status FROM tickets WHERE status = 'open';"],
 ['What is in this database?',"SELECT name, type_desc FROM sys.objects;\n\nSELECT TABLE_NAME, COLUMN_NAME, DATA_TYPE\nFROM INFORMATION_SCHEMA.COLUMNS;"]]]];
