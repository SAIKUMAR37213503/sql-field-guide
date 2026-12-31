{
/* ---------- helpers ---------- */
/* one clause per line; long subqueries and CTEs are indented */
function fmtSql(q0){if(/\n/.test(q0))return q0;const K=/ (FROM|(?:LEFT |RIGHT |FULL |INNER |CROSS )?JOIN|WHERE|GROUP BY|HAVING|ORDER BY|OFFSET|UNION ALL|UNION|INTERSECT|EXCEPT) |; (?=\w)/y;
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
const store={get(k,d){try{const v=localStorage.getItem('sqlfg3-'+k);if(!v)return d;const x=JSON.parse(v);return d!=null&&(x===null||typeof x!==typeof d||Array.isArray(x)!==Array.isArray(d))?d:x}catch(e){return d}},set(k,v){try{localStorage.setItem('sqlfg3-'+k,JSON.stringify(v))}catch(e){}}};
if(store.get('lang','')!=='tsql'){/* first visit since the course moved to SQL Server: keep progress, drop old drafts */
 try{['drafts','pdraft','play'].forEach(k=>localStorage.removeItem('sqlfg3-'+k))}catch(e){}
 const d=store.get('done',{});if(d['order-by-limit']){d['order-by-top']=1;delete d['order-by-limit'];store.set('done',d)}store.set('lang','tsql')}
/* another tab may have saved something since this one opened: add to what is stored, don't replace it */
const keep=(k,o,id,v)=>{const c=store.get(k,o);if(c!==o)for(const x in c)if(!(x in o))o[x]=c[x];if(id!==undefined){o[id]=v;store.set(k,o)}return o};
let pdone=store.get('pdone',{}),pdraft=store.get('pdraft',{}),pq=null;
let done=store.get('done',{}),drafts=store.get('drafts',{}),open=store.get('open',{0:1});
let SQL=null,PDB=null;
let SEEDED=null;/* seed once, then open copies of the finished file */
/* the practice database, made by the build (src/seeddb.js); built here from its script if that copy is missing */
const SEEDDB='/*SEEDDB*/';
const seedBytes=()=>{if(SEEDDB.length>99)try{return Uint8Array.from(atob(SEEDDB),c=>c.charCodeAt(0))}catch(e){}const d=new SQL.Database();TSQL.run(SEED,d);const x=d.export();d.close();return x};
/* a single connection: exclusive locking skips a slow file check before every statement */
const fresh=()=>{SEEDED=SEEDED||seedBytes();const d=new SQL.Database(SEEDED);d.exec('PRAGMA foreign_keys=ON;PRAGMA locking_mode=EXCLUSIVE;PRAGMA journal_mode=MEMORY');TSQL.watch(SQL,d);return d};
/* the learner writes T-SQL; TSQL checks it by SQL Server's rules and runs it on the in-browser engine */
function exec(sql,db){const own=!db;db=db||fresh();try{return TSQL.run(sql,db)}catch(e){return{changes:0,...(e.partial||{sets:[],msgs:[]}),err:e.message}}finally{if(own)db.close()}}
/* why the last script was stopped, if it was: Check doesn't run it again */
const halted=r=>r&&r.err&&/so it was stopped/.test(r.err)?r.err:'';let HALT='';
const last=r=>r.sets&&r.sets.length?r.sets[r.sets.length-1]:null;
const KW=new Set('select from where and or not any all some in is null like between order by asc desc top percent ties offset fetch next only group having join inner left right full outer cross on as distinct case when then else end union all intersect except with insert into values update set delete create table view primary key foreign references unique check default identity drop alter add column index constraint if exists over partition within rows range unbounded preceding following current row begin commit rollback transaction tran declare truncate pivot unpivot for go apply merge using matched target source output if while break continue return try catch throw raiserror exec execute procedure proc function trigger after instead of returns returning declare set nocount xact_abort cursor open close fetch deallocate next fast_forward local rollup cube grouping sets recursive option maxrecursion include clustered nonclustered save level isolation snapshot committed uncommitted repeatable serializable read grant deny revoke role to member user schema persisted sequence json path openjson root sysname money time int bigint bit decimal numeric float varchar nvarchar char date datetime2 print'.split(' '));
function hl(s){return s.replace(/(--[^\n]*|\/\*[\s\S]*?(?:\*\/|$))|('(?:[^']|'')*'?)|(\b\d+(?:\.\d+)?\b)|([A-Za-z_][A-Za-z0-9_]*)(\s*\()?|([@#]{1,2}\w+)|([^A-Za-z0-9_'@#/-]+|[-/])/g,(m,cm,st,nu,w,par,va)=>{
 if(va)return`<span class="va">${esc(va)}</span>`;
 if(cm)return`<span class="cm">${esc(cm)}</span>`;if(st)return`<span class="st2">${esc(st)}</span>`;if(nu)return`<span class="nu">${nu}</span>`;
 if(w){const k=KW.has(w.toLowerCase());if(par&&!k&&!ALLT.includes(w))return`<span class="fn">${esc(w)}</span>${esc(par)}`;return(k?`<span class="kw">${esc(w)}</span>`:esc(w))+(par?esc(par):'')}return esc(m)})}
function toast(t){const e=$('#toast');e.textContent=t;e.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(()=>e.classList.remove('on'),2200)}
const ALLT=['customers','agents','tickets','ticket_work','csat','support_hubs','feedback'];
const strip=q=>q.replace(/'(?:[^']|'')*'/g,"''").replace(/--[^\n]*/g,'').replace(/\/\*[\s\S]*?\*\//g,'');
function tablesIn(q){const s=strip(q).replace(/\bAS\s+\w+/gi,'');return ALLT.filter(t=>new RegExp('\\b'+t+'\\b','i').test(s))}
/* tables and views a script touches, also through the procedures and functions it calls */
function touched(db,q){const wr=/\b(insert|update|delete|merge|exec(ute)?)\b/i.test(strip(q||''))&&!/\bcreate\s+(or\s+alter\s+)?(proc|trigger|function|view)/i.test(q||'');const c=TSQL.catalog(db),out=[],seen=new Set();(function go(t){for(const x of strip(t).toLowerCase().match(/[#@]?[a-z_]\w*/g)||[]){if(seen.has(x)||x[0]==='@')continue;const o=c.get(x),m=c.objs.get(x);if(o){seen.add(x);out.push(o.n);if(wr)for(const g of c.objs.values())if(g.k==='TR'&&!g.off&&g.on.toLowerCase()===x)go(g.def)}else if(m){seen.add(x);go(m.def)}}})(q||'');return out}
/* the statement a misspelled first word was meant to be */
const nearWord=w=>{const L=['SELECT','INSERT','UPDATE','DELETE','CREATE','ALTER','DROP','WITH','MERGE','DECLARE','EXEC'];if(L.includes(w))return'';const d=(a,b)=>{let p=[...Array(b.length+1).keys()];for(let i=1;i<=a.length;i++){const c=[i];for(let j=1;j<=b.length;j++)c[j]=Math.min(p[j]+1,c[j-1]+1,p[j-1]+(a[i-1]===b[j-1]?0:1));p=c}return p[b.length]};return L.find(k=>k.length>4&&d(w,k)<=2)||''};
function tip(m){
 if(/works in SQL Server itself|isn’t supported here/.test(m))return'';
 {const w=/^\s*([a-z]{3,9})\b/i.exec(strip(tip.q||'').replace(/^[\s;]+/,'')),k=w&&/Incorrect syntax|stored procedure/.test(m)&&nearWord(w[1].toUpperCase());if(k)return`Did you mean <code>${k}</code>? The first word is misspelled, so SQL Server took it for the name of a stored procedure.`}
 if(/must be the first statement/.test(m))return'Put <code>GO</code> on its own line before it. GO starts a new batch.';
 if(/Could not find stored procedure/.test(m))return'Create it first, and check the spelling. The word must be <code>EXEC</code> followed by the procedure’s name.';
 if(/Cannot find the user/.test(m))return'Create it first: <code>CREATE ROLE name;</code> or <code>CREATE USER name WITHOUT LOGIN;</code>';
 if(/RANGE window frame/.test(m))return'FORMAT returns a very long text type. Add <code>ROWS UNBOUNDED PRECEDING</code> after ORDER BY, inside OVER.';
 if(/overflow/i.test(m))return'The number is too big for its type. For whole numbers above 2,147,483,647 use <code>BIGINT</code>: <code>CAST(x AS BIGINT)</code>.';
 if(/expects parameter/.test(m))return'Give a value for it: <code>EXEC name @parameter = value;</code>';
 if(/Must declare the scalar variable/.test(m))return'Declare it first: <code>DECLARE @name INT;</code> Variables end at <code>GO</code>.';
 if(/Must declare the table variable/.test(m))return'A table variable lives in one batch. Declare it after the last <code>GO</code>.';
 if(/MERGE statement must be terminated/.test(m))return'Put <code>;</code> at the very end of the MERGE.';
 if(/user-defined function or aggregate/.test(m))return'Create the function first, and call it with its schema: <code>dbo.fn_name(…)</code>.';
 if(/already an object named/.test(m))return'It exists from an earlier run. Use <code>CREATE OR ALTER</code> for views, procedures and functions, or <code>DROP TABLE IF EXISTS</code> for tables. <b>Reset database</b> also clears it.';
 if(/COMMIT|ROLLBACK/.test(m)&&/no corresponding/.test(m))return'Every COMMIT or ROLLBACK needs a BEGIN TRANSACTION before it.';
 if(/\bGO\b/.test(m)||/Invalid column name/.test(m)&&/\balter\s+table\b[\s\S]*\badd\b/i.test(tip.q||''))return'SQL Server checks a whole batch before it runs it. Put <code>GO</code> on its own line after ALTER TABLE, then use the new column.';
 if(/Invalid column name/.test(m))return'Check the spelling of the column and which table it belongs to. Text values need single quotes. An alias from SELECT works only in ORDER BY.';
 if(/Invalid object name/.test(m))return/'#/.test(m)?'A #temp table must be created first. One made inside a procedure disappears when the procedure ends.':'The tables are customers, agents, tickets, ticket_work, csat and support_hubs, plus any you created.';
 if(/Ambiguous column/.test(m))return'More than one table has this column. Put the table alias in front, like <code>t.id</code>.';
 if(/could not be bound/.test(m))return'The part before the dot must be a table or alias from FROM. Once a table has an alias, use the alias.';
 if(/may not appear in the WHERE/.test(m))return'WHERE runs before grouping, so it can’t see COUNT, SUM or AVG. Use HAVING.';
 if(/Windowed functions can only appear/.test(m))return'Window functions run in the SELECT step, after WHERE. Filter them in an outer query or a CTE.';
 if(/not contained in either an aggregate/.test(m))return'With GROUP BY, every plain column in SELECT, HAVING and ORDER BY must be in GROUP BY or inside SUM, COUNT, AVG, MIN or MAX.';
 if(/No column name was specified/.test(m))return'Give the computed column a name with <code>AS</code>.';
 if(/ORDER BY clause is invalid in views/.test(m))return'Sort in the outer query instead.';
 if(/near the keyword 'with'/.test(m))return'End the statement before WITH with a semicolon.';
 if(/\blimit\s+\d/i.test(tip.q)&&/Incorrect syntax/.test(m))return'SQL Server has no LIMIT. Use <code>SELECT TOP 5 …</code>, or <code>OFFSET 0 ROWS FETCH NEXT 5 ROWS ONLY</code> after ORDER BY.';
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
const ALLL=[...LS,...LS2,...IVL],L=[];PATH.forEach((p,i)=>(p.l==='*'?IVL.filter(l=>l!==selfJ).map(l=>l.id):p.l.split(' ')).forEach(id=>{const l=ALLL.find(x=>x.id===id);l.c=i;L.push(l)}));const CH=PATH.map(p=>p.t);
L.forEach(l=>l.steps.push({t:'Your turn',k:'practice',ph:'idle',p:''}));

/* ---------- state ---------- */
const SITE='/*SITE*/';
let les=null,si=0,custom=null,anim=true,timer=null,view='learn';
function locate(){let h=location.hash.slice(1);try{h=decodeURIComponent(h)}catch(e){h='home'}if(!h||h==='home')return{view:'home'};if(h==='today'){const d=dkey();return{view:'practice',q:dailyQ(d),day:d}}if(/^playground(\/|$)/.test(h))return{view:'playground',a:h.split('/')[1]||''};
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
 ${CH.map((c,i)=>{const lvh=!i||PATH[i].lv!==PATH[i-1].lv?`<div class="lvh l${PATH[i].lv}">${LEVELS[PATH[i].lv]}</div>`:'';const ls=L.filter(l=>l.c===i),d=ls.filter(l=>done[l.id]).length,on=les&&les.c===i;
  return lvh+`<div class="ch${open[i]||on?' open':''}" data-c="${i}"><button data-oc="${i}" aria-expanded="${!!(open[i]||on)}"><svg class="chev" width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M4 2l4 4-4 4" fill="none" stroke="currentColor" stroke-width="1.6"/></svg><span class="n">${String(i+1).padStart(2,'0')}</span>${esc(c)}<span class="c">${d}/${ls.length}</span></button>
  <ul>${ls.map(l=>`<li><a href="${hashFor(l,0)}" class="${les===l&&view==='learn'?'on':''}"><span class="dot${done[l.id]?' done':''}"></span>${esc(l.t)}</a></li>`).join('')}</ul></div>`}).join('')}</div>
 <div class="ft">Progress <div class="bar"><i style="width:${n/L.length*100}%"></i></div><span>${n} / ${L.length}</span></div>`}

let sideNow='';
function drawSide(){const h=sideHTML();if(h===sideNow)return false;sideNow=h;$('#side').innerHTML=h;return true}

/* ---------- step computation ---------- */
const CAP=40;/* big tables show their first rows, plus the picked ones */
function snap(db,tables,extra={}){const o={},cat=TSQL.catalog(db);for(const t of tables){const e=cat.get(t.toLowerCase());if(!e)continue;try{const q='`'+e.n+'`',ty=e.cols.map(c=>c.ty.k==='dec'&&c.ty.s<3?c.ty.s:null),cols=e.cols.map(c=>c.n);
  if(e.view){const r=TSQL.run(`SELECT * FROM [${e.n}]`,db).sets[0];o[t]={cols,rows:r.values.slice(0,CAP).map((v,i)=>[i+1,...v]),n:r.values.length,dec:ty,view:1};continue}
  const n=db.exec(`SELECT COUNT(*) FROM ${q}`)[0].values[0][0],P=extra[t];const w=n>CAP?` WHERE rowid IN (SELECT rowid FROM ${q} ORDER BY rowid LIMIT ${P&&P.size?6:14})${P&&P.size?` OR rowid IN (${[...P].slice(0,14).join(',')})`:''}`:'';
  const r=db.exec(`SELECT rowid AS __r, ${cols.map(c=>'`'+c+'`').join(', ')} FROM ${q}${w} ORDER BY rowid`)[0];o[t]={cols,rows:r?r.values:[],n,dec:ty,temp:e.n[0]==='#',ix:cat.ix.filter(i=>i.t.toLowerCase()===e.n.toLowerCase())}}catch(x){}}return o}
const objs=db=>{const o=TSQL.objects(db);return[...o.views.map(x=>({k:'view',n:x.n,s:x.cols.map(c=>c.n).join(', '),d:x.def})),...o.procs.map(x=>({k:'procedure',n:x.n,s:x.sig,d:x.def})),...o.funcs.map(x=>({k:'function',n:x.n,s:x.sig,d:x.def})),...o.trigs.map(x=>({k:'trigger',n:x.n,s:`on ${x.on} · after ${x.ev.join(', ').toLowerCase()}`,d:x.def}))]};
function picksFrom(spec,db){const o={};for(const t in spec){const c=spec[t];if(c==='*')o[t]='*';else if(!c)o[t]=new Set();else try{const r=db.exec(`SELECT rowid FROM ${t} WHERE ${c}`);o[t]=new Set(r.length?r[0].values.map(v=>v[0]):[])}catch(e){}}return o}
function traceMap(res,shown){if(!res)return[];const out=[];res.columns.forEach((rc,ri)=>{const n=rc.toLowerCase();
 for(const t of shown){const T=TS[t];if(!T)continue;
  if(n==='id'){if(shown.length===1||(t==='tickets'&&shown.includes('tickets'))||(t==='agents'&&!shown.includes('tickets')&&shown.includes('agents')))out.push([t,'id',ri])}
  else if(/_id$/.test(n)){if(t===n.replace(/_id$/,'s')&&!(t==='tickets'&&shown.includes('csat')))out.push([t,'id',ri]);else if(T.cols.includes(n))out.push([t,n,ri])}
  else if(['name','agent','city'].includes(n)&&T.cols.includes(n)&&!(n==='city'&&shown.length>1))out.push([t,n,ri])}});return out}
let TS={},RES=null,TR=[];
function compute(l=les,i=si,cu=custom){
 const st=l.steps[i];const db=fresh();if(l.setup)TSQL.run(l.setup,db);
 if(st.k!=='practice')for(let j=0;j<i;j++){const s=l.steps[j];if(s.k==='change'&&s.q)try{TSQL.run(s.q,db)}catch(e){}}
 const q=cu??st.q,ph=cu?'done':st.ph||'done';
 if(st.fig&&cu===null){db.close();return{ts:{},halt:'',st,q:null,ph:'idle',fig:st.fig(),shown:[],after:{},picks:{},refs:new Set()}}
 const want=(!cu&&st.tables)||null,run=q&&ph!=='idle';
 const pre=want||touched(db,q),before=run?snap(db,[...new Set([...pre,...touched(db,q)])]):null,ob=objs(db);
 let appRes=null;if(st.stale&&!cu){try{appRes=TSQL.run(st.aq,db).sets.pop()}catch(e){}}
 let r=null;if(run)r=exec(q,db);
 let shown=[...new Set(want||(q?[...pre,...touched(db,q)]:[]))];if(!shown.length)shown=l.tables||touched(db,l.sol);
 const oa=objs(db).map(o=>({...o,nu:run&&!ob.some(x=>x.n===o.n&&x.d===o.d)}));
 let picks={};if(run&&(!r.wrote||r.pick)){picks=(!cu&&st.pick)?picksFrom(st.pick,db):{};const k=r.pick;if(!Object.keys(picks).length&&k&&shown.includes(k.t))try{const x=TSQL.raw(db,k.s)[0];picks={[k.t]:new Set(x?x.values.map(v=>v[0]):[])}}catch(e){}}
 const after=snap(db,shown,picks);shown=shown.filter(t=>after[t]||before&&before[t]).slice(0,5);
 const isWrite=!!(run&&r.wrote);
 if(!st.stale||cu){if(!cu&&st.aq&&run){try{appRes=TSQL.run(st.aq,db).sets.pop()}catch(e){}}else if(r&&r.sets.length)appRes=last(r);else if(cu&&isWrite&&!r.err&&after[shown[0]]){const T=after[shown[0]];appRes={columns:T.cols,values:T.rows.map(x=>x.slice(1))}}}
 let plan=null;if(st.plan&&run&&!r.err)try{plan=TSQL.plan(q,db)}catch(e){}
 const refs=new Set((strip(q||'').toLowerCase().match(/[a-z_]+/g)||[]));const star=/select\s+(distinct\s+)?(top\s*\(?\s*\d+\s*\)?\s+(percent\s+)?(with\s+ties\s+)?)?(\w+\.)?\*/i.test(q||'');
 db.close();
 const defn=run&&!r.err&&!r.sets.length&&oa.some(o=>o.nu);
 return{ts:after,halt:halted(r),st,q,ph,shown,defn,before:isWrite?before:null,after,r,picks,refs,star,isWrite,appRes,objs:oa,plan}}

/* finished steps are kept, and the next one is prepared while the learner reads; steps that use the clock are always run again */
const READY=new Map(),CLOCK=/GETDATE|SYSDATETIME|SYSUTCDATETIME|CURRENT_TIMESTAMP|NEWID|RAND\s*\(/i;let ahead=0;
function stepData(l,i){const k=l.id+'/'+i;let c=READY.get(k);if(c)return c;c=compute(l,i,null);
 if(!CLOCK.test(l.steps.slice(0,i+1).map(s=>(s.q||'')+(s.aq||'')).join()+(l.setup||''))){READY.set(k,c);if(READY.size>30)READY.delete(READY.keys().next().value)}return c}
const idle=f=>window.requestIdleCallback?requestIdleCallback(f,{timeout:3000}):setTimeout(f,60);
function lookAhead(){clearTimeout(ahead);ahead=setTimeout(()=>idle(()=>{if(view!=='learn'||!SQL||!les)return;const nl=L[L.indexOf(les)+1];try{if(les.steps[si+1])stepData(les,si+1);else if(nl)stepData(nl,0)}catch(e){}}),1400)}

/* ---------- canvas rendering ---------- */
function dbCard(t,d,c){
 const gone=!c.after[t],T=c.after[t]||{...c.before[t],rows:[]},B=c.before&&(c.before[t]||(T.temp||/create\s+table|\binto\b/i.test(strip(c.q||''))?{rows:[],cols:T.cols}:null)),P=c.picks[t];
 const bm=B?new Map(B.rows.map(r=>[r[0],r])):null,am=new Map(T.rows.map(r=>[r[0],r]));
 let rows=T.rows.map(r=>({r,cl:bm&&!bm.has(r[0])&&T.n<=CAP&&!T.view?'add':P?(P==='*'||P.has(r[0])?'pk':'dim'):''}));
 if(bm&&!T.view&&(T.n??0)<=CAP)B.rows.forEach(r=>{if(!am.has(r[0]))rows.push({r,cl:'del'})}),rows.sort((a,b)=>a.r[0]-b.r[0]);
 const pc=P?(P==='*'?T.rows.length:P.size):0;
 const tot=c.shown.reduce((a,x)=>a+((c.after[x]||{rows:[]}).rows.length),0),lim=c.shown.length>2?8:c.shown.length>1&&tot>30?12:99;
 if(rows.length>lim+1){const hot=x=>x.cl&&x.cl!=='dim'||bm&&bm.has(x.r[0])&&x.r.some((v,j)=>v!==bm.get(x.r[0])[j]),keep=new Set(rows.filter(hot).slice(0,lim));for(const x of rows){if(keep.size>=lim)break;keep.add(x)}rows=rows.filter(x=>keep.has(x))}
 return `<div class="card db"><div class="chd"><span class="tic"><svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M1 1.5h12v11H1zM1 5h12M1 8.5h12M5 1.5v11" fill="none" stroke="#fff" stroke-width="1.3"/></svg></span><b>${esc(t)}</b>${T.view?'<span class="tg2">view</span>':t[0]==='#'?'<span class="tg2">temp</span>':''}${gone?'<span class="tg2 bad">dropped</span>':''}<span class="cnt">${(gone?0:T.n??T.rows.length).toLocaleString('en')} rows${P?` · ${pc} picked`:''}</span></div>${T.ix&&T.ix.length?`<div class="ixs">${T.ix.map(i=>`<span title="Index">⚡ ${esc(i.n)} (${esc(i.c.map(x=>x[0]).join(', '))}${i.inc.length?` + ${esc(i.inc.join(', '))}`:''})</span>`).join('')}</div>`:''}
 <div class="tw"><table><thead><tr>${T.cols.map(h=>`<th class="${c.star||c.refs.has(h.toLowerCase())?'on':''}">${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.map((x,i)=>{const p=bm&&!T.view&&x.cl===''&&B.cols.join()===T.cols.join()?bm.get(x.r[0]):null;
  return `<tr class="${x.cl}" data-t="${t}" data-i="${x.r[0]}">${x.r.slice(1).map((v,j)=>`<td class="${isNum(v)?'n':''}${p&&p[j+1]!==v?' chg':''}">${fmt(v,T.dec?.[j])}</td>`).join('')}</tr>`}).join('')}</tbody></table></div>${!gone&&T.n>rows.length?`<div class="more">showing ${rows.length} of ${T.n.toLocaleString('en')} rows</div>`:''}</div>`}
const OI={view:'V',procedure:'P',function:'ƒ',trigger:'⚡'};
const objCard=c=>!c.objs||!c.objs.length?'':`<div class="card ob"><div class="chd"><span class="tic o">{ }</span><b>Saved objects</b><span class="cnt">${c.objs.length}</span></div><ul>${c.objs.map(o=>`<li class="${o.nu?'nu':''}"><i title="${o.k}">${OI[o.k]}</i><span><b>${esc(o.n)}</b><small>${o.k}${o.s?' · '+esc(o.s):''}</small></span>${o.nu?'<em>saved</em>':''}</li>`).join('')}</ul></div>`;
/* messages, run log and plan: shared by the canvas and the playground */
const setHTML=(s,main)=>s.values.length?`<div class="tw"><table><thead><tr>${s.columns.map(h=>`<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${s.values.slice(0,200).map((row,i)=>`<tr${main?` data-ri="${i}" style="animation-delay:${(.04+Math.min(i,12)*.015).toFixed(3)}s"`:''}>${row.map((v,j)=>`<td class="${isNum(v)?'n':''}${typeof v==='string'&&v.length>28?' lng':''}">${fmt(v,s.dec?.[j])}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`:'<div class="empty">0 rows. The query ran, but nothing matched.</div>';
const msgList=r=>(r.msgs||[]).filter(m=>m.t!=='r'&&!(m.t==='e'&&m.x===r.err));
const msgHTML=l=>`<div class="msgs">${l.map(m=>`<div class="${m.t}">${esc(m.x)||'&nbsp;'}</div>`).join('')}</div>`;
function logHTML(tr){let pv={},pp='';return`<table class="rl"><thead><tr><th>#</th><th>line</th><th>what ran</th><th>variables after it</th></tr></thead><tbody>${tr.slice(0,120).map((t,i)=>{const same=t.p===pp;const v=Object.entries(t.v).map(([k,x])=>`<span class="${same&&pv[k]===x?'':'nw'}">${esc(k)} = ${x===null?'NULL':esc(String(x).slice(0,60))}</span>`).join('');pv=t.v;pp=t.p;return`<tr${t.p?' class="in"':''}><td>${i+1}</td><td>${t.p?`<b>${esc(t.p)}</b> `:''}${t.ln}</td><td style="padding-left:${10+t.d*14}px"><code>${esc(t.x)}</code>${t.note?`<em>${esc(t.note)}</em>`:''}</td><td>${v}</td></tr>`}).join('')}</tbody></table>${tr.length>120?`<div class="more">showing the first 120 of ${tr.length} steps</div>`:''}`}
const planHTML=p=>`<div class="plan">${p.map((x,i)=>`${i?'<i aria-hidden="true">→</i>':''}<div class="${/Scan/.test(x.op)?'scan':/Seek/.test(x.op)?'seek':/Lookup|Sort/.test(x.op)?'warn':''}"><b>${esc(x.op)}</b>${x.on?`<code>${esc(x.on)}${x.ix?' · '+esc(x.ix):''}</code>`:''}<small>${x.seek?'jumps straight to the matching rows':x.n!=null?`reads all ${x.n.toLocaleString('en')} rows`:esc(x.why||'')}</small></div>`).join('')}<i aria-hidden="true">→</i><div class="sel"><b>Result</b></div></div>`;
function resCard(c){
 let body,cnt;
 if(!c.q||c.ph==='idle'){cnt='no query yet';body='<div class="empty">The result appears here…</div>'}
 else if(c.ph==='send'){cnt='paused here';body='<div class="empty pz"><b>Paused on purpose</b><span>This step freezes the moment the database is still reading rows, so nothing has come back yet.</span><button class="nxb" data-nx>Show the rows coming back →</button></div>'}
 else{const st=c.r.sets,n=st.length;const ml=msgList(c.r),noisy=ml.some(m=>m.t!=='i');
  if(c.r.err)cnt='error';else if(!n)cnt=c.r.changes?c.r.changes+' changed':'done';else cnt=n>1?n+' results':st[0].values.length+' row'+(st[0].values.length==1?'':'s');
  if(n){RES=st[n-1];TR=traceMap(RES,c.shown)}
  const mod=!n&&!c.r.err&&c.objs&&c.objs.some(o=>o.nu);
  body=(c.r.err?`<div class="rerr">${errHTML(c.r.err,c.q)}</div>`:'')+st.slice(-4).map((x,i,a)=>(n>1?`<div class="rno">Result ${n-a.length+i+1}</div>`:'')+setHTML(x,i===a.length-1)).join('')
   +(!n&&!c.r.err?`<div class="rok">${mod?'Commands completed successfully. The definition is saved; nothing runs until it’s called.':c.r.changes?`OK · ${c.r.changes} row${c.r.changes==1?'':'s'} affected by the last statement`:'Commands completed successfully.'}</div>`:'')+(noisy&&ml.length?`<div class="rno">Messages</div>${msgHTML(ml)}`:'')}
 const pl=c.plan?`<div class="card pln"><div class="chd"><span class="tic r">⌁</span><b>Plan</b><span class="cnt">how the rows were found</span></div>${planHTML(c.plan)}</div>`:'';
 const sub=(c.r&&c.r.trace&&c.r.trace.length>1?`<div class="card log"><div class="chd"><span class="tic r">▶</span><b>Run log</b><span class="cnt">${c.r.trace.length} steps</span></div><div class="tw">${logHTML(c.r.trace)}</div></div>`:'');
 return pl+`<div class="card res"><div class="chd"><span class="tic r"><svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M2 3h10M2 7h10M2 11h6" stroke="#fff" stroke-width="1.5"/></svg></span><b>result</b><span class="cnt">${cnt}</span></div>${body}</div>${sub}`}
const GC={'Technical':'#0969da','Billing':'#8250df','Onboarding':'#1b7c83','Engineering':'#bc4c00'};
const ini=n=>String(n||'?').split(/\s+/).map(w=>w[0]||'').join('').slice(0,2).toUpperCase();
function appBody(kind,r,ph,st){
 if(ph==='idle'&&!(st.stale))return`<div class="nothing">Nothing to show yet.<br>The page hasn't asked the database for anything.</div>`;
 if(ph==='send')return`<div class="skel">${'<div></div>'.repeat(4)}</div><div class="empty pz" style="padding:14px"><b>Waiting for the rows</b><span>The page can't show agents until the result arrives in the next step.</span><button class="nxb" data-nx>Next step →</button></div>`;
 if(!r)return`<div class="nothing">${ERR?'This page couldn’t load its data.':'This step returned no rows, so the page has nothing new to show.'}</div>`;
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
let ERR=false;
function appCard(c){ERR=!!(c.r&&c.r.err);
 const a=(!custom&&c.st.app)||les.app||{k:'list',u:'helpdesk.example',h:'Page'};
 const ph=c.ph==='send'?'send':(c.ph==='idle'&&!c.st.stale)?'idle':'done';
 const tag=ph==='send'?'waiting for rows (paused)':ph==='idle'?'idle':c.st.stale&&!custom?'showing an old snapshot':custom?'rendering your query':c.appRes?`✓ ${c.appRes.values.length} row${c.appRes.values.length==1?'':'s'} → ${c.appRes.values.length} ${({shelf:'cards',tickets:'tickets',bars:'bars',stats:'tiles'})[a.k]||'items'}`:'rendered from the result';
 const sub=ph==='send'?'Loading…':ph==='idle'?'No data requested':c.appRes?`${c.appRes.values.length} item${c.appRes.values.length==1?'':'s'}`:c.r?.err?'Error loading data':'';
 return `<div class="zone appz"><div class="wtag">${tag}</div><h6>APP</h6><div class="wwin"><div class="wbar"><i></i><i></i><i></i><span>${esc(a.u)}</span></div><div class="wpg"><h4>${esc(a.h)}</h4><div class="sub">${sub}</div>${appBody(a.k,c.appRes,ph,c.st)}</div></div></div>`}
const inner0=()=>$('#inner');
function renderStage(){
 const c=custom===null?stepData(les,si):compute();const q=c.q;TS=c.ts;HALT=c.halt;lookAhead();reach();
 RES=null;TR=[];
 if(c.fig){inner0().innerHTML=`<div class="left full"><div class="zone figz"><h6>THE IDEA</h6><div class="figb">${c.fig}</div></div></div>`;$('#cv').classList.toggle('anim',anim);anim=true;renderSteps();renderPanel(c);camApply();showStep();tour(c);return}
 const pill=q&&c.ph!=='idle'?`<div class="qpill${custom?' you':''}"><b>${custom?'✎':'←'}</b><span>${esc(q.replace(/\s+/g,' ').trim())}</span></div>`:'';
 const inner=$('#inner');
 inner.innerHTML=`<div class="left"><div class="zone">${pill}<h6>DATABASE</h6><div class="dbz">${(o=>c.objs&&c.objs.some(x=>x.nu)?objCard(c)+o:o+objCard(c))(c.shown.map(t=>dbCard(t,0,c)).join(''))||(c.st.k==='practice'?'<p class="empty">This table doesn&rsquo;t exist yet. Write the statement in the editor and press <b>Run</b> to see it here.</p>':'<p class="empty">No tables in this query.</p>')}</div></div><div class="zone"><h6>QUERY RESULT</h6>${resCard(c)}</div></div>${appCard(c)}`;
 $('#cv').classList.toggle('anim',anim);anim=true;renderSteps();renderPanel(c);
 if(wide()){const d=NODE.db(),l=$('#inner .left'),a=NODE.app();a.style.marginTop=d.offsetHeight>430&&!c.defn?Math.max(0,Math.min(d.offsetHeight+26,l.offsetHeight-a.offsetHeight))+'px':''}
 camApply();linkDraw(c);showStep();tour(c)}
function renderSteps(){
 $('#steps').innerHTML=les.steps.map((s,i)=>`${i?'<span class="sep"></span>':''}<button data-step="${i}" class="${i===si?'on':''}${i<si?' seen':''}${s.k==='practice'?' pr':''}" aria-current="${i===si?'step':'false'}"><i>${i+1}</i>${esc(s.t)}</button>`).join('')}
/* keep the current step in sight in its own bar, without moving the page */
function showStep(){const b=$('#steps'),o=$('#steps .on');if(!o)return;const l=o.offsetLeft,e=l+o.offsetWidth;if(l<b.scrollLeft)b.scrollLeft=l-14;else if(e>b.scrollLeft+b.clientWidth)b.scrollLeft=e-b.clientWidth+14}
function renderPanel(c){
 const st=c.st,n=les.steps.length,nx=les.steps[si+1],li=L.indexOf(les),nl=L[li+1];
 const kind=st.k==='practice'?'practice':st.k==='change'?'change':st.k==='idea'?'idea':'query';
 const nextBtn=nx?`<button class="btn navy" data-act="next">Next: ${esc(nx.t)} <span aria-hidden="true">→</span></button>`:nl?`<a class="btn navy" href="${hashFor(nl,0)}">Next lesson: ${esc(nl.t)} <span aria-hidden="true">→</span></a>`:'<span></span>';
 const top=`<div class="box"><div class="shd"><span>STEP ${si+1} / ${n}${les.lv?` · ${les.lv}`:''}</span><span class="kind ${kind}">${kind.toUpperCase()}</span></div><h2>${esc(st.k==='practice'?'Your turn':st.t)}</h2>
  <div class="txt">${st.k==='practice'?`<p class="task">${esc(les.task)}</p><p style="color:var(--mut)">Write the query below and press <b>Check</b>. The canvas shows what your query does.</p>${done[les.id]?'<p class="kind" style="display:inline-block">SOLVED</p>':''}`:st.p||''}</div>
  <div class="nv"><button class="btn" data-act="prev"${si||li?'':' disabled'}><span aria-hidden="true">←</span> Back</button>${nextBtn}</div>
  <div class="keys"><kbd>←</kbd> <kbd>→</kbd> step · <kbd>R</kbd> replay · <kbd>P</kbd> play · or click any step below the canvas</div></div>`;
 const code=st.k==='practice'?(drafts[les.id]??les.st):(custom??c.q??'');
 const ed=`<div class="sqlp"><div class="shd">SQL Server <small>T-SQL</small></div><div class="edbox"><pre aria-hidden="true"><code></code></pre><textarea id="ta" spellcheck="false" autocapitalize="off" autocomplete="off" aria-label="SQL editor">${esc(code)}</textarea></div>
  <div class="edbar"><button class="btn pri" data-act="run">Run</button>${st.k==='practice'?'<button class="btn blue" data-act="check">Check</button><span class="sp"></span><button class="btn" data-act="hint">Hint</button><button class="btn" data-act="expect">Expected</button><button class="btn" data-act="sol">Solution</button>':`<span class="sp"></span>${custom!==null?'<button class="btn" data-act="reset">Back to the lesson</button>':'<span style="font-size:12px;color:var(--mut);align-self:center">Edit and run your own version</span>'}`}</div>
  <div class="fb" id="fb"></div>${runsAs(code)}</div>`;
 $('#panel').innerHTML=top+(c.fig?'':ed);sync($('#ta'))}
function sync(ta){if(!ta)return;ta.previousElementSibling.firstChild.innerHTML=hl(ta.value)+'\n';if(!GROWS){ta.style.height='auto';ta.style.height=ta.scrollHeight+'px'}}
const GROWS=typeof CSS!=='undefined'&&!!CSS.supports?.('field-sizing','content');/* the browser sizes the editor itself where it can */

/* ---------- camera: the canvas is a world moved by one transform (x, y, scale) ---------- */
let fitDone=false,userZoom=false,lastShot=['db','res','app'];const wide=()=>innerWidth>860;
const CAM={x:0,y:0,s:1,an:null,to:null,done:null},GRID={x:0,y:0};
const clampN=(v,a,b)=>Math.min(b,Math.max(a,v));
const NODE={db:()=>$('#inner .left>.zone:first-child'),res:()=>$('#inner .left>.zone+.zone'),app:()=>$('#inner .appz')};
const camCSS=c=>`translate(${c.x}px,${c.y}px) scale(${c.s})`;
function camLabel(s){const l=$('#zl'),t=Math.round(s*100)+'%';if(l.textContent!==t)l.textContent=t;const a=s>=1.995,b=s<=.205;if($('#zin').disabled!==a)$('#zin').disabled=a;if($('#zout').disabled!==b)$('#zout').disabled=b}
function camApply(){const i=$('#inner');if(!wide()){if(i.style.transform)i.style.transform='';return}i.style.transform=camCSS(CAM);camLabel(CAM.s)}
/* stops a running move where it is at that moment */
function camStop(){const an=CAM.an,d=CAM.done;CAM.an=CAM.done=null;if(an){const t=getComputedStyle($('#inner')).transform;if(t&&t!=='none'){const m=new DOMMatrixReadOnly(t);CAM.x=m.e;CAM.y=m.f;CAM.s=m.a}else Object.assign(CAM,CAM.to);an.onfinish=null;an.cancel();camApply()}d&&d(false)}
const MOVE=280;/* ms per camera move */
function camTo(t,ms=MOVE){camStop();const i=$('#inner'),from=camCSS(CAM),to=camCSS(t);
 if(RM()||from===to||!i.animate){Object.assign(CAM,t);camApply();return Promise.resolve(true)}
 return new Promise(res=>{CAM.done=res;CAM.to=t;camLabel(t.s);i.style.transform=to;
  const an=CAM.an=i.animate([{transform:from},{transform:to}],{duration:ms,easing:'cubic-bezier(.22,1,.36,1)'});
  an.onfinish=()=>{if(CAM.an!==an)return;CAM.an=CAM.done=null;CAM.x=t.x;CAM.y=t.y;CAM.s=t.s;res(true)}})}
// World-space box: offsets are untouched by the transform, so no visual measuring is needed.
function wrect(el){const i=$('#inner');let x=0,y=0,e=el;while(e&&e!==i){x+=e.offsetLeft;y+=e.offsetTop;e=e.offsetParent}return{x,y,w:el.offsetWidth,h:el.offsetHeight}}
function fitBounds(b,pad,lo=.55,hi=1.35){const cv=$('#cv'),vw=cv.clientWidth,vh=cv.clientHeight;
 /* tall steps may run off the bottom, but never off the sides */
 const s=clampN(Math.min((vw-pad*2)/b.w,(vh-pad*2)/b.h),Math.min(lo,(vw-20)/b.w),hi);
 return{s,x:(vw-b.w*s)/2-b.x*s,y:b.h*s>vh-pad*2?pad-b.y*s:(vh-b.h*s)/2-b.y*s}}
let lastFocus={keys:['db','res','app'],pad:32,lo:.5};
function focusNodes(keys,pad=48,o={}){if(!wide())return Promise.resolve(false);
 const rs=keys.map(k=>NODE[k]?.()).filter(e=>e&&e.offsetWidth).map(wrect);if(!rs.length)return Promise.resolve(false);
 lastFocus={keys,pad,lo:o.lo??.55};
 const x0=Math.min(...rs.map(r=>r.x)),y0=Math.min(...rs.map(r=>r.y)),x1=Math.max(...rs.map(r=>r.x+r.w)),y1=Math.max(...rs.map(r=>r.y+r.h));
 const t=fitBounds({x:x0,y:y0,w:x1-x0,h:y1-y0},pad,lastFocus.lo);
 if(o.instant){camStop();Object.assign(CAM,t);camApply();return Promise.resolve(true)}return camTo(t,o.ms||MOVE)}
function camFit(){setFit(false);userZoom=false;fitDone=true;return focusNodes(['db','res','app'],32,{lo:.5})}
function zoomAt(f,px,py){camStop();setFit(false);const ns=clampN(CAM.s*f,.2,2),wx=(px-CAM.x)/CAM.s,wy=(py-CAM.y)/CAM.s;CAM.s=ns;CAM.x=px-wx*ns;CAM.y=py-wy*ns;userZoom=true;const cv=$('#cv');cv.classList.add('mv');clearTimeout(zoomAt.t);zoomAt.t=setTimeout(()=>cv.classList.remove('mv'),180);camApply()}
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
  if(!dr.m){if(Math.abs(dx)+Math.abs(dy)<4)return;dr.m=true;setFit(false);cv.setPointerCapture(dr.id);cv.classList.add('drag');stopTour()}
  camStop();CAM.x+=dx;CAM.y+=dy;GRID.x=(GRID.x+dx)%22;GRID.y=(GRID.y+dy)%22;$('#grid').style.transform=`translate(${GRID.x}px,${GRID.y}px)`;dr.x=e.clientX;dr.y=e.clientY;userZoom=true;camApply();e.preventDefault()});
 const end=e=>{const d=dr;dr=null;cv.classList.remove('drag');
  // a click (no drag) on a block frames that block
  if(d&&!d.m&&e.type==='pointerup'){const z=e.target.closest('#inner .zone');if(z){stopTour();setFit(false);userZoom=true;focusNodes([z.classList.contains('appz')?'app':z.previousElementSibling?'res':'db'],40)}}};
 cv.addEventListener('pointerup',end);cv.addEventListener('pointercancel',end);
 let acc=1,raf=0,at=[0,0];
 cv.addEventListener('wheel',e=>{if(!wide())return;e.preventDefault();stopTour();const r=cv.getBoundingClientRect();at=[e.clientX-r.left,e.clientY-r.top];
  const dy=Math.max(-80,Math.min(80,e.deltaMode===1?e.deltaY*16:e.deltaY));acc*=Math.exp(-dy*(e.ctrlKey?.01:.0022));
  if(!raf)raf=requestAnimationFrame(()=>{raf=0;const f=acc;acc=1;zoomAt(f,at[0],at[1])})},{passive:false});
 cv.addEventListener('dblclick',e=>{if(!wide()||e.target.closest('#inner .zone,button,a,textarea'))return;fitAll()});
 let lw=0,lh=0;const ro=new ResizeObserver(()=>{if(!les||view!=='learn')return;const w=cv.clientWidth,h=cv.clientHeight;if(!w||w===lw&&h===lh)return;const first=!lw;lw=w;lh=h;
  /* the canvas has just appeared: its film has already started with this size */
  if(first)return;camApply();if(!wide()){if(cv.classList.contains('touring'))stopTour();return}if(!fitDone)return;
  /* a resize in the middle of the film: go straight to its last picture, with everything drawn */
  if(cv.classList.contains('touring')){stopTour();focusNodes(lastShot,lastShot.length>1?40:56,{instant:true})}
  else focusNodes(lastFocus.keys,lastFocus.pad,{instant:true,lo:lastFocus.lo})});ro.observe(cv)}
$('#zin').onclick=()=>{stopTour();const cv=$('#cv');zoomAt(1.2,cv.clientWidth/2,cv.clientHeight/2)};
$('#zout').onclick=()=>{stopTour();const cv=$('#cv');zoomAt(1/1.2,cv.clientWidth/2,cv.clientHeight/2)};
/* Fit is a switch: on shows the whole step, however small that has to be; off goes back to the step's normal view */
let fitted=false;
function setFit(on){fitted=on;const b=$('#zfit');b.setAttribute('aria-pressed',on);b.title=on?'Back to the normal view':'Zoom out until everything is in view (double-click the canvas)'}
async function fitAll(){stopTour();userZoom=false;fitDone=true;if(fitted){setFit(false);await focusNodes(lastShot,lastShot.length>1?40:56);return}
 const a={...CAM};setFit(true);await focusNodes(['db','res','app'],24,{lo:.2});if(fitted&&Math.abs(a.s-CAM.s)<.005&&Math.abs(a.x-CAM.x)+Math.abs(a.y-CAM.y)<3){setFit(false);toast('Everything is already in view')}}
$('#zfit').onclick=fitAll;

/* ---------- camera tour: database → result → page, like a film camera on every step ---------- */
let tourOn=store.get('tour',true),tourId=0;const RM=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
function stopTour(){tourId++;camStop();document.querySelectorAll('#inner .zone').forEach(z=>playIn(z));$('#cv').classList.remove('touring');document.querySelectorAll('#inner .focus').forEach(e=>e.classList.remove('focus'))}
const wait=(ms,id)=>new Promise(r=>setTimeout(()=>r(id===tourId),ms));
const finite=a=>a.effect?.getTiming?.().iterations!==Infinity;
function holdIn(el){el?.getAnimations?.({subtree:true}).forEach(a=>{if(finite(a)){a.pause();a.currentTime=0}})}
function playIn(el,skip){const an=(el?.getAnimations?.({subtree:true})||[]).filter(finite);if(skip&&an.length){const m=Math.min(...an.map(a=>a.effect.getTiming().delay||0));an.forEach(a=>a.currentTime=Math.max(0,m-120))}an.forEach(a=>a.play())}
async function tour(c){stopTour();setFit(false);const id=tourId;if(!wide())return;
 const shots=c.fig?[[['db'],0]]:c.ph==='idle'?[[['app'],0]]:c.ph==='send'?[[['db'],160],[['db','res'],0]]:c.defn?[[['db'],420],[['db','app'],0]]:c.st.k==='change'?($('#inner .left').offsetHeight*.55>$('#cv').clientHeight-64?[[['db'],700],[['res','app'],0]]:[[['db'],260],[['db','res','app'],0]]):[[['db'],160],[['db','res'],260],[['res','app'],0]];
 lastShot=shots[shots.length-1][0];
 if(!tourOn||custom!==null||c.st.k==='practice'){if(!fitDone)await focusNodes(['db','res','app'],32,{instant:true,lo:.5}),fitDone=true;else if(custom!==null&&!c.fig){const tall=$('#inner .left').offsetHeight*.6>$('#cv').clientHeight-64;if(tall){const v=$('#cv').clientHeight-70,a=wrect(NODE.res()),b=wrect(NODE.app()),h=Math.max(a.y+a.h,b.y+b.h)-Math.min(a.y,b.y);lastShot=h*.62>v?['res']:['res','app'];userZoom=false;await focusNodes(lastShot,34)}else{lastShot=['db','res','app'];await camFit()}}else if(!userZoom)camFit();return}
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
function setTour(v){tourOn=v;store.set('tour',v);const b=$('#tourb');if(b){b.setAttribute('aria-pressed',v);b.title=v?'On: each step zooms from the tables to the result. Press to turn it off':'Off: the view stays where you put it. Press to turn it on'}document.body.classList.toggle('still',!v&&RM());if(!v){stopTour()}}
$('#tourb').onclick=()=>{setTour(!tourOn);toast(tourOn?'Follow is on: each step zooms along with the data':'Follow is off: the view stays where you put it');if(tourOn&&les&&view==='learn')renderStage();else camFit()};setTour(tourOn);

/* ---------- trace on hover ---------- */
$('#inner').addEventListener('pointerover',e=>{const tr=e.target.closest('.res tbody tr');document.querySelectorAll('#inner tr.tr').forEach(x=>x.classList.remove('tr'));if(!tr||!RES)return;
 const row=RES.values[+tr.dataset.ri];for(const [t,col,ri] of TR){const T=TS[t];if(!T)continue;const ci=T.cols.indexOf(col);const v=row[ri];if(v===null)continue;
  T.rows.forEach(r=>{if(r[ci+1]===v)document.querySelector(`#inner tr[data-t="${t}"][data-i="${r[0]}"]`)?.classList.add('tr')})}});
$('#inner').addEventListener('pointerleave',()=>document.querySelectorAll('#inner tr.tr').forEach(x=>x.classList.remove('tr')));

/* ---------- checking ---------- */
const norm=v=>v===null?'∅':isNum(v)?String(Math.round(v*1e4)/1e4):String(v);
function resultOf(code,l){const db=fresh();try{if(l.setup)TSQL.run(l.setup,db);
  if(l.verify||l.vt){TSQL.run(code,db);if(l.verify){const r=TSQL.raw(db,l.verify);return r[0]||{columns:[],values:[]}}let r;try{r=TSQL.run(l.vt,db)}catch(e){e.chk=1;throw e}return last(r)||{columns:[],values:[]}}
  return last(TSQL.run(code,db))||{columns:[],values:[]}}finally{db.close()}}
function check(l,sql){let a;try{a=resultOf(sql,l)}catch(e){return{ok:0,m:(e.chk?'Your code ran, but it didn’t pass the test that uses it.<br>':'Your query has an error.<br>')+errHTML(e.message,sql)}}const b=resultOf(l.sol,l);
 if(a.columns.length!==b.columns.length)return{ok:0,m:`Expected ${b.columns.length} column${b.columns.length==1?'':'s'}; yours has ${a.columns.length}.`};
 if(a.values.length!==b.values.length)return{ok:0,m:`Expected ${b.values.length} row${b.values.length==1?'':'s'}; yours has ${a.values.length}.`};
 const A=a.values.map(r=>JSON.stringify(r.map(norm))),B=b.values.map(r=>JSON.stringify(r.map(norm)));const good=()=>l.must&&!l.must[0].test(strip(sql))?{ok:0,m:l.must[1]}:{ok:1};if(A.join()===B.join())return good();
 if([...A].sort().join()===[...B].sort().join())return l.ord?{ok:0,m:'The right rows, but in the wrong order.'}:good();
 return{ok:0,m:'Right shape, but some values differ. Press Expected to compare.'}}
function tblHTML(r){return`<div class="tw"><table><thead><tr>${r.columns.map(h=>`<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${r.values.slice(0,200).map(row=>`<tr>${row.map((v,j)=>`<td class="${isNum(v)?'n':''}">${fmt(v,r.dec?.[j])}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`}

/* ---------- pages ---------- */
const pctOf=ls=>ls.filter(l=>done[l.id]).length;
function home(){const nx=L.find(l=>l.id===store.get('at',''))||null,todo=L.find(l=>!done[l.id])||L[0],go1=nx&&!done[nx.id]?nx:todo,n=pctOf(L),all=[...PALL,...TOPQ],pn=all.filter(q=>pdone[q.id]).length;const lw=['Read data with confidence','Change data, build tables, reuse results','Program the database','Make it safe, fast and shared'];
 return`<div class="wrap hm"><section class="hero"><div><h1>SQL Server, from your first query to stored procedures</h1><p class="lede">Every lesson shows the tables, the query and the result moving together. Change any query and watch what happens. ${L.length} lessons, ${TOPICS.length} cheat sheet topics and ${all.length} practice questions, all in T-SQL.</p>
 <div class="hb"><a class="btn navy" href="${hashFor(go1,0)}">${n||nx?`Continue: ${esc(go1.t)}`:'Start with lesson 1'} <span aria-hidden="true">→</span></a><a class="btn" href="#playground">Open the playground</a></div>
 ${n||pn?`<div class="hp"><span>${n} of ${L.length} lessons</span><div class="bar"><i style="width:${100*n/L.length}%"></i></div><span>${pn} of ${all.length} questions</span><div class="bar"><i style="width:${100*pn/all.length}%"></i></div></div>`:''}</div>
 <div class="pic" aria-hidden="true">${fig(mt('tickets',['id','status'],[[111,'escalated'],[112,'open'],[113,'open'],[114,'duplicate']],{r:{0:'dim',1:'hit',2:'hit',3:'dim'}}),ar('EXEC usp_open_tickets'),mt('result',['id','name'],[[112,'Hana Sato'],[113,'Ben Okafor']],{r:{0:'add',1:'add'}}))}</div></section>
 ${dayCard()}<div id="inst">${instHTML()}</div>
 <h2 class="hh">The path</h2>${LEVELS.map((lv,k)=>`<section class="lvl l${k}"><header><b>${lv}</b><span>${lw[k]}</span></header><div class="cgr">${PATH.map((p,i)=>({p,i})).filter(x=>x.p.lv===k).map(({p,i})=>{const ls=L.filter(l=>l.c===i),d=pctOf(ls),f=ls.find(l=>!done[l.id])||ls[0];return`<a class="chc${d===ls.length?' all':''}" href="${hashFor(f,0)}"><span class="num">${String(i+1).padStart(2,'0')}</span><b>${esc(p.t)}</b><small>${esc(p.w)}</small><span class="cf"><span class="bar"><i style="width:${100*d/ls.length}%"></i></span>${d}/${ls.length}</span></a>`}).join('')}</div></section>`).join('')}
 <h2 class="hh">Use what you learn</h2><div class="cgr three"><a class="chc" href="#playground"><b>Playground</b><small>A SQL Server style console with an object explorer, messages, a run log and query plans. ${EX.flatMap(e=>e[1]).length} ready-made examples.</small></a><a class="chc" href="#cheatsheet"><b>Visual cheat sheet</b><small>${TOPICS.length} topics, each as a picture with the syntax and one thing to remember.</small></a><a class="chc" href="#practice"><b>Practice</b><small>${PALL.length} questions by topic, plus the top 50 interview questions. Checked on the database.</small></a></div>
 <footer class="hf"><p>Prefer reading? <a href="${SITE}/learn/">All ${L.length} lessons</a> and <a href="${SITE}/cheatsheet/">${TOPICS.length} cheat sheet topics</a> are also plain pages you can share. SQL Field Guide is free and independent, and not affiliated with Microsoft. Your progress is saved only in this browser.</p></footer></div>`}
/* ---------- question of the day: the same one for everybody on a given date, easy or medium,
   from beginner and intermediate topics and the interview set ---------- */
const dkey=(d=new Date())=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const dnum=k=>Math.round(Date.UTC(+k.slice(0,4),k.slice(5,7)-1,+k.slice(8))/864e5),dofn=n=>new Date(n*864e5).toISOString().slice(0,10);
const DPOOL=(()=>{const h=s=>{let x=2166136261;for(const c of s)x=Math.imul(x^c.charCodeAt(0),16777619);return x>>>0};
 const lv=t=>PATH[L.find(l=>l.id===t.les).c].lv;
 const all=[...TOPICS.filter(t=>lv(t)<2).flatMap(t=>t.qs),...TOPQ];return Object.fromEntries(['e','m'].map(l=>[l,all.filter(q=>q.lv===l).sort((a,b)=>h(a.id)-h(b.id))]))})();
const DWK=[['m',0],['e',0],['e',1],['m',1],['e',2],['m',2],['e',3]];/* Sunday to Saturday */
function dailyQ(k){const n=dnum(k)+4,w=Math.floor(n/7),[l,i]=DWK[n%7],p=DPOOL[l],per=DWK.filter(x=>x[0]===l).length;return p[(w*per+i)%p.length]}
let days=store.get('days',{}),pday=null;
/* days in a row up to today; a streak is still alive until today ends */
function streak(k=dkey()){let n=dnum(k),c=0;if(!days[k])n--;while(days[dofn(n)]){c++;n--}return c}
function strkHTML(k){const n=dnum(k),s=streak(k),mon=n-(n+3)%7;return`<div class="strk"><p>${s?`<b>${s}</b> day${s===1?'':'s'} in a row`:'No streak yet'}</p><div class="wk">${['M','T','W','T','F','S','S'].map((d,i)=>{const x=dofn(mon+i),ok=days[x];return`<span class="${ok?'ok':''}${mon+i===n?' now':''}"><i>${ok?'✓':''}</i>${d}</span>`}).join('')}</div><small>${days[k]?'Done for today. A new question appears tomorrow.':s?'Answer today’s question to keep it going.':'Answer today’s question to start one.'}</small></div>`}
const dTopic=q=>q.top?'Interview style':esc(TOPICS.find(t=>t.qs.includes(q)).t);
function dayCard(){const k=dkey(),q=dailyQ(k),ok=days[k];return`<section class="day" data-k="${k}" aria-label="Question of the day"><div><p class="dh"><b>Question of the day</b>${lvb(q.lv)}<span>${dTopic(q)}</span></p><p class="pq">${q.q}</p><a class="btn ${ok?'':'pri'}" href="#today">${ok?'See it again':'Answer today’s question'}</a></div>${strkHTML(k)}</section>`}
function today(q,k){const t=q.top?null:TOPICS.find(x=>x.qs.includes(q)),ls=t&&L.find(l=>l.id===t.les);
 return`<div class="wrap pw tdw"><h1>Question of the day</h1><p class="lede">One short question a day, about five minutes. Your code really runs, and the result is checked.</p>
 <div id="strk">${strkHTML(k)}</div>${qcard(q,`<span class="tg">${dTopic(q)}</span>`,`${ls?`<p class="dl">New to this? <a href="${hashFor(ls,0)}">Take the lesson “${esc(ls.t)}” first</a>.</p>`:''}`)}</div>`}
/* ---------- add to the home screen ---------- */
const LIVE=(location.protocol==='https:'&&!/(^|\.)(claude\.(ai|com|site)|claudeusercontent\.com)$/.test(location.hostname))||location.hostname==='localhost';
let INST=null;const standalone=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
const iOS=()=>/iP(hone|ad|od)/.test(navigator.userAgent)||/Mac/.test(navigator.userAgent)&&navigator.maxTouchPoints>1;
function instHTML(){if(!LIVE||standalone())return'';
 if(INST)return`<div class="inst"><span><b>Keep it one tap away.</b> Add the course to your home screen. It also works offline.</span><button class="btn" data-act="inst">Add to home screen</button></div>`;
 return iOS()?`<div class="inst"><span><b>Keep it one tap away.</b> Tap the Share button, then <b>Add to Home Screen</b>. It also works offline.</span></div>`:''}
const paintInst=()=>{const e=$('#inst');if(e)e.innerHTML=instHTML()};
addEventListener('beforeinstallprompt',e=>{e.preventDefault();INST=e;paintInst()});
addEventListener('appinstalled',()=>{INST=null;paintInst();toast('Added to your home screen')});
if(LIVE&&'serviceWorker'in navigator)addEventListener('load',()=>navigator.serviceWorker.register('/sw.js').catch(()=>{}));
/* a page left open overnight shows the new day's question when the learner comes back */
document.addEventListener('visibilitychange',()=>{if(document.hidden)return;const k=dkey();if(view==='home'&&$('.day')&&$('.day').dataset.k!==k||pday&&pday!==k&&(days[pday]||!$('#ta')?.value.trim()))go()});

/* ---------- playground: explorer, examples, results ---------- */
let PR=null,PTAB='res',PRN=0;
/* show clearly that something ran: flash the output, and bring it into view when it is off the screen */
function ranFx(el,btn){if(!el)return;el.classList.remove('ranfx');void el.offsetWidth;el.classList.add('ranfx');
 if(btn){const t=btn.dataset.t||(btn.dataset.t=btn.textContent);btn.textContent='✓ Done';btn.classList.add('did');clearTimeout(btn._t);btn._t=setTimeout(()=>{btn.textContent=t;btn.classList.remove('did')},900)}
 const r=el.getBoundingClientRect(),H=innerHeight,pg=el.closest('.page');if(r.bottom<=H&&r.top>=56)return;const by=r.top<56?r.top-90:r.height<H*.55?r.bottom-H+18:r.top-H*.45;if(Math.abs(by)>4)(pg&&pg.scrollHeight>pg.clientHeight+2&&getComputedStyle(pg).overflowY!=='visible'&&pg.clientHeight<=H?pg:window).scrollBy({top:by,behavior:RM()?'auto':'smooth'})}
const XO=new Set(['T:agents']);
const smp=p=>p.k==='int'||p.k==='dec'||p.k==='bit'||p.k==='float'?'1':p.k==='date'||p.k==='dt'?"'2025-06-01'":"'Billing'";
function explorer(){if(!PDB)return`<p class="empty">${ENG==='fail'?'The tables appear here once the SQL engine is downloaded.':'Loading the tables…'}</p>`;const o=TSQL.objects(PDB),det=(id,n,meta,body)=>`<details data-x="${esc(id)}"${XO.has(id)?' open':''}><summary>${esc(n)}${meta?`<small>${meta}</small>`:''}</summary>${body}</details>`;
 const b=(a,q,t)=>`<button class="btn" data-act="${a}" data-q="${esc(q)}">${t}</button>`,code=d=>b('xs',d.replace(/^\s*CREATE\b(?!\s+OR)/i,'CREATE OR ALTER'),'Show code');
 const tb=t=>det('T:'+t.n,t.n,t.rows.toLocaleString('en'),t.cols.map(c=>`<div>${c.pk?'<span class="k pk">PK</span>':c.fk?`<span class="k fk" title="points at ${esc(c.fk)}">FK</span>`:''}${esc(c.n)} <small>${esc(c.ty)}</small></div>`).join('')+t.ix.map(i=>`<div class="ixr">⚡ ${esc(i.n)}</div>`).join('')+`<p>${b('xq',`SELECT TOP 100 * FROM ${t.n};`,'Query it')}</p>`);
 const sec=(t,l)=>l.length?`<h6>${t}</h6>${l.join('')}`:'';
 return sec('Tables',o.tables.filter(t=>!t.temp).map(tb))+sec('Temporary tables',o.tables.filter(t=>t.temp).map(tb))+sec('Views',o.views.map(v=>det('V:'+v.n,v.n,'',v.cols.map(c=>`<div>${esc(c.n)} <small>${esc(c.ty)}</small></div>`).join('')+`<p>${b('xq',`SELECT * FROM ${v.n};`,'Query it')}${code(v.def)}</p>`)))
  +sec('Stored procedures',o.procs.map(p=>{const out=p.ps.filter(x=>x.out);const call=(out.length?`DECLARE ${out.map((x,i)=>`@out${i+1} ${x.k==='int'?'INT':x.k==='str'?'VARCHAR(100)':x.k==='date'?'DATE':'DECIMAL(18,2)'}`).join(', ')};\n`:'')+`EXEC ${p.n}${p.ps.filter(x=>!x.def).map((x,i)=>`${i?',':''}\n  ${x.n} = ${x.out?`@out${out.indexOf(x)+1} OUTPUT`:smp(x)}`).join('')};`+(out.length?`\nSELECT ${out.map((x,i)=>`@out${i+1} AS ${x.n.slice(1)}`).join(', ')};`:'');return det('P:'+p.n,p.n,'',(p.sig?p.sig.split(', ').map(x=>`<div>${esc(x)}</div>`).join(''):'<div><small>no parameters</small></div>')+`<p>${b('xs',call,'Write the call')}${code(p.def)}</p>`)}))
  +sec('Functions',o.funcs.map(f=>{const a=f.ps.map(smp).join(', ');return det('F:'+f.n,f.n,'',(f.sig?f.sig.split(', ').map(x=>`<div>${esc(x)}</div>`).join(''):'')+`<p>${b('xs',f.k==='FN'?`SELECT dbo.${f.n}(${a}) AS result;`:`SELECT * FROM dbo.${f.n}(${a});`,'Write the call')}${code(f.def)}</p>`)}))
  +sec('Triggers',o.trigs.map(t=>det('R:'+t.n,t.n,t.off?'off':'',`<div>on ${esc(t.on)}</div><div><small>after ${esc(t.ev.join(', ').toLowerCase())}</small></div><p>${code(t.def)}</p>`)))+sec('Sequences',o.seqs.map(q=>det('S:'+q.n,q.n,'',`<div><small>${esc(q.def)}</small></div>`)))}
function playground(){const h=store.get('hist',[]);return`<div class="wrap ide"><div class="ideh"><h1>Playground</h1><p class="eng">Your own help desk database. Changes stay until you reset it. It runs inside this page on a practice engine that follows SQL Server’s rules and messages.</p></div>
 <div class="pg"><aside class="sch" id="oex" aria-label="Object explorer">${explorer()}</aside>
 <div class="idm"><div class="ptool"><label>Load an example <select id="exs"><option value="">Choose…</option>${EX.map(([g,l],i)=>`<optgroup label="${esc(g)}">${l.map(([t],j)=>`<option value="${i}-${j}">${esc(t)}</option>`).join('')}</optgroup>`).join('')}</select></label><label>Recent <select id="hist"${h.length?'':' disabled'}><option value="">${h.length?'Choose…':'Nothing yet'}</option>${h.map((q,i)=>`<option value="${i}">${esc(q.replace(/\s+/g,' ').slice(0,70))}</option>`).join('')}</select></label><span class="sp"></span><button class="btn" data-act="preset">Reset database</button></div>
 <div class="sqlp big"><div class="shd"><span>SQL Server <small>T-SQL</small></span><span class="tipk"><kbd>Ctrl</kbd> <kbd>Enter</kbd> runs · select some lines to run only those</span></div><div class="edbox"><pre aria-hidden="true"><code></code></pre><textarea id="ta" spellcheck="false" autocapitalize="off" autocomplete="off" aria-label="SQL editor">${esc(store.get('play',SAMPLES[2]))}</textarea></div></div>
 <div class="runbar"><button class="btn pri" data-act="prun" id="runb">Run</button><div class="tabs2" role="tablist" id="ptabs"></div></div><div class="res2" id="pout"></div></div></div></div>`}
function renderOut(){const r=PR,o=$('#pout'),tb=$('#ptabs');if(!o)return;reach();if(!r){tb.innerHTML='';o.innerHTML=SQL||ENG==='load'?'<div class="empty">Press Run to see the result here.</div>':engHTML();return}
 const ms=(r.msgs||[]).filter(m=>m.t!=='r'),tabs=[['res','Results',r.sets.length||''],['msg','Messages',ms.length||''],['log','Run log',r.trace?r.trace.length:0],['plan','Plan',r.plan&&r.plan.length?r.plan.length:0]].filter(t=>t[2]!==0);if(!tabs.some(t=>t[0]===PTAB))PTAB='res';
 tb.innerHTML=tabs.map(([k,t,n])=>`<button role="tab" aria-selected="${k===PTAB}" data-act="ptab" data-k="${k}">${t}${n?` <small>${n}</small>`:''}</button>`).join('')+`<span class="sp"></span><span class="meta">${r.part?'ran the selected text · ':''}${r.auto?'ran when the page opened':`<b>Run ${r.n}</b> at ${r.at}`} · ${r.err?'stopped with an error':'finished'} in ${r.ms<1?'<1':Math.round(r.ms)} ms</span>`;
 const er=r.err?`<div class="rerr">${errHTML(r.err,r.q)}</div>`:'';
 o.innerHTML=PTAB==='msg'?er+(msgList(r).length?msgHTML(msgList(r)):''):PTAB==='log'?`<div class="tw logw">${logHTML(r.trace)}</div>`:PTAB==='plan'?planHTML(r.plan)+'<p class="meta">Estimated by the practice engine, using SQL Server’s names. A real server may choose differently, for example a scan on tables this small.</p>'
  :er+(r.sets.length?r.sets.slice(0,30).map((s,i)=>`<p class="meta">${r.sets.length>1?`Result ${i+1} · `:''}${s.values.length} row${s.values.length===1?'':'s'}</p>${setHTML(s)}`).join(''):r.err?'':`<div class="rok">${r.changes?`OK · ${r.changes} row${r.changes===1?'':'s'} affected by the last statement`:'Commands completed successfully.'}</div>`)}
/* ---------- cheat sheet ---------- */
/* the first groups are drawn at once, the others right after, below the edge of the screen */
let SHEET=[];
function sheetRest(all){const e=$('#vnone');if(!e){SHEET=[];return}while(SHEET.length){e.insertAdjacentHTML('beforebegin',SHEET.shift());if(all!==true)break}if(SHEET.length)requestAnimationFrame(()=>setTimeout(sheetRest,0));else setTimeout(quiet,300,sheetWarm)}
/* then one card at a time is laid out while nothing else happens, so that scrolling finds them ready. Until then a card's height is a guess,
   and a page that jumps can move under the pointer: so Safari, which has no idle time to offer, and links to one topic get the real heights at once */
function sheetWarm(){const c=$('.page.skip .vc:not([style])');if(!c)return;c.style.contentVisibility='visible';quiet(sheetWarm)}
/* only when the browser really has nothing to do, so never in the middle of scrolling */
function quiet(f){if(window.requestIdleCallback)requestIdleCallback(f)}
function cheat(all){let k=0;SHEET=VG.map(([g,ids])=>`<section class="vg"><h2 class="hh">${esc(g)}</h2><nav class="toc" aria-label="${esc(g)}">${ids.map(id=>{const t=TOPICS.find(x=>x.id===id);return`<a href="#cheatsheet/${id}">${esc(t.t)}</a>`}).join('')}</nav>
 <div class="vt">${ids.map(id=>{const t=TOPICS.find(x=>x.id===id);k++;const d=t.qs.filter(q=>pdone[q.id]).length,ls=L.find(l=>l.id===t.les);return`<section class="vc" id="t-${t.id}" data-s="${esc((t.t+' '+t.w+' '+t.c).toLowerCase())}"><header><span class="num">${String(k).padStart(2,'0')}</span><h2>${esc(t.t)}</h2></header><p class="w">${t.w}</p><div class="pic">${t.pic()}</div>
 <div class="code"><div class="cap">Syntax<button class="btn" data-act="copy" data-t="${esc(t.c)}">Copy</button></div><pre><code>${hl(t.c)}</code></pre></div><p class="tipx"><b>Remember</b> ${esc(t.tip)}</p>
 <div class="vcf">${t.qs.length?`<span class="pd">${t.qs.map(q=>`<i class="${q.lv}${pdone[q.id]?' on':''}" title="${LVN[q.lv]}"></i>`).join('')} ${d}/${t.qs.length} solved</span>`:'<span class="pd"></span>'}${ls?`<a class="btn" href="${hashFor(ls,0)}">Lesson</a>`:''}${t.qs.length?`<a class="btn navy" href="#practice/${(t.qs.find(q=>!pdone[q.id])||t.qs[0]).id}">Practice <span aria-hidden="true">→</span></a>`:''}</div></section>`}).join('')}</div></section>`);const now=SHEET.splice(0,all?99:2).join('');return`<div class="wrap vw"><h1>Visual cheat sheet</h1><p class="lede">${TOPICS.length} topics as pictures: what goes in, what the statement does, what comes out. The examples use the help desk tables, so you can paste them into the playground.</p>
 <input class="flt" id="vq" type="search" placeholder="Filter: join, trigger, temp table…" aria-label="Filter topics">
 ${now}<p class="empty" id="vnone" hidden>No topic matches.</p></div>`}
const lvb=l=>`<span class="lvb ${l}">${LVN[l]}</span>`;
function practice(q){const top=!!q.top,set=top?TOPQ:PALL,t=top?null:TOPICS.find(x=>x.qs.includes(q)),n=set.filter(x=>pdone[x.id]).length,gi=set.indexOf(q),pv=set[gi-1],nx=set[gi+1];
 const rail=top?`<nav class="ptl tg50" aria-label="Top 50 questions">${['e','m','h'].map(l=>{const g=TOPQ.filter(x=>x.lv===l);return`<div class="pt"><b>${LVN[l]} <small>${g.filter(x=>pdone[x.id]).length}/${g.length}</small></b><span>${g.map(y=>`<a href="#practice/${y.id}" class="qd ${l}${pdone[y.id]?' ok':''}${y===q?' cur':''}" aria-label="Question ${y.n}${pdone[y.id]?', solved':''}">${y.n}</a>`).join('')}</span></div>`}).join('')}</nav>`
  :`<nav class="ptl grp" aria-label="Practice topics">${VG.map(([g,ids])=>{const ts=ids.map(id=>TOPICS.find(x=>x.id===id)).filter(x=>x.qs.length),qa=ts.flatMap(x=>x.qs);return`<details${ts.includes(t)?' open':''}><summary>${esc(g)}<small>${qa.filter(y=>pdone[y.id]).length}/${qa.length}</small></summary>${ts.map(x=>`<div class="pt${x===t?' on':''}"><a href="#practice/${(x.qs.find(y=>!pdone[y.id])||x.qs[0]).id}">${esc(x.t)}<small>${x.qs.filter(y=>pdone[y.id]).length}/${x.qs.length}</small></a>${x===t?`<span>${x.qs.map((y,j)=>`<a href="#practice/${y.id}" class="qd ${y.lv}${pdone[y.id]?' ok':''}${y===q?' cur':''}" title="${LVN[y.lv]}" aria-label="${esc(x.t)} question ${j+1}, ${LVN[y.lv]}${pdone[y.id]?', solved':''}">${j+1}</a>`).join('')}</span>`:''}</div>`).join('')}</details>`}).join('')}</nav>`;
 return`<div class="wrap pw"><h1>Practice</h1>
 <div class="pmode" role="tablist"><a role="tab" aria-selected="${!top}" href="#practice/${(PALL.find(x=>!pdone[x.id])||PALL[0]).id}">By topic <small>${PALL.length} · easy, medium, hard in every topic</small></a><a role="tab" aria-selected="${top}" href="#practice/top">Top 50 interview questions <small>real company scenarios, no topic hints</small></a></div>
 <p class="lede">${top?'Mixed questions the way interviewers and managers ask them: a business request, not a topic name. Work out which SQL fits. They go from easy to hard.':'Every topic has easy, medium and hard questions, from SELECT to triggers. Your code really runs, and the result is checked. Stuck? Open the picture, then the hint.'}</p>
 <div class="ptop"><b>${n} / ${set.length} solved</b><div class="bar"><i style="width:${100*n/set.length}%"></i></div><button class="btn" data-act="prnext">Next unsolved <span aria-hidden="true">→</span></button>
 <span class="lgd">${lvb('e')}${lvb('m')}${lvb('h')}</span></div>
 <div class="pp">${rail}
 ${qcard(q,top?`<span class="tg">Interview question ${q.n} of 50</span>`:`<span class="tg">${esc(t.t)}</span><span>Question ${t.qs.indexOf(q)+1} of ${t.qs.length}</span>`,`<div class="nv">${pv?`<a class="btn" href="#practice/${pv.id}"><span aria-hidden="true">←</span> Previous</a>`:'<span></span>'}${nx?`<a class="btn navy" href="#practice/${nx.id}">Next question <span aria-hidden="true">→</span></a>`:'<span></span>'}</div>`)}</div></div>`}
const pkey=q=>pday?'day-'+pday:q.id;/* the daily question starts with an empty editor, even if it was solved before */
function qcard(q,head,foot){const t=q.top?null:TOPICS.find(x=>x.qs.includes(q)),tabs=tablesIn(q.sol).filter(x=>x!=='feedback');
 return`<section class="pcard"><div class="pch">${head}${lvb(q.lv)}${(pday?days[pday]:pdone[q.id])?'<span class="okb">Solved</span>':''}</div>
 <p class="pq">${q.q}</p><div class="ptabs">Tables: ${tabs.map(x=>`<code>${x}</code>`).join(' ')}${q.verify||q.vt?' · <i>checked by using what you made, on a fresh copy</i>':''}${q.ord?' · <i>row order matters</i>':''}</div>
 ${!t?'':`<details class="ppic"><summary>Show the picture for “${esc(t.t)}”</summary><div class="pic">${t.pic()}</div><pre class="snip"><code>${hl(t.c)}</code></pre></details>`}
 <div class="sqlp"><div class="shd">SQL Server <small>T-SQL · Ctrl+Enter runs</small></div><div class="edbox"><pre aria-hidden="true"><code></code></pre><textarea id="ta" spellcheck="false" autocapitalize="off" autocomplete="off" aria-label="Your SQL for this question">${esc(pdraft[pkey(q)]||'')}</textarea></div>
 <div class="edbar"><button class="btn pri" data-act="prrun">Run</button><button class="btn blue" data-act="prcheck">Check</button><span class="sp"></span><button class="btn" data-act="prhint">Hint</button><button class="btn" data-act="prexp">Expected</button><button class="btn" data-act="prsol">Solution</button></div></div>
 <div id="pfb" aria-live="polite"></div><div class="res2" id="pout"></div>
 ${foot}</section>`}
function prRun(quiet){if(!pq||emptySQL()||noEngine('prrun'))return;const v=$('#ta').value;const o=$('#pout');const db=fresh();let r;try{r=exec(v,db);HALT=halted(r);let chk='';
  if(!r.err&&(pq.verify||pq.vt))try{const x=pq.verify?TSQL.raw(db,pq.verify)[0]:last(TSQL.run(pq.vt,db));if(x)chk=`<p class="meta">What the checker looks at</p>`+setHTML(x)}catch(e){chk=`<div class="rerr"><b>The test that uses your code failed.</b><br>${errHTML(e.message,v)}</div>`}
  o.innerHTML=(r.err?`<div class="rerr">${errHTML(r.err,v)}</div>`:'')+r.sets.map((s,i)=>`<p class="meta">${r.sets.length>1?`Result ${i+1} · `:''}${s.values.length} rows</p>${setHTML(s)}`).join('')+(!r.sets.length&&!r.err?`<div class="rok">${r.changes?`OK · ${r.changes} row(s) affected`:'Commands completed successfully.'}</div>`:'')+(msgList(r).some(m=>m.t!=='i')?msgHTML(msgList(r)):'')+chk;if(quiet!==true)ranFx(o)}finally{db.close()}}
function setTa(v,sel){const ta=$('#ta');if(!ta)return;ta.value=v;sync(ta);ta.focus();ta.setSelectionRange(0,0);if(sel)ta.scrollIntoView({block:'nearest'})}
function prun(auto){const ta=$('#ta');if(!ta||emptySQL()||noEngine('prun'))return;store.set('play',ta.value);const sel=ta.value.slice(ta.selectionStart,ta.selectionEnd).trim(),part=sel.length>5&&sel.length<ta.value.trim().length,code=part?sel:ta.value;if(!code.trim())return;
 const t0=performance.now(),r=exec(code,PDB);r.ms=performance.now()-t0;r.q=code;r.part=part;r.auto=auto===true;if(!r.auto)PRN++;r.n=PRN;r.at=new Date().toLocaleTimeString([],{hour:'2-digit',minute:'2-digit',second:'2-digit'});if(!r.err)try{r.plan=TSQL.plan(code,PDB)}catch(e){}
 PR=r;PTAB=!r.sets.length&&!r.err&&msgList(r).some(m=>m.t==='p')?'msg':'res';const h=store.get('hist',[]).filter(x=>x!==code);h.unshift(code);store.set('hist',h.slice(0,15));
 const hs=$('#hist');if(hs){hs.disabled=false;hs.innerHTML='<option value="">Choose…</option>'+h.slice(0,15).map((q,i)=>`<option value="${i}">${esc(q.replace(/\s+/g,' ').slice(0,70))}</option>`).join('')}
 for(const x of [...document.querySelectorAll('#oex details')])x.open?XO.add(x.dataset.x):XO.delete(x.dataset.x);const was=new Set([...document.querySelectorAll('#oex details')].map(d=>d.dataset.x));$('#oex').innerHTML=explorer();document.querySelectorAll('#oex details').forEach(d=>{if(!was.has(d.dataset.x))d.classList.add('fresh')});renderOut();if(!r.auto)ranFx($('#pout'),$('#runb'))}

/* the engine is still downloading, or could not be downloaded: say so where the learner is looking */
let ENG='load',PEND=null;
const engHTML=()=>ENG==='fail'?'<div class="rerr"><b>The SQL engine could not be downloaded.</b> Check your internet connection. Some office networks block it. <button class="btn" data-act="engine" style="margin-top:8px">Try again</button></div>':'<div class="hn2" role="status">Downloading the SQL engine (first visit only)… Your query runs as soon as it’s here.</div>';
function noEngine(a){if(SQL)return false;PEND=ENG==='load'?{a,h:location.hash}:null;const o=$('#pout')||$('#fb');if(o)o.innerHTML=engHTML();return true}
const emptySQL=()=>{if($('#ta').value.trim())return false;toast('Write a query first');$('#ta').focus();return true};

/* ---------- router ---------- */
/* on narrow screens wide tables and code scroll sideways: let the keyboard reach the ones that do */
let reachT=0;
function reach(){clearTimeout(reachT);if(!wide())reachT=setTimeout(()=>idle(()=>{const w=[...document.querySelectorAll('.page pre,.page .cmp,.tw')].filter(e=>e.scrollWidth>e.clientWidth+1);w.forEach(e=>e.tabIndex=0)}),900)}
let shownOnce=false;
function go(){
 reach();
 const loc=locate();view=loc.view;if(!autoNav)stopPlay();autoNav=false;if(view!=='learn')setFull(false);
 document.body.classList.remove('open');setMenu&&setMenu();
 document.querySelectorAll('[data-n]').forEach(a=>a.classList.toggle('on',a.dataset.n===view));
 {const x=les||L.find(l=>l.id===store.get('at',''))||L[0];$('[data-n=learn]').setAttribute('href',hashFor(x,les?si:0))}
 const g=$('#appg');g.querySelector('.page')?.remove();
 if(view!=='learn'){$('#stage').hidden=true;$('#panel').hidden=true;$('#panel').innerHTML='';$('#inner').innerHTML='';fitDone=false;const p=document.createElement('main');p.className='page'+(view==='playground'?' fixed':'')+(view==='cheatsheet'&&!loc.a&&window.requestIdleCallback?' skip':'')+(shownOnce?' in':'');shownOnce=true;pq=view==='practice'?loc.q:null;pday=loc.day||null;p.innerHTML=view==='home'?home():view==='playground'?playground():pday?today(pq,pday):view==='practice'?practice(pq):cheat(!!loc.a);g.appendChild(p);if(view==='cheatsheet')requestAnimationFrame(()=>setTimeout(sheetRest,0));sync($('#ta'));drawSide();if(view==='playground'){const ex=/^(\d+)-(\d+)$/.exec(loc.a||'');if(ex&&EX[+ex[1]]?.[1][+ex[2]]){$('#ta').value=EX[+ex[1]][1][+ex[2]][1];sync($('#ta'))}renderOut();if(SQL&&!PR&&/^\s*(select|with)\b/i.test($('#ta').value)&&!/\binto\b/i.test($('#ta').value))prun(true)}
  if(view==='cheatsheet'){const el=loc.a&&document.getElementById('t-'+loc.a);if(el)el.scrollIntoView({block:'start'})}else{p.scrollTop=0;const on=p.querySelector('.pt.on');if(on&&!wide()){const r=on.parentElement;r.scrollLeft=on.offsetLeft-r.offsetLeft-12}}
  document.title=pday?'Question of the day · SQL Field Guide':({home:'Learn SQL Server visually, free',playground:'SQL playground',practice:'SQL practice questions',cheatsheet:'Visual T-SQL cheat sheet'})[view]+' · SQL Field Guide';return}
 $('#stage').hidden=false;$('#panel').hidden=false;shownOnce=true;
 const changed=les!==loc.l;les=loc.l;si=loc.s;custom=null;if(changed)fitDone=false;store.set('at',les.id);
 pday=null;document.title=les.t+' · SQL Field Guide';
 if(drawSide()&&!drawer())$('#side .on')?.scrollIntoView({block:'nearest'});
 if(!SQL){$('#inner').innerHTML=ENG==='fail'?engHTML():'<p class="empty">Loading the SQL engine…</p>';$('#panel').innerHTML='';renderSteps();showStep();return}
 renderStage();if(!wide()&&(changed||playing))scrollTo(0,0);if(playing){if(les.steps[si].k==='practice'){stopPlay();toast('That was the lesson. Now it’s your turn')}else schedule()}}
function setStep(i){if(i<0){const p=L[L.indexOf(les)-1];if(p)location.hash=hashFor(p,p.steps.length-1);return}
 if(i>=les.steps.length){const n=L[L.indexOf(les)+1];if(n)location.hash=hashFor(n,0);else stopPlay();return}
 location.hash=hashFor(les,i)}
/* play: walk through the lesson by itself, with time to read each step; anything the learner does stops it */
let playing=false,autoNav=false;
function stopPlay(){clearTimeout(timer);timer=null;playing=false;$('#steps .run')?.classList.remove('run');playIcon()}
function playIcon(){const b=$('#play');b.classList.toggle('on',playing);b.title=playing?'Pause (P)':'Play the whole lesson, step by step (P)';b.innerHTML=`<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="${playing?'M4 3h3v10H4zM9 3h3v10H9z':'M4.5 3l8 5-8 5z'}" fill="currentColor"/></svg><span>${playing?'Pause':'Play'}</span>`}
function schedule(){clearTimeout(timer);const w=($('#panel .txt')?.innerText||'').split(/\s+/).length,ms=clampN(2500+w*130,4500,10000);const c=$('#steps .on');if(c){c.style.setProperty('--ms',ms+'ms');c.classList.add('run')}timer=setTimeout(()=>{autoNav=true;setStep(si+1)},ms)}
function togglePlay(){if(playing){stopPlay();return}if(!SQL||!les)return;const nx=les.steps[si+1];playing=true;autoNav=true;playIcon();setStep(!nx||nx.k==='practice'?0:si+1);if(si===0&&(!nx||nx.k==='practice')){autoNav=false;schedule()}}
function replay(){if(!les||!SQL)return;renderStage();const i=$('#inner');i.classList.remove('again');void i.offsetWidth;i.classList.add('again');if(playing)schedule()}
/* full screen: the browser's own where it is allowed, and at least the whole window everywhere */
function setFull(on){const b=document.body,was=b.classList.contains('fs');b.classList.toggle('fs',on);const x=$('#full');x.setAttribute('aria-pressed',on);x.title=on?'Leave full screen (F or Esc)':'Full screen (F)';x.innerHTML=`<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="${on?'M6 2v4H2M10 2v4h4M14 10h-4v4M2 10h4v4':'M2 6V2h4M10 2h4v4M14 10v4h-4M6 14H2v-4'}" fill="none" stroke="currentColor" stroke-width="1.6"/></svg><span>${on?'Exit':'Full screen'}</span>`;
 if(on&&!was)document.documentElement.requestFullscreen?.()?.catch(()=>{});else if(!on&&was&&document.fullscreenElement)document.exitFullscreen().catch(()=>{})}

/* ---------- palette ---------- */
let pi=0;
function palList(){const q=$('#pq').value.toLowerCase().trim();const hit=x=>!q||x.toLowerCase().includes(q);const res=[...L.filter(l=>hit(l.t+' '+CH[l.c]+' '+l.steps.map(s=>s.t+' '+(s.q||'')).join(' '))).map(l=>({h:hashFor(l,0),t:l.t,g:CH[l.c],s:hit(l.t)?0:2})),...(q?TOPICS.filter(t=>hit(t.t+' '+t.c)).map(t=>({h:'#cheatsheet/'+t.id,t:t.t,g:'Cheat sheet',s:hit(t.t)?1:3})):[]),...(q?EX.flatMap(([g,l],i)=>l.map(([t,x],j)=>({h:`#playground/${i}-${j}`,t,g:'Playground example',s:hit(t)?1:4}))).filter(x=>x.s<2):[])].sort((a,b)=>q?a.s-b.s:0).slice(0,q?40:200);pi=Math.min(pi,Math.max(res.length-1,0));
 $('#pl').innerHTML=res.map((r,i)=>`<li><a href="${r.h}" class="${i===pi?'sel':''}">${esc(r.t)}<small>${esc(r.g)}</small></a></li>`).join('')||'<li class="empty">Nothing found</li>';$('#pl .sel')?.scrollIntoView({block:'nearest'})}
function openPal(){const d=$('#pal');if(d.open)return;$('#pq').value='';pi=0;palList();try{d.showModal()}catch(e){d.setAttribute('open','')}$('#pq').focus()}
$('#sbtn').onclick=openPal;
/* a press outside the box closes it; dragging a text selection out of the box doesn't */
{const d=$('#pal');let out=false;const off=e=>{const r=d.getBoundingClientRect();return e.target===d&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)};
 d.addEventListener('pointerdown',e=>{out=off(e)});d.addEventListener('click',e=>{if(out&&off(e))d.close();out=false});
 $('#palx').onclick=()=>d.close();addEventListener('hashchange',()=>{if(d.open)d.close()})}
$('#pq').addEventListener('input',()=>{pi=0;palList()});
$('#pq').addEventListener('keydown',e=>{const n=$('#pl').querySelectorAll('a').length;if(e.key==='ArrowDown'){pi=(pi+1)%Math.max(n,1);palList();e.preventDefault()}else if(e.key==='ArrowUp'){pi=(pi-1+n)%Math.max(n,1);palList();e.preventDefault()}else if(e.key==='Enter'){const a=$('#pl a.sel');if(a){location.hash=a.getAttribute('href');$('#pal').close()}}});
$('#pl').addEventListener('click',e=>{if(e.target.closest('a'))$('#pal').close()});

/* ---------- events ---------- */
document.addEventListener('input',e=>{if(e.target.id!=='ta')return;sync(e.target);if(view==='practice'&&pq){const k=pkey(pq);if(pday)for(const x in pdraft)if(/^day-/.test(x)&&x!==k)delete pdraft[x];keep('pdraft',pdraft,k,e.target.value)}if(view==='learn'&&les.steps[si].k==='practice')keep('drafts',drafts,les.id,e.target.value);
 if(view==='playground')store.set('play',e.target.value)});
document.addEventListener('click',e=>{if(view==='learn'&&e.target.closest('[data-nx]')){e.preventDefault();setStep(si+1)}});
document.addEventListener('keydown',e=>{
 if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();openPal();return}
 if(e.target.id==='ta'&&(e.ctrlKey||e.metaKey)&&e.key==='Enter'){e.preventDefault();view==='learn'?runCustom():view==='practice'?prRun():prun();return}
 if(e.key==='Escape'&&document.body.classList.contains('open')){document.body.classList.remove('open');setMenu();$('#menu').focus();return}
 if(view!=='learn'||e.target.closest('input,textarea,select,dialog')||e.ctrlKey||e.metaKey||e.altKey)return;
 if(e.key==='ArrowRight'){setStep(si+1);e.preventDefault()}else if(e.key==='ArrowLeft'){setStep(si-1);e.preventDefault()}
 else if(e.key==='r'||e.key==='R')replay();else if(e.key==='f'||e.key==='F')$('#full').click();else if(e.key==='Escape')setFull(false);else if(e.key==='p'||e.key==='P')togglePlay()});
function runCustom(quiet){if(emptySQL()||noEngine('run'))return;const v=$('#ta').value.trim();custom=v;const pos=$('#ta').selectionStart;renderStage();const ta=$('#ta');ta.focus();ta.setSelectionRange(pos,pos);if(!wide()&&quiet!==true)$('#cv').scrollIntoView({behavior:RM()?'auto':'smooth'})}
document.addEventListener('click',e=>{
 const oc=e.target.closest('[data-oc]');if(oc){const i=+oc.dataset.oc,c=oc.parentElement;c.classList.toggle('open');open[i]=c.classList.contains('open')?1:0;oc.setAttribute('aria-expanded',!!open[i]);store.set('open',open);return}
 const sb=e.target.closest('[data-step]');if(sb){setStep(+sb.dataset.step);return}
 const b=e.target.closest('[data-act]');if(!b)return;const a=b.dataset.act;
 if(a==='next')setStep(si+1);else if(a==='prev')setStep(si-1);
 else if(a==='run')runCustom();
 else if(a==='reset'){custom=null;renderStage()}
 else if(a==='check'){if(emptySQL()||noEngine('check'))return;runCustom(true);const r=HALT?{ok:0,m:errHTML(HALT,'')}:check(les,$('#ta').value);const f=$('#fb');
  if(r.ok){const first=!done[les.id];keep('done',done,les.id,1);drawSide();const n=L[L.indexOf(les)+1];
   f.innerHTML=`<div class="ok"><b>Correct!</b> ${n?`<a href="${hashFor(n,0)}">Next lesson: ${esc(n.t)} →</a>`:'You finished the whole course.'}</div>`;toast(first?'Lesson complete':'Correct')}
  else f.innerHTML=`<div class="no"><b>Not yet.</b> ${r.m}</div>`;
  f.scrollIntoView({block:wide()?'nearest':'center'});f.classList.remove('ranfx');void f.offsetWidth;f.classList.add('ranfx')}
 else if(a==='hint')$('#fb').innerHTML=`<div class="hn"><b>Hint:</b> ${les.h}</div>`;
 else if(a==='sol')$('#fb').innerHTML=`<div class="hn"><b>One solution</b><pre>${hl(fmtSql(les.sol))}</pre><button class="btn" data-act="usesol" style="margin-top:8px">Put in editor</button></div>`;
 else if(a==='usesol'){const ta=$('#ta');ta.value=fmtSql(les.sol);ta.dispatchEvent(new Event('input',{bubbles:true}))}
 else if(a==='expect'){if(noEngine('expect'))return;const r=resultOf(les.sol,les);$('#fb').innerHTML=`<div class="hn"><b>Expected output</b>${les.verify?' (the table after your statements)':''}${les.ord?', in this order':', in any order'}. Column names don't have to match.<div style="margin-top:8px;background:var(--bg);border-radius:8px">${tblHTML(r)}</div></div>`}
 else if(a==='copy')navigator.clipboard?.writeText(b.dataset.t).then(()=>toast('Copied'),()=>toast('Copy was blocked: select the text instead'));
 else if(a==='engine')retry();
 else if(a==='prun')prun();
 else if(a==='prrun')prRun();
 else if(a==='prcheck'){if(emptySQL()||noEngine('prcheck'))return;prRun(true);const r=HALT?{ok:0,m:errHTML(HALT,'')}:check(pq,$('#ta').value);const f=$('#pfb');
  if(r.ok){const first=!pdone[pq.id];keep('pdone',pdone,pq.id,1);const SET=pq.top?TOPQ:PALL;const nx=SET.find(x=>!pdone[x.id]);
   const more=nx?`<a href="#practice/${nx.id}">Next unsolved question →</a>`:'You solved every question in this set.';
   if(pday){const was=days[pday];keep('days',days,pday,1);$('#strk').innerHTML=strkHTML(pday);const s=streak(pday);f.innerHTML=`<div class="ok"><b>Correct!</b> ${s>1?`That’s ${s} days in a row.`:'Day one of your streak.'} A new question appears tomorrow. ${more}</div>`;toast(was?'Correct':'Done for today');ranFx(f);return}
   f.innerHTML=`<div class="ok"><b>Correct!</b> ${more}</div>`;toast(first?'Solved':'Correct');
   const n=SET.filter(x=>pdone[x.id]).length;const tp=$('.ptop b');if(tp)tp.textContent=`${n} / ${SET.length} solved`;const bi=$('.ptop .bar i');if(bi)bi.style.width=100*n/SET.length+'%';
   document.querySelector('.qd.cur')?.classList.add('ok')}
  else f.innerHTML=`<div class="no"><b>Not yet.</b> ${r.m}</div>`;ranFx(f)}
 else if(a==='inst'){if(INST){INST.prompt();INST.userChoice.finally(()=>{INST=null;paintInst()})}}
 else if(a==='prhint')$('#pfb').innerHTML=`<div class="hn"><b>Hint:</b> ${esc(pq.h)}</div>`;
 else if(a==='prsol')$('#pfb').innerHTML=`<div class="hn"><b>One solution</b><pre>${hl(fmtSql(pq.sol))}</pre><button class="btn" data-act="prusesol" style="margin-top:8px">Put in editor</button></div>`;
 else if(a==='prusesol'){const ta=$('#ta');ta.value=fmtSql(pq.sol);ta.dispatchEvent(new Event('input',{bubbles:true}))}
 else if(a==='prexp'){if(noEngine('prexp'))return;const r=resultOf(pq.sol,pq);$('#pfb').innerHTML=`<div class="hn"><b>Expected output</b>${pq.verify?' (the table after your statements)':''}${pq.ord?', in this order':', in any order'}. Column names don't have to match.<div style="margin-top:8px;background:var(--bg);border-radius:8px">${tblHTML(r)}</div></div>`}
 else if(a==='prnext'){const nx=(pq&&pq.top?TOPQ:PALL).find(x=>!pdone[x.id]);if(nx)location.hash='#practice/'+nx.id;else toast('Every question is solved')}
 else if(a==='xq'){setTa(b.dataset.q,1);prun()}else if(a==='xs')setTa(b.dataset.q,1);
 else if(a==='ptab'){PTAB=b.dataset.k;renderOut()}
 else if(a==='preset'){if(PDB){PDB.close();PDB=fresh()}PR=null;$('#oex').innerHTML=explorer();renderOut();toast('The database is back to its original state')}});
/* Hint, Expected and Solution: bring the answer into view when it opens off the screen */
document.addEventListener('click',e=>{const a=e.target.closest('[data-act]')?.dataset.act;const el=/^(prhint|prexp|prsol)$/.test(a)?$('#pfb'):/^(hint|expect|sol)$/.test(a)?$('#fb'):null;if(!el||!el.firstChild)return;el.classList.remove('ranfx');void el.offsetWidth;el.classList.add('ranfx');
 const r=el.getBoundingClientRect(),low=innerHeight-($('#steps')?.offsetHeight&&!wide()?$('#steps').offsetHeight:0);if(r.bottom>low||r.top<56)el.scrollIntoView({block:r.height>low*.6?'start':'nearest',behavior:'auto'})});
document.addEventListener('change',e=>{const t=e.target;if(t.id==='exs'&&t.value){const[i,j]=t.value.split('-');setTa(EX[i][1][j][1]);t.value=''}else if(t.id==='hist'&&t.value){setTa(store.get('hist',[])[+t.value]);t.value=''}});
document.addEventListener('input',e=>{if(e.target.id!=='vq')return;sheetRest(true);const q=e.target.value.toLowerCase().trim();let n=0;document.querySelectorAll('.vg').forEach(g=>{let k=0;g.querySelectorAll('.vc').forEach(c=>{const on=!q||c.dataset.s.includes(q);c.hidden=!on;if(on)k++});g.hidden=!k;g.querySelector('.toc').hidden=!!q;n+=k});$('#vnone').hidden=!!n});
const drawer=()=>innerWidth<1600;
function setMenu(){const b=document.body,o=drawer()?b.classList.contains('open'):!b.classList.contains('noside');$('#menu').setAttribute('aria-expanded',o)}
$('#menu').onclick=()=>{const b=document.body;if(drawer()){b.classList.toggle('open');if(b.classList.contains('open'))setTimeout(()=>$('#side .on')?.scrollIntoView({block:'center'}),60)}else{b.classList.toggle('noside');store.set('noside',b.classList.contains('noside')?1:0)}setMenu()};
$('#scrim').onclick=()=>{document.body.classList.remove('open');setMenu()};
addEventListener('resize',setMenu);if(store.get('noside',0))document.body.classList.add('noside');setMenu();
$('#play').onclick=togglePlay;$('#replay').onclick=replay;$('#full').onclick=()=>setFull(!document.body.classList.contains('fs'));setFull(false);
document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement)setFull(false)});
document.addEventListener('focusin',e=>{if(e.target.id==='ta')stopPlay()});
addEventListener('hashchange',go);
window.SQLFG={PALL,TOPQ,resultOf,dailyQ,streak,get q(){return pq}};
playIcon();go();

/* ---------- engine ---------- */
/* SQLite as WebAssembly: a public server first, then our own copy for networks that block it. Browsers without WebAssembly
   get the slower plain JavaScript version of the same engine. A server that stays silent gets 6 seconds. */
const NPM='https://cdn.jsdelivr.net/npm/sql.js@1.17.0/dist/',SRI={wasm:'/*SRI*/',asm:'sha256-MkzvGEsd4AAZS8yO8xsNjR4S8UxsB6Ri2yH46uGEDnk='},WASM=['/*ENGINE*/','/vendor/sql-wasm-1.17.0.js','https://unpkg.com/sql.js@1.17.0/dist/sql-wasm-inline.js'],PLAINJS=['/vendor/sql-asm-1.17.0.js',NPM+'sql-asm.js'];
/* some pages forbid WebAssembly: try the smallest possible module before downloading the engine for it */
const canWasm=()=>{try{return!!new WebAssembly.Module(new Uint8Array([0,97,115,109,1,0,0,0]))}catch(e){return false}};
let started=false,LIST=canWasm()?WASM:PLAINJS;
const engFail=()=>{started=false;if(LIST===WASM){LIST=PLAINJS;try{delete window.initSqlJs}catch(e){}window.initSqlJs=undefined;loadEngine(0)}else{ENG='fail';PEND=null;go()}};
function engineReady(){if(started)return;started=true;initSqlJs({useOldExtensionFunctions:false}).then(S=>{SQL=S;ENG='ok';PDB=fresh();const p=PEND;PEND=null;
  if(view==='learn'||view==='playground'){const t=$('#ta'),v=t&&t.value;go();/* keep what was typed while waiting */
   if(v&&$('#ta')&&view!=='learn'){$('#ta').value=v;sync($('#ta'))}}
  if(p&&p.h===location.hash)document.querySelector(`[data-act=${p.a}]`)?.click()}).catch(e=>{if(SQL)throw e;engFail()})}
function loadEngine(k){const L0=LIST;if(started||k>=L0.length)return;
 const sc=document.createElement('script');let moved=false;const next=()=>{if(moved||LIST!==L0)return;moved=true;if(k+1<L0.length)loadEngine(k+1)};
 const slow=setTimeout(next,6000);if(/^https/.test(L0[k])){sc.crossOrigin='anonymous';sc.integrity=SRI[L0===WASM?'wasm':'asm']}sc.src=L0[k];
 sc.onerror=()=>{clearTimeout(slow);sc.remove();const last=k+1>=L0.length;next();if(last&&!started)setTimeout(()=>{if(!started&&LIST===L0)engFail()},0)};
 sc.onload=()=>{clearTimeout(slow);if(LIST!==L0)return;if(typeof initSqlJs==='function')engineReady();else sc.onerror()};
 document.body.appendChild(sc)}
loadEngine(0);
const retry=()=>{ENG='load';PEND=null;LIST=canWasm()?WASM:PLAINJS;go();loadEngine(0)};
addEventListener('online',()=>{if(ENG==='fail')retry()});
/* progress made in another tab shows up here too */
addEventListener('storage',e=>{const m={'sqlfg3-done':['done',done],'sqlfg3-pdone':['pdone',pdone],'sqlfg3-days':['days',days]}[e.key];if(!m)return;keep(m[0],m[1]);drawSide();if(view==='home')go()});
}
