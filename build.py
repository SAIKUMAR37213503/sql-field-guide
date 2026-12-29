data='\n'.join([open('src/tsql.js').read().strip(),open('src/seed.js').read().strip(),'const IV='+open('src/iv.js').read().strip()+';',open('src/lessons.js').read(),open('src/visual.js').read(),open('src/top50.js').read()])
open('index.html','w').write(open('src/shell.html').read().replace('/*APP*/',open('src/app.js').read().replace('/*DATA*/',data)))
