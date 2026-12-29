const SEED=`
CREATE TABLE customers (id INT PRIMARY KEY, name VARCHAR(50) NOT NULL, city VARCHAR(30), joined DATE);
INSERT INTO customers VALUES
(1,'Ava Patel','Austin','2024-02-11'),(2,'Ben Okafor','Denver','2024-03-05'),(3,'Chloe Martin','Austin','2024-05-19'),
(4,'Diego Ruiz','Seattle','2024-07-02'),(5,'Emma Chen','Boston','2024-08-23'),(6,'Farah Khan','Denver','2024-11-14'),
(7,'Gabe Silva','Seattle','2025-01-09'),(8,'Hana Sato',NULL,'2025-03-30'),(9,'Ivan Petrov','Boston','2025-06-12'),
(10,'Jade Wilson','Chicago','2025-09-01');
CREATE TABLE agents (id INT PRIMARY KEY, agent VARCHAR(50) NOT NULL, lead VARCHAR(50), team VARCHAR(30), hourly_rate DECIMAL(5,2), hire_year INT, open_tickets INT);
INSERT INTO agents VALUES
(1,'Aisha Rahman','Mara Quinn','Technical',14.99,2019,12),(2,'Bruno Costa','Leo Hart','Billing',18.50,2016,4),
(3,'Carmen Diaz','Priya Nair','Engineering',24.00,2021,7),(4,'Dev Malhotra','Sam Cole','Onboarding',11.25,2015,0),
(5,'Elena Novak','Mara Quinn','Billing',16.75,2022,9),(6,'Felix Wong','Dana Brooks','Engineering',13.40,2020,15),
(7,'Grace Kim','Leo Hart','Onboarding',9.99,2012,3),(8,'Hugo Laurent','Omar Fadel','Technical',21.00,2024,6),
(9,'Isha Verma','June Park','Billing',8.95,2013,20),(10,'Jonas Berg','Priya Nair','Engineering',29.90,2023,5),
(11,'Kofi Mensah','Sam Cole','Onboarding',12.60,2018,8),(12,'Lina Haddad','Omar Fadel','Technical',17.30,2011,2);
CREATE TABLE tickets (id INT PRIMARY KEY, customer_id INT REFERENCES customers(id), opened DATE, status VARCHAR(20), first_reply DATE);
INSERT INTO tickets VALUES
(101,1,'2025-01-14','resolved','2025-01-16'),(102,2,'2025-01-20','resolved','2025-01-23'),(103,1,'2025-02-02','resolved','2025-02-04'),
(104,3,'2025-02-18','resolved','2025-02-21'),(105,4,'2025-03-03','resolved','2025-03-06'),(106,5,'2025-03-27','reopened','2025-03-30'),
(107,2,'2025-04-09','resolved','2025-04-11'),(108,6,'2025-05-15','resolved','2025-05-18'),(109,1,'2025-06-01','resolved','2025-06-03'),
(110,7,'2025-07-22','escalated','2025-07-24'),(111,3,'2025-08-30','escalated','2025-09-01'),(112,8,'2025-10-05','open',NULL),
(113,2,'2025-11-11','open',NULL),(114,5,'2025-11-28','duplicate',NULL),(115,NULL,'2025-12-01','open',NULL);
CREATE TABLE ticket_work (ticket_id INT REFERENCES tickets(id), agent_id INT REFERENCES agents(id), hours INT);
INSERT INTO ticket_work VALUES
(101,1,1),(101,9,2),(102,3,1),(103,5,1),(103,2,1),(104,7,1),(105,8,1),(105,1,1),(106,10,1),(107,6,2),
(108,4,1),(108,11,1),(109,3,1),(109,10,1),(110,2,1),(111,9,3),(112,5,1),(113,8,2),(114,6,1),(115,11,1);
CREATE TABLE csat (ticket_id INT PRIMARY KEY REFERENCES tickets(id), score INT, surveyed DATE);
INSERT INTO csat VALUES
(101,5,'2025-01-17'),(102,4,'2025-01-24'),(103,5,'2025-02-05'),(104,3,'2025-02-22'),(105,4,'2025-03-07'),(106,1,'2025-03-31'),
(107,5,'2025-04-12'),(108,4,'2025-05-19'),(109,5,'2025-06-04'),(110,2,'2025-07-25'),(111,3,'2025-09-02');
CREATE TABLE support_hubs (id INT PRIMARY KEY, city VARCHAR(30));
INSERT INTO support_hubs VALUES (1,'Austin'),(2,'Chicago'),(3,'Portland'),(4,'Seattle');`;
const SAMPLES=["SELECT TOP 5 agent, team, open_tickets\nFROM agents\nORDER BY open_tickets DESC;","SELECT status, COUNT(*) AS tickets\nFROM tickets\nGROUP BY status;","SELECT a.team,\n  ROUND(AVG(1.0 * s.score), 2) AS avg_csat,\n  ROUND(100.0 * SUM(CASE WHEN s.score >= 4 THEN 1 ELSE 0 END) / COUNT(*), 1) AS csat_pct\nFROM csat s\nJOIN ticket_work w ON w.ticket_id = s.ticket_id\nJOIN agents a ON a.id = w.agent_id\nGROUP BY a.team\nORDER BY csat_pct DESC;","SELECT FORMAT(opened, 'yyyy-MM') AS month, COUNT(*) AS tickets,\n  AVG(1.0 * DATEDIFF(day, opened, first_reply)) AS avg_days_to_reply\nFROM tickets\nGROUP BY FORMAT(opened, 'yyyy-MM')\nORDER BY month;"];
