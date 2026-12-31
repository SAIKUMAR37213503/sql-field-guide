/* Builds the practice database once, from src/seed.js, and prints it as base64 for build.py. */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const read = f => fs.readFileSync(path.join(__dirname, f), 'utf8');
require('sql.js/dist/sql-wasm.js')({ useOldExtensionFunctions: false }).then(SQL => {
  const box = { console, performance: { now: () => 0 } };
  vm.runInNewContext(read('tsql.js') + '\n' + read('seed.js') + '\nglobalThis.X={TSQL,SEED}', box);
  const db = new SQL.Database();
  db.exec('PRAGMA page_size=1024');/* small pages: every query on the site starts from a copy of this file */
  box.X.TSQL.run(box.X.SEED, db);
  db.exec('VACUUM');
  process.stdout.write(Buffer.from(db.export()).toString('base64'));
}).catch(e => { console.error(e); process.exit(1) });
