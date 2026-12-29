# SQL Field Guide

A visual SQL course: 44 step-by-step lessons, a playground, a visual cheat sheet and 118 checked practice questions, all in Microsoft SQL Server syntax (T-SQL).

The page runs entirely in the browser. `src/tsql.js` parses the learner's T-SQL, applies SQL Server's rules and error messages, and runs it on an in-memory engine ([sql.js](https://github.com/sql-js/sql.js)). It is a practice engine, not a real SQL Server: stored procedures, MERGE, loops and other server features are not available.

- `src/` holds the lessons, questions, styles and app code.
- `python3 build.py` builds everything into the single page `index.html`.
- Hosting needs no build step: serve `index.html` as a static file.
