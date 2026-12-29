rd=lambda f:open('src/'+f).read().strip()
data='\n'.join([rd('tsql.js'),rd('seed.js'),'const IV='+rd('iv.js')+';',rd('lessons.js'),rd('lessons2.js'),rd('visual.js'),rd('visual2.js'),rd('examples.js'),rd('top50.js')])
open('index.html','w').write(rd('shell.html').replace('/*APP*/',rd('app.js').replace('/*DATA*/',data)))
