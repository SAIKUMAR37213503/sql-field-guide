# SQL Field Guide

A visual SQL Server (T-SQL) course, from the first `SELECT` to stored procedures, triggers and indexes.

**Open the course: [sql-field-guide.vercel.app](https://sql-field-guide.vercel.app)**

- **Learn:** 90 step-by-step lessons in 16 chapters (Beginner, Intermediate, Advanced, Expert). Every step shows the tables, the query and the result together.
- **Playground:** a SQL Server style console with an object explorer, messages, a run log, query plans and 30 examples.
- **Cheat sheet:** 42 topics, each as a picture with its syntax.
- **Practice:** 143 questions by topic plus the top 50 interview questions. The learner's code runs and the result is checked.
- **Question of the day:** one easy or medium question a day, with a streak saved in the browser.
- **Readable pages:** every lesson and cheat sheet topic also has its own address (`/learn/…`, `/cheatsheet/…`) for search engines and sharing.
- **Works offline:** it can be added to a phone's home screen.

## How it works

The page is one HTML file and runs entirely in the browser. `src/tsql.js` is a small T-SQL interpreter: it parses the
script, applies SQL Server's rules and error messages, and runs it on an in-memory database
([sql.js](https://github.com/sql-js/sql.js)). Procedures, functions, triggers, `MERGE`, `APPLY`, `TRY … CATCH`, cursors,
dynamic SQL, temp tables and `ALTER TABLE` all run.

It is a practice engine, not a real SQL Server. It has one user, so permissions, locks and isolation levels are
explained but not enforced, and backups, schemas and server administration are not available.

## Build

```bash
python3 build.py
```

This joins the files in `src/` into `index.html`, then writes `learn/`, `cheatsheet/`, `site.css`, `sitemap.xml` and `robots.txt` from the
same files, running every query to get its result. Don't edit those by hand. The pages need Node.js and, once,
`npm install --no-save sql.js@1.17.0`. The site's address is set at the top of `build.py`.

The browser downloads the database engine (sql.js 1.17.0, which is SQLite 3.54.1 as WebAssembly) from a public server. `vendor/`
holds an unchanged copy for networks that block those servers, and a plain JavaScript version for browsers without WebAssembly.
The page checks the public copy against its published SHA-256 fingerprint (`ENGINE` and `SRI` in `build.py`) and refuses anything else.
The practice engine was compared with SQL Server 2025 on more than 1,200 queries; `src/tsql.js` follows its results, error numbers and messages.
`src/seeddb.js` builds the practice database once, so browsers open a finished file instead of running the script. The two fonts
(Mona Sans and JetBrains Mono, both under the SIL Open Font License) are served from `fonts/`.
Queries and scripts are stopped after 3 seconds. That stopwatch is tied to the SQLite version: when you upgrade the engine, update
`WATCH` in `src/tsql.js`, or it switches itself off.

## Publish

The repository is connected to Vercel: every push to `main` publishes the site. Run the build and commit everything it
writes together with your changes in `src/`. Vercel only serves the finished page (see `.vercelignore`).

`google8e6ac378dbb8bd1b.html` proves to Google Search Console who owns the site. Keep it, or Google removes the access.
