"""Build the course: index.html (the interactive course) and the readable pages, sitemap and styles.

One-time setup for the pages: npm install --no-save sql.js@1.17.0
"""
import subprocess

SITE = 'https://sql-field-guide.vercel.app'

rd = lambda f: open('src/' + f).read().strip()
data = '\n'.join([rd('tsql.js'), rd('seed.js'), 'const IV=' + rd('iv.js') + ';', rd('lessons.js'), rd('lessons2.js'),
                  rd('visual.js'), rd('visual2.js'), rd('examples.js'), rd('top50.js')])
app = rd('app.js').replace('/*DATA*/', data)
open('index.html', 'w').write(rd('shell.html').replace('/*APP*/', app).replace('/*SITE*/', SITE))
subprocess.run(['node', 'src/pages.js', SITE], check=True)
