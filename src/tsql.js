/* ---------- SQL Server (T-SQL) layer ----------
   Parses T-SQL, applies SQL Server's rules and messages, and runs the result on the in-browser engine.
   TSQL.run(sql, db) -> {sets:[{columns,values}], changes}; throws an Error whose message reads like SQL Server's. */
const TSQL=(()=>{
const DB='helpdesk';
class TE extends Error{constructor(n,line,m,lv){super((n?`Msg ${n}, Level ${lv||([102,105,113,144,145,147,153,155,156,174,189,195,319,1033,4108,4145,10753].includes(n)?15:16)}, State 1, Line ${line||1}\n`:'')+m);this.n=n;this.m=m;this.line=line}}
const na=(what,line)=>new TE(0,line,`${what} works in SQL Server itself, but this course's in-browser engine can't run it.`);
const RES=new Set('ADD ALL ALTER AND ANY AS ASC AUTHORIZATION BACKUP BEGIN BETWEEN BREAK BROWSE BULK BY CASCADE CASE CHECK CHECKPOINT CLOSE CLUSTERED COALESCE COLLATE COLUMN COMMIT COMPUTE CONSTRAINT CONTAINS CONTAINSTABLE CONTINUE CONVERT CREATE CROSS CURRENT CURRENT_DATE CURRENT_TIME CURRENT_TIMESTAMP CURRENT_USER CURSOR DATABASE DBCC DEALLOCATE DECLARE DEFAULT DELETE DENY DESC DISK DISTINCT DISTRIBUTED DOUBLE DROP DUMP ELSE END ERRLVL ESCAPE EXCEPT EXEC EXECUTE EXISTS EXIT EXTERNAL FETCH FILE FILLFACTOR FOR FOREIGN FREETEXT FREETEXTTABLE FROM FULL FUNCTION GOTO GRANT GROUP HAVING HOLDLOCK IDENTITY IDENTITY_INSERT IDENTITYCOL IF IN INDEX INNER INSERT INTERSECT INTO IS JOIN KEY KILL LEFT LIKE LINENO LOAD MERGE NATIONAL NOCHECK NONCLUSTERED NOT NULL NULLIF OF OFF OFFSETS ON OPEN OPENDATASOURCE OPENQUERY OPENROWSET OPENXML OPTION OR ORDER OUTER OVER PERCENT PIVOT PLAN PRECISION PRIMARY PRINT PROC PROCEDURE PUBLIC RAISERROR READ READTEXT RECONFIGURE REFERENCES REPLICATION RESTORE RESTRICT RETURN REVERT REVOKE RIGHT ROLLBACK ROWCOUNT ROWGUIDCOL RULE SAVE SCHEMA SECURITYAUDIT SELECT SEMANTICKEYPHRASETABLE SEMANTICSIMILARITYDETAILSTABLE SEMANTICSIMILARITYTABLE SESSION_USER SET SETUSER SHUTDOWN SOME STATISTICS SYSTEM_USER TABLE TABLESAMPLE TEXTSIZE THEN TO TOP TRAN TRANSACTION TRIGGER TRUNCATE TRY_CONVERT TSEQUAL UNION UNIQUE UNPIVOT UPDATE UPDATETEXT USE USER VALUES VARYING VIEW WAITFOR WHEN WHERE WHILE WITH WITHIN WRITETEXT'.split(' '));
const START=new Set('SELECT WITH INSERT UPDATE DELETE CREATE ALTER DROP BEGIN COMMIT ROLLBACK DECLARE SET TRUNCATE MERGE EXEC EXECUTE IF WHILE PRINT USE SAVE GRANT RETURN'.split(' '));
const UNSUP={MERGE:'MERGE',EXEC:'EXEC (stored procedures)',EXECUTE:'EXEC (stored procedures)',IF:'IF … ELSE',WHILE:'WHILE',SAVE:'SAVE TRANSACTION',GRANT:'GRANT',RETURN:'RETURN'};

/* ---------- words ---------- */
function lex(s){const T=[];let i=0,ln=1;const n=s.length;const push=o=>{o.ln=o.ln||ln;T.push(o)};
 while(i<n){const c=s[i];
  if(c==='\n'){ln++;i++;continue}if(/[\s\uFEFF]/.test(c)){i++;continue}
  if(c==='-'&&s[i+1]==='-'){while(i<n&&s[i]!=='\n')i++;continue}
  if(c==='/'&&s[i+1]==='*'){const e=s.indexOf('*/',i+2);if(e<0)throw new TE(113,ln,"Missing end comment mark '*/'.");ln+=s.slice(i,e).split('\n').length-1;i=e+2;continue}
  if(c==="'"||(/[Nn]/.test(c)&&s[i+1]==="'")){const l0=ln;let j=i+(c==="'"?1:2),v='';for(;;){if(j>=n)throw new TE(105,l0,`Unclosed quotation mark after the character string '${v.slice(0,60)}'.`);if(s[j]==="'"){if(s[j+1]==="'"){v+="'";j+=2;continue}break}if(s[j]==='\n')ln++;v+=s[j++]}i=j+1;push({k:'str',v,ln:l0});continue}
  if(c==='['||c==='"'){const q=c==='['?']':'"';let j=i+1,v='';for(;;){if(j>=n)throw new TE(105,ln,`Unclosed quotation mark after the character string '${v.slice(0,60)}'.`);if(s[j]===q){if(s[j+1]===q){v+=q;j+=2;continue}break}v+=s[j++]}i=j+1;push({k:'id',v,q:1,u:''});continue}
  if(/\d/.test(c)||(c==='.'&&/\d/.test(s[i+1]||''))){const m=/^(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?/.exec(s.slice(i));i+=m[0].length;push({k:'num',v:m[0]});continue}
  if(/[A-Za-z_@#\u00C0-\uD7FF]/.test(c)&&!/[‘’“”]/.test(c)){let j=i+1;while(j<n&&/[\w@#$\u00C0-\uD7FF]/.test(s[j])&&!/[‘’“”]/.test(s[j]))j++;const v=s.slice(i,j);
   if(/^go$/i.test(v)&&/(^|\n)[ \t]*$/.test(s.slice(0,i))&&/^[ \t]*(\r?\n|$)/.test(s.slice(j)))push({k:'op',v:';',go:1});else push({k:v[0]==='@'?'var':'id',v,u:v.toUpperCase()});i=j;continue}
  const two=s.slice(i,i+2);if(['<>','<=','>=','!=','!<','!>','+=','-=','*=','/=','%='].includes(two)){push({k:'op',v:two});i+=2;continue}
  push({k:'op',v:c});i++}
 return T}

/* ---------- grammar ---------- */
function parse(sql){const T=lex(sql);let p=0;
 const at=(d=0)=>T[p+d],isK=(w,d=0)=>{const t=T[p+d];return!!t&&t.k==='id'&&!t.q&&t.u===w},isO=(v,d=0)=>{const t=T[p+d];return!!t&&t.k==='op'&&t.v===v};
 const near=t=>{t=t||T[T.length-1]||{v:'',ln:1};if(t.k==='id'&&!t.q&&RES.has(t.u))return new TE(156,t.ln,`Incorrect syntax near the keyword '${t.v}'.`);
  return new TE(102,t.ln,`Incorrect syntax near '${t.k==='op'&&t.v.length>1&&t.v!=='<>'?t.v[0]:t.v}'.`)};
 const K=(...w)=>{if(w.every((x,i)=>isK(x,i))){const t=T[p];p+=w.length;return t}return null},O=v=>isO(v)?T[p++]:null;
 const needK=(...w)=>{for(const x of w)if(!K(x))throw near(at());return true},needO=v=>{const t=O(v);if(!t)throw near(at());return t};
 const ident=()=>{const t=at();if(!t||t.k!=='id'||(!t.q&&RES.has(t.u)))throw near(t);p++;return t.v};
 const isIdent=(d=0)=>{const t=at(d);return!!t&&t.k==='id'&&(t.q||!RES.has(t.u))};
 const list=f=>{const a=[f()];while(O(','))a.push(f());return a};
 const name=()=>{const t=at();const a=[ident()];while(isO('.')){p++;if(isO('.'))continue;a.push(ident())}return{n:a[a.length-1],sch:a[a.length-2],ln:t.ln}};
 function type(){const t=at();let n=ident().toUpperCase();if(n==='NATIONAL')n='N'+ident().toUpperCase();if(n==='DOUBLE'||n==='CHARACTER')K('VARYING')||K('PRECISION');const r={n,ln:t.ln,raw:t.v};if(O('(')){const x=at();p++;if(x.u==='MAX')r.a='MAX';else if(x.k==='num')r.a=+x.v;else throw near(x);if(O(',')){const y=at();p++;if(y.k!=='num')throw near(y);r.b=+y.v}needO(')')}return r}
 /* expressions, lowest precedence first */
 const expr=()=>or();
 function or(){let a=and();for(let t;t=K('OR');)a={t:'or',a,b:and(),tk:t};return a}
 function and(){let a=not();for(let t;t=K('AND');)a={t:'and',a,b:not(),tk:t};return a}
 function not(){const t=K('NOT');return t?{t:'not',e:not(),tk:t}:pred()}
 function pred(){if(isK('EXISTS')){const t=at();p++;needO('(');const q=query();needO(')');return{t:'exists',q,tk:t}}
  let a=add();for(;;){const t=at();if(!t)return a;
   if(t.k==='op'&&['=','<>','!=','<','>','<=','>=','!<','!>'].includes(t.v)){p++;if(isK('ANY')||isK('ALL')||isK('SOME'))throw na('ANY / ALL',t.ln);const b=add();a={t:'cmp',op:({'!=':'<>','!<':'>=','!>':'<='})[t.v]||t.v,a,b,tk:t};continue}
   if(isK('IS')){p++;const neg=!!K('NOT');if(!K('NULL'))throw near(at());a={t:'isnull',e:a,neg,tk:t};continue}
   let neg=false,d=0;if(isK('NOT')&&(isK('IN',1)||isK('LIKE',1)||isK('BETWEEN',1))){neg=true;d=1}
   if(isK('IN',d)){p+=d+1;needO('(');if(isK('SELECT')){const q=query();needO(')');a={t:'in',e:a,q,neg,tk:t}}else{const l=list(add);needO(')');a={t:'in',e:a,l,neg,tk:t}}continue}
   if(isK('LIKE',d)){p+=d+1;const b=add();let esc=null;if(K('ESCAPE'))esc=add();a={t:'like',e:a,p:b,esc,neg,tk:t};continue}
   if(isK('BETWEEN',d)){p+=d+1;const x=add();needK('AND');const y=add();a={t:'between',e:a,x,y,neg,tk:t};continue}
   return a}}
 function add(){let a=mul();for(;;){const t=at();if(t&&t.k==='op'&&['+','-','&'].includes(t.v)||t&&t.k==='op'&&t.v==='|'&&!isO('|',1)){p++;a={t:'bin',op:t.v,a,b:mul(),tk:t}}else return a}}
 function mul(){let a=un();for(;;){const t=at();if(t&&t.k==='op'&&['*','/','%'].includes(t.v)){p++;a={t:'bin',op:t.v,a,b:un(),tk:t}}else return a}}
 function un(){const t=at();if(t&&t.k==='op'&&(t.v==='-'||t.v==='+')){p++;return{t:'un',op:t.v,e:un(),tk:t}}let e=prim();while(K('COLLATE'))ident();return e}
 const FNK=new Set(['LEFT','RIGHT','COALESCE','NULLIF','CONVERT','TRY_CONVERT']);
 function prim(){const t=at();if(!t)throw near();
  if(t.k==='num'){p++;return{t:'num',v:t.v,tk:t}}if(t.k==='str'){p++;return{t:'str',v:t.v,tk:t}}if(t.k==='var'){p++;return{t:'var',n:t.v,tk:t}}
  if(O('(')){if(isK('SELECT')||isK('WITH')){if(isK('WITH'))throw near(at());const q=query();needO(')');return{t:'sub',q,tk:t}}const e=expr();needO(')');return{t:'par',e,tk:t}}
  if(t.k!=='id')throw near(t);
  if(!t.q){
   if(K('NULL'))return{t:'null',tk:t};if(K('CURRENT_TIMESTAMP'))return{t:'fn',n:'GETDATE',args:[],tk:t};
   if(K('CASE')){const base=isK('WHEN')?null:expr(),wh=[];while(K('WHEN')){const c=expr();needK('THEN');wh.push([c,expr()])}if(!wh.length)throw near(at());const els=K('ELSE')?expr():null;needK('END');return{t:'case',base,wh,els,tk:t}}
   if((t.u==='CAST'||t.u==='TRY_CAST')&&isO('(',1)){p+=2;const e=expr();needK('AS');const ty=type();needO(')');return{t:'cast',e,ty,tr:t.u[0]==='T',tk:t}}
   if((t.u==='CONVERT'||t.u==='TRY_CONVERT')&&isO('(',1)){p+=2;const ty=type();needO(',');const e=expr();const st=O(',')?expr():null;needO(')');return{t:'cast',e,ty,st,tr:t.u[0]==='T',tk:t}}
   if(isO('(',1)&&(!RES.has(t.u)||FNK.has(t.u))){p+=2;const f={t:'fn',n:t.u,raw:t.v,args:[],tk:t};
    if(O('*'))f.star=1;else if(!isO(')')){if(K('DISTINCT'))f.dis=1;else K('ALL');f.args=list(expr)}needO(')');
    if(K('WITHIN')){needK('GROUP');needO('(');needK('ORDER','BY');f.within=list(ord);needO(')')}
    if(isK('OVER')){p++;f.over=over()}return f}}
  const a=[ident()];while(isO('.')){p++;if(O('*'))return{t:'star',q:a[a.length-1],tk:t};a.push(ident())}
  return{t:'col',n:a[a.length-1],q:a[a.length-2],tk:t}}
 function ord(){const e=expr();const d=K('DESC')?' DESC':(K('ASC'),'');return{e,d}}
 function over(){needO('(');const o={};if(K('PARTITION')){needK('BY');o.part=list(expr)}if(K('ORDER')){needK('BY');o.ord=list(ord)}
  if(isK('ROWS')||isK('RANGE')){const u=at().u;const t=at();p++;const b=()=>{if(K('UNBOUNDED'))return'UNBOUNDED '+(K('PRECEDING')?'PRECEDING':(needK('FOLLOWING'),'FOLLOWING'));if(K('CURRENT')){needK('ROW');return'CURRENT ROW'}const x=at();if(!x||x.k!=='num')throw near(x);p++;if(u==='RANGE')throw new TE(4194,x.ln,'RANGE is only supported with UNBOUNDED and CURRENT ROW window frame delimiters.');return x.v+' '+(K('PRECEDING')?'PRECEDING':(needK('FOLLOWING'),'FOLLOWING'))};
   if(K('BETWEEN')){const x=b();needK('AND');o.fr=`${u} BETWEEN ${x} AND ${b()}`}else o.fr=u+' '+b();if(!o.ord)throw new TE(10756,t.ln,'Window frame with ROWS or RANGE must have an ORDER BY clause.')}
  needO(')');return o}
 /* SELECT */
 function withs(){const c=[];if(!isK('WITH'))return c;p++;do{const t=at();const n=ident();let cols=null;if(O('(')){cols=list(ident);needO(')')}needK('AS');needO('(');const q=query();needO(')');c.push({n,cols,q,ln:t.ln})}while(O(','));return c}
 function query(){const q={t:'query',b:setop(),ln:at(-1).ln};
  if(K('ORDER')){needK('BY');q.ord=list(ord);if(isK('OFFSET')){const t=at();p++;q.offT=t;q.off=add();if(!K('ROWS')&&!K('ROW'))throw near(at());if(K('FETCH')){if(!K('NEXT')&&!K('FIRST'))throw near(at());q.fet=isK('ROWS')||isK('ROW')?{t:'num',v:'1'}:add();if(!K('ROWS')&&!K('ROW'))throw near(at());needK('ONLY')}}
   else if(isK('FETCH')){throw new TE(153,at().ln,'Invalid usage of the option NEXT in the FETCH statement.')}}
  if(isK('FOR')&&(isK('XML',1)||isK('JSON',1)))throw na('FOR '+at(1).u,at().ln);
  if(K('OPTION')){needO('(');let d=1;while(d&&at()){if(isO('('))d++;if(isO(')'))d--;p++}}
  return q}
 function setop(){let a=setand();for(;;){const t=at();if(isK('UNION')){p++;const all=!!K('ALL');a={t:'set',op:all?'UNION ALL':'UNION',a,b:setand(),ln:t.ln}}else if(isK('EXCEPT')){p++;a={t:'set',op:'EXCEPT',a,b:setand(),ln:t.ln}}else return a}}
 function setand(){let a=core();for(let t;t=K('INTERSECT');)a={t:'set',op:'INTERSECT',a,b:core(),ln:t.ln};return a}
 function core(){if(isO('(')){p++;const b=setop();needO(')');return b.t==='set'?{...b,par:1}:b}
  const t=at();if(!K('SELECT'))throw near(t);const s={t:'select',ln:t.ln};if(K('DISTINCT'))s.dis=1;else K('ALL');
  if(K('TOP')){const x=at();if(O('(')){s.top=expr();needO(')')}else if(x&&(x.k==='num'||x.k==='var')){s.top=prim()}else throw near(x);if(K('PERCENT'))s.pct=1;if(isK('WITH')&&isK('TIES',1)){p+=2;s.ties=1}}
  s.items=list(item);if(K('INTO'))s.into=name();
  if(K('FROM')){s.from=[];do s.from.push(src());while(O(','))}
  if(K('WHERE'))s.where=expr();
  if(isK('GROUP')){p++;needK('BY');if((isK('ROLLUP')||isK('CUBE'))&&isO('(',1)||isK('GROUPING'))throw na('GROUP BY '+at().v.toUpperCase(),at().ln);s.group=list(expr);if(isK('WITH')&&(isK('ROLLUP',1)||isK('CUBE',1)))throw na('WITH '+at(1).v.toUpperCase(),at().ln)}
  if(K('HAVING'))s.having=expr();
  if(isK('WINDOW'))throw na('The WINDOW clause',at().ln);
  return s}
 function item(){const t=at();if(O('*'))return{star:1,tk:t};
  if(t&&t.k==='var'&&isO('=',1)){p+=2;return{setv:t.v,e:expr(),tk:t}}
  if(isIdent()&&isO('=',1)){const n=ident();p++;return{e:expr(),as:n,tk:t}}
  const e=expr();if(e.t==='star')return{star:1,q:e.q,tk:t};const r={e,tk:t};
  if(K('AS')){const x=at();if(x&&x.k==='str'){p++;r.as=x.v}else r.as=ident()}else if(isIdent()&&!(at().u==='GO'))r.as=ident();else if(at()&&at().k==='str')r.as=T[p++].v;
  return r}
 const JK=new Set(['JOIN','INNER','LEFT','RIGHT','FULL','CROSS','OUTER','ON','WHERE','PIVOT','UNPIVOT']);
 function alias(){if(K('AS'))return ident();if(isIdent()&&!JK.has(at().u))return ident();return null}
 function hints(){if(isK('WITH')&&isO('(',1)){p+=2;while(at()&&!isO(')'))p++;needO(')')}}
 function one(){const t=at();
  if(O('(')){if(isK('SELECT')){const q=query();needO(')');const a=alias();if(!a)throw near(at()||T[T.length-1]);let cols=null;if(O('(')){cols=list(ident);needO(')')}return{t:'derived',q,a,cols,ln:t.ln}}
   if(K('VALUES')){const rows=list(()=>{needO('(');const r=list(expr);needO(')');return r});needO(')');const a=alias();if(!a)throw near(at()||T[T.length-1]);needO('(');const cols=list(ident);needO(')');return{t:'vals',rows,a,cols,ln:t.ln}}
   const s=src();needO(')');return{...s,par:1}}
  const n=name();if(isO('(')){throw na(`The table function ${n.n}()`,t.ln)}const a=alias();hints();return{t:'table',n,a:a||n.n,al:!!a,ln:t.ln}}
 function src(){let l=piv(one());for(;;){const t=at();let kind=null;
  if(K('JOIN')||K('INNER','JOIN'))kind='JOIN';else if(K('CROSS','JOIN'))kind='CROSS JOIN';
  else if(isK('CROSS')&&isK('APPLY',1)||isK('OUTER')&&isK('APPLY',1))throw na(at().u+' APPLY',t.ln);
  else for(const s of['LEFT','RIGHT','FULL'])if(isK(s)&&(isK('JOIN',1)||isK('OUTER',1))){p++;K('OUTER');needK('JOIN');kind=s+' JOIN';break}
  if(!kind)return l;const r=piv(one());let on=null;if(kind!=='CROSS JOIN'){needK('ON');on=expr()}l={t:'join',kind,l,r,on,ln:t.ln}}}
 function piv(s){if(isK('UNPIVOT'))throw na('UNPIVOT',at().ln);if(!isK('PIVOT'))return s;const t=at();p++;needO('(');const f=prim();if(f.t!=='fn')throw near(t);needK('FOR');const c=ident();needK('IN');needO('(');const v=list(ident);needO(')');needO(')');const a=alias();if(!a)throw near(at()||T[T.length-1]);return{t:'pivot',s,f,c,v,a,ln:t.ln}}
 /* other statements */
 function check(){needO('(');const a=p;const e=expr();needO(')');return e}
 function refs(){const r={n:name()};if(O('(')){r.cols=list(ident);needO(')')}while(isK('ON')&&(isK('DELETE',1)||isK('UPDATE',1))){p++;const w=at().u;p++;let a;if(K('CASCADE'))a='CASCADE';else if(K('SET')){a='SET '+(K('NULL')?'NULL':(needK('DEFAULT'),'DEFAULT'))}else{needK('NO','ACTION');a='NO ACTION'}r[w]=a}return r}
 const clus=()=>K('CLUSTERED')||K('NONCLUSTERED');
 function colcon(c){for(;;){if(K('CONSTRAINT')){ident();continue}
  if(K('NOT','NULL'))c.nn=1;else if(K('NULL'))c.nl=1;
  else if(K('IDENTITY')){c.ident=1;if(O('(')){const x=at();p++;needO(',');p++;needO(')');c.seed=+x.v}}
  else if(K('PRIMARY')){needK('KEY');clus();c.pk=1}else if(K('UNIQUE')){clus();c.uq=1}else if(K('DEFAULT'))c.def=add();
  else if(K('CHECK'))(c.chk=c.chk||[]).push(check());else if(isK('FOREIGN')){p++;needK('KEY','REFERENCES');c.ref=refs()}else if(K('REFERENCES'))c.ref=refs();else return c}}
 function coldef(){const t=at();const n=ident();if(isK('AS'))throw na('A computed column',t.ln);return colcon({n,ty:type(),ln:t.ln})}
 function stmt(){const t=at();if(!t)return null;if(isO('(')){let q=p;while(T[q]&&T[q].k==='op'&&T[q].v==='(')q++;if(T[q]&&T[q].u==='SELECT')return{t:'select',q:query(),w:[],ln:t.ln}}const u=t.k==='id'&&!t.q?t.u:'';
  if(u==='GO')throw new TE(102,t.ln,"Incorrect syntax near 'GO'. GO must be on a line of its own.");if(!u||!START.has(u))throw near(t);if(UNSUP[u])throw na(UNSUP[u],t.ln);
  if(u==='SELECT')return{t:'select',q:query(),w:[],ln:t.ln};
  if(u==='WITH'){const w=withs();const k=at();if(!k)throw near();if(k.u==='SELECT')return{t:'select',q:query(),w,ln:t.ln};if(['INSERT','UPDATE','DELETE'].includes(k.u)){const s=stmt();s.w=w;return s}throw near(k)}
  if(u==='INSERT'){p++;K('INTO');const s={t:'insert',n:name(),w:[],ln:t.ln};if(isO('(')&&!isK('SELECT',1)){p++;s.cols=list(ident);needO(')')}
   if(isK('OUTPUT'))throw na('The OUTPUT clause',at().ln);
   if(K('VALUES'))s.rows=list(()=>{needO('(');const r=list(()=>isK('DEFAULT')?(p++,{t:'default'}):expr());needO(')');return r});else if(K('DEFAULT')){needK('VALUES');s.rows=[[]];s.cols=[]}else if(isK('SELECT'))s.q=query();else throw near(at());return s}
  if(u==='UPDATE'){p++;if(isK('TOP'))throw na('UPDATE TOP',t.ln);const s={t:'update',n:name(),w:[],ln:t.ln};needK('SET');s.set=list(()=>{const c=name(),o=at();if(!o||o.k!=='op'||!['=','+=','-=','*=','/=','%='].includes(o.v))throw near(o);p++;let e=expr();if(o.v!=='=')e={t:'bin',op:o.v[0],a:{t:'col',n:c.n,tk:o},b:{t:'par',e,tk:o},tk:o};return{c,e}});
   if(isK('OUTPUT'))throw na('The OUTPUT clause',at().ln);if(K('FROM')){s.from=[];do s.from.push(src());while(O(','))}if(K('WHERE'))s.where=expr();return s}
  if(u==='DELETE'){p++;if(isK('TOP'))throw na('DELETE TOP',t.ln);const f=K('FROM');const s={t:'delete',n:name(),w:[],ln:t.ln};if(isK('OUTPUT'))throw na('The OUTPUT clause',at().ln);if(K('FROM')){s.from=[];do s.from.push(src());while(O(','))}if(K('WHERE'))s.where=expr();return s}
  if(u==='TRUNCATE'){p++;needK('TABLE');return{t:'truncate',n:name(),ln:t.ln}}
  if(u==='BEGIN'){p++;if(K('TRAN')||K('TRANSACTION')){if(isIdent()&&!START.has(at().u))ident();return{t:'begin',ln:t.ln}}if(isK('TRY')||isK('CATCH'))throw na('TRY … CATCH',t.ln);throw near(at()||t)}
  if(u==='COMMIT'||u==='ROLLBACK'){p++;if(K('TRAN')||K('TRANSACTION')||isK('WORK')&&(p++,1)){if(isIdent()&&!START.has(at().u))ident()}return{t:u.toLowerCase(),ln:t.ln}}
  if(u==='PRINT'){p++;return{t:'print',e:expr(),ln:t.ln}}
  if(u==='USE'){p++;ident();return{t:'noop',ln:t.ln}}
  if(u==='DECLARE'){p++;return{t:'declare',v:list(()=>{const v=at();if(!v||v.k!=='var')throw near(v);p++;K('AS');if(isK('TABLE'))throw na('A table variable',v.ln);return{n:v.v,ty:type(),e:O('=')?expr():null}}),ln:t.ln}}
  if(u==='SET'){p++;const v=at();if(v&&v.k==='var'){p++;needO('=');return{t:'setv',n:v.v,e:expr(),ln:t.ln}}if(isIdent()||isK('IDENTITY_INSERT')||isK('STATISTICS')){while(at()&&!isK('ON')&&!isK('OFF')&&!isO(';'))p++;p++;return{t:'noop',ln:t.ln}}throw near(v||t)}
  if(u==='CREATE'){p++;let orA=false;if(K('OR','ALTER'))orA=true;
   if(K('TABLE')){const s={t:'ctable',n:name(),cols:[],cons:[],ln:t.ln};needO('(');do{if(isO(')')&&s.cols.length)break;
     let nm=null;if(K('CONSTRAINT'))nm=ident();
     if(isK('PRIMARY')||isK('UNIQUE')){const pk=isK('PRIMARY');p++;if(pk)needK('KEY');clus();needO('(');const c=list(()=>{const x=ident();K('ASC')||K('DESC');return x});needO(')');s.cons.push({k:pk?'pk':'uq',c})}
     else if(isK('CHECK')){p++;s.cons.push({k:'chk',e:check()})}else if(isK('FOREIGN')){p++;needK('KEY');needO('(');const c=list(ident);needO(')');needK('REFERENCES');s.cons.push({k:'fk',c,r:refs()})}
     else s.cols.push(coldef())}while(O(','));needO(')');return s}
   if(isK('UNIQUE')||isK('INDEX')||isK('CLUSTERED')||isK('NONCLUSTERED')){const uq=!!K('UNIQUE');clus();needK('INDEX');const n=ident();needK('ON');const tb=name();needO('(');const c=list(()=>{const x=ident();return[x,K('DESC')?' DESC':(K('ASC'),'')]});needO(')');if(isK('INCLUDE')){p++;needO('(');list(ident);needO(')')}const wh=K('WHERE')?expr():null;return{t:'cindex',n,tb,c,uq,wh,ln:t.ln}}
   if(K('VIEW')){const n=name();let cols=null;if(O('(')){cols=list(ident);needO(')')}needK('AS');const w=withs();return{t:'cview',n,cols,w,q:query(),orA,ln:t.ln}}
   const x=at();if(x&&['PROCEDURE','PROC','FUNCTION','TRIGGER','DATABASE','SCHEMA','TYPE','SEQUENCE','USER','LOGIN'].includes(x.u))throw na('CREATE '+x.u,t.ln);throw near(x)}
  if(u==='ALTER'){p++;if(!K('TABLE')){const x=at();if(x&&['PROCEDURE','PROC','FUNCTION','TRIGGER','VIEW','DATABASE'].includes(x.u))throw na('ALTER '+x.u,t.ln);throw near(x)}const n=name();
   if(K('ADD')){if(isK('CONSTRAINT')||isK('PRIMARY')||isK('FOREIGN')||isK('CHECK')||isK('UNIQUE')||isK('DEFAULT'))throw na('Adding a constraint to an existing table',t.ln);return{t:'addcol',n,cols:list(coldef),ln:t.ln}}
   if(K('DROP')){if(isK('CONSTRAINT'))throw na('ALTER TABLE … DROP CONSTRAINT',t.ln);needK('COLUMN');if(K('IF'))needK('EXISTS');return{t:'dropcol',n,cols:list(ident),ln:t.ln}}
   if(isK('ALTER'))throw na('ALTER TABLE … ALTER COLUMN',t.ln);throw near(at())}
  if(u==='DROP'){p++;const k=at();if(!k)throw near();if(!['TABLE','VIEW','INDEX'].includes(k.u)){if(['PROCEDURE','PROC','FUNCTION','TRIGGER','DATABASE'].includes(k.u))throw na('DROP '+k.u,t.ln);throw near(k)}p++;const ife=!!(K('IF')&&needK('EXISTS'));const ns=list(name);if(k.u==='INDEX'&&K('ON'))name();return{t:'drop',k:k.u,ns,ife,ln:t.ln}}
  throw near(t)}
 const out=[];let sep=true,batch=0;
 while(p<T.length){if(isO(';')){if(at().go)batch++;p++;sep=true;continue}if(!sep&&isK('WITH'))throw new TE(319,at().ln,"Incorrect syntax near the keyword 'with'. If this statement is a common table expression, an xmlnamespaces clause or a change tracking context clause, the previous statement must be terminated with a semicolon.");const x=stmt();x.batch=batch;out.push(x);sep=false;
  const t=at();if(t&&!(t.k==='op'&&t.v===';')&&!(t.k==='id'&&!t.q&&START.has(t.u))&&!isO('('))throw near(t)}
 return out}

/* ---------- types ---------- */
const I={k:'int'},S={k:'str'},D={k:'date'},DT={k:'dt'},F={k:'float'},U={k:'unk'},N={k:'null'},B={k:'bool'};
const dec=(p,s)=>{if(p>38){const i=p-s;s=Math.max(Math.min(s,38-i),Math.min(s,6));p=38}return{k:'dec',p,s}};
const NUM=new Set(['int','bit','dec','float']),RANK={dt:7,date:6,float:5,dec:4,int:3,bit:2,str:1,null:0};
const isN=t=>NUM.has(t.k);
const TNAME={int:'int',bit:'bit',dec:'numeric',float:'float',str:'varchar',date:'date',dt:'datetime',unk:'varchar',null:'NULL'};
function toType(t,err){const n=t.n;if(/^(INT|INTEGER|BIGINT|SMALLINT|TINYINT)$/.test(n))return I;if(n==='BIT')return{k:'bit'};if(/^(DECIMAL|NUMERIC|DEC)$/.test(n))return dec(t.a??18,t.b??0);if(/^(MONEY|SMALLMONEY)$/.test(n))return dec(19,4);if(/^(FLOAT|REAL|DOUBLE)$/.test(n))return F;
 if(/^N?(VAR)?CHAR$/.test(n)||n==='CHARACTER')return{k:'str',n:t.a==='MAX'?null:t.a,c:!/VAR/.test(n)};if(/^(N?TEXT|UNIQUEIDENTIFIER|XML|SYSNAME)$/.test(n))return S;if(n==='DATE')return D;if(/^(DATETIME2?|SMALLDATETIME|DATETIMEOFFSET)$/.test(n))return DT;if(n==='TIME')return S;throw err(t)}
/* column types are kept in the table definition, spelled so the engine stores them the right way */
function declOf(t){const y=toType(t,badType),n=t.n==='INTEGER'?'INT':t.n;if(y.k==='dec')return n==='MONEY'||n==='SMALLMONEY'?'REAL_'+n:`REAL_DECIMAL(${y.p},${y.s})`;if(y.k==='int'||y.k==='float')return n;if(y.k==='bit')return'BIT_INT';if(y.k==='date')return'DATE_TEXT';if(y.k==='dt')return n+'_TEXT';if(/CHAR/.test(n))return t.a?`${n}(${t.a==='MAX'?-1:t.a})`:n+'(1)';return n+'_TEXT'}
const badType=t=>new TE(2715,t.ln,`Column, parameter, or variable #1: Cannot find data type ${t.raw}.`);
const badCast=t=>new TE(243,t.ln,`Type ${t.raw} is not a defined system type.`);
function fromDecl(d){d=(d||'').toUpperCase();const m=/^([A-Z_0-9]+)(?:\((-?\d+)(?:,\s*(\d+))?\))?/.exec(d);if(!m)return U;let n=m[1];if(n==='REAL_DECIMAL')return dec(+m[2],+m[3]||0);if(/^REAL_/.test(n))return dec(19,4);if(n==='BIT_INT')return{k:'bit'};n=n.replace(/_TEXT$/,'');if(n==='INTEGER')return I;try{const t=toType({n,a:m[2]?(+m[2]<0?'MAX':+m[2]):undefined},()=>0);return t||U}catch(e){return U}}
const showDecl=d=>{d=d||'';const m=/^REAL_DECIMAL(\(.*\))$/.exec(d);return m?'DECIMAL'+m[1]:d.replace(/^REAL_/,'').replace('BIT_INT','BIT').replace(/_TEXT$/,'').replace('(-1)','(MAX)')};

/* ---------- dates ---------- */
const pad=(n,w=2)=>String(n).padStart(w,'0');
const MON=['January','February','March','April','May','June','July','August','September','October','November','December'],DAY=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
function mk(y,mo,d,h=0,mi=0,s=0,ms=0){const t=new Date(Date.UTC(2000,0,1));t.setUTCFullYear(y,mo-1,d);t.setUTCHours(h,mi,s,ms);return t.getUTCFullYear()===y&&t.getUTCMonth()===mo-1&&t.getUTCDate()===d&&h<24&&mi<60&&s<60?t:null}
function pd(s){if(s===null||s===undefined)return null;s=String(s).trim();let m,tm=/^(.*?)(?:[ T](\d{1,2}):(\d{2})(?::(\d{2})(?:\.(\d{1,7}))?)?\s*(AM|PM)?)?$/i.exec(s);const d=tm[1];let y,mo,da;
 if(m=/^(\d{4})[-\/.](\d{1,2})[-\/.](\d{1,2})$/.exec(d))[y,mo,da]=[+m[1],+m[2],+m[3]];else if(m=/^(\d{4})(\d{2})(\d{2})$/.exec(d))[y,mo,da]=[+m[1],+m[2],+m[3]];else if(m=/^(\d{1,2})[-\/.](\d{1,2})[-\/.](\d{4})$/.exec(d))[mo,da,y]=[+m[1],+m[2],+m[3]];
 else if(m=/^(\d{1,2}) ([A-Za-z]{3,9}),? (\d{4})$/.exec(d)||/^([A-Za-z]{3,9}) (\d{1,2}),? (\d{4})$/.exec(d)){const w=/^\d/.test(m[1])?[m[2],m[1]]:[m[1],m[2]];mo=MON.findIndex(x=>x.slice(0,3).toLowerCase()===w[0].slice(0,3).toLowerCase())+1;da=+w[1];y=+m[3];if(!mo)return null}else return null;
 let h=+(tm[2]||0);if(tm[6]){if(/pm/i.test(tm[6])&&h<12)h+=12;if(/am/i.test(tm[6])&&h===12)h=0}
 return mk(y,mo,da,h,+(tm[3]||0),+(tm[4]||0),tm[5]?Math.round(+('0.'+tm[5])*1000):0)}
const iso=d=>`${pad(d.getUTCFullYear(),4)}-${pad(d.getUTCMonth()+1)}-${pad(d.getUTCDate())}`,isoT=d=>`${iso(d)} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())}.${pad(d.getUTCMilliseconds(),3)}`;
const PARTS={YEAR:'yy',YY:'yy',YYYY:'yy',QUARTER:'qq',QQ:'qq',Q:'qq',MONTH:'mm',MM:'mm',M:'mm',DAYOFYEAR:'dy',DY:'dy',Y:'dy',DAY:'dd',DD:'dd',D:'dd',WEEK:'wk',WK:'wk',WW:'wk',WEEKDAY:'dw',DW:'dw',W:'dw',ISO_WEEK:'iw',ISOWK:'iw',ISOWW:'iw',HOUR:'hh',HH:'hh',MINUTE:'mi',MI:'mi',N:'mi',SECOND:'ss',SS:'ss',S:'ss',MILLISECOND:'ms',MS:'ms'};
const dn=d=>Math.floor(d.getTime()/864e5);
function part(p,d){switch(p){case'yy':return d.getUTCFullYear();case'qq':return Math.floor(d.getUTCMonth()/3)+1;case'mm':return d.getUTCMonth()+1;case'dd':return d.getUTCDate();case'dy':return dn(d)-dn(mk(d.getUTCFullYear(),1,1))+1;case'dw':return d.getUTCDay()+1;case'wk':{const j=mk(d.getUTCFullYear(),1,1);return Math.floor((dn(d)-dn(j)+j.getUTCDay())/7)+1}
 case'iw':{const t=new Date(d);t.setUTCDate(t.getUTCDate()+4-(t.getUTCDay()||7));return Math.ceil(((t-mk(t.getUTCFullYear(),1,1))/864e5+1)/7)}case'hh':return d.getUTCHours();case'mi':return d.getUTCMinutes();case'ss':return d.getUTCSeconds();case'ms':return d.getUTCMilliseconds()}return null}
function dateDiff(p,a,b){const f=x=>Math.floor(x);switch(p){case'yy':return b.getUTCFullYear()-a.getUTCFullYear();case'qq':return part('yy',b)*4+part('qq',b)-part('yy',a)*4-part('qq',a);case'mm':return part('yy',b)*12+part('mm',b)-part('yy',a)*12-part('mm',a);case'dd':case'dy':case'dw':return dn(b)-dn(a);case'wk':return f((dn(b)+4)/7)-f((dn(a)+4)/7);case'hh':return f(b/36e5)-f(a/36e5);case'mi':return f(b/6e4)-f(a/6e4);case'ss':return f(b/1e3)-f(a/1e3);default:return b-a}}
function dateAdd(p,n,d){n=Math.trunc(n);const t=new Date(d);if(p==='yy'||p==='qq'||p==='mm'){const k=part('yy',d)*12+d.getUTCMonth()+n*(p==='yy'?12:p==='qq'?3:1),y=Math.floor(k/12),m=k-y*12;const L=new Date(Date.UTC(y,m+1,0)).getUTCDate();t.setUTCDate(1);t.setUTCFullYear(y,m,Math.min(d.getUTCDate(),L));return t}
 return new Date(d.getTime()+n*({dd:864e5,dy:864e5,dw:864e5,wk:6048e5,hh:36e5,mi:6e4,ss:1e3,ms:1})[p])}
function dFmt(d,f){const h=d.getUTCHours(),h12=h%12||12;if(f==='d')f='M/d/yyyy';if(f==='D')f='dddd, MMMM d, yyyy';return f.replace(/yyyy|yyy|yy|MMMM|MMM|MM|M|dddd|ddd|dd|d|HH|H|hh|h|mm|m|ss|s|fff|tt|'[^']*'|\\./g,t=>({yyyy:pad(d.getUTCFullYear(),4),yyy:d.getUTCFullYear(),yy:pad(d.getUTCFullYear()%100),MMMM:MON[d.getUTCMonth()],MMM:MON[d.getUTCMonth()].slice(0,3),MM:pad(d.getUTCMonth()+1),M:d.getUTCMonth()+1,dddd:DAY[d.getUTCDay()],ddd:DAY[d.getUTCDay()].slice(0,3),dd:pad(d.getUTCDate()),d:d.getUTCDate(),HH:pad(h),H:h,hh:pad(h12),h:h12,mm:pad(d.getUTCMinutes()),m:d.getUTCMinutes(),ss:pad(d.getUTCSeconds()),s:d.getUTCSeconds(),fff:pad(d.getUTCMilliseconds(),3),tt:h<12?'AM':'PM'})[t]??t.replace(/^'|'$|^\\/g,''))}
const grp3=s=>s.replace(/\B(?=(\d{3})+(?!\d))/g,',');
function rnd(x,n){if(!isFinite(x))return x;const s=x<0?-1:1,a=Number(Math.abs(x).toPrecision(15));if(n>=0){const [m,e='0']=String(a).split('e');return s*Number(Math.round(Number(m+'e'+(+e+n)))+'e'+(-n))}const k=10**-n;return s*Math.round(a/k)*k}
const fix=(x,n)=>{const r=rnd(x,n);return r.toFixed(n)};
function nFmt(x,f){const m=/^([NnFfPpCcDd])(\d*)$/.exec(f);if(m){const k=m[1].toUpperCase(),n=m[2]===''?2:+m[2],neg=x<0?'-':'',a=Math.abs(x);const g=(v,n)=>{const[i,d]=fix(v,n).split('.');return grp3(i)+(d?'.'+d:'')};
  if(k==='N')return neg+g(a,n);if(k==='F')return neg+fix(a,n);if(k==='P')return neg+g(a*100,n)+'%';if(k==='C')return x<0?`-$${g(a,n)}`:'$'+g(a,n);return neg+String(Math.round(a)).padStart(m[2]===''?0:n,'0')}
 const pct=/%/.test(f);const v=pct?x*100:x;return f.replace(/[#0,]+(\.[#0]+)?/,z=>{const[i,d='']=z.split('.');const mn=(d.match(/0/g)||[]).length;let[a,b='']=fix(Math.abs(v),d.length).split('.');while(b.length>mn&&b.endsWith('0'))b=b.slice(0,-1);a=a.padStart((i.match(/0/g)||[]).length,'0');if(!/0/.test(i)&&a==='0')a='';return(v<0?'-':'')+(/,/.test(i)?grp3(a):a)+(b?'.'+b:'')})}

/* ---------- functions the engine calls ---------- */
const X=(n,m)=>`@@${n}@@${m}`;
const cvErr=(v,t)=>t==='dec'?X(8114,'Error converting data type varchar to numeric.'):X(245,`Conversion failed when converting the varchar value '${v}' to data type int.`);
const DERR=X(241,'Conversion failed when converting date and/or time from character string.');
const pn=(s,t)=>{const z=String(s).trim();if(z==='')return 0;if(!(t==='dec'?/^[+-]?(\d+\.?\d*|\.\d+)$/:/^[+-]?\d+$/).test(z))throw cvErr(s,t);return Number(z)};
const need=s=>{const d=pd(s);if(!d)throw DERR;return d};
const FN={
 __div0:()=>{throw X(8134,'Divide by zero error encountered.')},
 __multi:()=>{throw X(512,'Subquery returned more than 1 value. This is not permitted when the subquery follows =, !=, <, <= , >, >= or when the subquery is used as an expression.')},
 __num:(s,t)=>s===null?null:typeof s==='number'?s:pn(s,t),
 __tnum:(s,t)=>{if(s===null)return null;try{return typeof s==='number'?s:pn(s,t)}catch(e){return null}},
 __round:(x,n)=>x===null||n===null?null:rnd(+x,n),
 __trunc:(x,n)=>{if(x===null||n===null)return null;const k=10**n;return Math.trunc(Number((x*k).toPrecision(15)))/k},
 __dec:(x,p,s,tr)=>{if(x===null)return null;const r=rnd(+x,s);if(Math.abs(r)>=10**(p-s)){if(tr)return null;throw X(8115,'Arithmetic overflow error converting numeric to data type numeric.')}return r},
 __decs:(x,s)=>x===null?null:fix(+x,s),
 __todate:(s,k)=>{if(s===null)return null;const d=need(s);return k==='date'?iso(d):isoT(d)},
 __tdate:(s,k)=>{const d=pd(s);return d?k==='date'?iso(d):isoT(d):null},
 __ddiff:(p,a,b)=>a===null||b===null?null:dateDiff(p,need(a),need(b)),
 __dadd:(p,n,d,k)=>{if(n===null||d===null)return null;const r=dateAdd(p,n,need(d));return k==='date'?iso(r):isoT(r)},
 __dpart:(p,d)=>d===null?null:part(p,need(d)),
 __dname:(p,d)=>{if(d===null)return null;d=need(d);return p==='mm'?MON[d.getUTCMonth()]:p==='dw'?DAY[d.getUTCDay()]:String(part(p,d))},
 __dtrunc:(p,d,k)=>{if(d===null)return null;d=need(d);const y=d.getUTCFullYear(),m=d.getUTCMonth()+1;const r=p==='yy'?mk(y,1,1):p==='qq'?mk(y,Math.floor((m-1)/3)*3+1,1):p==='mm'?mk(y,m,1):p==='wk'?new Date((dn(d)-d.getUTCDay())*864e5):p==='iw'?new Date((dn(d)-(d.getUTCDay()+6)%7)*864e5):new Date(Math.floor(d/({dd:864e5,dy:864e5,hh:36e5,mi:6e4,ss:1e3})[p])*({dd:864e5,dy:864e5,hh:36e5,mi:6e4,ss:1e3})[p]);return k==='date'?iso(r):isoT(r)},
 __eom:(d,n)=>{if(d===null)return null;const t=dateAdd('mm',n||0,need(d));return iso(new Date(Date.UTC(t.getUTCFullYear(),t.getUTCMonth()+1,0)))},
 __dfp:(y,m,d)=>{if(y===null||m===null||d===null)return null;const r=mk(y,m,d);if(!r)throw X(289,'Cannot construct data type date, some of the arguments have values which are not valid.');return iso(r)},
 __now:k=>{const t=new Date(),d=new Date(t.getTime()-(k==='utc'?0:t.getTimezoneOffset()*6e4));return isoT(d)},
 __isdate:s=>s!==null&&pd(s)?1:0,__isnum:s=>s!==null&&(typeof s==='number'||/^\s*[+-]?(\d+\.?\d*|\.\d+)\s*$/.test(s))?1:0,
 __dfmt:(d,f)=>d===null||f===null?null:dFmt(need(d),f),__nfmt:(x,f)=>x===null||f===null?null:nFmt(+x,f),
 __dconv:(d,st,n)=>{if(d===null)return null;d=need(d);const f=({1:'MM/dd/yy',23:'yyyy-MM-dd',101:'MM/dd/yyyy',102:'yyyy.MM.dd',103:'dd/MM/yyyy',104:'dd.MM.yyyy',105:'dd-MM-yyyy',106:'dd MMM yyyy',107:'MMM dd, yyyy',108:'HH:mm:ss',110:'MM-dd-yyyy',111:'yyyy/MM/dd',112:'yyyyMMdd',113:'dd MMM yyyy HH:mm:ss:fff',120:'yyyy-MM-dd HH:mm:ss',121:'yyyy-MM-dd HH:mm:ss.fff',126:'yyyy-MM-ddTHH:mm:ss',0:'MMM d yyyy hh:mmtt',100:'MMM d yyyy hh:mmtt'})[st];if(!f)throw X(281,`${st} is not a valid style number when converting from date to a character string.`);const r=st===126?iso(d)+'T'+isoT(d).slice(11,19):dFmt(d,f);return n>0?r.slice(0,n):r},
 __like:(s,p,e)=>{if(s===null||p===null)return null;let r='';for(let i=0;i<p.length;i++){const c=p[i];if(e&&c===e&&i+1<p.length){r+=p[++i].replace(/[.*+?^${}()|[\]\\]/g,'\\$&');continue}if(c==='%')r+='[\\s\\S]*';else if(c==='_')r+='[\\s\\S]';else if(c==='['){const j=p.indexOf(']',i+1);if(j<0){r+='\\[';continue}let b=p.slice(i+1,j).replace(/\\/g,'\\\\');r+='['+b+']';i=j}else r+=c.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')}return new RegExp('^'+r+'$','i').test(String(s))?1:0},
 __chidx:(a,s,n)=>{if(a===null||s===null)return null;return String(s).toLowerCase().indexOf(String(a).toLowerCase(),Math.max((n||1)-1,0))+1},
 __pat:(p,s)=>{if(p===null||s===null)return null;s=String(s);const a=p.startsWith('%'),z=p.endsWith('%'),c=p.slice(a?1:0,z?-1:undefined);for(let i=0;i<=(a?s.length-1:0);i++)if(FN.__like(s.slice(i),c+(z?'%':''),null))return i+1;return 0},
 __repl:(s,a,b)=>s===null||a===null||b===null?null:a===''?s:String(s).replace(new RegExp(String(a).replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),'gi'),()=>b),
 __right:(s,n)=>s===null||n===null?null:n<=0?'':String(s).slice(-n),__sub:(s,a,n)=>{if(s===null||a===null||n===null)return null;const e=a-1+n;return String(s).slice(Math.max(a-1,0),Math.max(e,0))},
 __rep:(s,n)=>s===null||n===null||n<0?null:String(s).repeat(n),__stuff:(s,a,n,r)=>s===null||a===null||n===null||a<1||a>String(s).length?null:String(s).slice(0,a-1)+(r??'')+String(s).slice(a-1+n),
 __rev:s=>s===null?null:[...String(s)].reverse().join(''),
 __m:(f,x,y)=>{if(x===null||(f==='pow'&&y===null))return null;const r=({ceil:Math.ceil,floor:Math.floor,sqrt:Math.sqrt,pow:Math.pow,sign:Math.sign,sq:v=>v*v,exp:Math.exp,log:Math.log,log10:Math.log10})[f](x,y);if(Number.isNaN(r)||!isFinite(r))throw X(3623,'An invalid floating point operation occurred.');return r},
 __len:(s,n,t,c)=>{if(s!==null&&String(s).length>n)throw X(2628,`String or binary data would be truncated in table '${DB}.dbo.${t}', column '${c}'. Truncated value: '${String(s).slice(0,n)}'.`);return s},
 __pct:(q,j,disc)=>{const a=JSON.parse(j).filter(v=>v!==null).sort((x,y)=>x<y?-1:x>y?1:0);if(!a.length)return null;if(disc)return a[Math.max(Math.ceil(q*a.length)-1,0)];const k=q*(a.length-1),i=Math.floor(k);return+(a[i]+(k-i)*((a[i+1]??a[i])-a[i])).toPrecision(15)},
 __sd:(j,m)=>{const a=JSON.parse(j).filter(v=>v!==null),n=a.length;const p=m.endsWith('p');if(!n||(!p&&n<2))return null;const u=a.reduce((x,y)=>x+y,0)/n,v=a.reduce((x,y)=>x+(y-u)**2,0)/(p?n:n-1);return m[0]==='s'?Math.sqrt(v):v}
};
const REG=new WeakMap();
function arm(db,sql){let have=REG.get(db);if(!have)REG.set(db,have=new Set());for(const n of new Set(sql.match(/__[a-z0-9]+(?=\()/g)||[]))if(FN[n]&&!have.has(n)){db.create_function(n,FN[n]);have.add(n)}}
const raw=(db,sql)=>{arm(db,sql);return db.exec(sql)};

/* ---------- catalog ---------- */
function catalog(db){const c=new Map();const r=raw(db,"SELECT m.name, m.type, p.name, p.type, p.\"notnull\", p.dflt_value, p.pk, m.sql FROM sqlite_master m JOIN pragma_table_info(m.name) p WHERE m.type IN ('table','view') AND m.name NOT LIKE 'sqlite_%' ORDER BY m.rowid, p.cid")[0];
 for(const [t,k,n,ty,nn,df,pk,sql] of r?r.values:[]){const l=t.toLowerCase();if(!c.has(l))c.set(l,{n:t,view:k==='view',cols:[]});c.get(l).cols.push({n,ty:fromDecl(ty),decl:showDecl(ty),nn:!!nn||!!pk,df,pk,id:!!pk&&/AUTOINCREMENT/.test(sql)})}return c}

/* ---------- T-SQL -> engine SQL ---------- */
const Q=n=>'`'+n.replace(/`/g,'``')+'`',L=s=>"'"+String(s).replace(/'/g,"''")+"'";
const AGG=new Set(['COUNT','COUNT_BIG','SUM','AVG','MIN','MAX','STRING_AGG','STDEV','STDEVP','VAR','VARP','APPROX_COUNT_DISTINCT']);
const WIN=new Set(['ROW_NUMBER','RANK','DENSE_RANK','NTILE','LAG','LEAD','FIRST_VALUE','LAST_VALUE','PERCENT_RANK','CUME_DIST','PERCENTILE_CONT','PERCENTILE_DISC']);
function kids(n){switch(n.t){case'or':case'and':case'cmp':case'bin':return[n.a,n.b];case'not':case'isnull':case'par':case'un':case'cast':return[n.e];case'in':return[n.e,...(n.l||[])];case'like':return[n.e,n.p];case'between':return[n.e,n.x,n.y];case'case':return[n.base,...n.wh.flat(),n.els].filter(Boolean);case'fn':return[...n.args,...(n.over?[...(n.over.part||[]),...(n.over.ord||[]).map(o=>o.e)]:[])]}return[]}
const hasAgg=n=>!n?false:n.t==='fn'&&AGG.has(n.n)&&!n.over?true:kids(n).some(hasAgg);
const hasWin=n=>!n?false:n.t==='fn'&&n.over?true:kids(n).some(hasWin);
const bad=t=>t.k==='id'&&!t.q&&RES.has(t.u)?new TE(156,t.ln,`Incorrect syntax near the keyword '${t.v}'.`):new TE(102,t.ln,`Incorrect syntax near '${t.v==='<>'?'<':t.v[0]&&t.k==='op'?t.v[0]:t.v}'.`);

function binder(cat,vars){
 const ctes=new Map();
 function resolve(n,sc){const N0=n.n.toLowerCase(),q=n.q&&n.q.toLowerCase();if(!sc)throw new TE(128,n.tk.ln,`The name "${n.n}" is not permitted in this context. Valid expressions are constants, constant expressions, and (in some contexts) variables. Column names are not permitted.`);
  for(let s=sc,d=0;s;s=s.up,d++){const hit=[];for(const r of s.src)if(!q||r.a.toLowerCase()===q)for(const c of r.cols)if(c.n&&c.n.toLowerCase()===N0)hit.push([r,c]);
   if(hit.length>1)throw new TE(209,n.tk.ln,`Ambiguous column name '${n.n}'.`);if(hit.length){if(hit[0][1].hid)break;return{r:hit[0][0],c:hit[0][1],d}}
   if(q&&s.src.some(r=>r.a.toLowerCase()===q))break}
  if(q&&!has(sc,q))throw new TE(4104,n.tk.ln,`The multi-part identifier "${n.q}.${n.n}" could not be bound.`);
  throw new TE(207,n.tk.ln,`Invalid column name '${n.n}'.`)}
 const has=(s,q)=>{for(;s;s=s.up)if(s.src.some(r=>r.a.toLowerCase()===q))return true;return false};
 const ln=n=>n.tk?n.tk.ln:1;
 /* literal-aware conversions */
 const litOf=n=>{while(n&&n.t==='par')n=n.e;return n&&n.t==='str'?n.v:null};
 function toDate(r,node,k){if(r.ty.k===k||r.ty.k==='null')return r.s;if(r.ty.k==='date'||r.ty.k==='dt')return`__todate(${r.s},'${k}')`;const v=litOf(node);if(v!==null){const d=pd(v);if(!d)throw new TE(241,ln(node),'Conversion failed when converting date and/or time from character string.');return L(k==='date'&&/^\s*[^ T]+\s*$/.test(v)?iso(d):k==='date'?iso(d):isoT(d))}
  if(isN(r.ty))throw new TE(206,ln(node),`Operand type clash: ${TNAME[r.ty.k]} is incompatible with ${k==='date'?'date':'datetime2'}`);return`__todate(${r.s},'${k}')`}
 function toNum(r,node,k){if(isN(r.ty)||r.ty.k==='null')return r.s;const v=litOf(node);if(v!==null){const z=v.trim();if(!(k==='int'||k==='bit'?/^[+-]?\d+$/:/^[+-]?(\d+\.?\d*|\.\d+)$/).test(z||'0'))throw k==='int'||k==='bit'?new TE(245,ln(node),`Conversion failed when converting the varchar value '${v}' to data type int.`):new TE(8114,ln(node),'Error converting data type varchar to numeric.');return z||'0'}
  if(r.ty.k==='date'||r.ty.k==='dt')throw new TE(206,ln(node),`Operand type clash: ${r.ty.k==='dt'?'datetime2':'date'} is incompatible with ${TNAME[k]}`);if(r.ty.k==='unk')return r.s;return k==='int'||k==='bit'?`CAST(__num(${r.s},'int') AS INTEGER)`:`__num(${r.s},'dec')`}
 function toStr(r){const k=r.ty.k;if(k==='str'||k==='null')return r.s;if(k==='dec')return`__decs(${r.s},${r.ty.s})`;if(k==='date')return r.s;if(k==='dt')return`substr(${r.s},1,19)`;return`CAST(${r.s} AS TEXT)`}
 const toDec=(r,node)=>{if(r.ty.k!=='int'&&r.ty.k!=='bit')return r.s;return/^-?\d+$/.test(r.s)?r.s+'.0':`CAST(${r.s} AS REAL)`};
 function coerce(r,node,ty){if(ty.k==='date'||ty.k==='dt')return toDate(r,node,ty.k);if(ty.k==='dec'||ty.k==='float')return isN(r.ty)?toDec(r,node):(z=>/^[+-]?\d+$/.test(z)?z+'.0':z)(toNum(r,node,ty.k));if(ty.k==='int'||ty.k==='bit')return toNum(r,node,'int');if(ty.k==='str')return toStr(r);return r.s}
 function unify(rs){let best=N;for(const r of rs){if(r.ty.k==='unk')return U;if(RANK[r.ty.k]>RANK[best.k])best=r.ty;else if(r.ty.k==='dec'&&best.k==='dec')best=dec(Math.max(best.p-best.s,r.ty.p-r.ty.s)+Math.max(best.s,r.ty.s),Math.max(best.s,r.ty.s));else if(r.ty.k==='str'&&best.k==='str')best={k:'str',n:best.n&&r.ty.n?Math.max(best.n,r.ty.n):undefined}}
  if(best.k==='dec'&&rs.some(r=>r.ty.k==='int'))best=dec(Math.max(best.p,10+best.s),best.s);return best}
 const asDec=t=>t.k==='dec'?t:t.k==='bit'?{p:1,s:0}:{p:10,s:0};
 function arith(op,a,b,A,Bn){if(a.k==='float'||b.k==='float')return F;if(a.k!=='dec'&&b.k!=='dec')return I;const lit=(t,n)=>{while(n&&n.t==='par')n=n.e;return n&&n.t==='num'&&t.k==='int'?{p:n.v.length,s:0}:asDec(t)};const x=lit(a,A),y=lit(b,Bn);
  if(op==='*')return dec(x.p+y.p+1,x.s+y.s);if(op==='/'){const s=Math.max(6,x.s+y.p+1);return dec(x.p-x.s+y.s+s,s)}if(op==='%')return dec(Math.min(x.p-x.s,y.p-y.s)+Math.max(x.s,y.s),Math.max(x.s,y.s));return dec(Math.max(x.s,y.s)+Math.max(x.p-x.s,y.p-y.s)+1,Math.max(x.s,y.s))}

 /* ctx: {sc scope, pl place, grp Set|null, inAgg, inWin, bare} */
 const val=(n,c)=>{const r=gen(n,c);if(r.ty.k==='bool')throw r.bt?bad(r.bt):new TE(102,ln(n),"Incorrect syntax near '='.");return r};
 const cond=(n,c)=>{const r=gen(n,c);if(r.ty.k!=='bool')throw new TE(4145,ln(n),`An expression of non-boolean type specified in a context where a condition is expected, near '${n.tk?n.tk.v:''}'.`);return r};
 function gen(n,c){
  if(c.grp&&!c.inAgg&&!['num','str','null','var','par','and','or','not'].includes(n.t)&&!(n.t==='fn'&&(AGG.has(n.n)||n.over))){let k=null;try{k=gen(n,{...c,grp:null,pl:'probe'})}catch(e){}if(k&&c.grp.has(k.s.toLowerCase()))return k}
  const G=x=>val(x,c);
  switch(n.t){
  case'num':{if(/[eE]/.test(n.v))return{s:n.v,ty:F};if(!/\./.test(n.v))return{s:n.v,ty:I};const[a,b='']=n.v.split('.');return{s:(a||'0')+'.'+(b||'0'),ty:dec(Math.max((a.replace(/^0+/,'')+b).length,1),b.length)}}
  case'str':return{s:L(n.v),ty:{k:'str',n:n.v.length}};
  case'null':return{s:'NULL',ty:N};
  case'par':{const r=gen(n.e,c);return{...r,s:`(${r.s})`}}
  case'var':{const v=vars.get(n.n.toLowerCase());if(!v&&n.n.startsWith('@@'))throw na(n.n,ln(n));if(!v)throw new TE(137,ln(n),`Must declare the scalar variable "${n.n}".`);return{s:v.v===null?'NULL':typeof v.v==='number'?(v.v<0?`(${v.v})`:v.ty.k==='dec'&&Number.isInteger(v.v)?v.v+'.0':String(v.v)):L(v.v),ty:v.ty}}
  case'col':{const h=resolve(n,c.sc);const s=c.bare?Q(h.c.n):`${Q(h.r.a)}.${Q(h.c.n)}`;
   if(c.grp&&!c.inAgg&&h.d===0){const nm=`${h.r.a}.${h.c.n}`;if(c.pl==='having')throw new TE(8121,ln(n),`Column '${nm}' is invalid in the HAVING clause because it is not contained in either an aggregate function or the GROUP BY clause.`);if(c.pl==='order')throw new TE(8127,ln(n),`Column "${nm}" is invalid in the ORDER BY clause because it is not contained in either an aggregate function or the GROUP BY clause.`);
    throw new TE(8120,ln(n),`Column '${nm}' is invalid in the select list because it is not contained in either an aggregate function or the GROUP BY clause.`)}
   return{s,ty:h.c.ty,nm:h.c.n}}
  case'star':throw new TE(102,ln(n),"Incorrect syntax near '*'.");
  case'or':case'and':{const a=cond(n.a,c),b=cond(n.b,c);return{s:`${a.s} ${n.t.toUpperCase()} ${b.s}`,ty:B,bt:a.bt||n.tk}}
  case'not':{const a=cond(n.e,c);return{s:`NOT (${a.s})`,ty:B,bt:n.tk}}
  case'cmp':{const[a,b]=pair(n.a,n.b,c);return{s:`${a} ${n.op} ${b}`,ty:B,bt:n.tk}}
  case'isnull':{const a=G(n.e);return{s:`${a.s} IS ${n.neg?'NOT ':''}NULL`,ty:B,bt:n.tk}}
  case'in':{const a=G(n.e);if(n.q){const q=genQuery(n.q,{sc:c.sc,sub:1});if(q.cols.length!==1)throw new TE(116,ln(n),'Only one expression can be specified in the select list when the subquery is not introduced with EXISTS.');return{s:`${a.s} ${n.neg?'NOT ':''}IN (${q.s})`,ty:B,bt:n.tk}}
   const it=n.l.map(x=>[G(x),x]);let ty=unify([a,...it.map(x=>x[0])]);const f=(r,x)=>ty.k==='str'||ty.k==='unk'?(isN(r.ty)?toStr(r):r.s):coerce(r,x,ty);return{s:`${f(a,n.e)} ${n.neg?'NOT ':''}IN (${it.map(x=>f(...x)).join(', ')})`,ty:B,bt:n.tk}}
  case'between':{const[a,x]=pair(n.e,n.x,c),[a2,y]=pair(n.e,n.y,c);return{s:a===a2?`${a} ${n.neg?'NOT ':''}BETWEEN ${x} AND ${y}`:`${n.neg?'NOT ':''}(${a} >= ${x} AND ${a2} <= ${y})`,ty:B,bt:n.tk}}
  case'like':{const a=toStr(G(n.e)),b=G(n.p),e=n.esc?G(n.esc).s:null,v=litOf(n.p);if(v===null||/\[/.test(v))return{s:`${n.neg?'NOT ':''}__like(${a},${toStr(b)},${e||'NULL'})`,ty:B,bt:n.tk};return{s:`${a} ${n.neg?'NOT ':''}LIKE ${b.s}${e?' ESCAPE '+e:''}`,ty:B,bt:n.tk}}
  case'exists':return{s:`EXISTS (${genQuery(n.q,{sc:c.sc,sub:1,ex:1}).s})`,ty:B,bt:n.tk};
  case'sub':{const q=genQuery(n.q,{sc:c.sc,sub:1});if(q.cols.length!==1)throw new TE(116,ln(n),'Only one expression can be specified in the select list when the subquery is not introduced with EXISTS.');
   return{s:q.one?`(${q.s})`:`(SELECT CASE WHEN COUNT(*) > 1 THEN __multi() ELSE MIN(v) END FROM (${genQuery(n.q,{sc:c.sc,sub:1,names:['v']}).s}))`,ty:q.cols[0].ty}}
  case'un':{const a=G(n.e);if(!isN(a.ty)&&a.ty.k!=='null'&&a.ty.k!=='unk')throw new TE(8117,ln(n),`Operand data type ${TNAME[a.ty.k]} is invalid for minus operator.`);return{s:n.op==='-'?`-${/^-/.test(a.s)?`(${a.s})`:a.s}`:a.s,ty:a.ty}}
  case'bin':return bin(n,c);
  case'case':return kase(n,c);
  case'cast':return cast(n,c);
  case'fn':return fn(n,c)}
  throw new TE(102,ln(n),`Incorrect syntax near '${n.tk?n.tk.v:n.t}'.`)}
 function pair(x,y,c){const a=val(x,c),b=val(y,c);const k=unify([a,b]).k;if(k==='date'||k==='dt'){return[toDate(a,x,k),toDate(b,y,k)]}
  if(NUM.has(k)&&(a.ty.k==='str'||b.ty.k==='str'))return[toNum(a,x,k),toNum(b,y,k)];return[a.s,b.s]}
 function bin(n,c){const a=val(n.a,c),b=val(n.b,c),op=n.op,ka=a.ty.k,kb=b.ty.k;
  const opn=({'+':'add','-':'subtract','*':'multiply','/':'divide','%':'modulo','&':"'&'",'|':"'|'"})[op];
  if(ka==='null'||kb==='null')return{s:`(${a.s} ${op==='+'&&(ka==='str'||kb==='str')?'||':op} ${b.s})`,ty:ka==='null'?b.ty:a.ty};
  if(ka==='unk'||kb==='unk')return{s:`(${a.s} ${op==='+'&&(ka==='str'||kb==='str')?'||':op} ${b.s})`,ty:U};
  const da=ka==='date'||ka==='dt',db=kb==='date'||kb==='dt';
  if(da||db){if(da&&db)throw new TE(8117,ln(n),`Operand data type ${TNAME[ka]} is invalid for ${opn} operator.`);const o=da?b:a,dk=da?ka:kb;
   if(o.ty.k==='str')throw new TE(402,ln(n),`The data types ${TNAME[ka]} and ${TNAME[kb]} are incompatible in the ${opn} operator.`);
   if(dk==='date')throw new TE(206,ln(n),`Operand type clash: ${da?'date':TNAME[ka]} is incompatible with ${da?TNAME[kb]:'date'}`);
   if(op!=='+'&&op!=='-')throw new TE(8117,ln(n),`Operand data type datetime is invalid for ${opn} operator.`);return{s:`__dadd('dd',${op==='-'?'-':''}${o.s},${da?a.s:b.s},'dt')`,ty:DT}}
  if(ka==='str'&&kb==='str'){if(op!=='+')throw new TE(8117,ln(n),`Operand data type varchar is invalid for ${opn} operator.`);return{s:`(${a.s} || ${b.s})`,ty:{k:'str',n:a.ty.n&&b.ty.n?a.ty.n+b.ty.n:undefined}}}
  const k=ka==='str'?kb:ka;const x=toNum(a,n.a,k==='dec'||k==='float'?k:'int'),y=toNum(b,n.b,k==='dec'||k==='float'?k:'int');const ty=arith(op,ka==='str'?b.ty:a.ty,kb==='str'?a.ty:b.ty,n.a,n.b);
  if(op==='/'||op==='%'){const z=/^\(*\s*-?[\d.]*[1-9][\d.]*\s*\)*$/.test(y);const e=op==='%'&&(ty.k==='dec')?`(${x} - ${y} * CAST(${x} / ${y} AS INTEGER))`:`${x} ${op} ${y}`;return{s:z?`(${e})`:`(CASE WHEN ${y} = 0 THEN __div0() ELSE ${e} END)`,ty}}
  return{s:`(${x} ${op} ${y})`,ty}}
 function branches(ns,c){const rs=ns.map(x=>val(x,c)),ty=unify(rs);return{ty,s:rs.map((r,i)=>ty.k==='unk'||r.ty.k==='null'?r.s:coerce(r,ns[i],ty))}}
 function kase(n,c){const res=[...n.wh.map(w=>w[1]),...(n.els?[n.els]:[])];if(res.every(x=>x.t==='null'))throw new TE(8133,ln(n),'At least one of the result expressions in a CASE specification must be an expression other than the NULL constant.');const b=branches(res,c);
  const wh=n.wh.map(([w],i)=>{const t=n.base?`${pair(n.base,w,c).join(' = ')}`:cond(w,c).s;return`WHEN ${t} THEN ${b.s[i]}`});return{s:`CASE ${wh.join(' ')}${n.els?` ELSE ${b.s[b.s.length-1]}`:''} END`,ty:b.ty}}
 function cast(n,c){const a=val(n.e,c),t=toType(n.ty,badCast),k=a.ty.k,tr=n.tr?'t':'';if(n.ty.n==='VARCHAR'&&n.ty.a===undefined)t.n=30;if(k==='null')return{s:'NULL',ty:t};
  if(t.k==='str'){let s;if((k==='date'||k==='dt')&&n.st)s=`__dconv(${a.s},${val(n.st,c).s},0)`;else if(n.ty.n==='TIME')s=`substr(${toDate(a,n.e,'dt')},12,8)`;else s=toStr(a);
   if(t.n){const w=(k==='int'||k==='dec')?null:t.n;if(w)s=`substr(${s},1,${w})`}if(k==='str'||s!==a.s||k==='date')return{s,ty:t};return{s,ty:t}}
  if(t.k==='date'||t.k==='dt'){if(isN(a.ty))throw new TE(529,ln(n),`Explicit conversion from data type ${TNAME[k]} to ${n.ty.raw.toLowerCase()} is not allowed.`);if(k===t.k)return{s:a.s,ty:t};return{s:n.tr?`__tdate(${a.s},'${t.k}')`:toDate(a,n.e,t.k),ty:t}}
  if(k==='date'||k==='dt')throw new TE(529,ln(n),`Explicit conversion from data type ${k==='date'?'date':'datetime2'} to ${n.ty.raw.toLowerCase()} is not allowed.`);
  const num=k==='str'||k==='unk'?(n.tr?`__tnum(${a.s},'${t.k==='int'||t.k==='bit'?'int':'dec'}')`:toNum(a,n.e,t.k==='bit'?'int':t.k)):a.s;
  if(t.k==='int')return{s:`CAST(${num} AS INTEGER)`,ty:I};if(t.k==='bit')return{s:`(CASE WHEN ${num} IS NULL THEN NULL WHEN ${num} = 0 THEN 0 ELSE 1 END)`,ty:t};if(t.k==='float')return{s:`CAST(${num} AS REAL)`,ty:F};
  return{s:`__dec(${num},${t.p},${t.s},${n.tr?1:0})`,ty:t}}
 function overOf(n,c){const o=n.over,cc={...c,inWin:1};const parts=[];if(o.part)parts.push('PARTITION BY '+o.part.map(e=>val(e,cc).s).join(', '));if(o.ord)parts.push('ORDER BY '+o.ord.map(x=>val(x.e,cc).s+x.d).join(', '));if(o.fr)parts.push(o.fr);return` OVER (${parts.join(' ')})`}
 function fn(n,c){const F0=n.n,A=n.args,l=ln(n),isA=AGG.has(F0),isW=WIN.has(F0);
  const argc=(a,b=a)=>{if(A.length<a||A.length>b)throw a===b?new TE(174,l,`The ${F0.toLowerCase()} function requires ${a} argument(s).`):new TE(189,l,`The ${F0.toLowerCase()} function requires ${a} to ${b} arguments.`)};
  if(n.over||isW){
   if(!isA&&!isW)throw new TE(102,l,"Incorrect syntax near 'OVER'.");
   if(!n.over)throw new TE(10753,l,`The function '${F0}' must have an OVER clause.`);
   if(c.pl==='where'||c.pl==='having'||c.pl==='group'||c.pl==='on')throw new TE(4108,l,'Windowed functions can only appear in the SELECT or ORDER BY clauses.');
   if(c.inWin||c.inAgg)throw new TE(4109,l,'Windowed functions cannot be used in the context of another windowed function or aggregate.');
   if(n.dis)throw new TE(10759,l,'Use of DISTINCT is not allowed with the OVER clause.');
   if(/^PERCENTILE/.test(F0)){argc(1);if(!n.within)throw new TE(10754,l,`The function '${F0}' must have a WITHIN GROUP clause.`);if(n.over.ord)throw new TE(10758,l,`The function '${F0}' may not have ORDER BY in OVER clause.`);const x=val(n.within[0].e,{...c,inWin:1});return{s:`__pct(${val(A[0],c).s},json_group_array(${x.s})${overOf(n,c)},${F0==='PERCENTILE_DISC'?1:'NULL'})`,ty:F0==='PERCENTILE_DISC'?x.ty:F}}
   if(isW&&!n.over.ord)throw new TE(4112,l,`The function '${F0}' must have an OVER clause with ORDER BY.`);
   if(n.over.fr&&isW&&!/_VALUE$/.test(F0))throw new TE(10752,l,`The function '${F0}' may not have a window frame.`);
   const o=overOf(n,c),cc={...c,inWin:1};
   if(isW){const a=A.map(x=>val(x,cc));if(['ROW_NUMBER','RANK','DENSE_RANK'].includes(F0)){argc(0);return{s:`${F0}()${o}`,ty:I}}if(F0==='NTILE'){argc(1);return{s:`NTILE(${a[0].s})${o}`,ty:I}}if(F0==='PERCENT_RANK'||F0==='CUME_DIST')return{s:`${F0}()${o}`,ty:F};
    if(F0==='LAG'||F0==='LEAD'){argc(1,3);if(a[2])a[2]={s:coerce(a[2],A[2],a[0].ty)}}else argc(1);return{s:`${F0}(${a.map(x=>x.s).join(', ')})${o}`,ty:a[0].ty}}
   return aggr(n,cc,o)}
  if(isA){if(c.pl==='where')throw new TE(147,l,'An aggregate may not appear in the WHERE clause unless it is in a subquery contained in a HAVING clause or a select list, and the column being aggregated is an outer reference.');
   if(c.pl==='on')throw new TE(1015,l,'An aggregate cannot appear in an ON clause unless it is in a subquery contained in a HAVING clause or select list, and the column being aggregated is an outer reference.');
   if(c.pl==='group')throw new TE(144,l,'Cannot use an aggregate or a subquery in an expression used for the group by list of a GROUP BY clause.');if(c.pl==='set')throw new TE(157,l,'An aggregate may not appear in the set list of an UPDATE statement.');
   if(c.inAgg||A.some(hasSub))throw new TE(130,l,'Cannot perform an aggregate function on an expression containing an aggregate or a subquery.');
   return aggr(n,{...c,inAgg:1},'')}
  return scalar(n,c,argc,l)}
 const hasSub=n=>!!n&&(n.t==='sub'||n.t==='exists'||(n.t==='in'&&!!n.q)||kids(n).some(hasSub));
 function aggr(n,c,o){const F0=n.n,l=ln(n);if(n.star){if(!/^COUNT/.test(F0))throw new TE(102,l,"Incorrect syntax near '*'.");return{s:`COUNT(*)${o}`,ty:I}}
  const want=F0==='STRING_AGG'?2:1;if(n.args.length!==want)throw new TE(174,l,`The ${F0.toLowerCase()} function requires ${want} argument(s).`);
  const a=val(n.args[0],c),d=n.dis?'DISTINCT ':'',k=a.ty.k;
  if(F0==='APPROX_COUNT_DISTINCT')return{s:`COUNT(DISTINCT ${a.s})`,ty:I};if(/^COUNT/.test(F0))return{s:`COUNT(${d}${a.s})${o}`,ty:I};if(F0==='MIN'||F0==='MAX')return{s:`${F0}(${a.s})${o}`,ty:a.ty};
  if(F0==='STRING_AGG'){const w=n.within?` ORDER BY ${n.within.map(x=>val(x.e,c).s+x.d).join(', ')}`:'';return{s:`group_concat(${toStr(a)}, ${val(n.args[1],c).s}${w})${o}`,ty:S}}
  if(!isN(a.ty)&&k!=='unk'||k==='bit')throw new TE(8117,l,`Operand data type ${TNAME[k]} is invalid for ${F0.toLowerCase()} operator.`);
  if(F0==='SUM')return{s:`SUM(${d}${a.s})${o}`,ty:k==='dec'?{k:'dec',p:38,s:a.ty.s}:a.ty};if(F0==='AVG')return k==='int'?{s:`CAST(AVG(${d}${a.s})${o} AS INTEGER)`,ty:I}:{s:`AVG(${d}${a.s})${o}`,ty:k==='dec'?{k:'dec',p:38,s:Math.max(a.ty.s,6)}:a.ty};
  return{s:`__sd(json_group_array(${a.s})${o},'${({STDEV:'s',STDEVP:'sp',VAR:'v',VARP:'vp'})[F0]}')`,ty:F}}
 function dpart(n,l){const x=n.args[0],f=n.n.toLowerCase();if(!x)throw new TE(174,l,`The ${f} function requires ${f==='datepart'||f==='datename'||f==='datetrunc'?2:3} argument(s).`);if(x.t!=='col'||x.q)throw new TE(1023,l,`Invalid parameter 1 specified for ${f}.`);const p=PARTS[x.n.toUpperCase()];if(!p)throw new TE(155,l,`'${x.n}' is not a recognized ${f} option.`);return p}
 function scalar(n,c,argc,l){const F0=n.n,A=n.args,V=i=>val(A[i],c),St=i=>toStr(V(i)),Dt=(i)=>{const r=V(i);return r.ty.k==='date'||r.ty.k==='dt'?r:{s:toDate(r,A[i],'dt'),ty:DT}},Nm=(i,k='int')=>toNum(V(i),A[i],k),int=s=>({s:`CAST(${s} AS INTEGER)`,ty:I});
  switch(F0){
  case'GETDATE':case'SYSDATETIME':case'GETUTCDATE':case'SYSUTCDATETIME':argc(0);return{s:`__now('${/UTC/.test(F0)?'utc':'loc'}')`,ty:DT};
  case'DATEDIFF':case'DATEDIFF_BIG':{const p=dpart(n,l);argc(3);return int(`__ddiff('${p}',${Dt(1).s},${Dt(2).s})`)}
  case'DATEADD':{const p=dpart(n,l);argc(3);const d=Dt(2);return{s:`__dadd('${p}',${Nm(1)},${d.s},'${d.ty.k}')`,ty:d.ty}}
  case'DATEPART':{const p=dpart(n,l);argc(2);return int(`__dpart('${p}',${Dt(1).s})`)}
  case'DATENAME':{const p=dpart(n,l);argc(2);return{s:`__dname('${p}',${Dt(1).s})`,ty:S}}
  case'DATETRUNC':{const p=dpart(n,l);argc(2);const d=Dt(1);return{s:`__dtrunc('${p}',${d.s},'${d.ty.k}')`,ty:d.ty}}
  case'YEAR':case'MONTH':case'DAY':argc(1);return int(`__dpart('${({YEAR:'yy',MONTH:'mm',DAY:'dd'})[F0]}',${Dt(0).s})`);
  case'EOMONTH':argc(1,2);return{s:`__eom(${Dt(0).s},${A[1]?Nm(1):0})`,ty:D};
  case'DATEFROMPARTS':argc(3);return{s:`__dfp(${Nm(0)},${Nm(1)},${Nm(2)})`,ty:D};
  case'ISDATE':argc(1);return int(`__isdate(${St(0)})`);case'ISNUMERIC':argc(1);return int(`__isnum(${V(0).s})`);
  case'FORMAT':{argc(2,3);const r=V(0);if(r.ty.k==='date'||r.ty.k==='dt')return{s:`__dfmt(${r.s},${St(1)})`,ty:S};if(isN(r.ty))return{s:`__nfmt(${r.s},${St(1)})`,ty:S};throw new TE(8116,l,`Argument data type ${TNAME[r.ty.k]} is invalid for argument 1 of format function.`)}
  case'ISNULL':{argc(2);const a=V(0),b=V(1);if(a.ty.k==='null')return b;return{s:`IFNULL(${a.s}, ${a.ty.k==='unk'?b.s:coerce(b,A[1],a.ty)})`,ty:a.ty}}
  case'COALESCE':{if(A.length<2)throw new TE(102,l,"Incorrect syntax near ')'.");const b=branches(A,c);return{s:`COALESCE(${b.s.join(', ')})`,ty:b.ty}}
  case'NULLIF':{argc(2);const[x,y]=pair(A[0],A[1],c);return{s:`NULLIF(${x}, ${y})`,ty:V(0).ty}}
  case'IIF':{argc(3);const b=branches([A[1],A[2]],c);return{s:`CASE WHEN ${cond(A[0],c).s} THEN ${b.s[0]} ELSE ${b.s[1]} END`,ty:b.ty}}
  case'CHOOSE':{if(A.length<2)argc(2,254);const b=branches(A.slice(1),c),i=Nm(0);return{s:`CASE ${i} ${b.s.map((s,j)=>`WHEN ${j+1} THEN ${s}`).join(' ')} END`,ty:b.ty}}
  case'LEN':argc(1);return int(`length(rtrim(${St(0)}))`);case'DATALENGTH':argc(1);return int(`length(${St(0)})`);
  case'UPPER':case'LOWER':argc(1);return{s:`${F0}(${St(0)})`,ty:S};case'LTRIM':case'RTRIM':case'TRIM':argc(1);return{s:`${F0}(${St(0)})`,ty:S};
  case'LEFT':argc(2);return{s:`substr(${St(0)}, 1, ${Nm(1)})`,ty:S};case'RIGHT':argc(2);return{s:`__right(${St(0)},${Nm(1)})`,ty:S};
  case'SUBSTRING':argc(3);return{s:`__sub(${St(0)},${Nm(1)},${Nm(2)})`,ty:S};case'CHARINDEX':argc(2,3);return int(`__chidx(${St(0)},${St(1)},${A[2]?Nm(2):1})`);case'PATINDEX':argc(2);return int(`__pat(${St(0)},${St(1)})`);
  case'REPLACE':argc(3);return{s:`__repl(${St(0)},${St(1)},${St(2)})`,ty:S};case'REPLICATE':argc(2);return{s:`__rep(${St(0)},${Nm(1)})`,ty:S};case'SPACE':argc(1);return{s:`__rep(' ',${Nm(0)})`,ty:S};
  case'STUFF':argc(4);return{s:`__stuff(${St(0)},${Nm(1)},${Nm(2)},${St(3)})`,ty:S};case'REVERSE':argc(1);return{s:`__rev(${St(0)})`,ty:S};
  case'CONCAT':if(A.length<2)argc(2,254);return{s:`(${A.map((_,i)=>`IFNULL(${St(i)}, '')`).join(' || ')})`,ty:S};
  case'CONCAT_WS':{if(A.length<3)argc(3,254);const s=St(0);return{s:`substr(${A.slice(1).map((_,i)=>`(CASE WHEN ${V(i+1).s} IS NULL THEN '' ELSE ${s} || ${St(i+1)} END)`).join(' || ')}, length(${s}) + 1)`,ty:S}}
  case'ABS':{argc(1);const r=V(0);return{s:`ABS(${Nm(0,'dec')})`,ty:r.ty.k==='str'?F:r.ty}}
  case'ROUND':{argc(2,3);const r=V(0),k=r.ty.k==='str'?'dec':r.ty.k,x=toNum(r,A[0],k),d=Nm(1);const s=`__${A[2]?'trunc':'round'}(${x},${d})`;return r.ty.k==='int'?{s:`CAST(${s} AS INTEGER)`,ty:I}:{s,ty:r.ty.k==='str'?F:r.ty}}
  case'CEILING':case'FLOOR':{argc(1);const r=V(0);if(r.ty.k==='int')return r;const s=`__m('${F0==='FLOOR'?'floor':'ceil'}',${Nm(0,'dec')},NULL)`;return{s,ty:r.ty.k==='dec'?{k:'dec',p:r.ty.p,s:0}:F}}
  case'SQRT':case'SQUARE':case'SIGN':case'EXP':case'LOG':case'LOG10':{argc(1);const r=V(0),s=`__m('${({SQRT:'sqrt',SQUARE:'sq',SIGN:'sign',EXP:'exp',LOG:'log',LOG10:'log10'})[F0]}',${Nm(0,'dec')},NULL)`;return F0==='SIGN'&&r.ty.k==='int'?int(s):{s,ty:F0==='SIGN'?r.ty:F}}
  case'POWER':{argc(2);const r=V(0),s=`__m('pow',${Nm(0,'dec')},${Nm(1,'dec')})`;return r.ty.k==='int'?int(s):{s,ty:r.ty}}case'PI':argc(0);return{s:String(Math.PI),ty:F};
  case'DB_NAME':return{s:L(DB),ty:S};case'NEWID':case'RAND':case'STRING_SPLIT':case'JSON_VALUE':case'GREATEST':case'LEAST':case'SCOPE_IDENTITY':case'CHECKSUM':throw na(F0+'()',l)}
  throw new TE(195,l,`'${n.raw}' is not a recognized built-in function name.`)}

 /* FROM */
 function info(n){const s=(n.sch||'').toUpperCase(),t=n.n.toUpperCase();if(s==='INFORMATION_SCHEMA'&&(t==='TABLES'||t==='COLUMNS')){const rows=[];for(const x of cat.values()){if(t==='TABLES')rows.push([DB,'dbo',x.n,x.view?'VIEW':'BASE TABLE']);else x.cols.forEach((c,i)=>rows.push([DB,'dbo',x.n,c.n,i+1,c.nn?'NO':'YES',c.decl.replace(/\(.*/,'').toLowerCase()||'varchar',(/CHAR\((\d+)\)/.exec(c.decl)||[])[1]?+/CHAR\((\d+)\)/.exec(c.decl)[1]:null]))}
   const cs=t==='TABLES'?['TABLE_CATALOG','TABLE_SCHEMA','TABLE_NAME','TABLE_TYPE']:['TABLE_CATALOG','TABLE_SCHEMA','TABLE_NAME','COLUMN_NAME','ORDINAL_POSITION','IS_NULLABLE','DATA_TYPE','CHARACTER_MAXIMUM_LENGTH'];
   return{s:`(SELECT ${cs.map((c,i)=>`column${i+1} AS ${Q(c)}`).join(', ')} FROM (VALUES ${rows.map(r=>`(${r.map(v=>v===null?'NULL':typeof v==='number'?v:L(v)).join(',')})`).join(',')}))`,cols:cs.map(c=>({n:c,ty:/POSITION|LENGTH/.test(c)?I:S}))}}
  if(s==='SYS'&&(t==='TABLES'||t==='COLUMNS'))throw na('The sys catalog (try INFORMATION_SCHEMA.TABLES)',n.ln);return null}
 function addSrc(sc,r,l){if(sc.src.some(x=>x.a.toLowerCase()===r.a.toLowerCase()))throw new TE(1013,l,`The objects "${r.a}" and "${r.a}" in the FROM clause have the same exposed names. Use correlation names to distinguish them.`);sc.src.push(r)}
 function from(f,sc){switch(f.t){
  case'table':{const k=f.n.n.toLowerCase(),ct=!f.n.sch&&ctes.get(k);if(ct){const cols=ct.cols||(ct.cols=ct.anchor());ct.used=1;addSrc(sc,{a:f.a,cols},f.ln);return`${Q(ct.n)} AS ${Q(f.a)}`}
   const inf=f.n.sch&&info(f.n);if(inf){addSrc(sc,{a:f.a,cols:inf.cols},f.ln);return`${inf.s} AS ${Q(f.a)}`}
   const t=cat.get(k);if(!t||(f.n.sch&&f.n.sch.toLowerCase()!=='dbo'))throw new TE(208,f.ln,`Invalid object name '${f.n.sch?f.n.sch+'.':''}${f.n.n}'.`);addSrc(sc,{a:f.a,cols:t.cols,base:t.n},f.ln);return`${Q(t.n)} AS ${Q(f.a)}`}
  case'derived':{const q=named(f.q,f.a,f.cols,{sc:sc.up,sub:1});addSrc(sc,{a:f.a,cols:q.cols},f.ln);return`(${q.s}) AS ${Q(f.a)}`}
  case'vals':{const rows=f.rows.map(r=>r.map(x=>val(x,{sc:null,pl:'select'})));if(rows.some(r=>r.length!==rows[0].length))throw new TE(10709,f.ln,'The number of columns for each row in a table value constructor must be the same.');if(rows[0].length!==f.cols.length)throw new TE(8159,f.ln,`'${f.a}' has ${rows[0].length>f.cols.length?'more':'fewer'} columns than were specified in the column list.`);
   const cols=f.cols.map((n,i)=>({n,ty:unify(rows.map(r=>r[i]))}));addSrc(sc,{a:f.a,cols},f.ln);return`(SELECT ${f.cols.map((n,i)=>`column${i+1} AS ${Q(n)}`).join(', ')} FROM (VALUES ${rows.map(r=>`(${r.map(x=>x.s).join(', ')})`).join(', ')})) AS ${Q(f.a)}`}
  case'join':{const l=from(f.l,sc),r=from(f.r,sc);const on=f.on?` ON ${cond(f.on,{sc,pl:'on'}).s}`:'';return`${l} ${f.kind} ${f.r.t==='join'?`(${r})`:r}${on}`}
  case'pivot':{const t={src:[],up:null},s=from(f.s,t),all=t.src.flatMap(r=>r.cols.map(c=>({...c,r:r.a})));const used=new Set();(function w(n){if(n.t==='col')used.add(n.n.toLowerCase());kids(n).forEach(w)})(f.f);used.add(f.c.toLowerCase());
   const keep=all.filter(c=>!used.has(c.n.toLowerCase())),fc=resolve({n:f.c,tk:{ln:f.ln}},t),q=c=>`${Q(c.r)}.${Q(c.n)}`;
   const cols=f.v.map(v=>{const hit=`${Q(fc.r.a)}.${Q(fc.c.n)} = ${isN(fc.c.ty)&&/^-?\d+$/.test(v)?v:L(v)}`;if(f.f.star)throw new TE(102,f.ln,"Incorrect syntax near '*'.");const g=aggr({...f.f,args:[{t:'case',base:null,wh:[[{t:'raw',s:hit},f.f.args[0]]],els:null,tk:f.f.tk}]},{sc:t,pl:'select',inAgg:1},'');return{n:v,s:g.s,ty:g.ty}});
   addSrc(sc,{a:f.a,cols:[...keep.map(c=>({n:c.n,ty:c.ty})),...cols.map(c=>({n:c.n,ty:c.ty}))]},f.ln);
   return`(SELECT ${[...keep.map(c=>`${q(c)} AS ${Q(c.n)}`),...cols.map(c=>`${c.s} AS ${Q(c.n)}`)].join(', ')} FROM ${s}${keep.length?` GROUP BY ${keep.map(q).join(', ')}`:''}) AS ${Q(f.a)}`}}
  throw new TE(102,f.ln,'Incorrect syntax.')}
 const gen0=gen;gen=(n,c)=>n.t==='raw'?{s:n.s,ty:B}:gen0(n,c);

 function named(q,nm,names,env){let r=genQuery(q,env);if(names&&names.length!==r.cols.length)throw new TE(8158,q.ln,`'${nm}' has ${r.cols.length>names.length?'more':'fewer'} columns than were specified in the column list.`);const cols=r.cols.map((c,i)=>({n:names?names[i]:c.n,ty:c.ty}));
  cols.forEach((c,i)=>{if(!c.n)throw new TE(8155,q.ln,`No column name was specified for column ${i+1} of '${nm}'.`)});const seen=new Set();for(const c of cols){const k=c.n.toLowerCase();if(seen.has(k))throw new TE(8156,q.ln,`The column '${c.n}' was specified multiple times for '${nm}'.`);seen.add(k)}
  if(names)r=genQuery(q,{...env,names});return{s:r.s,cols}}
 const anchorOf=b=>{while(b.t==='set')b=b.a;return b};
 const refs=(q,n)=>{let f=false;(function w(x){if(f||!x||typeof x!=='object')return;if(Array.isArray(x)){x.forEach(w);return}if(x.t==='table'&&!x.n.sch&&x.n.n.toLowerCase()===n){f=true;return}for(const k in x)if(k!=='tk'&&k!=='n')w(x[k])})(q);return f};
 function withs(w){if(!w||!w.length)return'';const out=w.map(c=>{const k=c.n.toLowerCase();if(ctes.has(k))throw new TE(239,c.ln,`Duplicate common table expression name '${c.n}' was specified.`);const rec=refs(c.q,k);const e={n:c.n,cols:null};
   if(rec){e.anchor=()=>{const a=genBody(anchorOf(c.q.b),{sc:null,sub:1},{});return a.cols.map((x,i)=>({n:c.cols?c.cols[i]:x.n,ty:x.ty}))};ctes.set(k,e)}
   const r=named(c.q,c.n,c.cols,{sc:null,sub:1});if(!rec){e.cols=r.cols;ctes.set(k,e)}e.cols=r.cols;return`${Q(c.n)}(${r.cols.map(x=>Q(x.n)).join(', ')}) AS (${r.s}${rec?' LIMIT 10000':''})`});
  return`WITH RECURSIVE ${out.join(', ')} `}

 function genQuery(q,env){const b=q.b;
  if(q.ord&&env.sub&&!q.off&&!(b.t==='select'&&b.top))throw new TE(1033,q.ln,'The ORDER BY clause is invalid in views, inline functions, derived tables, subqueries, and common table expressions, unless TOP, OFFSET or FOR XML is also specified.');
  if(q.off&&b.t==='select'&&b.top)throw new TE(10741,q.ln,'A TOP can not be used in the same query or sub-query as a OFFSET.');
  return genBody(b,env,q)}
 function genBody(b,env,q){
  if(b.t==='select')return genSelect(b,env,q);
  const parts=[];(function flat(x,top){if(x.t==='set'&&!(x.par&&!top)&&(top||x.op!=='INTERSECT'||0)){flat(x.a,false);parts.push(x.op);const y=x.b;parts.push(y)}else parts.push(x)})(b,true);
  let cols=null;const s=parts.map((x,i)=>{if(typeof x==='string')return x;const r=genBody(x,{...env,names:i?null:env.names},{});if(!cols)cols=r.cols;else if(cols.length!==r.cols.length)throw new TE(205,b.ln,'All queries combined using a UNION, INTERSECT or EXCEPT operator must have an equal number of expressions in their target lists.');else cols=cols.map((c,j)=>c.ty.k==='null'?{...c,ty:r.cols[j].ty}:c);return x.t==='set'||x.top||r.lim?`SELECT * FROM (${r.s})`:r.s}).join(' ');
  let o='';if(q.ord)o=' ORDER BY '+q.ord.map(x=>{const e=x.e;let i=-1;if(e.t==='num'&&/^\d+$/.test(e.v)){i=+e.v-1;if(i<0||i>=cols.length)throw new TE(108,ln(e),`The ORDER BY position number ${e.v} is out of range of the number of items in the select list.`)}else if(e.t==='col'&&!e.q)i=cols.findIndex(c=>c.n&&c.n.toLowerCase()===e.n.toLowerCase());if(i<0){if(e.t==='col')throw new TE(207,ln(e),`Invalid column name '${e.n}'.`);throw new TE(104,ln(e),'ORDER BY items must appear in the select list if the statement contains a UNION, INTERSECT or EXCEPT operator.')}return(i+1)+x.d}).join(', ');
  return{s:s+o+limit(q,env),cols,lim:!!q.off}}
 const limit=(q,env)=>q.off?` LIMIT ${q.fet?toNum(val(q.fet,{sc:env.sc,pl:'select'}),q.fet,'int'):-1} OFFSET ${toNum(val(q.off,{sc:env.sc,pl:'select'}),q.off,'int')}`:'';
 function genSelect(s,env,q){const sc={src:[],up:env.sc};
  const fr=s.from?` FROM ${s.from.map(f=>from(f,sc)).join(', ')}`:'';
  const wh=s.where?` WHERE ${cond(s.where,{sc,pl:'where'}).s}`:'';
  let grp=null,gb='';if(s.group||s.having||s.items.some(i=>i.e&&hasAgg(i.e))||(q.ord||[]).some(o=>hasAgg(o.e))){grp=new Set();
   if(s.group){const g=s.group.map(e=>{if(e.t==='num'||e.t==='str')throw new TE(164,ln(e),'Each GROUP BY expression must contain at least one column that is not an outer reference.');const r=val(e,{sc,pl:'group'});grp.add(r.s.toLowerCase());grp.add(r.s.toLowerCase().replace(/^\((.*)\)$/,'$1'));return r.s});gb=' GROUP BY '+g.join(', ')}}
  const cols=[],its=[];const put=(r,n)=>{cols.push({n,ty:r.ty});its.push(r)};
  for(const it of s.items){if(it.star){const rs=it.q?sc.src.filter(r=>r.a.toLowerCase()===it.q.toLowerCase()):sc.src;if(!rs.length){if(it.q)throw new TE(107,it.tk.ln,`The column prefix '${it.q}' does not match with a table name or alias name used in the query.`);throw new TE(263,it.tk.ln,'Must specify table to select from.')}
    if(env.ex){its.push({s:'1',ty:I});cols.push({n:'x',ty:I});continue}for(const r of rs)for(const c of r.cols)put(gen({t:'col',n:c.n,q:r.a,tk:it.tk},{sc,pl:'select',grp}),c.n);continue}
   const r=val(it.e,{sc,pl:'select',grp});let e=it.e;while(e.t==='par')e=e.e;put(r,it.as||(e.t==='col'?r.nm:null))}
  const hv=s.having?` HAVING ${cond(s.having,{sc,pl:'having',grp}).s}`:'';
  const ordx=(q.ord||[]).map(o=>{let e=o.e;
   if(e.t==='num'&&/^\d+$/.test(e.v)){const i=+e.v;if(i<1||i>cols.length)throw new TE(108,ln(e),`The ORDER BY position number ${e.v} is out of range of the number of items in the select list.`);return{s:String(i),x:its[i-1].s,d:o.d}}
   if(e.t==='col'&&!e.q){const h=cols.map((c,i)=>c.n&&c.n.toLowerCase()===e.n.toLowerCase()?i:-1).filter(i=>i>=0);if(new Set(h.map(i=>its[i].s)).size>1)throw new TE(209,ln(e),`Ambiguous column name '${e.n}'.`);if(h.length)return{s:String(h[0]+1),x:its[h[0]].s,d:o.d}}
   const r=val(e,{sc,pl:'order',grp});const k=its.findIndex(x=>x.s.toLowerCase()===r.s.toLowerCase());if(s.dis&&k<0)throw new TE(145,ln(e),'ORDER BY items must appear in the select list if SELECT DISTINCT is specified.');return{s:k>=0?String(k+1):r.s,x:r.s,d:o.d}});
  const ob=ordx.length?' ORDER BY '+ordx.map(o=>o.s+o.d).join(', '):'';
  let lim=limit(q,env);if(s.top){const n=toNum(val(s.top,{sc:env.sc,pl:'select'}),s.top,'int');if(s.ties){if(!ordx.length)throw new TE(1062,s.ln,'The TOP N WITH TIES clause is not allowed without a corresponding ORDER BY clause.');
    lim=` LIMIT (SELECT COUNT(*) FROM (SELECT RANK() OVER (ORDER BY ${ordx.map((o,i)=>`o${i}${o.d}`).join(', ')}) AS r FROM (SELECT ${ordx.map((o,i)=>`${o.x} AS o${i}`).join(', ')}${fr}${wh}${gb}${hv})) WHERE r <= ${n})`}
   else lim=s.pct?` LIMIT (SELECT CAST(__m('ceil',COUNT(*) * ${n} / 100.0,NULL) AS INTEGER) FROM (SELECT 1${fr}${wh}${gb}${hv}))`:` LIMIT ${n}`}
  const nm=i=>env.names?env.names[i]:cols[i].n;
  return{s:`SELECT ${s.dis?'DISTINCT ':''}${its.map((r,i)=>`${r.s} AS ${Q(nm(i)||'(No column name)')}`).join(', ')}${fr}${wh}${gb}${hv}${ob}${lim}`,cols,lim:!!lim,one:!!(grp&&!s.group)||(s.top&&s.top.t==='num'&&+s.top.v===1&&!s.ties)||(s.top&&s.top.t==='par'&&s.top.e.v==='1'&&!s.ties)||!s.from,
   pk:s.from&&s.from.length===1&&s.from[0].t==='table'&&sc.src[0].base?{t:sc.src[0].base,s:`SELECT ${Q(sc.src[0].a)}.rowid${fr}${wh}${grp||s.dis?'':(ordx.length?' ORDER BY '+ordx.map(o=>o.x+o.d).join(', '):'')+lim}`}:null}}

 /* INSERT / UPDATE / DELETE */
 const target=(n,l)=>{const t=cat.get(n.n.toLowerCase());if(!t)throw new TE(208,l,`Invalid object name '${n.n}'.`);return t};
 function put(r,node,col,t){if(r.ty.k==='null')return r.s;const ty=col.ty;let s;if(ty.k==='unk')return r.s;if((ty.k==='int')&&(r.ty.k==='dec'||r.ty.k==='float'))s=`CAST(${r.s} AS INTEGER)`;else if(ty.k==='dec'){s=coerce(r,node,ty);if(r.ty.k==='dec'&&r.ty.s>ty.s||r.ty.k==='float')s=`__dec(${s},${ty.p},${ty.s},0)`}else if(ty.k==='bit'&&isN(r.ty))s=/^[01]$/.test(r.s)?r.s:`(CASE WHEN ${r.s} = 0 THEN 0 ELSE 1 END)`;else s=coerce(r,node,ty);
  if(ty.k==='str'&&ty.n){const v=litOf(node);if(v===null?(!r.ty.n||r.ty.n>ty.n):v.length>ty.n)s=`__len(${s},${ty.n},${L(t.n)},${L(col.n)})`}return s}
 function insert(s){const t=target(s.n,s.ln);const w=withs(s.w);const cols=s.cols?s.cols.map(c=>{const h=t.cols.find(x=>!x.hid&&x.n.toLowerCase()===c.toLowerCase());if(!h)throw new TE(207,s.ln,`Invalid column name '${c}'.`);if(h.id)throw new TE(544,s.ln,`Cannot insert explicit value for identity column in table '${t.n}' when IDENTITY_INSERT is set to OFF.`);return h}):t.cols.filter(c=>!c.id);
  const head=`${w}INSERT INTO ${Q(t.n)}${cols.length?` (${cols.map(c=>Q(c.n)).join(', ')})`:''}`;
  if(s.rows){if(s.rows.length===1&&!s.rows[0].length)return head+' DEFAULT VALUES';const mis=s.rows.find(r=>r.length!==cols.length);if(mis){if(!s.cols)throw new TE(213,s.ln,'Column name or number of supplied values does not match table definition.');throw mis.length>cols.length?new TE(110,s.ln,'There are fewer columns in the INSERT statement than values specified in the VALUES clause. The number of values in the VALUES clause must match the number of columns specified in the INSERT statement.'):new TE(109,s.ln,'There are more columns in the INSERT statement than values specified in the VALUES clause. The number of values in the VALUES clause must match the number of columns specified in the INSERT statement.')}
   return`${head} VALUES ${s.rows.map(r=>`(${r.map((e,i)=>e.t==='default'?cols[i].df??'NULL':put(val(e,{sc:null,pl:'select'}),e,cols[i],t)).join(', ')})`).join(', ')}`}
  const names=cols.map((_,i)=>'c'+i);const r=genQuery(s.q,{sc:null});if(r.cols.length!==cols.length)throw s.cols?new TE(r.cols.length>cols.length?121:120,s.ln,`The select list for the INSERT statement contains ${r.cols.length>cols.length?'more':'fewer'} items than the insert list. The number of SELECT values must match the number of INSERT columns.`):new TE(213,s.ln,'Column name or number of supplied values does not match table definition.');
  const g=genQuery(s.q,{sc:null,names});return`${head} SELECT ${cols.map((c,i)=>put({s:Q('c'+i),ty:r.cols[i].ty},{t:'x'},c,t)).join(', ')} FROM (${g.s})`}
 function dml(s){const w=withs(s.w);let t,a,fr,sc={src:[],up:null};
  if(s.from){fr=s.from.map(f=>from(f,sc)).join(', ');const h=sc.src.find(r=>r.a.toLowerCase()===s.n.n.toLowerCase())||sc.src.find(r=>r.base&&r.base.toLowerCase()===s.n.n.toLowerCase());if(!h||!h.base)throw new TE(208,s.ln,`Invalid object name '${s.n.n}'.`);t=cat.get(h.base.toLowerCase());a=h.a}
  else{t=target(s.n,s.ln);a=t.n;sc.src.push({a,cols:t.cols,base:t.n});fr=null}
  const wh=s.where?` WHERE ${cond(s.where,{sc,pl:'where'}).s}`:'';
  if(s.t==='delete')return{t,s:fr?`${w}DELETE FROM ${Q(t.n)} WHERE rowid IN (SELECT ${Q(a)}.rowid FROM ${fr}${wh})`:`${w}DELETE FROM ${Q(t.n)}${wh}`};
  const set=s.set.map(({c,e})=>{const h=t.cols.find(x=>!x.hid&&x.n.toLowerCase()===c.n.toLowerCase());if(!h)throw new TE(207,c.ln,`Invalid column name '${c.n}'.`);if(h.id)throw new TE(8102,c.ln,`Cannot update identity column '${h.n}'.`);if(hasWin(e))throw new TE(4108,c.ln,'Windowed functions can only appear in the SELECT or ORDER BY clauses.');return[h.n,put(val(e,{sc,pl:'set'}),e,h,t)]});
  if(!fr)return{t,s:`${w}UPDATE ${Q(t.n)} SET ${set.map(([n,v])=>`${Q(n)} = ${v}`).join(', ')}${wh}`};
  return{t,s:`${w}UPDATE ${Q(t.n)} SET ${set.map(([n],i)=>`${Q(n)} = \`__s\`.v${i}`).join(', ')} FROM (SELECT ${Q(a)}.rowid AS r, ${set.map(([,v],i)=>`${v} AS v${i}`).join(', ')} FROM ${fr}${wh}) AS \`__s\` WHERE ${Q(t.n)}.rowid = \`__s\`.r`}}
 /* tables */
 function colSQL(c,tn,all,add){const y=toType(c.ty,badType);let s=`${Q(c.n)} ${c.ident&&c.pk?'INTEGER':declOf(c.ty)}`;if(y.k==='str')s+=' COLLATE NOCASE';
  if(c.ident&&c.pk)s+=' PRIMARY KEY AUTOINCREMENT';else if(c.ident)throw na('IDENTITY on a column that is not the PRIMARY KEY',c.ln);else if(c.pk)s+=' NOT NULL PRIMARY KEY';else if(c.nn)s+=' NOT NULL';if(c.uq)s+=' UNIQUE';
  if(c.def){const r=val(c.def,{sc:null,pl:'select'});const v=coerce(r,c.def,y);s+=/^(-?[\d.]+|'(?:[^']|'')*'|NULL)$/.test(v)?` DEFAULT ${v}`:` DEFAULT (${v})`}
  for(const e of c.chk||[])s+=` CONSTRAINT ${Q(`CK__${tn}__${c.n}`)} CHECK (${cond(e,{sc:{src:[{a:tn,cols:all}],up:null},pl:'check',bare:1}).s})`;
  if(c.ref)s+=ref(c.ref,c,tn);return s}
 function ref(r,c,tn){const p=r.n.n.toLowerCase()===tn.toLowerCase()?{n:tn,cols:null}:cat.get(r.n.n.toLowerCase());if(!p)throw new TE(1767,r.n.ln,`Foreign key 'FK__${tn}__${c.n}' references invalid table '${r.n.n}'.`);
  if(p.cols&&r.cols)for(const x of r.cols)if(!p.cols.some(y=>y.n.toLowerCase()===x.toLowerCase()))throw new TE(1770,r.n.ln,`Foreign key 'FK__${tn}__${c.n}' references invalid column '${x}' in referenced table '${p.n}'.`);
  const pc=r.cols||(p.cols?p.cols.filter(x=>x.pk).map(x=>x.n):[]);return` REFERENCES ${Q(p.n)}${pc.length?`(${pc.map(Q).join(', ')})`:''}${r.DELETE?` ON DELETE ${r.DELETE}`:''}${r.UPDATE?` ON UPDATE ${r.UPDATE}`:''}`}
 function ctable(s){const tn=s.n.n;if(cat.has(tn.toLowerCase()))throw new TE(2714,s.ln,`There is already an object named '${tn}' in the database.`);const seen=new Set();for(const c of s.cols){const k=c.n.toLowerCase();if(seen.has(k))throw new TE(2705,c.ln,`Column names in each table must be unique. Column name '${c.n}' in table '${tn}' is specified more than once.`);seen.add(k)}
  const all=s.cols.map(c=>({n:c.n,ty:toType(c.ty,badType)}));const cons=s.cons.map((k,i)=>{const cs=(k.c||[]).map(x=>{if(!seen.has(x.toLowerCase()))throw new TE(1911,s.ln,`Column name '${x}' does not exist in the target table or view.`);return Q(x)}).join(', ');if(k.k==='pk'){for(const x of k.c){const c=s.cols.find(y=>y.n.toLowerCase()===x.toLowerCase());if(k.c.length===1)c.pk=1;c.nn=1}return k.c.length===1?null:`PRIMARY KEY (${cs})`}if(k.k==='uq')return`UNIQUE (${cs})`;if(k.k==='chk')return`CONSTRAINT ${Q(`CK__${tn}__${i+1}`)} CHECK (${cond(k.e,{sc:{src:[{a:tn,cols:all}],up:null},pl:'check',bare:1}).s})`;return`FOREIGN KEY (${cs})${ref(k.r,{n:k.c[0]},tn)}`}).filter(Boolean);
  return`CREATE TABLE ${Q(tn)} (${[...s.cols.map(c=>colSQL(c,tn,all)),...cons].join(', ')})`}
 return{withs,genQuery,insert,dml,ctable,colSQL,named,val:(e)=>val(e,{sc:null,pl:'select'}),target}}

/* ---------- running ---------- */
const TX=new WeakMap();
function explain(e,s,db,b){const m=String(e&&e.message||e);let r;if(e instanceof TE)return e;
 if(r=/@@(\d+)@@([\s\S]*)/.exec(m))return new TE(+r[1],s.ln,r[2]);
 const verb=({insert:'INSERT',update:'UPDATE',delete:'DELETE',truncate:'DELETE'})[s.t]||'INSERT',t=s.n&&s.n.n;
 if(r=/NOT NULL constraint failed: (.+)\.(.+)/.exec(m))return new TE(515,s.ln,`Cannot insert the value NULL into column '${r[2]}', table '${DB}.dbo.${r[1]}'; column does not allow nulls. ${verb} fails.`);
 if(r=/UNIQUE constraint failed: ([^.]+)\.([^,]+)/.exec(m)){const c=(catalog(db).get(r[1].toLowerCase())||{cols:[]}).cols.find(x=>x.n===r[2].trim());return new TE(2627,s.ln,c&&c.pk?`Violation of PRIMARY KEY constraint 'PK__${r[1]}'. Cannot insert duplicate key in object 'dbo.${r[1]}'.`:`Violation of UNIQUE KEY constraint 'UQ__${r[1]}__${r[2].trim()}'. Cannot insert duplicate key in object 'dbo.${r[1]}'.`,14)}
 if(r=/CHECK constraint failed: (.*)/.exec(m)){const q=/^CK__(.+)__(.+)$/.exec(r[1])||[];return new TE(547,s.ln,`The ${verb} statement conflicted with the CHECK constraint "${r[1]}". The conflict occurred in database "${DB}", table "dbo.${q[1]||t}"${q[2]&&!/^\d+$/.test(q[2])?`, column '${q[2]}'`:''}.`)}
 if(/FOREIGN KEY constraint failed/.test(m)){let d='';try{db.exec('SAVEPOINT fk;PRAGMA defer_foreign_keys=ON');try{raw(db,b);const v=db.exec('PRAGMA foreign_key_check')[0].values[0];const k=db.exec(`SELECT "from","to","table" FROM pragma_foreign_key_list('${v[0]}') WHERE id=${v[3]}`)[0].values[0];
   const own=t&&v[0].toLowerCase()===t.toLowerCase()&&verb!=='DELETE';d=own?`The ${verb} statement conflicted with the FOREIGN KEY constraint "FK__${v[0]}__${k[0]}". The conflict occurred in database "${DB}", table "dbo.${k[2]}", column '${k[1]||'id'}'.`:`The ${verb} statement conflicted with the REFERENCE constraint "FK__${v[0]}__${k[0]}". The conflict occurred in database "${DB}", table "dbo.${v[0]}", column '${k[0]}'.`}finally{db.exec('ROLLBACK TO fk;RELEASE fk')}}catch(x){}
  return new TE(547,s.ln,d||`The ${verb} statement conflicted with a FOREIGN KEY constraint.`)}
 if(/Cannot add a NOT NULL column/.test(m))return new TE(4901,s.ln,"ALTER TABLE only allows columns to be added that can contain nulls, or have a DEFAULT definition specified.");
 if(r=/no such column: (.*)/.exec(m))return new TE(207,s.ln,`Invalid column name '${r[1].replace(/`/g,'').replace(/^.*\./,'')}'.`);if(r=/no such table: (.*)/.exec(m))return new TE(208,s.ln,`Invalid object name '${r[1]}'.`);
 return new TE(0,s.ln,m)}
function run(sql,db){const st=parse(sql),sets=[];let vars=new Map(),bt=-1,had=null,pend=[],changes=0,pick=null,wrote=false;const ex=(s,q)=>{try{return raw(db,q)}catch(e){throw explain(e,s,db,q)}};
 for(const s of st)try{const cat=catalog(db);if(s.batch!==bt){bt=s.batch;vars=new Map();had=new Set(cat.keys());pend=[]}/* GO starts a new batch: variables end here */
  for(const[t,c]of pend){const x=cat.get(t)?.cols.find(x=>x.n===c);if(x)x.hid=1}/* a column added in this batch can't be named until the next one */
  const b=binder(cat,vars);
  const setVar=(n,ty,e,v)=>vars.set(n.toLowerCase(),{ty,v});
  switch(s.t){
  case'select':{const w=b.withs(s.w),body=s.q.b,into=body.t==='select'&&body.into;
   if(into){if(cat.has(into.n.toLowerCase()))throw new TE(2714,s.ln,`There is already an object named '${into.n}' in the database.`);const r=b.named(s.q,into.n,null,{sc:null});const dt=c=>c.ty.k==='str'?`VARCHAR(${c.ty.n||50}) COLLATE NOCASE`:c.ty.k==='dec'?`REAL_DECIMAL(${c.ty.p},${c.ty.s})`:({int:'INT',float:'FLOAT',bit:'BIT_INT',date:'DATE_TEXT',dt:'DATETIME2_TEXT'})[c.ty.k]||'';ex(s,`CREATE TABLE ${Q(into.n)} (${r.cols.map(c=>Q(c.n)+' '+dt(c)).join(', ')})`);ex(s,`${w}INSERT INTO ${Q(into.n)} ${r.s}`);changes=db.getRowsModified();wrote=true;break}
   if(body.t==='select'&&body.items.some(i=>i.setv)){const r=b.genQuery({...s.q,b:{...body,items:body.items.map(i=>({e:i.e,tk:i.tk}))}},{sc:null});const v=ex(s,w+r.s)[0];body.items.forEach((i,j)=>{const o=vars.get((i.setv||'').toLowerCase());if(!o)throw new TE(137,s.ln,`Must declare the scalar variable "${i.setv}".`);if(v)o.v=v.values[v.values.length-1][j]});break}
   const r=b.genQuery(s.q,{sc:null});let res=ex(s,w+r.s)[0];if(!res)res={columns:r.cols.map(c=>c.n||'(No column name)'),values:[]};res.dec=r.cols.map(c=>c.ty.k==='dec'&&c.ty.s<3?c.ty.s:null);sets.push(res);pick=r.pk&&!s.w.length&&st.length===1?r.pk:null;break}
  case'insert':ex(s,b.insert(s));changes=db.getRowsModified();wrote=true;break;
  case'update':case'delete':ex(s,b.dml(s).s);changes=db.getRowsModified();wrote=true;break;
  case'truncate':{const t=b.target(s.n,s.ln);for(const x of cat.values())if(!x.view){const f=db.exec(`SELECT 1 FROM pragma_foreign_key_list('${x.n}') WHERE lower("table")='${t.n.toLowerCase()}'`);if(f.length)throw new TE(4712,s.ln,`Cannot truncate table '${t.n}' because it is being referenced by a FOREIGN KEY constraint.`)}ex(s,`DELETE FROM ${Q(t.n)}`);changes=0;wrote=true;break}
  case'begin':{const d=TX.get(db)||0;if(!d)ex(s,'BEGIN');TX.set(db,d+1);wrote=true;break}
  case'commit':{const d=TX.get(db)||0;if(!d)throw new TE(3902,s.ln,'The COMMIT TRANSACTION request has no corresponding BEGIN TRANSACTION.');if(d===1)ex(s,'COMMIT');TX.set(db,d-1);break}
  case'rollback':{const d=TX.get(db)||0;if(!d)throw new TE(3903,s.ln,'The ROLLBACK TRANSACTION request has no corresponding BEGIN TRANSACTION.');ex(s,'ROLLBACK');TX.set(db,0);changes=0;break}
  case'declare':for(const v of s.v){const ty=toType(v.ty,badCast);let x=null;if(v.e){const r=b.val({t:'cast',e:v.e,ty:v.ty,tk:{ln:s.ln}});x=ex(s,`SELECT ${r.s}`)[0].values[0][0]}setVar(v.n,ty,null,x)}break;
  case'setv':{const o=vars.get(s.n.toLowerCase());if(!o)throw new TE(137,s.ln,`Must declare the scalar variable "${s.n}".`);const r=b.val(s.e);o.v=ex(s,`SELECT ${r.s}`)[0].values[0][0];break}
  case'print':sets.push({columns:['Messages'],values:ex(s,`SELECT ${b.val(s.e).s}`)[0].values});break;
  case'ctable':ex(s,b.ctable(s));changes=0;wrote=true;break;
  case'cview':{const v=cat.get(s.n.n.toLowerCase());if(v&&!(s.orA&&v.view))throw new TE(2714,s.ln,`There is already an object named '${s.n.n}' in the database.`);const w=b.withs(s.w),r=b.named(s.q,s.n.n,s.cols,{sc:null,sub:1});if(v)ex(s,`DROP VIEW ${Q(v.n)}`);ex(s,`CREATE VIEW ${Q(s.n.n)} AS ${w}${r.s}`);wrote=true;break}
  case'cindex':{const t=b.target(s.tb,s.ln);for(const[c]of s.c)if(!t.cols.some(x=>x.n.toLowerCase()===c.toLowerCase()))throw new TE(1911,s.ln,`Column name '${c}' does not exist in the target table or view.`);ex(s,`CREATE ${s.uq?'UNIQUE ':''}INDEX ${Q(s.n)} ON ${Q(t.n)} (${s.c.map(([c,d])=>Q(c)+d).join(', ')})`);wrote=true;break}
  case'addcol':{const t=b.target(s.n,s.ln);for(const c of s.cols){if(t.cols.some(x=>x.n.toLowerCase()===c.n.toLowerCase()))throw new TE(2705,s.ln,`Column names in each table must be unique. Column name '${c.n}' in table '${t.n}' is specified more than once.`);ex(s,`ALTER TABLE ${Q(t.n)} ADD COLUMN ${b.colSQL(c,t.n,[...t.cols,{n:c.n,ty:toType(c.ty,badType)}],1)}`);if(had.has(t.n.toLowerCase()))pend.push([t.n.toLowerCase(),c.n])}changes=0;wrote=true;break}
  case'dropcol':{const t=b.target(s.n,s.ln);for(const c of s.cols){if(!t.cols.some(x=>x.n.toLowerCase()===c.toLowerCase()))throw new TE(4924,s.ln,`ALTER TABLE DROP COLUMN failed because column '${c}' does not exist in table '${t.n}'.`);ex(s,`ALTER TABLE ${Q(t.n)} DROP COLUMN ${Q(c)}`)}wrote=true;break}
  case'drop':for(const n of s.ns){if(s.k==='INDEX'){ex(s,`DROP INDEX ${s.ife?'IF EXISTS ':''}${Q(n.n)}`);continue}const t=cat.get(n.n.toLowerCase());if(!t||t.view!==(s.k==='VIEW')){if(s.ife)continue;throw new TE(3701,s.ln,`Cannot drop the ${s.k.toLowerCase()} '${n.n}', because it does not exist or you do not have permission.`)}
    for(const x of cat.values())if(!x.view&&x.n!==t.n&&db.exec(`SELECT 1 FROM pragma_foreign_key_list('${x.n}') WHERE lower("table")='${t.n.toLowerCase()}'`).length)throw new TE(3726,s.ln,`Could not drop object '${t.n}' because it is referenced by a FOREIGN KEY constraint.`);ex(s,`DROP ${s.k} ${Q(t.n)}`)}changes=0;wrote=true;break}
  if(s.t!=='declare')vars.set('@@rowcount',{ty:I,v:s.t==='select'&&sets.length?sets[sets.length-1].values.length:changes});
 }catch(e){if(e instanceof TE&&e.n===207)for(const[t,c]of pend)try{db.exec(`ALTER TABLE ${Q(t)} DROP COLUMN ${Q(c)}`)}catch(x){}throw e}
 return{sets,changes,pick:wrote?null:pick,wrote}}
return{run,parse,raw,catalog,TE}})();
