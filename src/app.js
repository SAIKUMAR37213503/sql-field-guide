{
/* ---------- helpers ---------- */
/* one clause per line; long subqueries and CTEs are indented */
function fmtSql(q0){const K=/ (FROM|(?:LEFT |RIGHT |FULL |INNER |CROSS )?JOIN|WHERE|GROUP BY|HAVING|ORDER BY|OFFSET|UNION ALL|UNION|INTERSECT|EXCEPT) |; (?=\w)/y;
 const str=(q,i)=>{let j=i+1;while(j<q.length&&(q[j]!=="'"||q[j+1]==="'"))j+=q[j]==="'"?2:1;return j+1},close=(q,i)=>{for(let d=0,j=i;j<q.length;j++){if(q[j]==="'")j=str(q,j)-1;else if(q[j]==='(')d++;else if(q[j]===')'&&!--d)return j}return q.length-1};
 const wide=(c,ind)=>{if(!/^SELECT /.test(c)||c.length<92||c.includes('\n'))return c;let o='';for(let i=0;i<c.length;){if(c[i]==="'"){const j=str(c,i);o+=c.slice(i,j);i=j}else if(c[i]==='('){const j=close(c,i)+1;o+=c.slice(i,j);i=j}else if(c[i]===','&&c[i+1]===' '){o+=',\n'+ind+'  ';i+=2}else o+=c[i++]}return o};
 const f=(q,ind)=>{const out=[];let cur='';for(let i=0;i<q.length;){
  if(q[i]==="'"){const j=str(q,i);cur+=q.slice(i,j);i=j;continue}
  if(q[i]==='('){const j=close(q,i),s=q.slice(i+1,j);cur+=/^(SELECT|WITH)\b/.test(s)&&s.length>64&&!s.includes('\n')?`(\n${ind}  ${f(s,ind+'  ')}\n${ind})`:q.slice(i,j+1);i=j+1;if(/^ SELECT\b/.test(q.slice(i,i+9))){out.push(cur);cur='';i++}continue}
  K.lastIndex=i;const m=K.exec(q);if(m&&!(m[1]==='FROM'&&/\bDELETE$/.test(cur))){out.push(m[1]?cur:cur+';');cur='';if(/^(UNION|INTERSECT|EXCEPT)/.test(m[1]))out.push(m[1]);else if(m[1])cur=m[1]+' ';i+=m[0].length;continue}
  cur+=q[i++]}
  out.push(cur);return out.map(c=>wide(c,ind)).join('\n'+ind)};return f(q0,'')}
const $=s=>document.querySelector(s);
const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const isNum=v=>typeof v==='number';
const fmt=(v,d)=>v===null?'<span class="null">NULL</span>':isNum(v)&&d!=null?v.toFixed(d):isNum(v)&&!Number.isInteger(v)?esc(+v.toFixed(4)):esc(v);
const store={get(k,d){try{const v=localStorage.getItem('sqlfg3-'+k);return v?JSON.parse(v):d}catch(e){return d}},set(k,v){try{localStorage.setItem('sqlfg3-'+k,JSON.stringify(v))}catch(e){}}};
if(store.get('lang','')!=='tsql'){/* first visit since the course moved to SQL Server: keep progress, drop old drafts */
 try{['drafts','pdraft','play'].forEach(k=>localStorage.removeItem('sqlfg3-'+k))}catch(e){}
 const d=store.get('done',{});if(d['order-by-limit']){d['order-by-top']=1;delete d['order-by-limit'];store.set('done',d)}store.set('lang','tsql')}
let pdone=store.get('pdone',{}),pdraft=store.get('pdraft',{}),pq=null;
let done=store.get('done',{}),drafts=store.get('drafts',{}),open=store.get('open',{0:1});
let SQL=null,PDB=null;
let SEEDED=null;/* seed once, then open copies of the finished file */
const fresh=()=>{if(!SEEDED){const d=new SQL.Database();TSQL.run(SEED,d);SEEDED=d.export();d.close()}const d=new SQL.Database(SEEDED);d.exec('PRAGMA foreign_keys=ON');return d};
/* the learner writes T-SQL; TSQL checks it by SQL Server's rules and runs it on the in-browser engine */
function exec(sql,db){const own=!db;db=db||fresh();try{return TSQL.run(sql,db)}catch(e){return{err:e.message}}finally{if(own)db.close()}}
const last=r=>r.sets&&r.sets.length?r.sets[r.sets.length-1]:null;
const KW=new Set('select from where and or not in is null like between order by asc desc top percent ties offset fetch next only group having join inner left right full outer cross on as distinct case when then else end union all intersect except with insert into values update set delete create table view primary key foreign references unique check default identity drop alter add column index constraint if exists over partition within rows range unbounded preceding following current row begin commit rollback transaction tran declare truncate pivot for go int bigint bit decimal numeric float varchar nvarchar char date datetime2 print'.split(' '));
function hl(s){return s.replace(/(--[^\n]*)|('(?:[^']|'')*'?)|(\b\d+(?:\.\d+)?\b)|([A-Za-z_][A-Za-z0-9_]*)(\s*\()?|([^A-Za-z0-9_'-]+|-)/g,(m,cm,st,nu,w,par)=>{
 if(cm)return`<span class="cm">${esc(cm)}</span>`;if(st)return`<span class="st2">${esc(st)}</span>`;if(nu)return`<span class="nu">${nu}</span>`;
 if(w){const k=KW.has(w.toLowerCase());if(par&&!k&&!ALLT.includes(w))return`<span class="fn">${esc(w)}</span>${esc(par)}`;return(k?`<span class="kw">${esc(w)}</span>`:esc(w))+(par?esc(par):'')}return esc(m)})}
function toast(t){const e=$('#toast');e.textContent=t;e.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(()=>e.classList.remove('on'),2200)}
const ALLT=['customers','agents','tickets','ticket_work','csat','support_hubs','feedback'];
const strip=q=>q.replace(/'(?:[^']|'')*'/g,"''").replace(/--[^\n]*/g,'');
function tablesIn(q){const s=strip(q).replace(/\bAS\s+\w+/gi,'');return ALLT.filter(t=>new RegExp('\\b'+t+'\\b','i').test(s))}
function tip(m){
 if(/works in SQL Server itself/.test(m))return'';
 if(/\bGO\b/.test(m)||/Invalid column name/.test(m)&&/\balter\s+table\b[\s\S]*\badd\b/i.test(tip.q||''))return'SQL Server checks a whole batch before it runs it. Put <code>GO</code> on its own line after ALTER TABLE, then use the new column.';
 if(/Invalid column name/.test(m))return'Check the spelling of the column and which table it belongs to. Text values need single quotes. An alias from SELECT works only in ORDER BY.';
 if(/Invalid object name/.test(m))return'The tables are customers, agents, tickets, ticket_work, csat and support_hubs.';
 if(/Ambiguous column/.test(m))return'More than one table has this column. Put the table alias in front, like <code>t.id</code>.';
 if(/could not be bound/.test(m))return'The part before the dot must be a table or alias from FROM. Once a table has an alias, use the alias.';
 if(/may not appear in the WHERE/.test(m))return'WHERE runs before grouping, so it can’t see COUNT, SUM or AVG. Use HAVING.';
 if(/Windowed functions can only appear/.test(m))return'Window functions run in the SELECT step, after WHERE. Filter them in an outer query or a CTE.';
 if(/not contained in either an aggregate/.test(m))return'With GROUP BY, every plain column in SELECT, HAVING and ORDER BY must be in GROUP BY or inside SUM, COUNT, AVG, MIN or MAX.';
 if(/No column name was specified/.test(m))return'Give the computed column a name with <code>AS</code>.';
 if(/ORDER BY clause is invalid in views/.test(m))return'Sort in the outer query instead.';
 if(/near the keyword 'with'/.test(m))return'End the statement before WITH with a semicolon.';
 if(/\blimit\s+\d/i.test(tip.q)&&/Incorrect syntax/.test(m))return'SQL Server has no LIMIT. Use <code>SELECT TOP 5 …</code>, or <code>OFFSET 0 ROWS FETCH NEXT 5 ROWS ONLY</code> after ORDER BY.';
 if(/near '\|'/.test(m))return'SQL Server joins text with <code>+</code> or <code>CONCAT()</code>, not <code>||</code>.';
 if(/not a recognized built-in function/.test(m))return'Check the spelling of the function. SQL Server uses LEN, SUBSTRING, GETDATE, DATEDIFF, DATEADD and FORMAT.';
 if(/Unclosed quotation mark/.test(m))return'A text value is missing its closing single quote.';
 if(/conflicted with|Violation of|Cannot insert the value NULL|Cannot truncate/.test(m))return'The table’s rules rejected this change: the constraint did its job.';
 if(/Conversion failed|converting/.test(m))return'The value doesn’t fit the column’s data type. Use CAST, or TRY_CAST to get NULL instead of an error.';
 if(/non-boolean type/.test(m))return'Write a full comparison here, like <code>score &gt;= 4</code>. To count matches, use <code>SUM(CASE WHEN … THEN 1 ELSE 0 END)</code>.';
 if(/Incorrect syntax/.test(m))return'Look at that word and just before it for a missing comma, keyword, bracket or alias.';
 return''}
function errHTML(m,q){tip.q=q||'';const i=m.indexOf('\n'),t=tip(m);return(i>0?`<b>${esc(m.slice(0,i))}</b><br>${esc(m.slice(i+1))}`:/works in SQL Server itself/.test(m)?`<b>Not available here.</b> ${esc(m)}`:`<b>Error:</b> ${esc(m)}`)+(t?`<br>${t}`:'')}
function runsAs(q){if(!q||!/^\s*(with|select)/i.test(strip(q)))return'';const s=strip(q).toUpperCase();
 const parts=[['FROM',/\bFROM\b/],['JOIN',/\bJOIN\b/],['WHERE',/\bWHERE\b/],['GROUP BY',/\bGROUP\s+BY\b/],['HAVING',/\bHAVING\b/],['SELECT',/\bSELECT\b/],['DISTINCT',/\bDISTINCT\b/],['ORDER BY',/\bORDER\s+BY\b/],['TOP',/\bTOP\b/],['OFFSET',/\bOFFSET\b/]].filter(p=>p[1].test(s)).map(p=>p[0]);
 return`<div class="runs">Runs as ${parts.map(p=>`<b>${p}</b>`).join('<i>›</i>')}</div>`}

/*DATA*/
/* ---------- interview lessons -> steps ---------- */
const IVL=IV.map(v=>({id:v.id,c:v.id==='self-join-pairs'?1:6,t:v.t,lv:v.lv,app:{k:'list',u:'helpdesk.example/admin/reports',h:v.t},
 steps:[{t:'The question',k:'idea',ph:'idle',p:`<p><b>${v.s}</b></p>${v.b}<pre class="snip">${hl(v.x)}</pre>`},...v.v.steps.map(s=>({t:s.l,q:fmtSql(s.q)})),{t:'A related pattern',q:v.e,p:'<p>A variation on the same idea. Edit it and press Run to explore.</p>'}],
 task:v.task,st:v.st,sol:v.sol,h:v.h,ord:v.ord}));
const selfJ=IVL.find(l=>l.id==='self-join-pairs');selfJ.t='Self joins';selfJ.app=LISTC;
const L=[...LS.slice(0,LS.findIndex(l=>l.id==='exists')),selfJ,...LS.slice(LS.findIndex(l=>l.id==='exists')),...IVL.filter(l=>l!==selfJ)];
L.forEach(l=>l.steps.push({t:'Your turn',k:'practice',ph:'idle',p:''}));

/* ---------- state ---------- */
let les=null,si=0,custom=null,anim=true,timer=null,view='learn';
const Z={s:1,x:0,y:0};
function locate(){const h=decodeURIComponent(location.hash.slice(1));if(h==='playground')return{view:h};
 if(/^cheatsheet(\/|$)/.test(h))return{view:'cheatsheet',a:h.split('/')[1]||''};
 if(/^practice(\/|$)/.test(h)){const id=h.split('/')[1]||'';const set=id==='top'||/^top-/.test(id)?TOPQ:PALL;return{view:'practice',q:[...PALL,...TOPQ].find(x=>x.id===id)||set.find(x=>!pdone[x.id])||set[0]}}
 const h1=h.replace(/^order-by-limit/,'order-by-top'),m=h1.match(/^(.*?)(?:-(\d+))?$/);let l=L.find(x=>x.id===h1)||L.find(x=>x.id===m[1]);
 if(!l)return{view:'learn',l:L.find(x=>x.id===store.get('at','sql-in-an-app').replace('order-by-limit','order-by-top'))||L[0],s:0};
 const s=l.id===h1?0:Math.min(Math.max(+m[2]-1,0),l.steps.length-1);return{view:'learn',l,s}}
const hashFor=(l,s)=>'#'+l.id+(s?'-'+(s+1):'');

/* ---------- sidebar ---------- */
function sideHTML(){
 const n=L.filter(l=>done[l.id]).length;
 return `<div class="sc"><div class="hd"><svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M1.5 3.5h5l1.5 1.5h6.5v8h-13z" fill="none" stroke="currentColor" stroke-width="1.4"/></svg>Course <small>${L.length} lessons</small></div>
 ${CH.map((c,i)=>{const ls=L.filter(l=>l.c===i),d=ls.filter(l=>done[l.id]).length,on=les&&les.c===i;
  return `<div class="ch${open[i]||on?' open':''}" data-c="${i}"><button data-oc="${i}" aria-expanded="${!!(open[i]||on)}"><svg class="chev" width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M4 2l4 4-4 4" fill="none" stroke="currentColor" stroke-width="1.6"/></svg><span class="n">${String(i+1).padStart(2,'0')}</span>${esc(c)}<span class="c">${d}/${ls.length}</span></button>
  <ul>${ls.map(l=>`<li><a href="${hashFor(l,0)}" class="${les===l&&view==='learn'?'on':''}"><span class="dot${done[l.id]?' done':''}"></span>${esc(l.t)}</a></li>`).join('')}</ul></div>`}).join('')}</div>
 <div class="ft">Progress <div class="bar"><i style="width:${n/L.length*100}%"></i></div><span>${n} / ${L.length}</span></div>`}

/* ---------- step computation ---------- */
function snap(db,tables){const o={},cat=TSQL.catalog(db);for(const t of tables){try{const r=db.exec(`SELECT rowid AS __r, * FROM ${t}`)[0];o[t]=r?{cols:r.columns.slice(1),rows:r.values}:{cols:db.exec(`SELECT name FROM pragma_table_info('${t}')`)[0]?.values.map(v=>v[0])||[],rows:[]};o[t].dec=cat.get(t.toLowerCase())?.cols.map(c=>c.ty.k==='dec'&&c.ty.s<3?c.ty.s:null)}catch(e){}}return o}
function tableExists(db,t){try{return db.exec(`SELECT 1 FROM sqlite_master WHERE type='table' AND name='${t}'`).length>0}catch(e){return false}}
function picksFrom(spec,db){const o={};for(const t in spec){const c=spec[t];if(c==='*')o[t]='*';else if(!c)o[t]=new Set();else try{const r=db.exec(`SELECT rowid FROM ${t} WHERE ${c}`);o[t]=new Set(r.length?r[0].values.map(v=>v[0]):[])}catch(e){}}return o}
function traceMap(res,shown){if(!res)return[];const out=[];res.columns.forEach((rc,ri)=>{const n=rc.toLowerCase();
 for(const t of shown){const T=TS[t];if(!T)continue;
  if(n==='id'){if(shown.length===1||(t==='tickets'&&shown.includes('tickets'))||(t==='agents'&&!shown.includes('tickets')&&shown.includes('agents')))out.push([t,'id',ri])}
  else if(/_id$/.test(n)){if(t===n.replace(/_id$/,'s')&&!(t==='tickets'&&shown.includes('csat')))out.push([t,'id',ri]);else if(T.cols.includes(n))out.push([t,n,ri])}
  else if(['name','agent','city'].includes(n)&&T.cols.includes(n)&&!(n==='city'&&shown.length>1))out.push([t,n,ri])}});return out}
let TS={},RES=null,TR=[];
function compute(){
 const st=les.steps[si];const db=fresh();if(les.setup)TSQL.run(les.setup,db);
 if(st.k!=='practice')for(let j=0;j<si;j++){const s=les.steps[j];if(s.k==='change'&&s.q)try{TSQL.run(s.q,db)}catch(e){}}
 const q=custom??st.q,ph=custom?'done':st.ph||'done';
 let shown=(custom?null:st.tables)||(q?tablesIn(q):null)||[];if(!shown.length)shown=les.tables||tablesIn(les.sol);
 shown=shown.filter(t=>tableExists(db,t)||(st.k==='change'&&/create\s+table/i.test(q||'')));
 const isWrite=!!q&&/\b(insert|update|delete|create|alter|drop|truncate|into)\b|^\s*begin\b/i.test(strip(q));
 const before=isWrite?snap(db,shown):null;
 let appRes=null;if(st.stale&&!custom){try{appRes=TSQL.run(st.aq,db).sets.pop()}catch(e){}}
 let r=null;if(q&&ph!=='idle'){r=exec(q,db)}
 shown=shown.filter(t=>tableExists(db,t));
 const after=snap(db,shown);
 let picks={};if(q&&ph!=='idle'&&!isWrite){picks=(!custom&&st.pick)?picksFrom(st.pick,db):{};const k=r?.pick;if(!Object.keys(picks).length&&k&&shown.includes(k.t))try{const x=TSQL.raw(db,k.s)[0];picks={[k.t]:new Set(x?x.values.map(v=>v[0]):[])}}catch(e){}}
 if(!st.stale||custom){if(isWrite&&!r?.err&&st.aq&&!custom){try{appRes=TSQL.run(st.aq,db).sets.pop()}catch(e){}}else if(r&&!r.err)appRes=last(r)}
 if(isWrite&&custom&&!r.err){const t=shown[0];if(t)try{appRes=db.exec(`SELECT * FROM ${t}`).pop()}catch(e){}}
 const refs=new Set((strip(q||'').toLowerCase().match(/[a-z_]+/g)||[]));const star=/select\s+(distinct\s+)?(top\s*\(?\s*\d+\s*\)?\s+(percent\s+)?(with\s+ties\s+)?)?(\w+\.)?\*/i.test(q||'');
 db.close();
 TS=after;return{st,q,ph,shown,before,after,r,picks,refs,star,isWrite,appRes}}

/* ---------- canvas rendering ---------- */
function dbCard(t,d,c){
 const T=c.after[t],B=c.before&&c.before[t],P=c.picks[t];
 const bm=B?new Map(B.rows.map(r=>[r[0],r])):null,am=new Map(T.rows.map(r=>[r[0],r]));
 let rows=T.rows.map(r=>({r,cl:bm&&!bm.has(r[0])?'add':P?(P==='*'||P.has(r[0])?'pk':'dim'):''}));
 if(bm)B.rows.forEach(r=>{if(!am.has(r[0]))rows.push({r,cl:'del'})}),rows.sort((a,b)=>a.r[0]-b.r[0]);
 const pc=P?(P==='*'?T.rows.length:P.size):0;
 return `<div class="card db"><div class="chd"><span class="tic"><svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M1 1.5h12v11H1zM1 5h12M1 8.5h12M5 1.5v11" fill="none" stroke="#fff" stroke-width="1.3"/></svg></span><b>${t}</b><span class="cnt">${T.rows.length} rows${P?` · ${pc} picked`:''}</span></div>
 <div class="tw"><table><thead><tr>${T.cols.map(h=>`<th class="${c.star||c.refs.has(h.toLowerCase())?'on':''}">${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.map((x,i)=>{const p=bm&&x.cl===''?bm.get(x.r[0]):null;
  return `<tr class="${x.cl}" data-t="${t}" data-i="${x.r[0]}">${x.r.slice(1).map((v,j)=>`<td class="${isNum(v)?'n':''}${p&&p[j+1]!==v?' chg':''}">${fmt(v,T.dec?.[j])}</td>`).join('')}</tr>`}).join('')}</tbody></table></div></div>`}
function resCard(c){
 let body,cnt;
 if(!c.q||c.ph==='idle'){cnt='no query yet';body='<div class="empty">The result appears here…</div>'}
 else if(c.ph==='send'){cnt='paused here';body='<div class="empty pz"><b>Paused on purpose</b><span>This step freezes the moment the database is still reading rows, so nothing has come back yet.</span><button class="nxb" data-nx>Show the rows coming back →</button></div>'}
 else if(c.r.err){cnt='error';body=`<div class="rerr">${errHTML(c.r.err,c.q)}</div>`}
 else{const s=last(c.r);
  if(!s){cnt=c.r.changes+' changed';body=`<div class="rok">OK · ${c.r.changes} row${c.r.changes==1?'':'s'} affected by the last statement</div>`}
  else{cnt=s.values.length+' row'+(s.values.length==1?'':'s');RES=s;TR=traceMap(s,c.shown);
   body=s.values.length?`<div class="tw"><table><thead><tr>${s.columns.map(h=>`<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${s.values.slice(0,200).map((row,i)=>`<tr data-ri="${i}" style="animation-delay:${(.04+Math.min(i,12)*.015).toFixed(3)}s">${row.map((v,j)=>`<td class="${isNum(v)?'n':''}">${fmt(v,s.dec?.[j])}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`:`<div class="empty">0 rows. The query ran, but nothing matched.</div>`}}
 return `<div class="card res"><div class="chd"><span class="tic r"><svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M2 3h10M2 7h10M2 11h6" stroke="#fff" stroke-width="1.5"/></svg></span><b>result</b><span class="cnt">${cnt}</span></div>${body}</div>`}
const GC={'Technical':'#0969da','Billing':'#8250df','Onboarding':'#1b7c83','Engineering':'#bc4c00'};
const ini=n=>String(n||'?').split(/\s+/).map(w=>w[0]||'').join('').slice(0,2).toUpperCase();
function appBody(kind,r,ph,st){
 if(ph==='idle'&&!(st.stale))return`<div class="nothing">Nothing to show yet.<br>The page hasn't asked the database for anything.</div>`;
 if(ph==='send')return`<div class="skel">${'<div></div>'.repeat(4)}</div><div class="empty pz" style="padding:14px"><b>Waiting for the rows</b><span>The page can't show agents until the result arrives in the next step.</span><button class="nxb" data-nx>Next step →</button></div>`;
 if(!r)return`<div class="nothing">This page couldn't load its data.</div>`;
 const C=r.columns.map(c=>c.toLowerCase()),V=r.values.slice(0,40),fi=(...n)=>C.findIndex(c=>n.includes(c));
 const d=(i)=>`style="animation-delay:${(.04+Math.min(i,12)*.02).toFixed(3)}s"`;
 if(!V.length)return`<div class="nothing">No results.</div>`;
 const ti=fi('agent');
 if(kind==='shelf'&&ti>=0){const pi=fi('hourly_rate','cost_per_hour','new_rate'),ai=fi('lead'),gi=fi('team'),used=[ti,pi,ai,gi,fi('id')];
  return`<div class="shelf">${V.map((v,i)=>{const g=gi>=0?v[gi]:'';const extra=v.map((x,j)=>used.includes(j)||x===null?'':`<span class="chipx">${esc(C[j]==='band'||C[j]==='workload'?x:C[j].replace(/_/g,' ')+' '+(isNum(x)&&!Number.isInteger(x)?x.toFixed(2):x))}</span>`).join('');
   return`<div class="bk it" ${d(i)}><div class="cov" style="background:${GC[g]||'#59636e'}"><i class="av">${esc(ini(v[ti]))}</i><span>${esc(g||'Agent')}</span></div><div class="bd"><div class="tt">${esc(v[ti])}</div>${ai>=0?`<div class="au">Lead: ${esc(v[ai]??'')}</div>`:''}<div class="pr">${pi>=0&&v[pi]!==null?'$'+(+v[pi]).toFixed(2)+'/h':''}</div>${extra}</div></div>`}).join('')}</div>`}
 if(kind==='tickets'&&fi('status')>=0){const si2=fi('status'),ii=fi('id','ticket_id'),ni=fi('name'),di=fi('opened','replied','first_reply');
  return`<div class="lst">${V.map((v,i)=>`<div class="ord it" ${d(i)}><b>#${esc(ii>=0?v[ii]??'—':i+1)}</b><span>${esc(ni>=0?v[ni]??'No customer account':'Ticket')}</span><span class="st ${esc(v[si2]||'')}">${esc(v[si2]??'')}</span><small>${di>=0?esc(v[di]??'no reply yet'):''}</small></div>`).join('')}</div>`}
 if((kind==='stats'||V.length===1)&&V.length===1&&C.length<=6&&V[0].some(isNum))return`<div class="tiles">${C.map((c,j)=>`<div class="tile it" ${d(j)}><small>${esc(c.replace(/_/g,' '))}</small><b>${fmt(isNum(V[0][j])&&!Number.isInteger(V[0][j])?+V[0][j].toFixed(2):V[0][j])}</b></div>`).join('')}</div>`;
 const ni=[...C.keys()].reverse().find(j=>V.every(v=>v[j]===null||isNum(v[j])));
 if(kind==='bars'&&ni!==undefined&&ni>0){const mx=Math.max(...V.map(v=>Math.abs(v[ni]||0)))||1;
  return`<div class="bars">${V.map((v,i)=>`<div class="r it" ${d(i)}><span>${v[0]===null?'<span class="null">NULL</span>':esc(v[0])}</span><span class="t"><i style="width:${Math.abs(v[ni]||0)/mx*100}%"></i></span><b>${fmt(v[ni])}</b></div>`).join('')}</div>`}
 return`<div class="lst">${V.map((v,i)=>`<div class="li it" ${d(i)}><b>${fmt(v[0])}</b>${v.slice(1).map((x,j)=>`<span>${esc(C[j+1])}: ${fmt(x)}</span>`).join('')}</div>`).join('')}</div>`}
function appCard(c){
 const a=(!custom&&c.st.app)||les.app||{k:'list',u:'helpdesk.example',h:'Page'};
 const ph=c.ph==='send'?'send':(c.ph==='idle'&&!c.st.stale)?'idle':'done';
 const tag=ph==='send'?'waiting for rows (paused)':ph==='idle'?'idle':c.st.stale&&!custom?'showing an old snapshot':custom?'rendering your query':c.appRes?`✓ ${c.appRes.values.length} row${c.appRes.values.length==1?'':'s'} → ${c.appRes.values.length} ${({shelf:'cards',tickets:'tickets',bars:'bars',stats:'tiles'})[a.k]||'items'}`:'rendered from the result';
 const sub=ph==='send'?'Loading…':ph==='idle'?'No data requested':c.appRes?`${c.appRes.values.length} item${c.appRes.values.length==1?'':'s'}`:c.r?.err?'Error loading data':'';
 return `<div class="zone appz"><div class="wtag">${tag}</div><h6>APP</h6><div class="wwin"><div class="wbar"><i></i><i></i><i></i><span>${esc(a.u)}</span></div><div class="wpg"><h4>${esc(a.h)}</h4><div class="sub">${sub}</div>${appBody(a.k,c.appRes,ph,c.st)}</div></div></div>`}
function renderStage(){
 const c=compute();const q=c.q;
 RES=null;TR=[];
 const pill=q&&c.ph!=='idle'?`<div class="qpill${custom?' you':''}"><b>${custom?'✎':'←'}</b><span>${esc(q.replace(/\s+/g,' ').trim())}</span></div>`:'';
 const inner=$('#inner');
 inner.innerHTML=`<div class="left"><div class="zone">${pill}<h6>DATABASE</h6><div class="dbz">${c.shown.map(t=>dbCard(t,0,c)).join('')||(c.st.k==='practice'?'<p class="empty">This table doesn&rsquo;t exist yet. Write the statement in the editor and press <b>Run</b> to see it here.</p>':'<p class="empty">No tables in this query.</p>')}</div></div><div class="zone"><h6>QUERY RESULT</h6>${resCard(c)}</div></div>${appCard(c)}`;
 $('#cv').classList.toggle('anim',anim);anim=true;
 camApply();linkDraw(c);
 renderSteps();renderPanel(c);tour(c)}
function renderSteps(){const n=les.steps.length;
 $('#steps').innerHTML=les.steps.map((s,i)=>`${i?'<span class="sep"></span>':''}<button data-step="${i}" class="${i===si?'on':''}${i<si?' seen':''}${s.k==='practice'?' pr':''}" aria-current="${i===si?'step':'false'}"><i>${i+1}</i>${esc(s.t)}</button>`).join('');
 $('#steps .on')?.scrollIntoView({block:'nearest',inline:'nearest'})}
function renderPanel(c){
 const st=c.st,n=les.steps.length,nx=les.steps[si+1],li=L.indexOf(les),nl=L[li+1];
 const kind=st.k==='practice'?'practice':st.k==='change'?'change':st.k==='idea'?'idea':'query';
 const nextBtn=nx?`<button class="btn navy" data-act="next">Next: ${esc(nx.t)} <span aria-hidden="true">→</span></button>`:nl?`<a class="btn navy" href="${hashFor(nl,0)}">Next lesson: ${esc(nl.t)} <span aria-hidden="true">→</span></a>`:'<span></span>';
 const top=`<div class="box"><div class="shd"><span>STEP ${si+1} / ${n}${les.lv?` · ${les.lv}`:''}</span><span class="kind ${kind}">${kind.toUpperCase()}</span></div><h2>${esc(st.k==='practice'?'Your turn':st.t)}</h2>
  <div class="txt">${st.k==='practice'?`<p class="task">${esc(les.task)}</p><p style="color:var(--mut)">Write the query below and press <b>Check</b>. The canvas shows what your query does.</p>${done[les.id]?'<p class="kind" style="display:inline-block">SOLVED</p>':''}`:st.p||''}</div>
  <div class="nv"><button class="btn" data-act="prev"${si||li?'':' disabled'}><span aria-hidden="true">←</span> Back</button>${nextBtn}</div>
  <div class="keys"><kbd>←</kbd> <kbd>→</kbd> step · <kbd>R</kbd> replay · <kbd>P</kbd> autoplay · or click any step below the canvas</div></div>`;
 const code=st.k==='practice'?(drafts[les.id]??les.st):(custom??c.q??'');
 const ed=`<div class="sqlp"><div class="shd">SQL Server <small>T-SQL</small></div><div class="edbox"><pre aria-hidden="true"><code></code></pre><textarea id="ta" spellcheck="false" autocapitalize="off" autocomplete="off" aria-label="SQL editor">${esc(code)}</textarea></div>
  <div class="edbar"><button class="btn pri" data-act="run">Run</button>${st.k==='practice'?'<button class="btn blue" data-act="check">Check</button><span class="sp"></span><button class="btn" data-act="hint">Hint</button><button class="btn" data-act="expect">Expected</button><button class="btn" data-act="sol">Solution</button>':`<span class="sp"></span>${custom!==null?'<button class="btn" data-act="reset">Back to the lesson</button>':'<span style="font-size:12px;color:var(--mut);align-self:center">Edit and run your own version</span>'}`}</div>
  <div class="fb" id="fb"></div>${runsAs(code)}</div>`;
 $('#panel').innerHTML=top+ed;sync($('#ta'))}
function sync(ta){if(!ta)return;ta.previousElementSibling.firstChild.innerHTML=hl(ta.value)+'\n';ta.style.height='auto';ta.style.height=ta.scrollHeight+'px'}

/* ---------- camera: the canvas is a world moved by one transform (x, y, scale) ---------- */
let fitDone=false,userZoom=false,lastShot=['db','res','app'];const wide=()=>innerWidth>1020,NW=1200;
const CAM={x:0,y:0,s:1,raf:0,done:null};
const clampN=(v,a,b)=>Math.min(b,Math.max(a,v));
const bez=(x1,y1,x2,y2)=>t=>{let a=t;for(let i=0;i<8;i++){const x=3*x1*a*(1-a)**2+3*x2*a*a*(1-a)+a**3-t,d=3*x1*(1-a)**2+6*(x2-x1)*a*(1-a)+3*(1-x2)*a*a;if(Math.abs(x)<1e-5||!d)break;a=clampN(a-x/d,0,1)}return 3*y1*a*(1-a)**2+3*y2*a*a*(1-a)+a**3};
const EZ=bez(.22,1,.36,1);
const NODE={db:()=>$('#inner .left>.zone:first-child'),res:()=>$('#inner .left>.zone+.zone'),app:()=>$('#inner .appz')};
function camApply(){const i=$('#inner'),cv=$('#cv');if(!i)return;
 if(!wide()){i.style.transform='';i.style.width='';cv.style.backgroundSize='';cv.style.backgroundPosition='';return}
 i.style.width=NW+'px';i.style.transform=`translate(${CAM.x}px,${CAM.y}px) scale(${CAM.s})`;
 cv.style.backgroundSize=`${22*CAM.s}px ${22*CAM.s}px`;cv.style.backgroundPosition=`${CAM.x}px ${CAM.y}px`;
 const l=$('#zl');if(l)l.textContent=Math.round(CAM.s*100)+'%'}
function camStop(){cancelAnimationFrame(CAM.raf);CAM.raf=0;const d=CAM.done;CAM.done=null;d&&d(false)}
const MOVE=280;/* ms per camera move */
function camTo(t,ms=MOVE){camStop();return new Promise(res=>{const a={x:CAM.x,y:CAM.y,s:CAM.s},t0=performance.now();CAM.done=res;
 const f=now=>{const k=Math.min(1,(now-t0)/ms),e=EZ(k);CAM.x=a.x+(t.x-a.x)*e;CAM.y=a.y+(t.y-a.y)*e;CAM.s=a.s+(t.s-a.s)*e;camApply();
  if(k<1)CAM.raf=requestAnimationFrame(f);else{CAM.raf=0;CAM.done=null;res(true)}};CAM.raf=requestAnimationFrame(f)})}
// World-space box: offsets are untouched by the transform, so no visual measuring is needed.
function wrect(el){const i=$('#inner');let x=0,y=0,e=el;while(e&&e!==i){x+=e.offsetLeft;y+=e.offsetTop;e=e.offsetParent}return{x,y,w:el.offsetWidth,h:el.offsetHeight}}
function fitBounds(b,pad,lo=.55,hi=1.35){const cv=$('#cv'),vw=cv.clientWidth,vh=cv.clientHeight;
 const s=clampN(Math.min((vw-pad*2)/b.w,(vh-pad*2)/b.h),lo,hi);
 return{s,x:(vw-b.w*s)/2-b.x*s,y:b.h*s>vh-pad*2?pad-b.y*s:(vh-b.h*s)/2-b.y*s}}
let lastFocus={keys:['db','res','app'],pad:32,lo:.5};
function focusNodes(keys,pad=48,o={}){if(!wide())return Promise.resolve(false);
 const rs=keys.map(k=>NODE[k]?.()).filter(e=>e&&e.offsetWidth).map(wrect);if(!rs.length)return Promise.resolve(false);
 lastFocus={keys,pad,lo:o.lo??.55};
 const x0=Math.min(...rs.map(r=>r.x)),y0=Math.min(...rs.map(r=>r.y)),x1=Math.max(...rs.map(r=>r.x+r.w)),y1=Math.max(...rs.map(r=>r.y+r.h));
 const t=fitBounds({x:x0,y:y0,w:x1-x0,h:y1-y0},pad,lastFocus.lo);
 if(o.instant){camStop();Object.assign(CAM,t);camApply();return Promise.resolve(true)}return camTo(t,o.ms||MOVE)}
function camFit(){userZoom=false;fitDone=true;return focusNodes(['db','res','app'],32,{lo:.5})}
function zoomAt(f,px,py){camStop();const ns=clampN(CAM.s*f,.4,2),wx=(px-CAM.x)/CAM.s,wy=(py-CAM.y)/CAM.s;CAM.s=ns;CAM.x=px-wx*ns;CAM.y=py-wy*ns;userZoom=true;camApply()}
// Dashed flow line from the query result into the page, with a row-count badge.
function linkDraw(c){$('#inner .flow')?.remove();if(!wide())return;const r=NODE.res(),a=$('#inner .wwin');if(!r||!a||!c.appRes)return;
 const R=wrect(r),A=wrect(a),x0=R.x+R.w,y0=R.y+Math.min(R.h/2,160),x1=A.x,y1=A.y+Math.min(A.h/2,140);if(x1-x0<30)return;
 const L=x0,T=Math.min(y0,y1)-30,W=x1-x0,H=Math.abs(y1-y0)+60,mx=W/2,n=c.appRes.values.length;
 const d=document.createElement('div');d.className='flow';Object.assign(d.style,{left:L+'px',top:T+'px',width:W+'px',height:H+'px'});
 d.innerHTML=`<svg width="${W}" height="${H}"><path d="M0 ${y0-T} C ${mx} ${y0-T}, ${mx} ${y1-T}, ${W} ${y1-T}"/><circle class="a" cx="0" cy="${y0-T}" r="4"/><circle class="b" cx="${W}" cy="${y1-T}" r="4"/></svg><span style="top:${(y0+y1)/2-T}px">${n} row${n==1?'':'s'}</span>`;
 $('#inner').appendChild(d)}
{const cv=$('#cv');let dr=null;
 cv.addEventListener('pointerdown',e=>{if(!wide()||e.button||e.target.closest('button,a,textarea,input,select,.res tbody tr'))return;dr={x:e.clientX,y:e.clientY,id:e.pointerId,m:false}});
 cv.addEventListener('pointermove',e=>{if(!dr)return;const dx=e.clientX-dr.x,dy=e.clientY-dr.y;
  if(!dr.m){if(Math.abs(dx)+Math.abs(dy)<4)return;dr.m=true;cv.setPointerCapture(dr.id);cv.classList.add('drag');stopTour()}
  camStop();CAM.x+=dx;CAM.y+=dy;dr.x=e.clientX;dr.y=e.clientY;userZoom=true;camApply();e.preventDefault()});
 const end=e=>{const d=dr;dr=null;cv.classList.remove('drag');
  // a click (no drag) on a block frames that block
  if(d&&!d.m&&e.type==='pointerup'){const z=e.target.closest('#inner .zone');if(z){stopTour();userZoom=true;focusNodes([z.classList.contains('appz')?'app':z.previousElementSibling?'res':'db'],40)}}};
 cv.addEventListener('pointerup',end);cv.addEventListener('pointercancel',end);
 let acc=1,raf=0,at=[0,0];
 cv.addEventListener('wheel',e=>{if(!wide())return;e.preventDefault();stopTour();const r=cv.getBoundingClientRect();at=[e.clientX-r.left,e.clientY-r.top];
  const dy=Math.max(-80,Math.min(80,e.deltaMode===1?e.deltaY*16:e.deltaY));acc*=Math.exp(-dy*(e.ctrlKey?.01:.0022));
  if(!raf)raf=requestAnimationFrame(()=>{raf=0;const f=acc;acc=1;zoomAt(f,at[0],at[1])})},{passive:false});
 cv.addEventListener('dblclick',e=>{if(!wide()||e.target.closest('#inner .zone,button,a,textarea'))return;stopTour();focusNodes(lastShot,48)});
 let lw=0,lh=0;const ro=new ResizeObserver(()=>{if(!les||view!=='learn')return;const w=cv.clientWidth,h=cv.clientHeight;if(w===lw&&h===lh)return;lw=w;lh=h;
  camApply();if(wide()&&fitDone)focusNodes(lastFocus.keys,lastFocus.pad,{instant:true,lo:lastFocus.lo})});ro.observe(cv)}
$('#zin').onclick=()=>{stopTour();const cv=$('#cv');zoomAt(1.2,cv.clientWidth/2,cv.clientHeight/2)};
$('#zout').onclick=()=>{stopTour();const cv=$('#cv');zoomAt(1/1.2,cv.clientWidth/2,cv.clientHeight/2)};
$('#zfit').onclick=()=>{stopTour();camFit()};

/* ---------- camera tour: database → result → page, like a film camera on every step ---------- */
let tourOn=store.get('tour',true),tourId=0;const RM=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
function stopTour(){tourId++;camStop();document.querySelectorAll('#inner .zone').forEach(z=>playIn(z));$('#cv').classList.remove('touring');document.querySelectorAll('#inner .focus').forEach(e=>e.classList.remove('focus'))}
const wait=(ms,id)=>new Promise(r=>setTimeout(()=>r(id===tourId),ms));
const finite=a=>a.effect?.getTiming?.().iterations!==Infinity;
function holdIn(el){el?.getAnimations?.({subtree:true}).forEach(a=>{if(finite(a)){a.pause();a.currentTime=0}})}
function playIn(el,skip){const an=(el?.getAnimations?.({subtree:true})||[]).filter(finite);if(skip&&an.length){const m=Math.min(...an.map(a=>a.effect.getTiming().delay||0));an.forEach(a=>a.currentTime=Math.max(0,m-120))}an.forEach(a=>a.play())}
async function tour(c){stopTour();const id=tourId;if(!wide())return;
 const shots=c.ph==='idle'?[[['app'],0]]:c.ph==='send'?[[['db'],160],[['db','res'],0]]:c.st.k==='change'?[[['db'],260],[['db','res','app'],0]]:[[['db'],160],[['db','res'],260],[['res','app'],0]];
 lastShot=shots[shots.length-1][0];
 if(!tourOn||custom!==null||c.st.k==='practice'){if(!fitDone)await focusNodes(['db','res','app'],32,{instant:true,lo:.5}),fitDone=true;else if(!userZoom)camFit();return}
 fitDone=true;userZoom=false;const cv=$('#cv');cv.classList.add('touring');
 const shown=new Set();
 for(const k of ['res','app'])holdIn(NODE[k]?.());
 for(const [keys,dwell] of shots){
  document.querySelectorAll('#inner .focus').forEach(e=>e.classList.remove('focus'));keys.forEach(k=>NODE[k]?.()?.classList.add('focus'));
  const move=focusNodes(keys,keys.length>1?40:56);
  for(const k of keys)if(k!=='db'&&!shown.has(k)){shown.add(k);playIn(NODE[k]?.(),1)}
  if(!await move)return;
  if(dwell&&!await wait(dwell,id))return}
 if(id===tourId){cv.classList.remove('touring');document.querySelectorAll('#inner .focus').forEach(e=>e.classList.remove('focus'))}}
function setTour(v){tourOn=v;store.set('tour',v);const b=$('#tourb');if(b){b.setAttribute('aria-pressed',v);b.title=v?'Camera follows the data (on)':'Camera follows the data (off)'}document.body.classList.toggle('still',!v&&RM());if(!v){stopTour()}}
$('#tourb').onclick=()=>{setTour(!tourOn);if(tourOn&&les&&view==='learn')renderStage();else camFit()};setTour(tourOn);

/* ---------- trace on hover ---------- */
$('#inner').addEventListener('pointerover',e=>{const tr=e.target.closest('.res tbody tr');document.querySelectorAll('#inner tr.tr').forEach(x=>x.classList.remove('tr'));if(!tr||!RES)return;
 const row=RES.values[+tr.dataset.ri];for(const [t,col,ri] of TR){const T=TS[t];if(!T)continue;const ci=T.cols.indexOf(col);const v=row[ri];if(v===null)continue;
  T.rows.forEach(r=>{if(r[ci+1]===v)document.querySelector(`#inner tr[data-t="${t}"][data-i="${r[0]}"]`)?.classList.add('tr')})}});
$('#inner').addEventListener('pointerleave',()=>document.querySelectorAll('#inner tr.tr').forEach(x=>x.classList.remove('tr')));

/* ---------- checking ---------- */
const norm=v=>v===null?'∅':isNum(v)?String(Math.round(v*1e4)/1e4):String(v);
function resultOf(code,l){if(l.verify){const db=fresh();try{if(l.setup)TSQL.run(l.setup,db);TSQL.run(code,db);const r=TSQL.raw(db,l.verify);return r[0]||{columns:[],values:[]}}finally{db.close()}}
 const r=exec(code);if(r.err)throw new Error(r.err);return last(r)||{columns:[],values:[]}}
function check(l,sql){let a;try{a=resultOf(sql,l)}catch(e){return{ok:0,m:'Your query has an error.<br>'+errHTML(e.message,sql)}}const b=resultOf(l.sol,l);
 if(a.columns.length!==b.columns.length)return{ok:0,m:`Expected ${b.columns.length} column${b.columns.length==1?'':'s'}; yours has ${a.columns.length}.`};
 if(a.values.length!==b.values.length)return{ok:0,m:`Expected ${b.values.length} row${b.values.length==1?'':'s'}; yours has ${a.values.length}.`};
 const A=a.values.map(r=>JSON.stringify(r.map(norm))),B=b.values.map(r=>JSON.stringify(r.map(norm)));if(A.join()===B.join())return{ok:1};
 if([...A].sort().join()===[...B].sort().join())return l.ord?{ok:0,m:'The right rows, but in the wrong order.'}:{ok:1};
 return{ok:0,m:'Right shape, but some values differ. Press Expected to compare.'}}
function tblHTML(r){return`<div class="tw"><table><thead><tr>${r.columns.map(h=>`<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${r.values.slice(0,200).map(row=>`<tr>${row.map((v,j)=>`<td class="${isNum(v)?'n':''}">${fmt(v,r.dec?.[j])}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`}

/* ---------- pages ---------- */
const SCH=Object.fromEntries([...SEED.matchAll(/CREATE TABLE (\w+) \((.*)\);/g)].map(m=>[m[1],m[2].split(/,\s*(?![^(]*\))/).map(c=>c.split(' ').slice(0,2))]));
function playground(){return`<div class="wrap"><h1>Playground</h1><p class="lede">A free SQL Server console on the help desk database: customers, support agents, tickets, the hours worked on them and CSAT survey scores. Changes persist until you reset, so you can create tables, insert rows and query them.</p><p class="eng">Runs inside this page on a practice engine that follows SQL Server’s rules and messages. Stored procedures, MERGE and loops need a real SQL Server.</p>
 <div class="pg"><div class="sch">${Object.entries(SCH).map(([t,c],i)=>`<details${i<2?' open':''}><summary>${t}</summary>${c.map(([n,y])=>`<div>${n} <small>${y}</small></div>`).join('')}<button class="btn" data-act="pins" data-t="${t}">Query ${t}</button></details>`).join('')}</div>
 <div><div class="sqlp"><div class="shd">SQL Server <small>T-SQL</small></div><div class="edbox"><pre aria-hidden="true"><code></code></pre><textarea id="ta" spellcheck="false" autocapitalize="off" autocomplete="off" aria-label="SQL editor">${esc(store.get('play',SAMPLES[2]))}</textarea></div><div class="edbar"><button class="btn pri" data-act="prun">Run</button><span class="sp"></span><button class="btn" data-act="preset">Reset database</button></div></div>
 <div class="res2" id="pout"></div></div></div></div>`}
function cheat(){return`<div class="wrap vw"><h1>Visual cheat sheet</h1><p class="lede">Every important SQL topic as a picture: what goes in, what the query does, what comes out. The examples use the help desk tables, so you can paste any snippet into the playground. Each topic ends with practice questions.</p>
 <nav class="toc" aria-label="Topics">${VT.map((t,i)=>`<a href="#cheatsheet/${t.id}"><span>${String(i+1).padStart(2,'0')}</span>${esc(t.t)}</a>`).join('')}</nav>
 <div class="vt">${VT.map((t,i)=>{const d=t.qs.filter(q=>pdone[q.id]).length;return`<section class="vc" id="t-${t.id}"><header><span class="num">${String(i+1).padStart(2,'0')}</span><h2>${esc(t.t)}</h2></header><p class="w">${t.w}</p><div class="pic">${t.pic()}</div>
 <div class="code"><div class="cap">Syntax<button class="btn" data-act="copy" data-t="${esc(t.c)}">Copy</button></div><pre><code>${hl(t.c)}</code></pre></div><p class="tipx"><b>Remember</b> ${esc(t.tip)}</p>
 ${t.qs.length?`<div class="vcf"><span class="pd">${t.qs.map(q=>`<i class="${q.lv}${pdone[q.id]?' on':''}" title="${LVN[q.lv]}"></i>`).join('')} ${d}/${t.qs.length} solved · easy → hard</span><a class="btn navy" href="#practice/${(t.qs.find(q=>!pdone[q.id])||t.qs[0]).id}">Practice ${t.qs.length} questions <span aria-hidden="true">→</span></a></div>`:''}</section>`}).join('')}</div></div>`}
const lvb=l=>`<span class="lvb ${l}">${LVN[l]}</span>`;
function practice(q){const top=!!q.top,set=top?TOPQ:PALL,t=top?null:VT.find(x=>x.qs.includes(q)),n=set.filter(x=>pdone[x.id]).length,gi=set.indexOf(q),pv=set[gi-1],nx=set[gi+1];
 const tabs=tablesIn(q.sol).filter(x=>x!=='feedback');
 const rail=top?`<nav class="ptl tg50" aria-label="Top 50 questions">${['e','m','h'].map(l=>{const g=TOPQ.filter(x=>x.lv===l);return`<div class="pt"><b>${LVN[l]} <small>${g.filter(x=>pdone[x.id]).length}/${g.length}</small></b><span>${g.map(y=>`<a href="#practice/${y.id}" class="qd ${l}${pdone[y.id]?' ok':''}${y===q?' cur':''}" aria-label="Question ${y.n}${pdone[y.id]?', solved':''}">${y.n}</a>`).join('')}</span></div>`}).join('')}</nav>`
  :`<nav class="ptl" aria-label="Practice topics">${VT.filter(x=>x.qs.length).map(x=>`<div class="pt${x===t?' on':''}"><a href="#practice/${x.qs[0].id}">${esc(x.t)}<small>${x.qs.filter(y=>pdone[y.id]).length}/${x.qs.length}</small></a><span>${x.qs.map((y,j)=>`<a href="#practice/${y.id}" class="qd ${y.lv}${pdone[y.id]?' ok':''}${y===q?' cur':''}" title="${LVN[y.lv]}" aria-label="${esc(x.t)} question ${j+1}, ${LVN[y.lv]}${pdone[y.id]?', solved':''}">${j+1}</a>`).join('')}</span></div>`).join('')}</nav>`;
 return`<div class="wrap pw"><h1>Practice</h1>
 <div class="pmode" role="tablist"><a role="tab" aria-selected="${!top}" href="#practice/${(PALL.find(x=>!pdone[x.id])||PALL[0]).id}">By topic <small>${PALL.length} · easy, medium, hard in every topic</small></a><a role="tab" aria-selected="${top}" href="#practice/top">Top 50 interview questions <small>real company scenarios, no topic hints</small></a></div>
 <p class="lede">${top?'Mixed questions the way interviewers and managers ask them: a business request, not a topic name. Work out which SQL fits. They go from easy to hard.':'Every topic has easy, medium and hard questions, checked against the database. Stuck? Open the picture, then the hint.'}</p>
 <div class="ptop"><b>${n} / ${set.length} solved</b><div class="bar"><i style="width:${100*n/set.length}%"></i></div><button class="btn" data-act="prnext">Next unsolved <span aria-hidden="true">→</span></button>
 <span class="lgd">${lvb('e')}${lvb('m')}${lvb('h')}</span></div>
 <div class="pp">${rail}
 <section class="pcard"><div class="pch">${top?`<span class="tg">Interview question ${q.n} of 50</span>`:`<span class="tg">${esc(t.t)}</span><span>Question ${t.qs.indexOf(q)+1} of ${t.qs.length}</span>`}${lvb(q.lv)}${pdone[q.id]?'<span class="okb">Solved</span>':''}</div>
 <p class="pq">${q.q}</p><div class="ptabs">Tables: ${tabs.map(x=>`<code>${x}</code>`).join(' ')}${q.verify?' · <i>changes the data: checked on a fresh copy</i>':''}${q.ord?' · <i>row order matters</i>':''}</div>
 ${top?'':`<details class="ppic"><summary>Show the picture for “${esc(t.t)}”</summary><div class="pic">${t.pic()}</div><pre class="snip"><code>${hl(t.c)}</code></pre></details>`}
 <div class="sqlp"><div class="shd">SQL Server <small>T-SQL · Ctrl+Enter runs</small></div><div class="edbox"><pre aria-hidden="true"><code></code></pre><textarea id="ta" spellcheck="false" autocapitalize="off" autocomplete="off" aria-label="Your SQL for this question">${esc(pdraft[q.id]||'')}</textarea></div>
 <div class="edbar"><button class="btn pri" data-act="prrun">Run</button><button class="btn blue" data-act="prcheck">Check</button><span class="sp"></span><button class="btn" data-act="prhint">Hint</button><button class="btn" data-act="prexp">Expected</button><button class="btn" data-act="prsol">Solution</button></div></div>
 <div id="pfb" aria-live="polite"></div><div class="res2" id="pout"></div>
 <div class="nv">${pv?`<a class="btn" href="#practice/${pv.id}"><span aria-hidden="true">←</span> Previous</a>`:'<span></span>'}${nx?`<a class="btn navy" href="#practice/${nx.id}">Next question <span aria-hidden="true">→</span></a>`:'<span></span>'}</div></section></div></div>`}
function prRun(){if(!SQL||!pq)return;const v=$('#ta').value;if(!v.trim())return;const o=$('#pout');
 if(pq.verify){try{const r=resultOf(v,pq);o.innerHTML=`<p class="meta">The table after your statements</p>`+tblHTML(r)}catch(e){o.innerHTML=`<div class="rerr" style="margin:0">${errHTML(e.message,v)}</div>`}return}
 const r=exec(v);if(r.err){o.innerHTML=`<div class="rerr" style="margin:0">${errHTML(r.err,v)}</div>`;return}const s2=last(r);
 o.innerHTML=s2?`<p class="meta">${s2.values.length} rows</p>`+tblHTML(s2):`<div class="rok" style="margin:0">OK · ${r.changes} row(s) changed</div>`}
function prun(){const ta=$('#ta');if(!SQL||!ta)return;store.set('play',ta.value);const r=exec(ta.value,PDB);const o=$('#pout');
 if(r.err){o.innerHTML=`<div class="rerr" style="margin:0">${errHTML(r.err,ta.value)}</div>`;return}const s=last(r);
 o.innerHTML=s?`<p class="meta">${s.values.length} rows</p>`+tblHTML(s):`<div class="rok" style="margin:0">OK · ${r.changes} row(s) changed</div>`}

/* ---------- router ---------- */
function go(){
 const loc=locate();view=loc.view;stopPlay();
 document.body.classList.remove('open');setMenu&&setMenu();
 document.querySelectorAll('[data-n]').forEach(a=>a.classList.toggle('on',a.dataset.n===view));
 if(les)$('[data-n=learn]').setAttribute('href',hashFor(les,si));
 const g=$('#appg');g.querySelector('.page')?.remove();
 if(view!=='learn'){$('#stage').hidden=true;$('#panel').hidden=true;$('#panel').innerHTML='';$('#inner').innerHTML='';fitDone=false;const p=document.createElement('main');p.className='page';pq=view==='practice'?loc.q:null;p.innerHTML=view==='playground'?playground():view==='practice'?practice(pq):cheat();g.appendChild(p);sync($('#ta'));$('#side').innerHTML=sideHTML();if(view==='playground'&&SQL)prun();
  if(view==='cheatsheet'){const el=loc.a&&document.getElementById('t-'+loc.a);if(el)el.scrollIntoView({block:'start'})}else{p.scrollTop=0;const on=p.querySelector('.pt.on');if(on&&!wide()){const r=on.parentElement;r.scrollLeft=on.offsetLeft-r.offsetLeft-12}}
  document.title=({playground:'Playground',practice:'Practice',cheatsheet:'Visual cheat sheet'})[view]+' · SQL learning course';return}
 $('#stage').hidden=false;$('#panel').hidden=false;
 const changed=les!==loc.l;les=loc.l;si=loc.s;custom=null;if(changed)fitDone=false;store.set('at',les.id);
 document.title=les.t+' · SQL learning course';
 $('#side').innerHTML=sideHTML();$('#side .on')?.scrollIntoView({block:'nearest'});
 if(!SQL){$('#inner').innerHTML='<p class="empty">Loading the SQL engine…</p>';renderSteps();return}
 renderStage();if(!wide()&&changed)scrollTo(0,0)}
function setStep(i){if(i<0){const p=L[L.indexOf(les)-1];if(p)location.hash=hashFor(p,p.steps.length-1);return}
 if(i>=les.steps.length){const n=L[L.indexOf(les)+1];if(n)location.hash=hashFor(n,0);else stopPlay();return}
 location.hash=hashFor(les,i)}
function stopPlay(){clearInterval(timer);timer=null;playIcon()}
function playIcon(){$('#play').innerHTML=timer?'<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M5 3v10M11 3v10" stroke="currentColor" stroke-width="2"/></svg>':'<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M5 3l8 5-8 5z" fill="currentColor"/></svg>';$('#play').setAttribute('aria-label',timer?'Pause autoplay':'Autoplay steps')}
function togglePlay(){if(timer){stopPlay();return}timer=setInterval(()=>{if(les.steps[si+1]&&les.steps[si+1].k!=='practice')setStep(si+1);else stopPlay()},5000);playIcon()}

/* ---------- palette ---------- */
let pi=0;
function palList(){const q=$('#pq').value.toLowerCase().trim();const res=L.filter(l=>!q||(l.t+' '+CH[l.c]+' '+l.steps.map(s=>s.t+' '+(s.q||'')).join(' ')).toLowerCase().includes(q)).slice(0,30);pi=Math.min(pi,Math.max(res.length-1,0));
 $('#pl').innerHTML=res.map((l,i)=>`<li><a href="${hashFor(l,0)}" class="${i===pi?'sel':''}">${esc(l.t)}<small>${String(l.c+1).padStart(2,'0')} ${esc(CH[l.c])}</small></a></li>`).join('')||'<li class="meta" style="padding:10px">No lessons match.</li>'}
function openPal(){const d=$('#pal');if(d.open)return;$('#pq').value='';pi=0;palList();try{d.showModal()}catch(e){d.setAttribute('open','')}$('#pq').focus()}
$('#sbtn').onclick=openPal;
$('#pq').addEventListener('input',()=>{pi=0;palList()});
$('#pq').addEventListener('keydown',e=>{const n=$('#pl').querySelectorAll('a').length;if(e.key==='ArrowDown'){pi=(pi+1)%Math.max(n,1);palList();e.preventDefault()}else if(e.key==='ArrowUp'){pi=(pi-1+n)%Math.max(n,1);palList();e.preventDefault()}else if(e.key==='Enter'){const a=$('#pl a.sel');if(a){location.hash=a.getAttribute('href');$('#pal').close()}}});
$('#pl').addEventListener('click',e=>{if(e.target.closest('a'))$('#pal').close()});

/* ---------- events ---------- */
document.addEventListener('input',e=>{if(e.target.id!=='ta')return;sync(e.target);if(view==='practice'&&pq){pdraft[pq.id]=e.target.value;store.set('pdraft',pdraft)}if(view==='learn'&&les.steps[si].k==='practice'){drafts[les.id]=e.target.value;store.set('drafts',drafts)}});
document.addEventListener('click',e=>{if(view==='learn'&&e.target.closest('[data-nx]')){e.preventDefault();setStep(si+1)}});
document.addEventListener('keydown',e=>{
 if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();openPal();return}
 if(e.target.id==='ta'&&(e.ctrlKey||e.metaKey)&&e.key==='Enter'){e.preventDefault();view==='learn'?runCustom():view==='practice'?prRun():prun();return}
 if(e.key==='Escape'&&document.body.classList.contains('open')){document.body.classList.remove('open');setMenu();$('#menu').focus();return}
 if(view!=='learn'||e.target.closest('input,textarea,select,dialog')||e.ctrlKey||e.metaKey||e.altKey)return;
 if(e.key==='ArrowRight'){setStep(si+1);e.preventDefault()}else if(e.key==='ArrowLeft'){setStep(si-1);e.preventDefault()}
 else if(e.key==='r'||e.key==='R')renderStage();else if(e.key==='p'||e.key==='P')togglePlay()});
function runCustom(){if(!SQL)return;const v=$('#ta').value.trim();if(!v)return;custom=v;const pos=$('#ta').selectionStart;renderStage();const ta=$('#ta');ta.focus();ta.setSelectionRange(pos,pos);if(!wide())$('#cv').scrollIntoView({behavior:'smooth'})}
document.addEventListener('click',e=>{
 const oc=e.target.closest('[data-oc]');if(oc){const i=+oc.dataset.oc,c=oc.parentElement;c.classList.toggle('open');open[i]=c.classList.contains('open')?1:0;oc.setAttribute('aria-expanded',!!open[i]);store.set('open',open);return}
 const sb=e.target.closest('[data-step]');if(sb){setStep(+sb.dataset.step);return}
 const b=e.target.closest('[data-act]');if(!b)return;const a=b.dataset.act;
 if(a==='next')setStep(si+1);else if(a==='prev')setStep(si-1);
 else if(a==='run')runCustom();
 else if(a==='reset'){custom=null;renderStage()}
 else if(a==='check'){if(!SQL)return;runCustom();const r=check(les,$('#ta').value);const f=$('#fb');
  if(r.ok){const first=!done[les.id];done[les.id]=1;store.set('done',done);$('#side').innerHTML=sideHTML();const n=L[L.indexOf(les)+1];
   f.innerHTML=`<div class="ok"><b>Correct!</b> ${n?`<a href="${hashFor(n,0)}">Next lesson: ${esc(n.t)} →</a>`:'You finished the whole course.'}</div>`;toast(first?'Lesson complete':'Correct')}
  else f.innerHTML=`<div class="no"><b>Not yet.</b> ${r.m}</div>`}
 else if(a==='hint')$('#fb').innerHTML=`<div class="hn"><b>Hint:</b> ${les.h}</div>`;
 else if(a==='sol')$('#fb').innerHTML=`<div class="hn"><b>One solution</b><pre>${hl(fmtSql(les.sol))}</pre><button class="btn" data-act="usesol" style="margin-top:8px">Put in editor</button></div>`;
 else if(a==='usesol'){const ta=$('#ta');ta.value=fmtSql(les.sol);ta.dispatchEvent(new Event('input',{bubbles:true}))}
 else if(a==='expect'){if(!SQL)return;const r=resultOf(les.sol,les);$('#fb').innerHTML=`<div class="hn"><b>Expected output</b>${les.verify?' (the table after your statements)':''}${les.ord?', in this order':', in any order'}. Column names don't have to match.<div style="margin-top:8px;background:var(--bg);border-radius:8px">${tblHTML(r)}</div></div>`}
 else if(a==='copy')navigator.clipboard?.writeText(b.dataset.t).then(()=>toast('Copied'),()=>toast('Copy was blocked: select the text instead'));
 else if(a==='prun')prun();
 else if(a==='prrun')prRun();
 else if(a==='prcheck'){if(!SQL)return;prRun();const r=check(pq,$('#ta').value);const f=$('#pfb');
  if(r.ok){const first=!pdone[pq.id];pdone[pq.id]=1;store.set('pdone',pdone);const SET=pq.top?TOPQ:PALL;const nx=SET.find(x=>!pdone[x.id]);
   f.innerHTML=`<div class="ok"><b>Correct!</b> ${nx?`<a href="#practice/${nx.id}">Next unsolved question →</a>`:'You solved every question in this set.'}</div>`;toast(first?'Solved':'Correct');
   const n=SET.filter(x=>pdone[x.id]).length;const tp=$('.ptop b');if(tp)tp.textContent=`${n} / ${SET.length} solved`;const bi=$('.ptop .bar i');if(bi)bi.style.width=100*n/SET.length+'%';
   document.querySelector('.qd.cur')?.classList.add('ok')}
  else f.innerHTML=`<div class="no"><b>Not yet.</b> ${r.m}</div>`}
 else if(a==='prhint')$('#pfb').innerHTML=`<div class="hn"><b>Hint:</b> ${esc(pq.h)}</div>`;
 else if(a==='prsol')$('#pfb').innerHTML=`<div class="hn"><b>One solution</b><pre>${hl(fmtSql(pq.sol))}</pre><button class="btn" data-act="prusesol" style="margin-top:8px">Put in editor</button></div>`;
 else if(a==='prusesol'){const ta=$('#ta');ta.value=fmtSql(pq.sol);ta.dispatchEvent(new Event('input',{bubbles:true}))}
 else if(a==='prexp'){if(!SQL)return;const r=resultOf(pq.sol,pq);$('#pfb').innerHTML=`<div class="hn"><b>Expected output</b>${pq.verify?' (the table after your statements)':''}${pq.ord?', in this order':', in any order'}. Column names don't have to match.<div style="margin-top:8px;background:var(--bg);border-radius:8px">${tblHTML(r)}</div></div>`}
 else if(a==='prnext'){const nx=(pq&&pq.top?TOPQ:PALL).find(x=>!pdone[x.id]);if(nx)location.hash='#practice/'+nx.id;else toast('Every question is solved')}
 else if(a==='pins'){const ta=$('#ta');ta.value=`SELECT * FROM ${b.dataset.t};`;sync(ta);prun()}
 else if(a==='preset'){if(PDB){PDB.close();PDB=fresh()}$('#pout').innerHTML='<div class="rok" style="margin:0">The database is back to its original state.</div>'}});
const drawer=()=>innerWidth<1600;
function setMenu(){const b=document.body,o=drawer()?b.classList.contains('open'):!b.classList.contains('noside');$('#menu').setAttribute('aria-expanded',o)}
$('#menu').onclick=()=>{const b=document.body;if(drawer()){b.classList.toggle('open');if(b.classList.contains('open'))setTimeout(()=>$('#side .on')?.scrollIntoView({block:'center'}),60)}else{b.classList.toggle('noside');store.set('noside',b.classList.contains('noside')?1:0)}setMenu()};
$('#scrim').onclick=()=>{document.body.classList.remove('open');setMenu()};
addEventListener('resize',setMenu);if(store.get('noside',0))document.body.classList.add('noside');setMenu();
$('#play').onclick=togglePlay;$('#replay').onclick=()=>les&&renderStage();
addEventListener('hashchange',go);
window.SQLFG={PALL,TOPQ,resultOf,get q(){return pq}};
playIcon();go();

/* ---------- engine ---------- */
const fail=m=>{$('#inner').innerHTML=`<div class="rerr"><b>The SQL engine could not load.</b> ${esc(m)}</div>`};
const SRCS=['https://cdn.jsdelivr.net/npm/sql.js@1.10.3/dist/sql-asm.js','https://unpkg.com/sql.js@1.10.3/dist/sql-asm.js','https://cdnjs.cloudflare.com/ajax/libs/sql.js/1.10.3/sql-asm.js'];
function loadEngine(k){if(k>=SRCS.length){fail('Check your connection and reload the page.');return}
 const sc=document.createElement('script');sc.src=SRCS[k];sc.onerror=()=>{sc.remove();loadEngine(k+1)};
 sc.onload=()=>{if(typeof initSqlJs!=='function'){loadEngine(k+1);return}initSqlJs().then(S=>{SQL=S;PDB=fresh();go()}).catch(x=>fail(x.message))};
 document.body.appendChild(sc)}
loadEngine(0);
}
