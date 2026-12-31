"""Build the course: index.html (the interactive course) and the readable pages, sitemap and styles.

One-time setup for the pages: npm install --no-save sql.js@1.17.0
"""
import subprocess

SITE = 'https://sql-field-guide.vercel.app'
# the engine's address and its published fingerprint; vendor/ holds the same version
ENGINE = 'https://cdn.jsdelivr.net/npm/sql.js@1.17.0/dist/sql-wasm-inline.js'
SRI = 'sha256-suTQQHj791Dh2NS1sabo5wSqdwuI/yqaQkg4ukrpUlk='

rd = lambda f: open('src/' + f).read().strip()
data = '\n'.join([rd('tsql.js'), rd('seed.js'), 'const IV=' + rd('iv.js') + ';', rd('lessons.js'), rd('lessons2.js'),
                  rd('visual.js'), rd('visual2.js'), rd('examples.js'), rd('top50.js')])
# the practice database, ready to open, so that visitors' browsers don't have to build it
seed = subprocess.run(['node', 'src/seeddb.js'], check=True, capture_output=True, text=True).stdout.strip()
app = rd('app.js').replace('/*SEEDDB*/', seed).replace('/*DATA*/', data)
open('index.html', 'w').write(rd('shell.html').replace('/*APP*/', app).replace('/*SITE*/', SITE).replace('/*ENGINE*/', ENGINE).replace('/*SRI*/', SRI))
subprocess.run(['node', 'src/pages.js', SITE], check=True)
