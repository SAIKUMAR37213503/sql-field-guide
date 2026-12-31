/* ---------- SQL Server (T-SQL) layer ----------
   Parses T-SQL, applies SQL Server's rules and messages, and runs the result on the in-browser engine.
   It is a small interpreter: IF, WHILE, TRY…CATCH, procedures, functions, triggers, cursors and dynamic SQL run statement by statement.
   TSQL.run(sql, db) -> {sets:[{columns,values}], msgs, changes, trace}; throws an Error whose message reads like SQL Server's (e.partial holds what ran before it). */
const TSQL=(()=>{
const DB='helpdesk';
const STATE={111:9,153:2,244:2,137:2,195:10,201:4,206:2,515:2,547:0,1087:2,2705:3,3701:5,8144:2,8155:2,10753:3,15023:8,35100:10};
class TE extends Error{constructor(n,line,m,lv,st){super('');this.n=n;this.m=m;this.line=line;this.lv=lv||(n===3701?11:[102,105,109,110,111,113,130,134,137,144,145,147,153,155,156,159,174,189,195,319,1023,1033,1087,4108,4112,4145,10713,10753].includes(n)?15:16);this.st=st??(n===8115?/expression/.test(m)?2:8:n===220?/tinyint/.test(m)?2:1:STATE[n]??1);this.dress()}
 dress(){this.message=(this.n?`Msg ${this.n}, Level ${this.lv}, State ${this.st}, ${this.proc?`Procedure ${this.proc}, `:''}Line ${this.line||1}\n`:'')+this.m;return this}}
const na=(what,line)=>new TE(0,line,`${what} works in SQL Server itself, but this course's in-browser engine can't run it.`);
const RES=new Set('ADD ALL ALTER AND ANY AS ASC AUTHORIZATION BACKUP BEGIN BETWEEN BREAK BROWSE BULK BY CASCADE CASE CHECK CHECKPOINT CLOSE CLUSTERED COALESCE COLLATE COLUMN COMMIT COMPUTE CONSTRAINT CONTAINS CONTAINSTABLE CONTINUE CONVERT CREATE CROSS CURRENT CURRENT_DATE CURRENT_TIME CURRENT_TIMESTAMP CURRENT_USER CURSOR DATABASE DBCC DEALLOCATE DECLARE DEFAULT DELETE DENY DESC DISK DISTINCT DISTRIBUTED DOUBLE DROP DUMP ELSE END ERRLVL ESCAPE EXCEPT EXEC EXECUTE EXISTS EXIT EXTERNAL FETCH FILE FILLFACTOR FOR FOREIGN FREETEXT FREETEXTTABLE FROM FULL FUNCTION GOTO GRANT GROUP HAVING HOLDLOCK IDENTITY IDENTITY_INSERT IDENTITYCOL IF IN INDEX INNER INSERT INTERSECT INTO IS JOIN KEY KILL LEFT LIKE LINENO LOAD MERGE NATIONAL NOCHECK NONCLUSTERED NOT NULL NULLIF OF OFF OFFSETS ON OPEN OPENDATASOURCE OPENQUERY OPENROWSET OPENXML OPTION OR ORDER OUTER OVER PERCENT PIVOT PLAN PRECISION PRIMARY PRINT PROC PROCEDURE PUBLIC RAISERROR READ READTEXT RECONFIGURE REFERENCES REPLICATION RESTORE RESTRICT RETURN REVERT REVOKE RIGHT ROLLBACK ROWCOUNT ROWGUIDCOL RULE SAVE SCHEMA SECURITYAUDIT SELECT SEMANTICKEYPHRASETABLE SEMANTICSIMILARITYDETAILSTABLE SEMANTICSIMILARITYTABLE SESSION_USER SET SETUSER SHUTDOWN SOME STATISTICS SYSTEM_USER TABLE TABLESAMPLE TEXTSIZE THEN TO TOP TRAN TRANSACTION TRIGGER TRUNCATE TRY_CONVERT TSEQUAL UNION UNIQUE UNPIVOT UPDATE UPDATETEXT USE USER VALUES VARYING VIEW WAITFOR WHEN WHERE WHILE WITH WITHIN WRITETEXT'.split(' '));
const START=new Set('SELECT WITH INSERT UPDATE DELETE CREATE ALTER DROP BEGIN COMMIT ROLLBACK DECLARE SET TRUNCATE MERGE EXEC EXECUTE IF WHILE PRINT USE SAVE GRANT REVOKE DENY RETURN BREAK CONTINUE THROW RAISERROR OPEN FETCH CLOSE DEALLOCATE WAITFOR GOTO BACKUP RESTORE BULK DBCC KILL'.split(' '));
const UNSUP={GOTO:'GOTO',BACKUP:'BACKUP',RESTORE:'RESTORE',BULK:'BULK INSERT',DBCC:'DBCC',KILL:'KILL'};

/* ---------- words ---------- */
function lex(s){const T=[];let i=0,ln=1,b0=0,m=0;const n=s.length;const push=o=>{o.ln=o.ln||ln;o.s0=b0;T.push(o)};
 while(i<n){if(T.length>m){T[m].s1=i;m=T.length}b0=i;const c=s[i];
  if(c==='\n'){ln++;i++;continue}if(/[\s\uFEFF]/.test(c)){i++;continue}
  if(c==='-'&&s[i+1]==='-'){while(i<n&&s[i]!=='\n')i++;continue}
  if(c==='/'&&s[i+1]==='*'){let e=i+2;for(let d=1;d;){const a=s.indexOf('/*',e),z=s.indexOf('*/',e);if(z<0)throw new TE(113,ln,"Missing end comment mark '*/'.");if(a>=0&&a<z){d++;e=a+2}else{d--;e=z+(d?2:0)}}ln+=s.slice(i,e).split('\n').length-1;i=e+2;continue}
  if(c==="'"||(/[Nn]/.test(c)&&s[i+1]==="'")){const l0=ln;let j=i+(c==="'"?1:2),v='';for(;;){if(j>=n)throw new TE(105,l0,`Unclosed quotation mark after the character string '${v.slice(0,60)}'.`);if(s[j]==="'"){if(s[j+1]==="'"){v+="'";j+=2;continue}break}if(s[j]==='\n')ln++;v+=s[j++]}i=j+1;push({k:'str',v,ln:l0,nv:c!=="'"});continue}
  if(c==='['||c==='"'){const q=c==='['?']':'"';let j=i+1,v='';for(;;){if(j>=n)throw new TE(105,ln,`Unclosed quotation mark after the character string '${v.slice(0,60)}'.`);if(s[j]===q){if(s[j+1]===q){v+=q;j+=2;continue}break}v+=s[j++]}i=j+1;push({k:'id',v,q:1,u:''});continue}
  if(/^0x[0-9a-f]*/i.test(s.slice(i,i+3))&&c==='0')throw na('Binary values such as 0x1F',ln);
  if(/\d/.test(c)||(c==='.'&&/\d/.test(s[i+1]||''))){const m=/^(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?/.exec(s.slice(i));i+=m[0].length;push({k:'num',v:m[0]});continue}
  if(/[A-Za-z_@#\u00C0-\uD7FF]/.test(c)&&!/[‘’“”]/.test(c)){let j=i+1;while(j<n&&/[\w@#$\u00C0-\uD7FF]/.test(s[j])&&!/[‘’“”]/.test(s[j]))j++;const v=s.slice(i,j);
   if(/^go$/i.test(v)&&/(^|\n)[ \t]*$/.test(s.slice(0,i))&&/^[ \t]*(\r?\n|$)/.test(s.slice(j)))push({k:'op',v:';',go:1});else if(/^go$/i.test(v)&&/(^|\n)[ \t]*$/.test(s.slice(0,i))&&/^[ \t]+\d+[ \t]*(\r?\n|$)/.test(s.slice(j))){const g=/^[ \t]+(\d+)/.exec(s.slice(j));push({k:'op',v:';',go:Math.min(+g[1],50)});j+=g[0].length}else push({k:v[0]==='@'?'var':'id',v,u:v.toUpperCase()});i=j;continue}
  const two=s.slice(i,i+2);if(['<>','<=','>=','!=','!<','!>','+=','-=','*=','/=','%=','||'].includes(two)){push({k:'op',v:two});i+=2;continue}
  if(c==='$'&&/^\$action/i.test(s.slice(i,i+7))){push({k:'id',v:'$action',u:'$ACTION'});i+=7;continue}
  push({k:'op',v:c});i++}
 if(T.length>m)T[m].s1=i;return T}

/* ---------- grammar ---------- */
function parse(sql,mode){const T=lex(sql);let p=0;
 const at=(d=0)=>T[p+d],isK=(w,d=0)=>{const t=T[p+d];return!!t&&t.k==='id'&&!t.q&&t.u===w},isO=(v,d=0)=>{const t=T[p+d];return!!t&&t.k==='op'&&t.v===v};
 const near=t=>{const end=!t;t=t||T[T.length-1]||{v:'',ln:1};if(!end&&t.k==='id'&&!t.q&&RES.has(t.u))return new TE(156,t.ln,`Incorrect syntax near the keyword '${t.v}'.`);
  return new TE(102,t.ln,`Incorrect syntax near '${t.k==='op'&&t.v.length>1&&t.v!=='<>'?t.v[0]:t.v}'.`)};
 const K=(...w)=>{if(w.every((x,i)=>isK(x,i))){const t=T[p];p+=w.length;return t}return null},O=v=>isO(v)?T[p++]:null;
 const needK=(...w)=>{for(const x of w)if(!K(x))throw near(at());return true},needO=v=>{const t=O(v);if(!t)throw near(at());return t};
 const ident=()=>{const t=at();if(!t||t.k!=='id'||(!t.q&&RES.has(t.u)))throw near(t);p++;return t.v};
 const isIdent=(d=0)=>{const t=at(d);return!!t&&t.k==='id'&&(t.q||!RES.has(t.u))};
 const type1=()=>{const t=type();if(/^N?(VAR)?CHAR$/.test(t.n)&&t.a===undefined)t.a=1;return t};
 const list=f=>{const a=[f()];while(O(','))a.push(f());return a};
 const name=()=>{const t=at();if(t&&t.k==='var'){p++;return{n:t.v,ln:t.ln,tv:1}}const a=[ident()];while(isO('.')){p++;if(isO('.'))continue;a.push(ident())}return{n:a[a.length-1],sch:a[a.length-2],ln:t.ln}};
 function type(){const t=at();let n=ident().toUpperCase();if(n==='NATIONAL')n='N'+ident().toUpperCase();if(n==='DOUBLE'||n==='CHARACTER')K('VARYING')||K('PRECISION');const r={n,ln:t.ln,raw:t.v};if(O('(')){const x=at();p++;if(x.u==='MAX')r.a='MAX';else if(x.k==='num')r.a=+x.v;else throw near(x);if(O(',')){const y=at();p++;if(y.k!=='num')throw near(y);r.b=+y.v}needO(')')}return r}
 /* expressions, lowest precedence first */
 const expr=()=>or();
 function or(){let a=and();for(let t;t=K('OR');)a={t:'or',a,b:and(),tk:t};return a}
 function and(){let a=not();for(let t;t=K('AND');)a={t:'and',a,b:not(),tk:t};return a}
 function not(){const t=K('NOT');return t?{t:'not',e:not(),tk:t}:pred()}
 function pred(){if(isK('EXISTS')){const t=at();p++;needO('(');const q=query();needO(')');return{t:'exists',q,tk:t}}
  let a=add();for(;;){const t=at();if(!t)return a;
   if(t.k==='op'&&['=','<>','!=','<','>','<=','>=','!<','!>'].includes(t.v)){p++;const op1=({'!=':'<>','!<':'>=','!>':'<='})[t.v]||t.v;if(isK('ANY')||isK('ALL')||isK('SOME')){const all=isK('ALL');p++;needO('(');const q=query();needO(')');a={t:'any',op:op1,all,e:a,q,tk:t};continue}const b=add();a={t:'cmp',op:({'!=':'<>','!<':'>=','!>':'<='})[t.v]||t.v,a,b,tk:t};continue}
   if(isK('IS')){p++;const neg=!!K('NOT');if(!K('NULL'))throw near(at());a={t:'isnull',e:a,neg,tk:t};continue}
   let neg=false,d=0;if(isK('NOT')&&(isK('IN',1)||isK('LIKE',1)||isK('BETWEEN',1))){neg=true;d=1}
   if(isK('IN',d)){p+=d+1;needO('(');if(isK('SELECT')){const q=query();needO(')');a={t:'in',e:a,q,neg,tk:t}}else{const l=list(add);needO(')');a={t:'in',e:a,l,neg,tk:t}}continue}
   if(isK('LIKE',d)){p+=d+1;const b=add();let esc=null;if(K('ESCAPE'))esc=add();a={t:'like',e:a,p:b,esc,neg,tk:t};continue}
   if(isK('BETWEEN',d)){p+=d+1;const x=add();needK('AND');const y=add();a={t:'between',e:a,x,y,neg,tk:t};continue}
   return a}}
 function add(){let a=mul();for(;;){const t=at();if(t&&t.k==='op'&&['+','-','&','^','|','||'].includes(t.v)){p++;a={t:'bin',op:t.v,a,b:mul(),tk:t}}else return a}}
 function mul(){let a=un();for(;;){const t=at();if(t&&t.k==='op'&&['*','/','%'].includes(t.v)){p++;a={t:'bin',op:t.v,a,b:un(),tk:t}}else return a}}
 function un(){const t=at();if(t&&t.k==='op'&&(t.v==='-'||t.v==='+')){p++;return{t:'un',op:t.v,e:un(),tk:t}}if(t&&t.k==='op'&&t.v==='~'){p++;return{t:'bin',op:'-',a:{t:'un',op:'-',e:un(),tk:t},b:{t:'num',v:'1',tk:t},tk:t}}let e=prim();while(K('COLLATE')){const w=ident();if(/_CS_|_BIN/i.test(w))e={t:'coll',e,tk:t}}return e}
 const FNK=new Set(['LEFT','RIGHT','COALESCE','NULLIF','CONVERT','TRY_CONVERT']);
 function prim(){const t=at();if(!t)throw near();
  if(t.k==='num'){p++;return{t:'num',v:t.v,tk:t}}if(t.k==='str'){p++;return{t:'str',v:t.v,tk:t}}if(t.k==='var'){p++;return{t:'var',n:t.v,tk:t}}
  if(O('(')){if(isK('SELECT')||isK('WITH')){if(isK('WITH'))throw near(at());const q=query();needO(')');return{t:'sub',q,tk:t}}const e=expr();needO(')');return{t:'par',e,tk:t}}
  if(t.k!=='id')throw near(t);
  if(!t.q){
   if(K('NULL'))return{t:'null',tk:t};if(K('CURRENT_TIMESTAMP'))return{t:'fn',n:'GETDATE',args:[],tk:t};
   if(isK('NEXT')&&isK('VALUE',1)&&isK('FOR',2)){p+=3;return{t:'seq',n:name(),tk:t}}if(t.u==='UPDATE'&&isO('(',1)){p+=2;const c=ident();needO(')');return{t:'updcol',c,tk:t}}
   if(['CURRENT_USER','SESSION_USER','SYSTEM_USER','USER'].includes(t.u)&&!isO('.',1)){p++;return{t:'str',v:'dbo',tk:t}}
   if(K('CASE')){const base=isK('WHEN')?null:expr(),wh=[];while(K('WHEN')){const c=expr();needK('THEN');wh.push([c,expr()])}if(!wh.length)throw near(at());const els=K('ELSE')?expr():null;needK('END');return{t:'case',base,wh,els,tk:t}}
   if((t.u==='CAST'||t.u==='TRY_CAST')&&isO('(',1)){p+=2;const e=expr();needK('AS');const ty=type();needO(')');return{t:'cast',e,ty,tr:t.u[0]==='T',tk:t}}
   if((t.u==='CONVERT'||t.u==='TRY_CONVERT')&&isO('(',1)){p+=2;const ty=type();needO(',');const e=expr();const st=O(',')?expr():null;needO(')');return{t:'cast',e,ty,st,tr:t.u[0]==='T',tk:t}}
   if(isO('(',1)&&(!RES.has(t.u)||FNK.has(t.u))){p+=2;const f={t:'fn',n:t.u,raw:t.v,args:[],tk:t};
    if(O('*'))f.star=1;else if(!isO(')')){if(K('DISTINCT'))f.dis=1;else K('ALL');f.args=list(expr)}needO(')');
    if(K('WITHIN')){needK('GROUP');needO('(');needK('ORDER','BY');f.within=list(ord);needO(')')}
    if(isK('OVER')){p++;f.over=over()}return f}}
  const a=[ident()];while(isO('.')){p++;if(O('*'))return{t:'star',q:a[a.length-1],tk:t};a.push(ident())}
  if(a.length>1&&isO('(')){p++;const args=isO(')')?[]:list(()=>isK('DEFAULT')?(p++,{t:'default',tk:t}):expr());needO(')');return{t:'udf',n:a[a.length-1],sch:a[a.length-2],args,tk:t}}
  return{t:'col',n:a[a.length-1],q:a[a.length-2],tk:t}}
 function ord(){const e=expr();const d=K('DESC')?' DESC':(K('ASC'),'');return{e,d}}
 function over(){needO('(');const o={};if(K('PARTITION')){needK('BY');o.part=list(expr)}if(K('ORDER')){needK('BY');o.ord=list(ord)}
  if(isK('ROWS')||isK('RANGE')){const u=at().u;const t=at();p++;const b=()=>{if(K('UNBOUNDED'))return'UNBOUNDED '+(K('PRECEDING')?'PRECEDING':(needK('FOLLOWING'),'FOLLOWING'));if(K('CURRENT')){needK('ROW');return'CURRENT ROW'}const x=at();if(!x||x.k!=='num')throw near(x);p++;if(u==='RANGE')throw new TE(4194,x.ln,'RANGE is only supported with UNBOUNDED and CURRENT ROW window frame delimiters.');return x.v+' '+(K('PRECEDING')?'PRECEDING':(needK('FOLLOWING'),'FOLLOWING'))};
   if(K('BETWEEN')){const x=b();needK('AND');o.fr=`${u} BETWEEN ${x} AND ${b()}`}else o.fr=u+' '+b();if(!o.ord)throw new TE(10756,t.ln,'Window frame with ROWS or RANGE must have an ORDER BY clause.')}
  needO(')');return o}
 /* SELECT */
 let curW=[];
 function withs(){const c=[];if(!isK('WITH'))return c;p++;do{const t=at();const n=ident();let cols=null;if(O('(')){cols=list(ident);needO(')')}needK('AS');needO('(');const q=query();needO(')');c.push({n,cols,q,ln:t.ln})}while(O(','));curW=c;return c}
 function query(){const q={t:'query',b:setop(),ln:at(-1).ln};
  if(K('ORDER')){needK('BY');q.ord=list(ord);if(isK('OFFSET')){const t=at();p++;q.offT=t;q.off=add();if(!K('ROWS')&&!K('ROW'))throw near(at());if(K('FETCH')){if(!K('NEXT')&&!K('FIRST'))throw near(at());q.fet=isK('ROWS')||isK('ROW')?{t:'num',v:'1'}:add();if(!K('ROWS')&&!K('ROW'))throw near(at());needK('ONLY')}}
   else if(isK('FETCH')){throw new TE(153,at().ln,'Invalid usage of the option NEXT in the FETCH statement.')}}
  if(isK('FOR')&&isK('JSON',1)){const t=at();p+=2;const j={m:K('PATH')?'PATH':(needK('AUTO'),'AUTO'),ln:t.ln};while(O(',')){if(K('ROOT')){j.root='root';if(O('(')){j.root=at().v;p++;needO(')')}}else if(K('INCLUDE_NULL_VALUES'))j.nl=1;else{needK('WITHOUT_ARRAY_WRAPPER');j.one=1}}q.json=j}
  if(isK('FOR')&&isK('XML',1)){const t=at();p+=2;if(isK('PATH')&&isO('(',1)&&at(2)&&at(2).k==='str'&&at(2).v===''){p+=4;q.xml=1}else throw na('FOR XML (except PATH(\'\'))',t.ln)}
  if(K('OPTION')){needO('(');let d=1;while(d&&at()){if(d===1&&isK('MAXRECURSION')&&at(1)&&at(1).k==='num'){const m=+at(1).v;if(m>32767)throw new TE(310,at().ln,`The value ${m} specified for the MAXRECURSION option exceeds the allowed maximum of 32767.`);curW.forEach(c=>{c.mx=m})}if(isO('('))d++;if(isO(')'))d--;p++}}
  return q}
 function setop(){let a=setand();for(;;){const t=at();if(isK('UNION')){p++;const all=!!K('ALL');a={t:'set',op:all?'UNION ALL':'UNION',a,b:setand(),ln:t.ln}}else if(isK('EXCEPT')){p++;a={t:'set',op:'EXCEPT',a,b:setand(),ln:t.ln}}else return a}}
 function setand(){let a=core();for(let t;t=K('INTERSECT');)a={t:'set',op:'INTERSECT',a,b:core(),ln:t.ln};return a}
 function core(){if(isO('(')){p++;const b=setop();needO(')');return b.t==='set'?{...b,par:1}:b}
  const t=at();if(!K('SELECT'))throw near(t);const s={t:'select',ln:t.ln};if(K('DISTINCT'))s.dis=1;else K('ALL');
  if(K('TOP')){const x=at();if(O('(')){s.top=expr();needO(')')}else if(x&&(x.k==='num'||x.k==='var')){s.top=prim()}else throw near(x);if(K('PERCENT'))s.pct=1;if(isK('WITH')&&isK('TIES',1)){p+=2;s.ties=1}}
  s.items=list(item);if(K('INTO'))s.into=name();
  if(K('FROM')){s.from=[];do s.from.push(src());while(O(','))}
  if(K('WHERE'))s.where=expr();
  if(isK('GROUP')){p++;needK('BY');const es=[],ix=e=>{const k=JSON.stringify(e,(a,b)=>a==='tk'?undefined:b);let i=es.findIndex(x=>x.k===k);if(i<0){es.push({k,e});i=es.length-1}return i};let special=false;
   const comp=()=>{if(isO('(')&&!isK('SELECT',1)){const save=p;p++;if(O(')'))return[];const a=list(()=>ix(expr()));if(O(')')&&(isO(',')||isO(')')||a.length>1))return a;p=save}return[ix(expr())]};
   const roll=a=>[...a.keys(),a.length].reverse().map(n=>a.slice(0,n).flat()),cube=a=>Array.from({length:1<<a.length},(_,m)=>a.filter((_,i)=>!(m>>(a.length-1-i)&1)).flat());
   const el=()=>{for(const [w,f] of [['ROLLUP',roll],['CUBE',cube]])if(isK(w)&&isO('(',1)){special=true;p+=2;const a=list(comp);needO(')');return f(a)}if(isK('GROUPING')&&isK('SETS',1)){special=true;p+=2;needO('(');const a=list(()=>isK('ROLLUP')||isK('CUBE')?el():[comp()]);needO(')');return a.flat()}return[[ix(expr())]]};
   let sets=list(el).reduce((a,b)=>a.flatMap(x=>b.map(y=>[...x,...y.filter(z=>!x.includes(z))])),[[]]);if(isK('WITH')&&(isK('ROLLUP',1)||isK('CUBE',1))){special=true;sets=(isK('ROLLUP',1)?roll:cube)(sets[0].map(x=>[x]));p+=2}s.group=es.map(x=>x.e);if(special)s.sets=sets}
  if(K('HAVING'))s.having=expr();
  if(isK('WINDOW'))throw na('The WINDOW clause',at().ln);
  return s}
 function item(){const t=at();if(O('*'))return{star:1,tk:t};
  if(t&&t.k==='var'&&at(1)&&at(1).k==='op'&&['=','+=','-=','*='].includes(at(1).v)){const o=at(1).v;p+=2;const e=expr();return{setv:t.v,e:o==='='?e:{t:'bin',op:o[0],a:{t:'var',n:t.v,tk:t},b:{t:'par',e,tk:t},tk:t},tk:t}}
  if(isIdent()&&isO('=',1)){const n=ident();p++;return{e:expr(),as:n,tk:t}}
  const e=expr();if(e.t==='star')return{star:1,q:e.q,tk:t};const r={e,tk:t};
  if(K('AS')){const x=at();if(x&&x.k==='str'){p++;r.as=x.v}else r.as=ident()}else if(isIdent()&&!(at().u==='GO'))r.as=ident();else if(at()&&at().k==='str')r.as=T[p++].v;
  return r}
 const JK=new Set(['JOIN','INNER','LEFT','RIGHT','FULL','CROSS','OUTER','ON','WHERE','PIVOT','UNPIVOT']);
 function alias(){if(K('AS'))return ident();if(isIdent()&&!JK.has(at().u))return ident();return null}
 function hints(){if(isK('WITH')&&isO('(',1)){p+=2;for(let d=1;at()&&d;p++){if(isO('('))d++;if(isO(')'))d--}}}
 function one(){const t=at();
  if(O('(')){if(isK('SELECT')){const q=query();needO(')');const a=alias();if(!a)throw near(at()||T[T.length-1]);let cols=null;if(O('(')){cols=list(ident);needO(')')}return{t:'derived',q,a,cols,ln:t.ln}}
   if(K('VALUES')){const rows=list(()=>{needO('(');const r=list(expr);needO(')');return r});needO(')');const a=alias();if(!a)throw near(at()||T[T.length-1]);needO('(');const cols=list(ident);needO(')');return{t:'vals',rows,a,cols,ln:t.ln}}
   const s=src();needO(')');return{...s,par:1}}
  const n=name();if(isO('(')&&!n.tv){p++;const f={t:'tvf',n,args:isO(')')?[]:list(()=>isK('DEFAULT')?(p++,{t:'default',tk:t}):expr()),ln:t.ln};needO(')');if(isK('WITH')&&isO('(',1)){p+=2;f.with=list(()=>{const c={n:ident(),ty:type()};if(at()&&at().k==='str'){c.path=at().v;p++}if(isK('AS')&&isK('JSON',1)){p+=2;c.json=1}return c});needO(')')}const a=alias();f.a=a||n.n;if(a&&O('(')){f.cols=list(ident);needO(')')}return f}
  const a=alias();hints();return{t:'table',n,a:a||n.n,al:!!a,ln:t.ln}}
 function src(){let l=piv(one());for(;;){const t=at();let kind=null;
  if(K('JOIN')||K('INNER','JOIN'))kind='JOIN';else if(K('CROSS','JOIN'))kind='CROSS JOIN';
  else if((isK('CROSS')||isK('OUTER'))&&isK('APPLY',1)){kind=at().u+' APPLY';p+=2}
  else for(const s of['LEFT','RIGHT','FULL'])if(isK(s)&&(isK('JOIN',1)||isK('OUTER',1))){p++;K('OUTER');needK('JOIN');kind=s+' JOIN';break}
  if(!kind)return l;const r=piv(one());let on=null;if(kind!=='CROSS JOIN'&&!/APPLY/.test(kind)){needK('ON');on=expr()}l={t:'join',kind,l,r,on,ln:t.ln}}}
 function piv(s){if(isK('UNPIVOT')){const t=at();p++;needO('(');const v=ident();needK('FOR');const c=ident();needK('IN');needO('(');const l=list(ident);needO(')');needO(')');const a=alias();if(!a)throw near(at()||T[T.length-1]);return{t:'unpivot',s,v,c,l,a,ln:t.ln}}if(!isK('PIVOT'))return s;const t=at();p++;needO('(');const f=prim();if(f.t!=='fn')throw near(t);needK('FOR');const c=ident();needK('IN');needO('(');const v=list(ident);needO(')');needO(')');const a=alias();if(!a)throw near(at()||T[T.length-1]);return{t:'pivot',s,f,c,v,a,ln:t.ln}}
 /* other statements */
 const cut=a=>sql.slice(T[a].s0,T[p-1].s1);/* expressions in table definitions keep their source text, so a definition can be stored and changed later */
 function check(){needO('(');const a=p;expr();const x=cut(a);needO(')');return x}
 function refs(){const r={n:name()};if(O('(')){r.cols=list(ident);needO(')')}while(isK('ON')&&(isK('DELETE',1)||isK('UPDATE',1))){p++;const w=at().u;p++;let a;if(K('CASCADE'))a='CASCADE';else if(K('SET')){a='SET '+(K('NULL')?'NULL':(needK('DEFAULT'),'DEFAULT'))}else{needK('NO','ACTION');a='NO ACTION'}r[w]=a}return r}
 const clus=()=>{const t=K('CLUSTERED')||K('NONCLUSTERED');return t?t.u:null};
 const sint=()=>{const neg=!!O('-');const x=at();if(!x||x.k!=='num')throw near(x);p++;return neg?-x.v:+x.v};
 function colcon(c){let nm=null;for(;;){if(K('CONSTRAINT')){nm=ident();continue}
  if(K('NOT','NULL'))c.nn=1;else if(K('NULL'))c.nl=1;
  else if(K('IDENTITY')){c.ident=[1,1];if(O('(')){const a=sint();needO(',');c.ident=[a,sint()];needO(')')}}
  else if(K('PRIMARY')){needK('KEY');clus();c.pk=1;c.pkn=nm}else if(K('UNIQUE')){clus();c.uq=1;c.uqn=nm}
  else if(K('DEFAULT')){const a=p;add();c.def=cut(a);c.dfn=nm}
  else if(K('CHECK'))(c.chk=c.chk||[]).push({n:nm,x:check()});
  else if(isK('FOREIGN')){p++;needK('KEY','REFERENCES');c.ref=refs();c.ref.nm=nm}else if(K('REFERENCES')){c.ref=refs();c.ref.nm=nm}
  else if(K('COLLATE'))ident();else return c;nm=null}}
 function coldef(){const t=at();const n=ident();if(K('AS')){needO('(');const a=p;expr();const x=cut(a);needO(')');const per=!!K('PERSISTED');return{n,comp:x,per,ln:t.ln}}return colcon({n,ty:type(),ln:t.ln})}
 const isCon=()=>{const t=at();return!!t&&!t.q&&['CONSTRAINT','PRIMARY','UNIQUE','CHECK','FOREIGN','DEFAULT'].includes(t.u)};
 const ixcol=()=>{const x=ident();return[x,K('DESC')?' DESC':(K('ASC'),'')]};
 function tcon(){let nm=null;if(K('CONSTRAINT'))nm=ident();
  if(isK('PRIMARY')||isK('UNIQUE')){const pk=isK('PRIMARY');p++;if(pk)needK('KEY');clus();needO('(');const c=list(()=>ixcol()[0]);needO(')');return{k:pk?'pk':'uq',n:nm,c}}
  if(K('CHECK'))return{k:'chk',n:nm,x:check()};
  if(K('FOREIGN')){needK('KEY');needO('(');const c=list(ident);needO(')');needK('REFERENCES');return{k:'fk',n:nm,c,r:refs()}}
  if(K('DEFAULT')){const a=p;add();const x=cut(a);needK('FOR');return{k:'df',n:nm,x,c:[ident()]}}throw near(at())}
 function tbody(){const s={cols:[],cons:[],ix:[]};needO('(');do{if(isO(')')&&s.cols.length)break;if(isCon())s.cons.push(tcon());else if(K('INDEX')){const n=ident();clus();needO('(');s.ix.push({n,c:list(ixcol)});needO(')')}else s.cols.push(coldef())}while(O(','));needO(')');return s}
 let first=true;/* CREATE PROCEDURE and friends must open their batch */
 const END=()=>{const t=at();return!t||!!t.go||(t.k==='id'&&!t.q&&(t.u==='END'||t.u==='ELSE'))};
 const term=()=>{const t=at();return END()||isO(';')||(t.k==='id'&&!t.q&&START.has(t.u))};
 function stmts(stop){const out=[];let sep=true;for(;;){while(isO(';')&&!at().go){p++;sep=true}if(stop())return out;if(!at()||at().go)throw near(T[p-1]);
  if(!sep&&isK('WITH'))throw new TE(319,at().ln,"Incorrect syntax near the keyword 'with'. If this statement is a common table expression, an xmlnamespaces clause or a change tracking context clause, the previous statement must be terminated with a semicolon.");
  out.push(stmt());first=false;sep=false;const t=at();if(t&&!term()&&!isO('('))throw near(t)}}
 function stmt(){const t=at();if(!t||t.go)throw near(T[p-1]);const r=stmt0(t);r.ln=t.ln;r.s0=t.s0;r.s1=T[p-1].s1;return r}
 const outc=()=>{if(!isK('OUTPUT'))return null;p++;const o={items:list(item)};if(K('INTO')){o.into=name();if(O('(')){o.cols=list(ident);needO(')')}}return o};
 const setlist=()=>list(()=>{const c=name(),o=at();if(!o||o.k!=='op'||!['=','+=','-=','*=','/=','%='].includes(o.v))throw near(o);p++;if(isK('DEFAULT')){p++;return{c,e:{t:'default'}}}let e=expr();if(o.v!=='=')e={t:'bin',op:o.v[0],a:{t:'col',n:c.n,tk:o},b:{t:'par',e,tk:o},tk:o};return{c,e}});
 const vlist=()=>{needO('(');const r=list(()=>isK('DEFAULT')?(p++,{t:'default'}):expr());needO(')');return r};
 const topn=()=>{if(!K('TOP'))return null;needO('(');const e=expr();needO(')');return e};
 function params(paren){const par=paren?needO('('):O('(');const a=[];if(at()&&at().k==='var')do{const v=at();if(!v||v.k!=='var')throw near(v);p++;K('AS');const q={n:v.v,ty:type1()};if(O('=')){const t=at();if(isO('-')||t.k==='num'||t.k==='str')q.def=un();else if(K('NULL'))q.def={t:'null',tk:t};else throw near(t)}
   for(;;){if(K('OUTPUT')||K('OUT'))q.out=1;else if(isK('READONLY'))throw na('A table-valued parameter',v.ln);else break}a.push(q)}while(O(','));if(par)needO(')');return a}
 const body=()=>{first=false;return stmts(()=>!at()||at().go)};
 function module(t,how){const k=at().u,W=k==='PROC'?'PROCEDURE':k;if(!first)throw new TE(111,t.ln,`'${W==='PROCEDURE'?'CREATE/ALTER':'CREATE'} ${W}' must be the first statement in a query batch.`);p++;const n=name();const r={t:'module',k:W,n,how};const a0=t.s0;
  if(W==='VIEW'){if(O('(')){r.cols=list(ident);needO(')')}if(K('WITH'))list(ident);needK('AS');r.w=withs();r.q=query();if(K('WITH')){needK('CHECK','OPTION');r.chk=1}while(isO(';')&&!at().go)p++;if(at()&&!at().go)throw near(at())}
  else if(W==='PROCEDURE'){r.ps=params();if(K('WITH')){list(()=>{if(K('EXECUTE')){needK('AS');at().k==='str'?p++:ident()}else ident()})}needK('AS');r.b=body();if(!r.b.length)throw near(T[p-1])}
  else if(W==='FUNCTION'){r.ps=params(1);if(!K('RETURNS'))throw near(at());
   if(at()&&at().k==='var'){r.tv=at().v;p++;needK('TABLE');r.tb=tbody()}else if(K('TABLE'))r.inl=1;else r.ret=type1();if(K('WITH'))list(()=>{ident();while(isIdent()||isK('NULL')||isK('ON'))p++});K('AS');
   if(r.inl){needK('RETURN');const par=!!O('(');r.w=withs();r.q=query();if(par)needO(')');while(isO(';')&&!at().go)p++;if(at()&&!at().go)throw near(at())}else{if(!isK('BEGIN'))throw near(at());r.b=body();if(r.b.length!==1)throw near(at()||T[p-1])}}
  else{needK('ON');if(isK('DATABASE')||isK('ALL'))throw na('A DDL trigger',t.ln);r.on=name();if(K('WITH'))list(ident);if(K('INSTEAD')){needK('OF');r.io=1}else if(!K('AFTER'))needK('FOR');r.ev=list(()=>{const x=at();if(!x||!['INSERT','UPDATE','DELETE'].includes(x.u))throw near(x);p++;return x.u});needK('AS');r.b=body();if(!r.b.length)throw near(T[p-1])}
  r.def=sql.slice(a0,T[p-1].s1);return r}
 const callp=()=>{let rv=null;if(at()&&at().k==='var'&&isO('=',1)){rv=at().v;p+=2}const n=name();let args=[];
   if(!term()&&!isK('WITH'))args=list(()=>{let nm=null;if(at()&&at().k==='var'&&isO('=',1)){nm=at().v;p+=2}const x=at();if(!x)throw near();if(K('DEFAULT'))return{nm,df:1};let e;if(x.k==='var'){p++;e={t:'var',n:x.v,tk:x};return{nm,e,out:!!(K('OUTPUT')||K('OUT'))}}if(x.k==='num'||x.k==='str')e=prim();else if(isO('-'))e=un();else if(K('NULL'))e={t:'null',tk:x};else if(isIdent()){e={t:'str',v:ident(),tk:x};if(isO('('))throw near(at())}else throw near(x);
    if(at()&&at().k==='op'&&['+','-','*','/','%'].includes(at().v))throw near(at());return{nm,e}});if(isK('WITH')&&isK('RECOMPILE',1))p+=2;return{t:'exec',n,args,rv}};
 const skip=()=>{while(at()&&!isO(';'))p++};
 /* CREATE/ALTER/DROP ROLE or USER, GRANT, DENY, REVOKE */
 const sec=u=>{const s={t:'sec',u,ln:at(-1).ln};if(u==='CREATE'||u==='ALTER'||u==='DROP'){s.k=at().u;p++;if(u==='DROP'&&K('IF')){needK('EXISTS');s.ife=1}s.n=ident();if(isIdent()&&at().u==='ADD'||isK('ADD')){p++;if(isIdent()){p++;if(isIdent())s.m=ident()}}while(!term()){if(at().u==='LOGIN')s.lg=T[p-1].u==='WITHOUT'?1:at(1)&&at(1).v;p++}return s}
  let on=0;while(at()&&!isO(';')&&!isK('TO')&&!isK('FROM')){if(isK('ON')&&!on){on=1;p++;if(!(isO(':',1)&&isO(':',2))&&at())s.on=name();continue}p++}if(!K('TO')&&!K('FROM'))throw near(at());s.to=list(()=>K('PUBLIC')?'public':ident());while(!term())p++;return s};
 function stmt0(t){if(isO('(')){let q=p;while(T[q]&&T[q].k==='op'&&T[q].v==='(')q++;if(T[q]&&T[q].u==='SELECT')return{t:'select',q:query(),w:[]}}const u=t.k==='id'&&!t.q?t.u:'';
  if(u==='GO')throw new TE(102,t.ln,"Incorrect syntax near 'GO'. GO must be on a line of its own.");if(first&&t.k==='id'&&(t.q||!RES.has(t.u)&&!START.has(t.u)))return callp();if(!u||!START.has(u))throw near(t);if(UNSUP[u])throw na(UNSUP[u],t.ln);
  if(u==='SELECT')return{t:'select',q:query(),w:[]};
  if(u==='WITH'){const w=withs();const k=at();if(!k)throw near();if(k.u==='SELECT')return{t:'select',q:query(),w};if(['INSERT','UPDATE','DELETE','MERGE'].includes(k.u)){const s=stmt0(k);s.w=w;return s}throw near(k)}
  if(u==='INSERT'){p++;K('INTO');const s={t:'insert',n:name(),w:[]};if(isO('(')&&!isK('SELECT',1)){p++;s.cols=list(ident);needO(')')}s.out=outc();
   if(K('VALUES'))s.rows=list(vlist);else if(K('DEFAULT')){needK('VALUES');s.rows=[[]];s.cols=[]}else if(isK('SELECT')||isO('('))s.q=query();else if(isK('EXEC')||isK('EXECUTE'))s.exec=stmt0(at());else throw near(at());return s}
  if(u==='UPDATE'&&isK('STATISTICS',1)){skip();return{t:'note',x:'(Statistics updated. The practice engine doesn’t need them; SQL Server uses them to choose a plan.)'}}
  if(u==='UPDATE'){p++;const top=topn();const s={t:'update',n:name(),w:[],top};needK('SET');s.set=setlist();s.out=outc();if(K('FROM')){s.from=[];do s.from.push(src());while(O(','))}if(K('WHERE'))s.where=expr();return s}
  if(u==='DELETE'){p++;const top=topn();K('FROM');const s={t:'delete',n:name(),w:[],top};s.out=outc();if(K('FROM')){s.from=[];do s.from.push(src());while(O(','))}if(K('WHERE'))s.where=expr();return s}
  if(u==='MERGE'){p++;K('INTO');const s={t:'merge',n:name(),w:[],wh:[]};hints();s.a=K('AS')?ident():isIdent()&&!isK('USING')?ident():s.n.n;needK('USING');s.src=one();needK('ON');s.on=expr();
   while(K('WHEN')){const w={ln:at(-1).ln};if(K('NOT')){needK('MATCHED');w.k='I';if(K('BY')){if(K('SOURCE'))w.k='S';else needK('TARGET')}}else{needK('MATCHED');w.k='M'}if(K('AND'))w.c=expr();needK('THEN');
    if(w.k!=='I'&&K('UPDATE')){needK('SET');w.a='U';w.set=setlist()}else if(w.k!=='I'&&K('DELETE'))w.a='D';else if(w.k==='I'&&K('INSERT')){w.a='I';if(O('(')){w.cols=list(ident);needO(')')}needK('VALUES');w.vals=vlist()}else throw near(at());s.wh.push(w)}
   if(!s.wh.length)throw near(at());s.out=outc();if(!isO(';')||at().go)throw new TE(10713,at(-1).ln,'A MERGE statement must be terminated by a semi-colon (;).');return s}
  if(u==='TRUNCATE'){p++;needK('TABLE');return{t:'truncate',n:name()}}
  if(u==='BEGIN'){p++;if(K('TRAN')||K('TRANSACTION')){if(isIdent()&&!START.has(at().u))ident();return{t:'begin'}}
   if(K('TRY')){const b=stmts(()=>isK('END'));needK('END','TRY');needK('BEGIN','CATCH');const c=stmts(()=>isK('END'));needK('END','CATCH');return{t:'try',b,c}}
   first=false;const b=stmts(()=>isK('END'));if(!b.length)throw near(at());needK('END');return{t:'block',b}}
  if(u==='COMMIT'||u==='ROLLBACK'||u==='SAVE'){p++;let n=null;if(K('TRAN')||K('TRANSACTION')||isK('WORK')&&(p++,1)){if(isIdent()&&!START.has(at().u))n=ident()}else if(u==='SAVE')throw near(at());if(u==='SAVE'&&!n)throw near(at());return{t:u.toLowerCase(),sp:n}}
  if(u==='IF'||u==='WHILE'){p++;first=false;const c=expr(),c1=T[p-1].s1;const a=stmt();let b=null;if(u==='IF'){if(isO(';')&&!at().go&&isK('ELSE',1))p++;if(K('ELSE'))b=stmt()}return{t:u.toLowerCase(),c,c1,a,b}}
  if(u==='BREAK'||u==='CONTINUE'){p++;return{t:u.toLowerCase()}}
  if(u==='RETURN'){p++;return{t:'return',e:term()?null:expr()}}
  if(u==='PRINT'){p++;return{t:'print',e:expr()}}
  if(u==='THROW'){p++;if(term())return{t:'throw'};const a=()=>{const x=at();if(!x||!['num','str','var'].includes(x.k))throw near(x);return prim()};const n=a();needO(',');const m=a();needO(',');return{t:'throw',n,m,st:a()}}
  if(u==='RAISERROR'){p++;needO('(');const a=list(expr);needO(')');if(K('WITH'))list(ident);if(a.length<3)throw near(at(-1));return{t:'raise',a}}
  if(u==='USE'){p++;ident();return{t:'noop'}}
  if(u==='WAITFOR'){p++;const k=ident();const e=prim();return{t:'wait',k,e}}
  if(u==='EXEC'||u==='EXECUTE'){p++;if(O('(')){const e=add();needO(')');return{t:'execs',e}}return callp()}
  if(u==='DECLARE'){p++;if(isIdent()&&isK('CURSOR',1)){const n=ident();p++;while(!isK('FOR')){if(!isIdent())throw near(at());p++}p++;const w=withs();const q=query();if(isK('FOR')){skip()}return{t:'cur',n,q,w}}
   return{t:'declare',v:list(()=>{const v=at();if(!v||v.k!=='var')throw near(v);p++;K('AS');if(K('TABLE'))return{n:v.v,tb:tbody()};return{n:v.v,ty:type1(),e:O('=')?expr():null}})}}
  if(u==='OPEN'||u==='CLOSE'||u==='DEALLOCATE'){p++;return{t:u.toLowerCase(),n:ident()}}
  if(u==='FETCH'){p++;const d=['NEXT','PRIOR','FIRST','LAST'].find(x=>isK(x));if(d){p++;needK('FROM')}else K('FROM');const n=ident();let into=null;if(K('INTO'))into=list(()=>{const v=at();if(!v||v.k!=='var')throw near(v);p++;return v.v});return{t:'fetch',n,d:d||'NEXT',into}}
  if(u==='SET'){p++;const v=at();if(v&&v.k==='var'){p++;const o=at();if(!o||o.k!=='op'||!['=','+=','-=','*=','/=','%='].includes(o.v))throw near(o);p++;let e=expr();if(o.v!=='=')e={t:'bin',op:o.v[0],a:{t:'var',n:v.v,tk:v},b:{t:'par',e,tk:o},tk:o};return{t:'setv',n:v.v,e}}
   if(K('TRANSACTION')){needK('ISOLATION','LEVEL');const a=[];while(!term()||isK('READ'))a.push(T[p++].v.toUpperCase());return{t:'opt',o:'ISOLATION',v:a.join(' ')}}
   if(isIdent()||isK('IDENTITY_INSERT')||isK('STATISTICS')||isK('ROWCOUNT')||isK('TEXTSIZE')){const o=at().u;p++;let n=null;const tb=o==='IDENTITY_INSERT'?name():null;while(at()&&!isK('ON')&&!isK('OFF')&&!isO(';')){if(isO('='))throw near(at());n=T[p++].v}const on=!!K('ON');if(!on)K('OFF');return{t:'opt',o,v:on,tb,n}}throw near(v||t)}
  if(u==='GRANT'||u==='REVOKE'||u==='DENY'){p++;return sec(u)}
  if(u==='CREATE'||u==='ALTER'){const how=u==='CREATE'?(isK('OR',1)&&isK('ALTER',2)?'orA':'new'):'alter';p+=how==='orA'?3:1;const x=at();if(!x)throw near();if(['VIEW','PROC','PROCEDURE','FUNCTION','TRIGGER'].includes(x.u))return module(t,how);
   if(['ROLE','USER','LOGIN'].includes(x.u))return sec(u);if(['DATABASE','SCHEMA','TYPE','SYNONYM','PARTITION','FULLTEXT','STATISTICS','ASSEMBLY'].includes(x.u))throw na(u+' '+x.u,t.ln)}
  if(u==='CREATE'){
   if(K('TABLE')){const n=name();if(isO('(')||at()===undefined||!isK('AS'))return{t:'ctable',n,...tbody()};throw near(at())}
   if(K('SEQUENCE')){const s={t:'cseq',n:name(),st:1,by:1};for(;;){if(K('AS'))type();else if(K('START')){needK('WITH');s.st=sint()}else if(K('INCREMENT')){needK('BY');s.by=sint()}else if(isK('MINVALUE')||isK('MAXVALUE')||isK('CACHE')){p++;sint()}else if(K('CYCLE'));else return s}}
   if(isK('UNIQUE')||isK('INDEX')||isK('CLUSTERED')||isK('NONCLUSTERED')){const uq=!!K('UNIQUE');const cl=clus()==='CLUSTERED';needK('INDEX');const n=ident();needK('ON');const tb=name();needO('(');const c=list(ixcol);needO(')');let inc=[];if(K('INCLUDE')){needO('(');inc=list(ident);needO(')')}let wx=null;if(K('WHERE')){const a=p;expr();wx=cut(a)}if(isK('WITH'))hints();return{t:'cindex',n,tb,c,uq,cl,inc,wx}}
   throw near(at())}
  if(u==='ALTER'){if(!K('TABLE'))throw near(at());const n=name();if(isK('WITH')&&(isK('CHECK',1)||isK('NOCHECK',1)))p+=2;
   if(K('ADD')){if(isCon())return{t:'addcon',n,cons:list(tcon)};const cols=list(coldef);return{t:'addcol',n,cols,wv:!!(isK('WITH')&&isK('VALUES',1)&&(p+=2))}}
   if(K('DROP')){if(K('CONSTRAINT')){const ife=!!(K('IF')&&needK('EXISTS'));return{t:'dropcon',n,ns:list(ident),ife}}K('COLUMN');const ife=!!(K('IF')&&needK('EXISTS'));return{t:'dropcol',n,cols:list(ident),ife}}
   if(K('ALTER')){needK('COLUMN');const c={n:ident(),ty:type()};if(K('NOT','NULL'))c.nn=1;else K('NULL');return{t:'altcol',n,c}}
   if((isK('ENABLE')||isK('DISABLE'))&&isK('TRIGGER',1)){const on=isK('ENABLE');p+=2;return{t:'trgsw',n,on,g:K('ALL')?null:ident()}}
   throw near(at())}
  if(u==='DROP'){p++;const k=at();if(!k)throw near();const W=k.u==='PROC'?'PROCEDURE':k.u;if(['ROLE','USER','LOGIN'].includes(W))return sec('DROP');if(!['TABLE','VIEW','INDEX','PROCEDURE','FUNCTION','TRIGGER','SEQUENCE'].includes(W)){if(['DATABASE','SCHEMA','TYPE'].includes(W))throw na('DROP '+W,t.ln);throw near(k)}p++;const ife=!!(K('IF')&&needK('EXISTS'));const ns=list(name);let on=null;if(W==='INDEX'&&ns[0].sch&&!isK('ON'))on={n:ns[0].sch,ln:t.ln};else if(W==='INDEX'){if(!K('ON'))throw new TE(159,t.ln,'Must specify the table name and index name for the DROP INDEX statement.');on=name()}return{t:'drop',k:W,ns,ife,on}}
  throw near(t)}
 if(mode==='expr'){const e=expr();if(at())throw near(at());return e}
 const twice=l=>{const h=new Set();(function w(l){for(const x of l){if(!x)continue;const n=x.t==='ctable'?x.n:x.t==='select'&&x.q.b.into;if(n&&n.n[0]==='#'){if(h.has(n.n.toLowerCase()))throw new TE(2714,x.ln,`There is already an object named '${n.n}' in the database.`);h.add(n.n.toLowerCase())}if(x.t==='block')w(x.b);else if(x.t==='if'||x.t==='while')w([x.a,x.b]);else if(x.t==='try'){w(x.b);w(x.c)}}})(l)};
 const out=[];let batch=0,cur=[];if(mode==='batches'){while(p<T.length){const g=at().go;if(g){for(let i=1;i<g;i++){batch++;for(const x of cur)out.push({...x,batch})}cur=[];batch++;first=true;p++;continue}
   try{cur=stmts(()=>!at()||at().go);twice(cur)}catch(e){if(!(e instanceof TE))throw e;cur=[{t:'syntax',e,ln:e.line}];while(at()&&!at().go)p++}for(const x of cur){x.batch=batch;out.push(x)}}return out}
 while(p<T.length){if(at().go){for(let i=1;i<at().go;i++){batch++;for(const x of cur)out.push({...x,batch})}cur=[];batch++;first=true;p++;continue}for(const x of stmts(()=>!at()||at().go)){x.batch=batch;out.push(x);cur.push(x)}}
 return out}

/* ---------- types ---------- */
const I={k:'int'},S={k:'str'},D={k:'date'},DT={k:'dt'},DT2={k:'dt',fs:7},F={k:'float'},U={k:'unk'},N={k:'null'},B={k:'bool'};
const dec=(p,s)=>{if(p>38){const i=p-s;s=Math.max(Math.min(s,38-i),Math.min(s,6));p=38}return{k:'dec',p,s}};
const NUM=new Set(['int','bit','dec','float']),RANK={dt:7,date:6,float:5,dec:4,int:3,bit:2,str:1,null:0};
const isN=t=>NUM.has(t.k),WD=['tinyint','smallint','int','bigint'],WIDE=t=>WD.indexOf(t.w||'int');
const LIM={tinyint:[0,255],smallint:[-32768,32767],int:[-2147483648,2147483647]};
const over=(w,v)=>w==='int'?[8115,'Arithmetic overflow error converting expression to data type int.']:[220,`Arithmetic overflow error for data type ${w}, value = ${v}.`];
/* a number written in the query, or null */
const litNum=n=>{while(n&&n.t==='par')n=n.e;const g=n&&n.t==='un'?(n.op==='-'?-1:1):1;if(n&&n.t==='un')n=n.e;while(n&&n.t==='par')n=n.e;return n&&n.t==='num'?g*Number(n.v):null};
const TNAME={int:'int',bit:'bit',dec:'numeric',float:'float',str:'varchar',date:'date',dt:'datetime',unk:'varchar',null:'NULL'};
function toType(t,err){const n=t.n;if(/^(INT|INTEGER)$/.test(n))return I;if(/^(BIG|SMALL|TINY)INT$/.test(n))return{k:'int',w:n.toLowerCase()};if(n==='BIT')return{k:'bit'};if(/^(DECIMAL|NUMERIC|DEC)$/.test(n))return dec(t.a??18,t.b??0);if(/^(MONEY|SMALLMONEY)$/.test(n))return dec(19,4);if(/^(FLOAT|REAL|DOUBLE)$/.test(n))return F;
 if(/^N?(VAR)?CHAR$/.test(n)||n==='CHARACTER')return{k:'str',n:t.a==='MAX'?null:t.a,c:!/VAR/.test(n),nv:n[0]==='N'};if(/^(N?TEXT|UNIQUEIDENTIFIER|XML|SYSNAME)$/.test(n))return S;if(n==='DATE')return D;if(n==='DATETIME2')return{k:'dt',fs:t.a??7};if(/^(DATETIME|SMALLDATETIME|DATETIMEOFFSET)$/.test(n))return DT;if(n==='TIME')return S;throw err(t)}
/* column types are kept in the table definition, spelled so the engine stores them the right way */
function declOf(t){const y=toType(t,badType),n=t.n==='INTEGER'?'INT':t.n;if(y.k==='dec')return n==='MONEY'||n==='SMALLMONEY'?'REAL_'+n:`REAL_DECIMAL(${y.p},${y.s})`;if(y.k==='int'||y.k==='float')return n;if(y.k==='bit')return'BIT_INT';if(y.k==='date')return'DATE_TEXT';if(y.k==='dt')return n+'_TEXT';if(/CHAR/.test(n))return t.a?`${n}(${t.a==='MAX'?-1:t.a})`:n+'(1)';return n+'_TEXT'}
const badType=t=>new TE(2715,t.ln,`Column, parameter, or variable #1: Cannot find data type ${t.raw}.`);
const badCast=t=>new TE(243,t.ln,`Type ${t.raw} is not a defined system type.`);
function fromDecl(d){d=(d||'').toUpperCase();const m=/^([A-Z_0-9]+)(?:\((-?\d+)(?:,\s*(\d+))?\))?/.exec(d);if(!m)return U;let n=m[1];if(n==='REAL_DECIMAL')return dec(+m[2],+m[3]||0);if(/^REAL_/.test(n))return dec(19,4);if(n==='BIT_INT')return{k:'bit'};n=n.replace(/_TEXT$/,'');if(n==='INTEGER')return I;if(n==='DATETIME2'&&!m[2])return DT2;try{const t=toType({n,a:m[2]?(+m[2]<0?'MAX':+m[2]):undefined},()=>0);return t||U}catch(e){return U}}
const showDecl=d=>{d=d||'';const m=/^REAL_DECIMAL(\(.*\))$/.exec(d);return m?'DECIMAL'+m[1]:d.replace(/^REAL_/,'').replace('BIT_INT','BIT').replace(/_TEXT$/,'').replace('(-1)','(MAX)')};

/* ---------- dates ---------- */
const pad=(n,w=2)=>String(n).padStart(w,'0');
const MON=['January','February','March','April','May','June','July','August','September','October','November','December'],DAY=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
function mk(y,mo,d,h=0,mi=0,s=0,ms=0){const t=new Date(Date.UTC(2000,0,1));t.setUTCFullYear(y,mo-1,d);t.setUTCHours(h,mi,s,ms);return t.getUTCFullYear()===y&&t.getUTCMonth()===mo-1&&t.getUTCDate()===d&&h<24&&mi<60&&s<60?t:null}
function pd(s){if(s===null||s===undefined)return null;s=String(s).trim();if(!s)return mk(1900,1,1);/* what an empty text becomes */let m,tm=/^(.*?)(?:[ T](\d{1,2}):(\d{2})(?::(\d{2})(?:\.(\d{1,7}))?)?\s*(AM|PM)?)?$/i.exec(s);const d=tm[1];let y,mo,da;
 if(m=/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/.exec(d))[y,mo,da]=[+m[1],+m[2],+m[3]];else if(m=/^(\d{4})(\d{2})(\d{2})$/.exec(d))[y,mo,da]=[+m[1],+m[2],+m[3]];else if(m=/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/.exec(d))[mo,da,y]=[+m[1],+m[2],+m[3]];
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
/* the way SQL Server writes a DATETIME as text: Mar  4 2025  2:05PM */
const dStd=(d,o)=>`${MON[d.getUTCMonth()].slice(0,3)} ${String(d.getUTCDate()).padStart(2)} ${d.getUTCFullYear()}`+(o?'':` ${String(d.getUTCHours()%12||12).padStart(2)}:${pad(d.getUTCMinutes())}${d.getUTCHours()<12?'AM':'PM'}`);
const grp3=s=>s.replace(/\B(?=(\d{3})+(?!\d))/g,',');
function rnd(x,n){if(!isFinite(x))return x;const s=x<0?-1:1,a=Number(Math.abs(x).toPrecision(15));if(n>=0){const [m,e='0']=String(a).split('e');return s*Number(Math.round(Number(m+'e'+(+e+n)))+'e'+(-n))}const k=10**-n;return s*Math.round(a/k)*k}
const fix=(x,n)=>{const r=rnd(x,n);return r.toFixed(n)};
function nFmt(x,f){const m=/^([NnFfPpCcDd])(\d*)$/.exec(f);if(m){const k=m[1].toUpperCase(),n=m[2]===''?2:+m[2],neg=x<0?'-':'',a=Math.abs(x);const g=(v,n)=>{const[i,d]=fix(v,n).split('.');return grp3(i)+(d?'.'+d:'')};
  if(k==='N')return neg+g(a,n);if(k==='F')return neg+fix(a,n);if(k==='P')return neg+g(a*100,n)+'%';if(k==='C')return x<0?`-$${g(a,n)}`:'$'+g(a,n);return neg+String(Math.round(a)).padStart(m[2]===''?0:n,'0')}
 const pct=/%/.test(f);const v=pct?x*100:x;return f.replace(/[#0,]+(\.[#0]+)?/,z=>{const[i,d='']=z.split('.');const mn=(d.match(/0/g)||[]).length;let[a,b='']=fix(Math.abs(v),d.length).split('.');while(b.length>mn&&b.endsWith('0'))b=b.slice(0,-1);a=a.padStart((i.match(/0/g)||[]).length,'0');if(!/0/.test(i)&&a==='0')a='';return(v<0?'-':'')+(/,/.test(i)?grp3(a):a)+(b?'.'+b:'')})}

/* ---------- functions the engine calls ---------- */
const jparse=j=>{try{return JSON.parse(j)}catch(e){throw X(13609,`JSON text is not properly formatted. Unexpected character is found at position ${(/position (\d+)/.exec(e.message)||[0,0])[1]}.`)}};
const jkeys=p=>{const k=[];const r=/\.(?:"([^"]*)"|([A-Za-z_][\w$]*))|\[(\d+)\]/g;p=String(p).trim().replace(/^(lax|strict)\s+/i,'');if(p[0]!=='$')throw X(13607,`JSON path is not properly formatted. Unexpected character '${p[0]||''}' is found at position 0.`);let m;while(m=r.exec(p))k.push(m[3]!==undefined?+m[3]:m[1]??m[2]);return k};
/* a JSON text as a tree that knows where every value starts (a) and ends (z) */
function jtree(s){jparse(s);s=String(s);let i=0;const ws=()=>{while(/\s/.test(s[i]||''))i++},str=()=>{const a=i++;while(s[i]!=='"'){if(s[i]==='\\')i++;i++}i++;return JSON.parse(s.slice(a,i))};
 return(function val(){ws();const a=i,c=s[i];if(c==='{'||c==='['){const o=c==='{',k=[];i++;ws();while(s[i]!=='}'&&s[i]!==']'){const ks=i;let key=k.length;if(o){key=str();ws();i++}const v=val();k.push({key,ks,v});ws();if(s[i]===','){i++;ws()}}i++;return{t:o?5:4,a,z:i,k,s}}
  if(c==='"'){const v=str();return{t:1,a,z:i,v,s}}while(i<s.length&&!/[\s,\]}]/.test(s[i]))i++;return{t:c==='n'?0:c==='t'||c==='f'?3:2,a,z:i,s}})()}
const jkid=(x,k)=>{const h=x&&x.k&&(x.t===4)===(typeof k==='number')?x.k.find(y=>y.key===k):null;return h?h.v:undefined};
const jnode=(j,p)=>jkeys(p).reduce(jkid,jtree(j)),jtext=x=>!x||x.t===0?null:x.t===1?x.v:x.s.slice(x.a,x.z);
const jq=v=>JSON.stringify(v).replace(/\//g,'\\/');
const X=(n,m)=>`@@${n}@@${m}`;let RLN=0;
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
 __irg:(x,w,tr,sv)=>{if(x===null)return null;const v=typeof x==='number'?Math.trunc(x):Number(x),[a,b]=LIM[w];if(v>=a&&v<=b)return v;if(tr)return null;if(sv)throw X(w==='int'?248:244,w==='int'?`The conversion of the varchar value '${x}' overflowed an int column.`:`The conversion of the varchar value '${x}' overflowed an ${w==='tinyint'?'INT1':'INT2'} column. Use a larger integer column.`);throw X(...over(w,v))},
 __fail:(n,m)=>{throw X(n,m)},
 __trunc:(x,n)=>{if(x===null||n===null)return null;const k=10**n;return Math.trunc(Number((x*k).toPrecision(15)))/k},
 __dec:(x,p,s,tr,f)=>{if(x===null)return null;const r=rnd(+x,s);if(Math.abs(r)>=10**(p-s)){if(tr)return null;throw X(8115,`Arithmetic overflow error converting ${f||'numeric'} to data type numeric.`)}return r},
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
 __isdate:s=>s!==null&&String(s).trim()&&pd(s)?1:0,__isnum:s=>s!==null&&(typeof s==='number'||/^\s*[+-]?(\d+\.?\d*|\.\d+)\s*$/.test(s))?1:0,
 __dts:(d,fs)=>{if(d===null)return null;d=need(d);return fs<0?dStd(d):isoT(d).slice(0,19)+(fs?'.'+(isoT(d).slice(20)+'0000').slice(0,fs):'')},
 __dfmt:(d,f)=>d===null||f===null?null:dFmt(need(d),f),__nfmt:(x,f)=>x===null||f===null?null:nFmt(+x,f),
 __dconv:(d,st,n)=>{if(d===null)return null;d=need(d);const f=({1:'MM/dd/yy',23:'yyyy-MM-dd',101:'MM/dd/yyyy',102:'yyyy.MM.dd',103:'dd/MM/yyyy',104:'dd.MM.yyyy',105:'dd-MM-yyyy',106:'dd MMM yyyy',107:'MMM dd, yyyy',108:'HH:mm:ss',110:'MM-dd-yyyy',111:'yyyy/MM/dd',112:'yyyyMMdd',113:'dd MMM yyyy HH:mm:ss:fff',120:'yyyy-MM-dd HH:mm:ss',121:'yyyy-MM-dd HH:mm:ss.fff',126:'yyyy-MM-ddTHH:mm:ss',0:'0',100:'0'})[st];if(!f)throw X(281,`${st} is not a valid style number when converting from date to a character string.`);if(f==='0')return dStd(d,n<0);/* n<0: a DATE, which has no time to show */if(n<0&&/HH/.test(f))return dFmt(d,f.replace(/[ T]?HH.*$/,''));return st===126?iso(d)+'T'+isoT(d).slice(11,19)+(isoT(d).slice(20)==='000'?'':isoT(d).slice(19)):dFmt(d,f)},
 __like:(s,p,e)=>{if(s===null||p===null)return null;let r='';for(let i=0;i<p.length;i++){const c=p[i];if(e&&c===e&&i+1<p.length){r+=p[++i].replace(/[.*+?^${}()|[\]\\]/g,'\\$&');continue}if(c==='%')r+='[\\s\\S]*';else if(c==='_')r+='[\\s\\S]';else if(c==='['){const j=p.indexOf(']',i+1);if(j<0){r+='\\[';continue}let b=p.slice(i+1,j).replace(/\\/g,'\\\\');r+='['+b+']';i=j}else r+=c.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')}return new RegExp('^'+r+'$','i').test(String(s))?1:0},
 __chidx:(a,s,n)=>{if(a===null||s===null)return null;return String(s).toLowerCase().indexOf(String(a).toLowerCase(),Math.max((n||1)-1,0))+1},
 __pat:(p,s)=>{if(p===null||s===null)return null;s=String(s);const a=p.startsWith('%'),z=p.endsWith('%'),c=p.slice(a?1:0,z?-1:undefined);for(let i=0;i<=(a?s.length-1:0);i++)if(FN.__like(s.slice(i),c+(z?'%':''),null))return i+1;return 0},
 __repl:(s,a,b)=>s===null||a===null||b===null?null:a===''?s:String(s).replace(new RegExp(String(a).replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),'gi'),()=>b),
 __right:(s,n)=>s===null||n===null?null:n<=0?'':String(s).slice(-n),__sub:(s,a,n)=>{if(s===null||a===null||n===null)return null;const e=a-1+n;return String(s).slice(Math.max(a-1,0),Math.max(e,0))},
 /* one more round of a recursive CTE; 0 means no limit in SQL Server, but a browser needs one */
 __rlv:(d,m)=>{if(d===0)RLN=0;if(m&&d>=m)throw X(530,`The statement terminated. The maximum recursion ${m} has been exhausted before statement completion.`);if(++RLN>200000||d>=32767)throw X(0,'This recursive query kept adding rows, so it was stopped. Check the WHERE in its second part.');return d+1},
 __rep:(s,n)=>{if(s===null||n===null||n<0)return null;s=String(s);return s.repeat(Math.min(n,Math.ceil(8000/(s.length||1)))).slice(0,8000)},__stuff:(s,a,n,r)=>s===null||a===null||n===null||a<1||a>String(s).length?null:String(s).slice(0,a-1)+(r??'')+String(s).slice(a-1+n),
 __rev:s=>s===null?null:[...String(s)].reverse().join(''),
 __m:(f,x,y)=>{if(x===null||(f==='pow'&&y===null))return null;const r=({ceil:Math.ceil,floor:Math.floor,sqrt:Math.sqrt,pow:Math.pow,sign:Math.sign,sq:v=>v*v,exp:Math.exp,log:Math.log,log10:Math.log10})[f](x,y);if(Number.isNaN(r)||!isFinite(r))throw X(3623,'An invalid floating point operation occurred.');return r},
 __len:(s,n,t,c)=>{if(s!==null&&String(s).length>n)throw X(2628,`String or binary data would be truncated in table '${DB}.dbo.${t}', column '${c}'. Truncated value: '${String(s).slice(0,n)}'.`);return s},
 __pct:(q,j,disc)=>{const a=JSON.parse(j).filter(v=>v!==null).sort((x,y)=>x<y?-1:x>y?1:0);if(!a.length)return null;if(disc)return a[Math.max(Math.ceil(q*a.length)-1,0)];const k=q*(a.length-1),i=Math.floor(k);return+(a[i]+(k-i)*((a[i+1]??a[i])-a[i])).toPrecision(15)},
 __split:(s,d)=>{if(s===null||d===null)return'[]';return JSON.stringify(String(s).split(d).map((x,i)=>[x,i+1]))},
 __series:(a,b,st)=>{if(a===null||b===null)return'[]';if(st===0)throw X(4199,"Argument value 0 is invalid for argument 3 of generate_series function.");const o=[];for(let i=a;st>0?i<=b:i>=b;i+=st){o.push([i]);if(o.length>100000)throw X(0,'GENERATE_SERIES made more than 100,000 rows, so it was stopped.')}return JSON.stringify(o)},
 __ojson:(j,p,w)=>{if(j===null)return'[]';const v=jnode(j,p);if(!v||!v.k)return'[]';if(!w)return JSON.stringify(v.k.map(y=>[String(y.key),jtext(y.v),y.v.t]));
  w=JSON.parse(w);const rows=v.t===4?v.k.map(y=>y.v):[v];return'['+rows.map(r=>'['+w.map(c=>{const x=jkeys(c.p).reduce(jkid,r),t=jtext(x);if(t===null)return'null';if(c.j)return x.k?JSON.stringify(t):'null';if(x.k)return'null';if(c.k==='int'){if(x.t===3)return t==='true'?'1':'0';const n=Number(t);if(Number.isNaN(n))throw cvErr(t,'int');return String(Math.trunc(n))}if(c.k==='bit')return t==='true'||t==='1'?'1':'0';if(c.k==='dec'||c.k==='float'){const n=Number(t);return Number.isInteger(n)?n+'.0':String(c.s!=null?rnd(n,c.s):n)}if(c.k==='date')return JSON.stringify(iso(need(t)));if(c.k==='dt')return JSON.stringify(isoT(need(t)));return JSON.stringify(t)}).join(',')+']').join(',')+']'},
 __jval:(j,p)=>{if(j===null||p===null)return null;const x=jnode(j,p);return!x||x.k?null:jtext(x)},
 __jq:(j,p)=>{if(j===null)return null;const x=jnode(j,p||'$');return x&&x.k?jtext(x):null},
 __isjson:j=>{if(j===null)return null;try{const v=JSON.parse(j);return v&&typeof v==='object'?1:0}catch(e){return 0}},
 /* f: 1 the value is JSON itself, 2 a BIT, 3 a number already written out */
 __jmod:(j,p,v,f)=>{if(j===null)return null;j=String(j);const add=/^\s*append\s+/i.test(p),k=jkeys(String(p).replace(/^\s*append\s+/i,'')),t=jtree(j);if(!k.length&&!add)return j;const o=v===null?'null':f===1||f===3?String(v):f===2?(v?'true':'false'):typeof v==='number'?String(v):jq(String(v)),cut=(a,z,x)=>j.slice(0,a)+x+j.slice(z),last=k.pop();
  let x=k.reduce(jkid,t);if(add&&last!==undefined)x=jkid(x,last);if(!x||!x.k)return j;const put=y=>{const e=x.k[x.k.length-1];return e?cut(e.v.z,e.v.z,','+y):cut(x.z-1,x.z-1,y)};if(add)return x.t===4?put(o):j;
  const i=x.k.findIndex(y=>y.key===last),h=x.k[i];if(h){if(v!==null||x.t===4)return cut(h.v.a,h.v.z,o);if(i)return cut(x.k[i-1].v.z,h.v.z,'');return cut(h.ks,x.k[1]?j.indexOf(',',h.v.z)+1:h.v.z,'')}
  return x.t===5&&typeof last==='string'&&v!==null?put(jq(last)+':'+o):j},
 __forjson:(r,o)=>{const rows=JSON.parse(r);if(!rows.length)return null;o=JSON.parse(o);const show=t=>'{'+Object.entries(t).map(([k,x])=>jq(k)+':'+(typeof x==='string'?x:show(x))).join(',')+'}';
  const one=(x,i)=>{if(x===null)return'null';const k=o.k[i];if(o.js[i])return String(x);if(k==='bit')return x?'true':'false';if(typeof x!=='number')return jq(k==='dt'?String(x).replace(' ','T').replace(/\.0+$/,'').replace(/(\.\d*?)0+$/,'$1'):String(x));if(k==='float')return x.toExponential(15).replace(/e([+-])(\d+)$/,(_,g,d)=>'e'+g+d.padStart(3,'0'));return o.sc[i]!=null?fix(o.sc[i]>5?Math.trunc(x*1e6+(x<0?-1e-6:1e-6))/1e6:x,o.sc[i]):String(x)};
  const a=rows.map(v=>{const t={};o.c.forEach((c,i)=>{if(v[i]===null&&!o.nl)return;const ks=o.p?c.split('.'):[c];let y=t;for(const k of ks.slice(0,-1))y=y[k]=y[k]||{};y[ks[ks.length-1]]=one(v[i],i)});return show(t)}),s=o.one?a.join(','):'['+a.join(',')+']';return o.root?`{${jq(o.root)}:${s}}`:s},
 __quote:(s,q)=>{if(s===null)return null;const a=q||'[',m={'[':'[]',']':'[]','"':'""',"'":"''",'(':'()',')':'()'}[a];return m?m[0]+String(s).split(m[1]).join(m[1]+m[1])+m[1]:null},
 __parse:(s,n)=>{if(s===null||n===null)return null;const a=String(s).split('.').reverse();return a.length>4||n<1?null:a[n-1]||null},
 __sdx:s=>{if(s===null)return null;s=String(s).toUpperCase().replace(/^\s+/,'');if(!/^[A-Z]/.test(s))return'0000';const c=x=>({B:1,F:1,P:1,V:1,C:2,G:2,J:2,K:2,Q:2,S:2,X:2,Z:2,D:3,T:3,L:4,M:5,N:5,R:6})[x]||0;let o=s[0],l=c(s[0]);for(const x of s.slice(1)){if(!/[A-Z]/.test(x))break;if(x==='H'||x==='W')continue;const k=c(x);if(k&&k!==l)o+=k;l=k}return(o+'000').slice(0,4)},
 __sdd:(a,b)=>a===null||b===null?null:[...a].filter((x,i)=>x===b[i]).length,
 __asc:s=>s===null||s===''?null:String(s).codePointAt(0),__chr:n=>n===null?null:String.fromCodePoint(n),__trans:(s,a,b)=>s===null||a===null||b===null?null:[...String(s)].map(c=>{const i=a.indexOf(c);return i<0?c:b[i]}).join(''),
 __newid:()=>'XXXXXXXX-XXXX-4XXX-AXXX-XXXXXXXXXXXX'.replace(/X/g,()=>'0123456789ABCDEF'[Math.random()*16|0]),__rand:()=>Math.random(),
 __oid:n=>{if(n===null)return null;let h=0;for(const c of String(n).toLowerCase())h=(h*31+c.charCodeAt(0))%900000007;return h+100000},
 __dec2:(x,s)=>x===null?null:rnd(+x,s),
 __sd:(j,m)=>{const a=JSON.parse(j).filter(v=>v!==null),n=a.length;const p=m.endsWith('p');if(!n||(!p&&n<2))return null;const u=a.reduce((x,y)=>x+y,0)/n,v=a.reduce((x,y)=>x+(y-u)**2,0)/(p?n:n-1);return m[0]==='s'?Math.sqrt(v):v}
};
const REG=new WeakMap();
const FNDB={
 __ident:db=>t=>{const z=ses(db),c=catalog(db).get(t).cols.find(c=>c.id);const v=(z.id.get(t)??c.id[0]-c.id[1])+c.id[1];z.id.set(t,v);z.last=v;return v},
 __seq:db=>n=>{const z=ses(db),o=catalog(db).objs.get(n);const v=z.sq.has(n)?z.sq.get(n)+o.by:o.st;z.sq.set(n,v);return v},
 __getv:db=>n=>ses(db).fr.vars.get(n).v,__setv:db=>(n,v)=>{ses(db).fr.vars.get(n).v=v;return v}};
function arm(db,sql){let have=REG.get(db);if(!have)REG.set(db,have=new Set());for(const n of new Set(sql.match(/__[a-z0-9]+(?=\()/g)||[]))if(!have.has(n)){if(FN[n])db.create_function(n,FN[n]);else if(FNDB[n])db.create_function(n,FNDB[n](db));else continue;have.add(n)}}
/* results are collected in memory, so a query that returns a huge number of rows is stopped */
const MAXROWS=200000;
const raw=(db,sql)=>{arm(db,sql);const out=[];for(const st of db.iterateStatements(sql)){try{let v=null;while(st.step()){if(!v)out.push({columns:st.getColumnNames(),values:v=[]});if(v.push(st.get())>MAXROWS)throw X(0,`This query returned more than ${MAXROWS.toLocaleString('en')} rows, so it was stopped. Add TOP to see some of them, or COUNT(*) to count them.`)}}catch(e){try{st.free()}catch(x){}throw e}}return out};

/* A stopwatch inside the engine. SQLite can call a function every few thousand steps and stops when it returns 1, but this build has no
   call to switch that on. The three fields that hold it are set directly instead: their place is fixed for this exact version of SQLite.
   It is tried on a throwaway database first, and stays off if the version or the outcome is different. */
const LIMIT=3000,WATCH={v:'3.54.1',at:380};let DL=Infinity,HIT=false,WF=null;
const sw=(SQL,db,f)=>SQL.writeArrayToMemory(new Uint8Array(new Uint32Array([f,0,20000]).buffer),db.db+WATCH.at);
function watch(SQL,db){if(WF===null){WF=0;let t;try{t=new SQL.Database();if(typeof t.db==='number'&&SQL.writeArrayToMemory&&SQL.addFunction&&t.exec('SELECT sqlite_version()')[0].values[0][0]===WATCH.v){let n=0,test=true,e='';
   const f=SQL.addFunction(()=>{if(test)return++n===2?1:0;if(performance.now()<=DL)return 0;DL=Infinity;HIT=true;return 1},'ii');sw(SQL,t,f);
   try{t.exec('WITH RECURSIVE c(x) AS (SELECT 1 UNION ALL SELECT x + 1 FROM c WHERE x < 50000) SELECT COUNT(*) FROM c')}catch(x){e=String(x.message)}test=false;if(n===2&&/interrupt/i.test(e))WF=f}}catch(x){}try{t.close()}catch(x){}}
 if(WF)sw(SQL,db,WF);return!!WF}

/* ---------- catalog ---------- */
function catalog(db){const z=ses(db),v=db.exec('PRAGMA schema_version')[0].values[0][0]+'/'+z.ov;if(z.cat&&z.cv===v)return z.cat;const c=new Map();c.objs=new Map();c.spec=new Map();c.ix=[];c.pr=new Map();c.db=db;
 if(db.exec("SELECT 1 FROM sqlite_master WHERE name='__obj'").length)for(const [k,n,j] of (db.exec('SELECT k, n, j FROM __obj ORDER BY rowid')[0]||{values:[]}).values){const o=JSON.parse(j);if(k==='U')c.spec.set(n,o);else if(k==='IX')c.ix.push(o);else if(k==='PR')c.pr.set(n,o);else c.objs.set(n,{k,...o,get ast(){return astOf(o.def)}})}
 for(const [t,n,ty,nn,df,pk] of (raw(db,"SELECT m.name, p.name, p.type, p.\"notnull\", p.dflt_value, p.pk FROM sqlite_master m JOIN pragma_table_xinfo(m.name) p WHERE m.type = 'table' AND m.name NOT LIKE 'sqlite_%' AND m.name NOT LIKE '\\_\\_%' ESCAPE '\\' AND p.hidden <> 1 ORDER BY m.rowid, p.cid")[0]||{values:[]}).values){const l=t.toLowerCase(),sp=c.spec.get(l);if(!c.has(l))c.set(l,{n:t,view:false,cols:[]});const d=sp&&sp.cols.find(x=>x.n===n),lp=sp&&sp.cons.some(k=>k.k==='pk'&&k.c.includes(n));c.get(l).cols.push({n,ty:fromDecl(ty),decl:showDecl(ty),nn:!!nn||!!pk,df,pk:pk||(lp?1:0),id:d&&d.ident||null,comp:!!(d&&d.comp)})}
 for(const [n,o] of c.objs)if(o.k==='V'){let m=null;c.set(n,{n:o.n,view:true,k:'V',def:o.def,get ast(){return astOf(o.def)},get cols(){return m||(m=binder(c,new Map(),{db}).view(this).cols)}})}
 z.cat=c;z.cv=v;return c}

/* ---------- T-SQL -> engine SQL ---------- */
const Q=n=>'`'+n.replace(/`/g,'``')+'`',L=s=>{s=String(s);if(s.length>5e6)throw new TE(0,1,'A text grew to more than 5 million characters, so the script was stopped.');return"'"+s.replace(/'/g,"''")+"'"};
const AGG=new Set(['COUNT','COUNT_BIG','SUM','AVG','MIN','MAX','STRING_AGG','STDEV','STDEVP','VAR','VARP','APPROX_COUNT_DISTINCT']);
const WIN=new Set(['ROW_NUMBER','RANK','DENSE_RANK','NTILE','LAG','LEAD','FIRST_VALUE','LAST_VALUE','PERCENT_RANK','CUME_DIST','PERCENTILE_CONT','PERCENTILE_DISC']);
function kids(n){switch(n.t){case'or':case'and':case'cmp':case'bin':return[n.a,n.b];case'not':case'isnull':case'par':case'un':case'cast':case'any':return[n.e];case'udf':return n.args;case'in':return[n.e,...(n.l||[])];case'like':return[n.e,n.p];case'between':return[n.e,n.x,n.y];case'case':return[n.base,...n.wh.flat(),n.els].filter(Boolean);case'fn':return[...n.args,...(n.over?[...(n.over.part||[]),...(n.over.ord||[]).map(o=>o.e)]:[])]}return[]}
const hasAgg=n=>!n?false:n.t==='fn'&&AGG.has(n.n)&&!n.over?true:kids(n).some(hasAgg);
const hasWin=n=>!n?false:n.t==='fn'&&n.over?true:kids(n).some(hasWin);
const bad=t=>t.k==='id'&&!t.q&&RES.has(t.u)?new TE(156,t.ln,`Incorrect syntax near the keyword '${t.v}'.`):new TE(102,t.ln,`Incorrect syntax near '${t.v==='<>'?'<':t.v[0]&&t.k==='op'?t.v[0]:t.v}'.`);

function binder(cat,vars,EX={}){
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
 /* SQL Server compares text without looking at case, and ignores spaces at the end. Columns carry that rule; computed text gets it here */
 const plain=s=>/^(`[^`]+`\.)?`[^`]+`$/.test(s)||/COLLATE (NOCASE|BINARY)\)$/.test(s)||/^(NULL|-?[\d.]+)$/.test(s);
 const ci=r=>r.ty.k==='str'&&!r.js&&!plain(r.s)?`((${r.s}) COLLATE NOCASE)`:r.s;
 const rt=(r,n)=>{const v=litOf(n);return v!==null&&/ $/.test(v)?{...r,s:L(v.replace(/ +$/,''))}:r};
 function toDate(r,node,k){if(r.ty.k===k||r.ty.k==='null')return r.s;if(r.ty.k==='date'||r.ty.k==='dt')return`__todate(${r.s},'${k}')`;const v=litOf(node);if(v!==null){const d=pd(v);if(!d)throw new TE(241,ln(node),'Conversion failed when converting date and/or time from character string.');return L(k==='date'&&/^\s*[^ T]+\s*$/.test(v)?iso(d):k==='date'?iso(d):isoT(d))}
  if(isN(r.ty))throw new TE(206,ln(node),`Operand type clash: ${TNAME[r.ty.k]} is incompatible with ${k==='date'?'date':'datetime2'}`);return`__todate(${r.s},'${k}')`}
 function toNum(r,node,k){if(isN(r.ty)||r.ty.k==='null')return r.s;const v=litOf(node);if(v!==null){const z=v.trim();if(!(k==='int'||k==='bit'?/^[+-]?\d+$/:/^[+-]?(\d+\.?\d*|\.\d+)$/).test(z||'0'))throw k==='int'||k==='bit'?new TE(245,ln(node),`Conversion failed when converting the varchar value '${v}' to data type int.`):new TE(8114,ln(node),'Error converting data type varchar to numeric.');return z||'0'}
  if(r.ty.k==='date'||r.ty.k==='dt')throw new TE(206,ln(node),`Operand type clash: ${r.ty.k==='dt'?'datetime2':'date'} is incompatible with ${TNAME[k]}`);if(r.ty.k==='unk')return r.s;return k==='int'||k==='bit'?`CAST(__num(${r.s},'int') AS INTEGER)`:`__num(${r.s},'dec')`}
 function toStr(r){const k=r.ty.k;if(k==='str'||k==='null')return r.s;if(k==='dec')return`__decs(${r.s},${r.ty.s})`;if(k==='date')return r.s;if(k==='dt')return`__dts(${r.s},${r.ty.fs??-1})`;return`CAST(${r.s} AS TEXT)`}
 const toDec=(r,node)=>{if(r.ty.k!=='int'&&r.ty.k!=='bit')return r.s;return/^-?\d+$/.test(r.s)?r.s+'.0':`CAST(${r.s} AS REAL)`};
 function coerce(r,node,ty){if(ty.k==='date'||ty.k==='dt')return toDate(r,node,ty.k);if(ty.k==='dec'||ty.k==='float')return isN(r.ty)?toDec(r,node):(z=>/^[+-]?\d+$/.test(z)?z+'.0':z)(toNum(r,node,ty.k));if(ty.k==='int'||ty.k==='bit')return toNum(r,node,'int');if(ty.k==='str')return toStr(r);return r.s}
 function unify(rs){let best=N;for(const r of rs){if(r.ty.k==='unk')return U;if(RANK[r.ty.k]>RANK[best.k]||r.ty.k==='int'&&best.k==='int'&&WIDE(r.ty)>WIDE(best))best=r.ty;else if(r.ty.k==='dec'&&best.k==='dec')best=dec(Math.max(best.p-best.s,r.ty.p-r.ty.s)+Math.max(best.s,r.ty.s),Math.max(best.s,r.ty.s));else if(r.ty.k==='str'&&best.k==='str')best={k:'str',n:best.n&&r.ty.n?Math.max(best.n,r.ty.n):undefined}}
  if(best.k==='dec'&&rs.some(r=>r.ty.k==='int'))best=dec(Math.max(best.p,10+best.s),best.s);return best}
 const asDec=t=>t.k==='dec'?t:t.k==='bit'?{p:1,s:0}:{p:10,s:0};
 function arith(op,a,b,A,Bn){if(a.k==='float'||b.k==='float')return F;if(a.k!=='dec'&&b.k!=='dec')return a.w==='bigint'||b.w==='bigint'?{k:'int',w:'bigint'}:I;const lit=(t,n)=>{while(n&&n.t==='par')n=n.e;return n&&n.t==='num'&&t.k==='int'?{p:n.v.length,s:0}:asDec(t)};const x=lit(a,A),y=lit(b,Bn);
  if(op==='*')return dec(x.p+y.p+1,x.s+y.s);if(op==='/'){const s=Math.max(6,x.s+y.p+1);return dec(x.p-x.s+y.s+s,s)}if(op==='%')return dec(Math.min(x.p-x.s,y.p-y.s)+Math.max(x.s,y.s),Math.max(x.s,y.s));return dec(Math.max(x.s,y.s)+Math.max(x.p-x.s,y.p-y.s)+1,Math.max(x.s,y.s))}

 /* ctx: {sc scope, pl place, grp Set|null, inAgg, inWin, bare} */
 const val=(n,c)=>{const r=gen(n,c);if(r.ty.k==='bool')throw r.bt?bad(r.bt):new TE(102,ln(n),"Incorrect syntax near '='.");return r};
 const cond=(n,c)=>{const r=gen(n,c);if(r.ty.k!=='bool')throw new TE(4145,ln(n),`An expression of non-boolean type specified in a context where a condition is expected, near '${n.tk?n.tk.v:''}'.`);return r};
 function gen(n,c){if(n.t==='raw')return{s:n.s,ty:n.ty||B};
  if(c.grp&&!c.inAgg&&!['num','str','null','var','par','and','or','not'].includes(n.t)&&!(n.t==='fn'&&(AGG.has(n.n)||n.over))){let k=null;try{k=gen(n,{...c,grp:null,pl:'probe'})}catch(e){}if(k&&c.grp.has(k.s.toLowerCase()))return c.gnull&&c.gnull.has(k.s.toLowerCase())?{...k,s:'NULL'}:k}
  const G=x=>val(x,c);
  switch(n.t){
  case'num':{if(/[eE]/.test(n.v))return{s:n.v,ty:F};if(!/\./.test(n.v))return+n.v>2147483647?{s:n.v+'.0',ty:dec(n.v.length,0)}:{s:n.v,ty:I};const[a,b='']=n.v.split('.');return{s:(a||'0')+'.'+(b||'0'),ty:dec(Math.max((a.replace(/^0+/,'')+b).length,1),b.length)}}
  case'str':return{s:L(n.v),ty:{k:'str',n:n.v.length,nv:!!(n.tk&&n.tk.nv)}};
  case'null':return{s:'NULL',ty:N};
  case'par':{const r=gen(n.e,c);return{...r,s:`(${r.s})`}}
  case'var':{if(n.n.startsWith('@@')){const v=EX.sys&&EX.sys(n.n.toLowerCase());if(v===undefined)throw na(n.n,ln(n));return v===null?{s:'NULL',ty:I}:typeof v==='number'?{s:String(v),ty:I}:{s:L(v),ty:S}}const v=vars.get(n.n.toLowerCase());if(v&&v.raw!==undefined)return{s:v.raw,ty:v.ty};if(!v||v.tbl)throw new TE(137,ln(n),`Must declare the scalar variable "${n.n}".`);return{s:v.v===null?'NULL':typeof v.v==='number'?(v.v<0?`(${v.v})`:v.ty.k==='dec'&&Number.isInteger(v.v)?v.v+'.0':String(v.v)):L(v.v),ty:v.ty}}
  case'col':{const h=resolve(n,c.sc);const s=c.bare?Q(h.c.n):h.c.x||`${Q(h.r.a)}.${Q(h.c.n)}`;
   if(c.grp&&!c.inAgg&&h.d===0){const nm=`${h.r.a}.${h.c.n}`;if(c.pl==='having')throw new TE(8121,ln(n),`Column '${nm}' is invalid in the HAVING clause because it is not contained in either an aggregate function or the GROUP BY clause.`);if(c.pl==='order')throw new TE(8127,ln(n),`Column "${nm}" is invalid in the ORDER BY clause because it is not contained in either an aggregate function or the GROUP BY clause.`);
    throw new TE(8120,ln(n),`Column '${nm}' is invalid in the select list because it is not contained in either an aggregate function or the GROUP BY clause.`)}
   return{s,ty:h.c.ty,nm:h.c.n}}
  case'star':throw new TE(102,ln(n),"Incorrect syntax near '*'.");
  case'or':case'and':{const a=cond(n.a,c),b=cond(n.b,c);return{s:`${a.s} ${n.t.toUpperCase()} ${b.s}`,ty:B,bt:a.bt||n.tk}}
  case'not':{const a=cond(n.e,c);return{s:`NOT (${a.s})`,ty:B,bt:n.tk}}
  case'cmp':{const[a,b]=pair(n.a,n.b,c);return{s:`${a} ${n.op} ${b}`,ty:B,bt:n.tk}}
  case'isnull':{const a=G(n.e);return{s:`${a.s} IS ${n.neg?'NOT ':''}NULL`,ty:B,bt:n.tk}}
  case'in':{const a=G(n.e);if(n.q){const q=genQuery(n.q,{sc:c.sc,sub:1});if(q.cols.length!==1)throw new TE(116,ln(n),'Only one expression can be specified in the select list when the subquery is not introduced with EXISTS.');return{s:`${ci(a)} ${n.neg?'NOT ':''}IN (${q.s})`,ty:B,bt:n.tk}}
   const it=n.l.map(x=>[G(x),x]);let ty=unify([a,...it.map(x=>x[0])]);const f=(r,x)=>ty.k==='str'||ty.k==='unk'?(isN(r.ty)?toStr(r):rt(r,x).s):coerce(r,x,ty);const fa=f(a,n.e);return{s:`${ty.k==='str'?ci({s:fa,ty}):fa} ${n.neg?'NOT ':''}IN (${it.map(x=>f(...x)).join(', ')})`,ty:B,bt:n.tk}}
  case'between':{const[a,x]=pair(n.e,n.x,c),[a2,y]=pair(n.e,n.y,c);return{s:a===a2?`${a} ${n.neg?'NOT ':''}BETWEEN ${x} AND ${y}`:`${n.neg?'NOT ':''}(${a} >= ${x} AND ${a2} <= ${y})`,ty:B,bt:n.tk}}
  case'like':{const a=toStr(G(n.e)),b=G(n.p),e=n.esc?G(n.esc).s:null,v=litOf(n.p);if(v===null||/\[/.test(v))return{s:`${n.neg?'NOT ':''}__like(${a},${toStr(b)},${e||'NULL'})`,ty:B,bt:n.tk};return{s:`${a} ${n.neg?'NOT ':''}LIKE ${b.s}${e?' ESCAPE '+e:''}`,ty:B,bt:n.tk}}
  case'exists':return{s:`EXISTS (${genQuery(n.q,{sc:c.sc,sub:1,ex:1}).s})`,ty:B,bt:n.tk};
  case'sub':{const q=genQuery(n.q,{sc:c.sc,sub:1});if(q.cols.length!==1)throw new TE(116,ln(n),'Only one expression can be specified in the select list when the subquery is not introduced with EXISTS.');
   return{s:q.one?`(${q.s})`:`(SELECT CASE WHEN COUNT(*) > 1 THEN __multi() ELSE MIN(v) END FROM (${genQuery(n.q,{sc:c.sc,sub:1,names:['v']}).s}))`,ty:q.cols[0].ty,js:q.cols[0].js}}
  case'coll':{const a=G(n.e);return{...a,s:`((${toStr(a)}) COLLATE BINARY)`,ty:S}}
  case'un':{const a=G(n.e);if(!isN(a.ty)&&a.ty.k!=='null'&&a.ty.k!=='unk')throw new TE(8117,ln(n),`Operand data type ${TNAME[a.ty.k]} is invalid for minus operator.`);return{s:n.op==='-'?`-${/^-/.test(a.s)?`(${a.s})`:a.s}`:a.s,ty:a.ty}}
  case'bin':return bin(n,c);
  case'case':return kase(n,c);
  case'cast':return cast(n,c);
  case'fn':return fn(n,c);
  case'any':{const a=G(n.e),q=genQuery(n.q,{sc:c.sc,sub:1,names:['v']});if(q.cols.length!==1)throw new TE(116,ln(n),'Only one expression can be specified in the select list when the subquery is not introduced with EXISTS.');return{s:n.all?`NOT EXISTS (SELECT 1 FROM (${q.s}) AS __a WHERE NOT (${a.s} ${n.op} __a.v) OR __a.v IS NULL)`:`EXISTS (SELECT 1 FROM (${q.s}) AS __a WHERE ${a.s} ${n.op} __a.v)`,ty:B,bt:n.tk}}
  case'updcol':{if(!EX.trig)throw new TE(157,ln(n),'UPDATE() can be used only inside a trigger.');return{s:EX.trig.cols.has(n.c.toLowerCase())?'1=1':'1=0',ty:B,bt:n.tk}}
  case'seq':{const o=cat.objs&&cat.objs.get(n.n.n.toLowerCase());if(!o||o.k!=='SO')throw new TE(208,ln(n),`Invalid object name '${n.n.n}'.`);return{s:`__seq(${L(n.n.n.toLowerCase())})`,ty:I}}
  case'udf':{const o=cat.objs&&cat.objs.get(n.n.toLowerCase());if(!o||o.k!=='FN')throw new TE(4121,ln(n),`Cannot find either column "${n.sch}" or the user-defined function or aggregate "${n.sch}.${n.n}", or the name is ambiguous.`);const ps=o.ast.ps;if(n.args.length<ps.length)throw new TE(313,ln(n),`An insufficient number of arguments were supplied for the procedure or function ${n.sch}.${n.n}.`);if(n.args.length>ps.length)throw new TE(8144,ln(n),`Procedure or function ${n.sch}.${n.n} has too many arguments specified.`);
   const a=n.args.map((x,i)=>{if(x.t==='default')x=ps[i].def||{t:'null',tk:n.tk};return coerce(val(x,c),x,toType(ps[i].ty,badCast))});return{s:`${EX.udf(o)}(${a.join(', ')})`,ty:toType(o.ast.ret,badCast)}}}
  throw new TE(102,ln(n),`Incorrect syntax near '${n.tk?n.tk.v:n.t}'.`)}
 function pair(x,y,c){const a=val(x,c),b=val(y,c);const k=unify([a,b]).k;if(k==='date'||k==='dt'){return[toDate(a,x,k),toDate(b,y,k)]}
  if(NUM.has(k)&&(a.ty.k==='str'||b.ty.k==='str'))return[toNum(a,x,k),toNum(b,y,k)];if(k==='str'){const p=rt(a,x),q=rt(b,y);return[plain(p.s)||plain(q.s)&&!/^NULL$/.test(q.s)?p.s:ci(p),q.s]}return[a.s,b.s]}
 function bin(n,c){const a=val(n.a,c),b=val(n.b,c),op=n.op,ka=a.ty.k,kb=b.ty.k;
  if(op==='||'){const tx=k=>k==='str'||k==='null'||k==='unk';if(!tx(ka)&&!tx(kb))throw new TE(402,ln(n),`The data types ${TNAME[ka]} and ${TNAME[kb]} are incompatible in the concat operator.`);return{s:`(${toStr(a)} || ${toStr(b)})`,ty:{k:'str',n:a.ty.n&&b.ty.n?a.ty.n+b.ty.n:undefined,nv:a.ty.nv||b.ty.nv}}}
  const opn=({'+':'add','-':'subtract','*':'multiply','/':'divide','%':'modulo','&':"'&'",'|':"'|'"})[op];
  if(ka==='null'||kb==='null')return{s:`(${a.s} ${op==='+'&&(ka==='str'||kb==='str')?'||':op} ${b.s})`,ty:ka==='null'?b.ty:a.ty};
  if(ka==='unk'||kb==='unk')return{s:`(${a.s} ${op==='+'&&(ka==='str'||kb==='str')?'||':op} ${b.s})`,ty:U};
  const da=ka==='date'||ka==='dt',db=kb==='date'||kb==='dt';
  if(da||db){if(da&&db)throw new TE(8117,ln(n),`Operand data type ${TNAME[ka]} is invalid for ${opn} operator.`);const o=da?b:a,dk=da?ka:kb;
   if(o.ty.k==='str')throw new TE(402,ln(n),`The data types ${TNAME[ka]} and ${TNAME[kb]} are incompatible in the ${opn} operator.`);
   if(dk==='date')throw new TE(206,ln(n),`Operand type clash: ${da?'date':TNAME[ka]} is incompatible with ${da?TNAME[kb]:'date'}`);
   if(op!=='+'&&op!=='-')throw new TE(8117,ln(n),`Operand data type datetime is invalid for ${opn} operator.`);return{s:`__dadd('dd',${op==='-'?'-':''}${o.s},${da?a.s:b.s},'dt')`,ty:DT}}
  if(ka==='str'&&kb==='str'){if(op!=='+')throw new TE(8117,ln(n),`Operand data type varchar is invalid for ${opn} operator.`);return{s:`(${a.s} || ${b.s})`,ty:{k:'str',n:a.ty.n&&b.ty.n?a.ty.n+b.ty.n:undefined,nv:a.ty.nv||b.ty.nv}}}
  if(op==='^'){if(ka==='dec'||kb==='dec'||ka==='float'||kb==='float')throw new TE(402,ln(n),`The data types ${TNAME[ka]} and ${TNAME[kb]} are incompatible in the '^' operator.`);const x=toNum(a,n.a,'int'),y=toNum(b,n.b,'int');return{s:`((${x} | ${y}) - (${x} & ${y}))`,ty:I}}
  const k=ka==='str'?kb:ka;const x=toNum(a,n.a,k==='dec'||k==='float'?k:'int'),y=toNum(b,n.b,k==='dec'||k==='float'?k:'int');const ty=arith(op,ka==='str'?b.ty:a.ty,kb==='str'?a.ty:b.ty,n.a,n.b);
  if(op==='/'||op==='%'){const z=/^\(*\s*-?[\d.]*[1-9][\d.]*\s*\)*$/.test(y);const e=op==='%'&&(ty.k==='dec')?`(${x} - ${y} * CAST(${x} / ${y} AS INTEGER))`:`${x} ${op} ${y}`;return{s:z?`(${e})`:`(CASE WHEN ${y} = 0 THEN __div0() ELSE ${e} END)`,ty}}
  return{s:`(${x} ${op} ${y})`,ty,ar:ty.k==='int'&&ty.w!=='bigint'}}
 /* the result of whole-number maths must fit in an INT */
 const fits=r=>r.ar&&r.ty.k==='int'?{...r,s:`CAST(__irg(${r.s},'int',0,0) AS INTEGER)`}:r;
 /* a branch that can't be converted only fails when its row is reached */
 const lazy=f=>{try{return f()}catch(e){if(e instanceof TE&&[241,245,8114].includes(e.n))return`__fail(${e.n},${L(e.m)})`;throw e}};
 function branches(ns,c){const rs=ns.map(x=>{let ty;const s=lazy(()=>{const v=val(x,c);ty=v;return v.s});return ty||{s,ty:x.t==='cast'?toType(x.ty,badCast):S}}),ty=unify(rs);return{ty,s:rs.map((r,i)=>ty.k==='unk'||r.ty.k==='null'?r.s:lazy(()=>coerce(r,ns[i],ty)))}}
 function kase(n,c){const res=[...n.wh.map(w=>w[1]),...(n.els?[n.els]:[])];if(res.every(x=>x.t==='null'))throw new TE(8133,ln(n),'At least one of the result expressions in a CASE specification must be an expression other than the NULL constant.');const b=branches(res,c);
  const wh=n.wh.map(([w],i)=>{const t=n.base?`${pair(n.base,w,c).join(' = ')}`:cond(w,c).s;return`WHEN ${t} THEN ${b.s[i]}`});return{s:`CASE ${wh.join(' ')}${n.els?` ELSE ${b.s[b.s.length-1]}`:''} END`,ty:b.ty}}
 function cast(n,c){const a=val(n.e,c),t=toType(n.ty,badCast),k=a.ty.k;if(/^N?(VAR)?CHAR$/.test(n.ty.n)&&n.ty.a===undefined)t.n=30;if(k==='null')return{s:'NULL',ty:t};
  if(t.k==='str'){let s;if((k==='date'||k==='dt')&&n.st)s=`__dconv(${a.s},${val(n.st,c).s},${k==='date'?-1:0})`;else if(n.ty.n==='TIME')s=`substr(${toDate(a,n.e,'dt')},12,8)`;else s=toStr(a);
   if(t.n){const w=(k==='int'||k==='dec')?null:t.n;if(w)s=`substr(${s},1,${w})`}if(k==='str'||s!==a.s||k==='date')return{s,ty:t};return{s,ty:t}}
  if(t.k==='date'||t.k==='dt'){if(isN(a.ty))throw new TE(529,ln(n),`Explicit conversion from data type ${TNAME[k]} to ${n.ty.raw.toLowerCase()} is not allowed.`);if(k===t.k)return{s:a.s,ty:t};return{s:n.tr?`__tdate(${a.s},'${t.k}')`:toDate(a,n.e,t.k),ty:t}}
  if(k==='date'||k==='dt')throw new TE(529,ln(n),`Explicit conversion from data type ${k==='date'?'date':'datetime2'} to ${n.ty.raw.toLowerCase()} is not allowed.`);
  const num=k==='str'||k==='unk'?(n.tr?`__tnum(${a.s},'${t.k==='int'||t.k==='bit'?'int':'dec'}')`:toNum(a,n.e,t.k==='bit'?'int':t.k)):a.s;
  if(t.k==='int'){const w=t.w||'int',lt=litNum(n.e);if(lt!==null&&LIM[w]&&Math.trunc(lt)>=LIM[w][0]&&Math.trunc(lt)<=LIM[w][1]||w==='bigint'||k==='bit'||k==='int'&&!a.ar&&WIDE(a.ty)<=WIDE(t))return{s:`CAST(${num} AS INTEGER)`,ty:t};return{s:`CAST(__irg(${k==='str'&&!n.tr?a.s:num},'${w}',${n.tr?1:0},${k==='str'?1:0}) AS INTEGER)`,ty:t}}if(t.k==='bit')return{s:`(CASE WHEN ${num} IS NULL THEN NULL WHEN ${num} = 0 THEN 0 ELSE 1 END)`,ty:t};if(t.k==='float')return{s:`CAST(${num} AS REAL)`,ty:F};
  return{s:`__dec(${num},${t.p},${t.s},${n.tr?1:0},NULL)`,ty:t}}
 function overOf(n,c){const o=n.over,cc={...c,inWin:1};const parts=[];if(o.part)parts.push('PARTITION BY '+o.part.map(e=>ci(val(e,cc))).join(', '));if(o.ord)parts.push('ORDER BY '+o.ord.map(x=>ci(val(x.e,cc))+x.d).join(', '));if(o.fr)parts.push(o.fr);return` OVER (${parts.join(' ')})`}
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
   if(n.over.ord&&(!n.over.fr||/^RANGE/.test(n.over.fr))&&(isA||/_VALUE$/.test(F0))){const z=n.over.ord.reduce((t,x)=>{const y=val(x.e,{...c,inWin:1}).ty;return t+(y.k==='str'&&y.n?y.n*(y.nv?2:1):0)},0);if(z>900)throw new TE(8729,l,`ORDER BY list of RANGE window frame has total size of ${z} bytes. Largest size supported is 900 bytes.`)}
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
  if(F0==='APPROX_COUNT_DISTINCT')return{s:`COUNT(DISTINCT ${ci(a)})`,ty:I};if(/^COUNT/.test(F0))return{s:`COUNT(${d}${d?ci(a):a.s})${o}`,ty:I};if(F0==='MIN'||F0==='MAX')return{s:`${F0}(${ci(a)})${o}`,ty:a.ty};
  if(F0==='STRING_AGG'){const w=n.within?` ORDER BY ${n.within.map(x=>ci(val(x.e,c))+x.d).join(', ')}`:'';return{s:`group_concat(${toStr(a)}, ${val(n.args[1],c).s}${w})${o}`,ty:S}}
  if(!isN(a.ty)&&k!=='unk'||k==='bit')throw new TE(8117,l,`Operand data type ${TNAME[k]} is invalid for ${F0.toLowerCase()} operator.`);
  if(F0==='SUM')return{s:`SUM(${d}${a.s})${o}`,ty:k==='dec'?{k:'dec',p:38,s:a.ty.s}:a.ty};if(F0==='AVG')return k==='int'?{s:`CAST(AVG(${d}${a.s})${o} AS INTEGER)`,ty:I}:{s:`AVG(${d}${a.s})${o}`,ty:k==='dec'?{k:'dec',p:38,s:Math.max(a.ty.s,6)}:a.ty};
  return{s:`__sd(json_group_array(${a.s})${o},'${({STDEV:'s',STDEVP:'sp',VAR:'v',VARP:'vp'})[F0]}')`,ty:F}}
 function dpart(n,l){const x=n.args[0],f=n.n.toLowerCase();if(!x)throw new TE(174,l,`The ${f} function requires ${f==='datepart'||f==='datename'||f==='datetrunc'?2:3} argument(s).`);if(x.t!=='col'||x.q)throw new TE(1023,l,`Invalid parameter 1 specified for ${f}.`);const p=PARTS[x.n.toUpperCase()];if(!p)throw new TE(155,l,`'${x.n}' is not a recognized ${f} option.`);return p}
 function scalar(n,c,argc,l){const F0=n.n,A=n.args,V=i=>val(A[i],c),St=i=>toStr(V(i)),Dt=(i)=>{const r=V(i);return r.ty.k==='date'||r.ty.k==='dt'?r:{s:toDate(r,A[i],'dt'),ty:DT}},Nm=(i,k='int')=>toNum(V(i),A[i],k),int=s=>({s:`CAST(${s} AS INTEGER)`,ty:I});
  switch(F0){
  case'GETDATE':case'SYSDATETIME':case'GETUTCDATE':case'SYSUTCDATETIME':argc(0);return{s:`__now('${/UTC/.test(F0)?'utc':'loc'}')`,ty:/^SYS/.test(F0)?DT2:DT};
  case'DATEDIFF':case'DATEDIFF_BIG':{const p=dpart(n,l);argc(3);return int(`__ddiff('${p}',${Dt(1).s},${Dt(2).s})`)}
  case'DATEADD':{const p=dpart(n,l);argc(3);const d=Dt(2);return{s:`__dadd('${p}',${Nm(1)},${d.s},'${d.ty.k}')`,ty:d.ty}}
  case'DATEPART':{const p=dpart(n,l);argc(2);return int(`__dpart('${p}',${Dt(1).s})`)}
  case'DATENAME':{const p=dpart(n,l);argc(2);return{s:`__dname('${p}',${Dt(1).s})`,ty:S}}
  case'DATETRUNC':{const p=dpart(n,l);argc(2);const d=Dt(1);return{s:`__dtrunc('${p}',${d.s},'${d.ty.k}')`,ty:d.ty}}
  case'YEAR':case'MONTH':case'DAY':argc(1);return int(`__dpart('${({YEAR:'yy',MONTH:'mm',DAY:'dd'})[F0]}',${Dt(0).s})`);
  case'EOMONTH':argc(1,2);return{s:`__eom(${Dt(0).s},${A[1]?Nm(1):0})`,ty:D};
  case'DATEFROMPARTS':argc(3);return{s:`__dfp(${Nm(0)},${Nm(1)},${Nm(2)})`,ty:D};
  case'ISDATE':argc(1);return int(`__isdate(${St(0)})`);case'ISNUMERIC':argc(1);return int(`__isnum(${V(0).s})`);
  case'FORMAT':{argc(2,3);const r=V(0),ty={k:'str',n:4000,nv:true};if(r.ty.k==='date'||r.ty.k==='dt')return{s:`__dfmt(${r.s},${St(1)})`,ty};if(isN(r.ty))return{s:`__nfmt(${r.s},${St(1)})`,ty};throw new TE(8116,l,`Argument data type ${TNAME[r.ty.k]} is invalid for argument 1 of format function.`)}
  case'ISNULL':{argc(2);const a=V(0),b=V(1);if(a.ty.k==='null')return b;let y=a.ty.k==='unk'?b.s:coerce(b,A[1],a.ty);/* the second value is cut to the length of the first */if(a.ty.k==='str'&&a.ty.n&&b.ty.k!=='null'&&!(b.ty.k==='str'&&b.ty.n<=a.ty.n))y=`substr(${y}, 1, ${a.ty.n})`;return{s:`IFNULL(${a.s}, ${y})`,ty:a.ty}}
  case'COALESCE':{if(A.length<2)throw new TE(102,l,"Incorrect syntax near ')'.");const b=branches(A,c);return{s:`COALESCE(${b.s.join(', ')})`,ty:b.ty}}
  case'NULLIF':{argc(2);const[x,y]=pair(A[0],A[1],c);return{s:`NULLIF(${x}, ${y})`,ty:V(0).ty}}
  case'IIF':{argc(3);const b=branches([A[1],A[2]],c);return{s:`CASE WHEN ${cond(A[0],c).s} THEN ${b.s[0]} ELSE ${b.s[1]} END`,ty:b.ty}}
  case'CHOOSE':{if(A.length<2)argc(2,254);const b=branches(A.slice(1),c),i=Nm(0);return{s:`CASE ${i} ${b.s.map((s,j)=>`WHEN ${j+1} THEN ${s}`).join(' ')} END`,ty:b.ty}}
  case'LEN':argc(1);return int(`length(rtrim(${St(0)}))`);case'DATALENGTH':{argc(1);const r=V(0),k=r.ty.k,z={date:3,dt:8,float:8,bit:1,int:({bigint:8,smallint:2,tinyint:1})[r.ty.w]||4,dec:r.ty.p>28?17:r.ty.p>19?13:r.ty.p>9?9:5}[k];return z?int(`(CASE WHEN ${r.s} IS NULL THEN NULL ELSE ${z} END)`):int(`length(${St(0)})${r.ty.nv?' * 2':''}`)}
  case'UPPER':case'LOWER':argc(1);return{s:`${F0}(${St(0)})`,ty:S};case'LTRIM':case'RTRIM':case'TRIM':argc(1);return{s:`${F0}(${St(0)})`,ty:S};
  case'LEFT':argc(2);return{s:`substr(${St(0)}, 1, ${Nm(1)})`,ty:S};case'RIGHT':argc(2);return{s:`__right(${St(0)},${Nm(1)})`,ty:S};
  case'SUBSTRING':argc(2,3);return{s:`__sub(${St(0)},${Nm(1)},${A[2]?Nm(2):2147483647})`,ty:S};case'PARSENAME':argc(2);return{s:`__parse(${St(0)},${Nm(1)})`,ty:S};case'SOUNDEX':argc(1);return{s:`__sdx(${St(0)})`,ty:S};case'DIFFERENCE':argc(2);return int(`__sdd(__sdx(${St(0)}),__sdx(${St(1)}))`);case'CHARINDEX':argc(2,3);return int(`__chidx(${St(0)},${St(1)},${A[2]?Nm(2):1})`);case'PATINDEX':argc(2);return int(`__pat(${St(0)},${St(1)})`);
  case'REPLACE':argc(3);return{s:`__repl(${St(0)},${St(1)},${St(2)})`,ty:{k:'str',n:8000}};case'REPLICATE':argc(2);return{s:`__rep(${St(0)},${Nm(1)})`,ty:S};case'SPACE':argc(1);return{s:`__rep(' ',${Nm(0)})`,ty:S};
  case'STUFF':argc(4);return{s:`__stuff(${St(0)},${Nm(1)},${Nm(2)},${St(3)})`,ty:S};case'REVERSE':argc(1);return{s:`__rev(${St(0)})`,ty:S};
  case'CONCAT':if(A.length<2)argc(2,254);return{s:`(${A.map((_,i)=>`IFNULL(${St(i)}, '')`).join(' || ')})`,ty:S};
  case'CONCAT_WS':{if(A.length<3)argc(3,254);const s=St(0);return{s:`substr(${A.slice(1).map((_,i)=>`(CASE WHEN ${V(i+1).s} IS NULL THEN '' ELSE ${s} || ${St(i+1)} END)`).join(' || ')}, length(${s}) + 1)`,ty:S}}
  case'ABS':{argc(1);const r=V(0);return{s:`ABS(${Nm(0,'dec')})`,ty:r.ty.k==='str'?F:r.ty}}
  case'ROUND':{argc(2,3);const r=V(0),k=r.ty.k==='str'?'dec':r.ty.k,x=toNum(r,A[0],k),d=Nm(1);const s=`__${A[2]?'trunc':'round'}(${x},${d})`;return r.ty.k==='int'?{s:`CAST(${s} AS INTEGER)`,ty:I}:{s,ty:r.ty.k==='str'?F:r.ty}}
  case'CEILING':case'FLOOR':{argc(1);const r=V(0);if(r.ty.k==='int')return r;const s=`__m('${F0==='FLOOR'?'floor':'ceil'}',${Nm(0,'dec')},NULL)`;return{s,ty:r.ty.k==='dec'?{k:'dec',p:r.ty.p,s:0}:F}}
  case'SQRT':case'SQUARE':case'SIGN':case'EXP':case'LOG':case'LOG10':{argc(1);const r=V(0),s=`__m('${({SQRT:'sqrt',SQUARE:'sq',SIGN:'sign',EXP:'exp',LOG:'log',LOG10:'log10'})[F0]}',${Nm(0,'dec')},NULL)`;return F0==='SIGN'&&r.ty.k==='int'?int(s):{s,ty:F0==='SIGN'?r.ty:F}}
  case'POWER':{argc(2);const r=V(0),s=`__m('pow',${Nm(0,'dec')},${Nm(1,'dec')})`;return r.ty.k==='int'?int(s):{s,ty:r.ty}}case'PI':argc(0);return{s:String(Math.PI),ty:F};
  case'DB_NAME':return{s:L(DB),ty:S};case'USER_NAME':case'SUSER_SNAME':case'SUSER_NAME':case'ORIGINAL_LOGIN':return{s:"'dbo'",ty:S};case'HOST_NAME':return{s:"'browser'",ty:S};case'SCHEMA_NAME':return{s:"'dbo'",ty:S};
  case'NEWID':argc(0);return{s:'__newid()',ty:S};case'RAND':argc(0,1);return{s:'__rand()',ty:F};case'SCOPE_IDENTITY':argc(0);{const v=EX.sys&&EX.sys('@@identity');return{s:v==null?'NULL':String(v),ty:I}}
  case'GREATEST':case'LEAST':{argc(1,254);const b=branches(A,c);if(b.s.length===1)return{s:b.s[0],ty:b.ty};const f=F0==='GREATEST'?'MAX':'MIN';return{s:`(SELECT ${f}(column1) FROM (VALUES ${b.s.map(x=>`(${x})`).join(', ')}))`,ty:b.ty}}
  case'JSON_VALUE':argc(2);return{s:`__jval(${St(0)},${St(1)})`,ty:{k:'str',n:4000,nv:true}};case'JSON_QUERY':argc(1,2);return{s:`__jq(${St(0)},${A[1]?St(1):"'$'"})`,ty:S,js:1};case'ISJSON':argc(1);return int(`__isjson(${St(0)})`);case'JSON_MODIFY':argc(3);{const v=V(2),k=v.ty.k;if(k==='date'||k==='dt')throw new TE(8116,l,`Argument data type ${TNAME[k]} is invalid for argument 3 of json_modify function.`);return{s:`__jmod(${St(0)},${St(1)},${k==='dec'?toStr(v):v.s},${v.js?1:k==='bit'?2:k==='dec'?3:0})`,ty:S}}
  case'QUOTENAME':argc(1,2);return{s:`__quote(${St(0)},${A[1]?St(1):"'['"})`,ty:S};case'ASCII':case'UNICODE':argc(1);return int(`__asc(${St(0)})`);case'CHAR':case'NCHAR':argc(1);return{s:`__chr(${Nm(0)})`,ty:S};case'TRANSLATE':argc(3);return{s:`__trans(${St(0)},${St(1)},${St(2)})`,ty:S};
  case'STR':{argc(1,3);const d=A[2]?Nm(2):'0',w=A[1]?Nm(1):'10';return{s:`substr('                                        ' || __decs(${Nm(0,'dec')},${d}), -(${w}))`,ty:S}}
  case'OBJECT_ID':{argc(1,2);const v=litOf(A[0]);const n=(v||'').replace(/^(tempdb\.\.|tempdb\.dbo\.|dbo\.)/i,'').replace(/[[\]]/g,'').toLowerCase();if(v===null)return int(`__oid(${St(0)})`);const o=cat.get(n)||(cat.objs&&cat.objs.get(n)),ty=A[1]?litOf(A[1]):null;const k=o&&(o.view?'V':o.k||'U');return o&&(!ty||ty.toUpperCase()===k)?int(`__oid(${L(n)})`):{s:'NULL',ty:I}}
  case'OBJECT_NAME':{argc(1);const all=[...cat.values()].map(x=>x.n).concat([...(cat.objs||new Map()).values()].map(x=>x.n));return{s:`(CASE ${Nm(0)} ${all.map(n=>`WHEN ${FN.__oid(n)} THEN ${L(n)}`).join(' ')||'WHEN 0 THEN NULL'} END)`,ty:S}}
  case'OBJECT_DEFINITION':{argc(1);const all=[...(cat.objs||new Map()).values()];return{s:`(CASE ${Nm(0)} ${all.map(o=>`WHEN ${FN.__oid(o.n)} THEN ${L(o.def)}`).join(' ')||'WHEN 0 THEN NULL'} END)`,ty:S}}
  case'ERROR_NUMBER':case'ERROR_LINE':case'ERROR_SEVERITY':case'ERROR_STATE':argc(0);return EX.err?{s:String(({ERROR_NUMBER:EX.err.n,ERROR_LINE:EX.err.line,ERROR_SEVERITY:EX.err.lv,ERROR_STATE:EX.err.st})[F0]??0),ty:I}:{s:'NULL',ty:I};case'ERROR_MESSAGE':argc(0);return{s:EX.err?L(EX.err.m):'NULL',ty:S};case'ERROR_PROCEDURE':argc(0);return{s:EX.err&&EX.err.proc?L(EX.err.proc):'NULL',ty:S};
  case'XACT_STATE':argc(0);return{s:EX.tx?'1':'0',ty:I};case'FORMATMESSAGE':case'CHECKSUM':case'HASHBYTES':case'TRY_PARSE':case'PARSE':case'ROW_COUNT':throw na(F0+'()',l);
  case'GROUPING':{argc(1);if(!c.gsets)throw new TE(8161,l,'Argument 1 of the GROUPING function does not match any of the expressions in the GROUP BY clause.');const k=val(A[0],{...c,grp:null,pl:'probe'}).s.toLowerCase();if(!c.grp.has(k))throw new TE(8161,l,'Argument 1 of the GROUPING function does not match any of the expressions in the GROUP BY clause.');return{s:c.gnull.has(k)?'1':'0',ty:I}}
  case'GROUPING_ID':{if(!c.gsets)throw new TE(8161,l,'Argument 1 of the GROUPING_ID function does not match any of the expressions in the GROUP BY clause.');let r=0;for(const x of A)r=r*2+(c.gnull.has(val(x,{...c,grp:null,pl:'probe'}).s.toLowerCase())?1:0);return{s:String(r),ty:I}}}
  if(cat.objs&&cat.objs.get(F0.toLowerCase())&&['FN'].includes(cat.objs.get(F0.toLowerCase()).k))throw new TE(195,l,`'${n.raw}' is not a recognized built-in function name.`);
  throw new TE(195,l,`'${n.raw}' is not a recognized built-in function name.`)}

 /* FROM */
 function info(n){const s=(n.sch||'').toUpperCase(),t=n.n.toUpperCase();if(s!=='INFORMATION_SCHEMA'&&s!=='SYS')return null;const T=[...cat.values()].filter(x=>!x.virt&&!/^[#@]/.test(x.n)),O=[...(cat.objs||new Map()).values()],id=FN.__oid;const kd={P:['P','SQL_STORED_PROCEDURE'],FN:['FN','SQL_SCALAR_FUNCTION'],IF:['IF','SQL_INLINE_TABLE_VALUED_FUNCTION'],TF:['TF','SQL_TABLE_VALUED_FUNCTION'],TR:['TR','SQL_TRIGGER'],V:['V','VIEW'],SO:['SO','SEQUENCE_OBJECT']};let cs,rows;const dcl=c=>c.decl||showDecl(declOf(tyNode(c.ty)));const len=c=>+(/CHAR\((\d+)\)/.exec(dcl(c))||[])[1]||null,dt=c=>dcl(c).replace(/\(.*/,'').toLowerCase()||'varchar';
  const con=T.filter(x=>!x.view).flatMap(x=>((cat.spec.get(x.n.toLowerCase())||{cons:[]}).cons).map(k=>[x.n,k]));
  if(s==='INFORMATION_SCHEMA'){if(t==='TABLES'){cs=['TABLE_CATALOG','TABLE_SCHEMA','TABLE_NAME','TABLE_TYPE'];rows=T.map(x=>[DB,'dbo',x.n,x.view?'VIEW':'BASE TABLE'])}
   else if(t==='COLUMNS'){cs=['TABLE_CATALOG','TABLE_SCHEMA','TABLE_NAME','COLUMN_NAME','ORDINAL_POSITION','IS_NULLABLE','DATA_TYPE','CHARACTER_MAXIMUM_LENGTH'];rows=T.flatMap(x=>x.cols.map((c,i)=>[DB,'dbo',x.n,c.n,i+1,c.nn?'NO':'YES',dt(c),len(c)]))}
   else if(t==='VIEWS'){cs=['TABLE_CATALOG','TABLE_SCHEMA','TABLE_NAME','VIEW_DEFINITION'];rows=T.filter(x=>x.view).map(x=>[DB,'dbo',x.n,x.def])}
   else if(t==='ROUTINES'){cs=['ROUTINE_SCHEMA','ROUTINE_NAME','ROUTINE_TYPE','ROUTINE_DEFINITION'];rows=O.filter(o=>['P','FN','IF','TF'].includes(o.k)).map(o=>['dbo',o.n,o.k==='P'?'PROCEDURE':'FUNCTION',o.def])}
   else if(t==='TABLE_CONSTRAINTS'){cs=['CONSTRAINT_NAME','TABLE_NAME','CONSTRAINT_TYPE'];rows=con.map(([n,k])=>[k.n,n,({pk:'PRIMARY KEY',uq:'UNIQUE',chk:'CHECK',fk:'FOREIGN KEY'})[k.k]])}else return null}
  else if(t==='TABLES'){cs=['name','object_id','schema_id','type_desc','is_ms_shipped'];rows=T.filter(x=>!x.view).map(x=>[x.n,id(x.n),1,'USER_TABLE',0])}
  else if(t==='VIEWS'||t==='PROCEDURES'){cs=['name','object_id','type_desc'];rows=O.filter(o=>o.k===(t==='VIEWS'?'V':'P')).map(o=>[o.n,id(o.n),kd[o.k][1]])}
  else if(t==='TRIGGERS'){cs=['name','object_id','parent_id','is_disabled'];rows=O.filter(o=>o.k==='TR').map(o=>[o.n,id(o.n),id(o.on),o.off?1:0])}
  else if(t==='OBJECTS'){cs=['name','object_id','schema_id','type','type_desc','is_ms_shipped'];rows=[...T.filter(x=>!x.view).map(x=>[x.n,id(x.n),1,'U','USER_TABLE',0]),...O.map(o=>[o.n,id(o.n),1,...kd[o.k],0])]}
  else if(t==='COLUMNS'){cs=['object_id','name','column_id','is_nullable','is_identity','is_computed'];rows=T.flatMap(x=>x.cols.map((c,i)=>[id(x.n),c.n,i+1,c.nn?0:1,c.id?1:0,c.comp?1:0]))}
  else if(t==='INDEXES'){cs=['object_id','name','type_desc','is_unique','is_primary_key'];rows=[...con.filter(([,k])=>k.k==='pk'||k.k==='uq').map(([n,k])=>[id(n),k.n,k.k==='pk'?'CLUSTERED':'NONCLUSTERED',1,k.k==='pk'?1:0]),...cat.ix.map(i=>[id(i.t),i.n,i.cl?'CLUSTERED':'NONCLUSTERED',i.uq?1:0,0])]}
  else if(t==='SQL_MODULES'){cs=['object_id','definition'];rows=O.filter(o=>o.k!=='SO').map(o=>[id(o.n),o.def])}
  else if(t==='CHECK_CONSTRAINTS'||t==='FOREIGN_KEYS'){cs=['name','parent_object_id'];rows=con.filter(([,k])=>k.k===(t[0]==='C'?'chk':'fk')).map(([n,k])=>[k.n,id(n)])}else throw na(`sys.${n.n}`,n.ln);
  const cols=cs.map(c=>({n:c,ty:/POSITION|LENGTH|_id$|^is_/.test(c)?I:S}));return{s:virt(cols,rows),cols}}
 function addSrc(sc,r,l){if(sc.src.some(x=>x.a.toLowerCase()===r.a.toLowerCase()))throw new TE(1013,l,`The objects "${r.a}" and "${r.a}" in the FROM clause have the same exposed names. Use correlation names to distinguish them.`);sc.src.push(r)}
 function from(f,sc){switch(f.t){
  case'table':{if(f.n.tv){const v=vars.get(f.n.n.toLowerCase());if(!v||!v.tbl)throw new TE(1087,f.ln,`Must declare the table variable "${f.n.n}".`);const t=cat.get(v.tbl.toLowerCase());addSrc(sc,{a:f.a,cols:t.cols,base:t.n},f.ln);return`${Q(t.n)} AS ${Q(f.a)}`}const k=f.n.n.toLowerCase(),ct=!f.n.sch&&ctes.get(k);if(ct){const cols=ct.cols||(ct.cols=ct.anchor());ct.used=1;addSrc(sc,{a:f.a,cols,cte:k},f.ln);return`${Q(ct.n)} AS ${Q(f.a)}`}
   const inf=f.n.sch&&info(f.n);if(inf){addSrc(sc,{a:f.a,cols:inf.cols},f.ln);return`${inf.s} AS ${Q(f.a)}`}
   const t=cat.get(k);if(!t||(f.n.sch&&f.n.sch.toLowerCase()!=='dbo'))throw new TE(208,f.ln,`Invalid object name '${f.n.sch?f.n.sch+'.':''}${f.n.n}'.`);if(t.virt){addSrc(sc,{a:f.a,cols:t.cols},f.ln);return`${t.virt} AS ${Q(f.a)}`}if(t.view){let v;try{v=binder(cat,new Map(),EX).view(t)}catch(e){if(e instanceof TE&&[207,208,4104].includes(e.n))throw Object.assign(new TE(4413,f.ln,`Could not use view or function '${t.n}' because of binding errors.`),{pre:new TE(e.n,f.ln,e.m)});throw e}addSrc(sc,{a:f.a,cols:v.cols},f.ln);return`(${v.s}) AS ${Q(f.a)}`}addSrc(sc,{a:f.a,cols:t.cols,base:t.n},f.ln);return`${Q(t.n)} AS ${Q(f.a)}`}
  case'tvf':return tvf(f,sc,null);
  case'derived':{const q=named(f.q,f.a,f.cols,{sc:sc.up,sub:1});addSrc(sc,{a:f.a,cols:q.cols},f.ln);return`(${q.s}) AS ${Q(f.a)}`}
  case'vals':{const rows=f.rows.map(r=>r.map(x=>val(x,{sc:null,pl:'select'})));if(rows.some(r=>r.length!==rows[0].length))throw new TE(10709,f.ln,'The number of columns for each row in a table value constructor must be the same.');if(rows[0].length!==f.cols.length)throw new TE(8159,f.ln,`'${f.a}' has ${rows[0].length>f.cols.length?'more':'fewer'} columns than were specified in the column list.`);
   const cols=f.cols.map((n,i)=>({n,ty:unify(rows.map(r=>r[i]))}));addSrc(sc,{a:f.a,cols},f.ln);return`(SELECT ${f.cols.map((n,i)=>`column${i+1}${cols[i].ty.k==='str'?' COLLATE NOCASE':''} AS ${Q(n)}`).join(', ')} FROM (VALUES ${rows.map(r=>`(${r.map(x=>x.s).join(', ')})`).join(', ')})) AS ${Q(f.a)}`}
  case'join':{if(/APPLY/.test(f.kind)){const l=from(f.l,sc),r=lateral(f.r,sc);return`${l} ${f.kind==='CROSS APPLY'?'CROSS JOIN':'LEFT JOIN'} ${r}${f.kind==='CROSS APPLY'?'':' ON 1'}`}const l=from(f.l,sc),r=from(f.r,sc);const on=f.on?` ON ${cond(f.on,{sc,pl:'on'}).s}`:'';return`${l} ${f.kind} ${f.r.t==='join'?`(${r})`:r}${on}`}
  case'pivot':{const t={src:[],up:null},s=from(f.s,t),all=t.src.flatMap(r=>r.cols.map(c=>({...c,r:r.a})));const used=new Set();(function w(n){if(n.t==='col')used.add(n.n.toLowerCase());kids(n).forEach(w)})(f.f);used.add(f.c.toLowerCase());
   const keep=all.filter(c=>!used.has(c.n.toLowerCase())),fc=resolve({n:f.c,tk:{ln:f.ln}},t),q=c=>`${Q(c.r)}.${Q(c.n)}`;
   const cols=f.v.map(v=>{const hit=`${Q(fc.r.a)}.${Q(fc.c.n)} = ${isN(fc.c.ty)&&/^-?\d+$/.test(v)?v:L(v)}`;if(f.f.star)throw new TE(102,f.ln,"Incorrect syntax near '*'.");const g=aggr({...f.f,args:[{t:'case',base:null,wh:[[{t:'raw',s:hit},f.f.args[0]]],els:null,tk:f.f.tk}]},{sc:t,pl:'select',inAgg:1},'');return{n:v,s:g.s,ty:g.ty}});
   addSrc(sc,{a:f.a,cols:[...keep.map(c=>({n:c.n,ty:c.ty})),...cols.map(c=>({n:c.n,ty:c.ty}))]},f.ln);
   return`(SELECT ${[...keep.map(c=>`${q(c)} AS ${Q(c.n)}`),...cols.map(c=>`${c.s} AS ${Q(c.n)}`)].join(', ')} FROM ${s}${keep.length?` GROUP BY ${keep.map(q).join(', ')}`:''}) AS ${Q(f.a)}`}}
  if(f.t==='unpivot'){const t={src:[],up:null},s=from(f.s,t),all=t.src.flatMap(r=>r.cols.map(c=>({...c,r:r.a})));const pick=f.l.map(n=>{const c=all.find(x=>x.n.toLowerCase()===n.toLowerCase());if(!c)throw new TE(207,f.ln,`Invalid column name '${n}'.`);return c});const keep=all.filter(c=>!pick.includes(c)),q=c=>c.x||`${Q(c.r)}.${Q(c.n)}`,ty=unify(pick.map(c=>({ty:c.ty})));addSrc(sc,{a:f.a,cols:[...keep.map(c=>({n:c.n,ty:c.ty})),{n:f.v,ty},{n:f.c,ty:S}]},f.ln);
   return`(${pick.map(p=>`SELECT ${[...keep.map(c=>`${q(c)} AS ${Q(c.n)}`),`${q(p)} AS ${Q(f.v)}`,`${L(p.n)} AS ${Q(f.c)}`].join(', ')} FROM ${s} WHERE ${q(p)} IS NOT NULL`).join(' UNION ALL ')}) AS ${Q(f.a)}`}
  throw new TE(102,f.ln,'Incorrect syntax.')}
 /* a source whose rows come from a JSON list: this is what lets APPLY look at the row on its left */
 function jsrc(j,a,cols,sc,l){addSrc(sc,{a,cols:cols.map((c,i)=>({n:c.n,ty:c.ty,x:c.ty.k==='str'?`(json_extract(${Q(a)}.value, '$[${i}]') COLLATE NOCASE)`:`json_extract(${Q(a)}.value, '$[${i}]')`}))},l);return`json_each(${j}) AS ${Q(a)}`}
 const jrows=(s,cols)=>`(SELECT json_group_array(json_array(${cols.map(c=>Q(c.n)).join(', ')})) FROM (${s}))`;
 function lateral(f,sc){if(f.t==='derived'){const q=named(f.q,f.a,f.cols,{sc,sub:1});return jsrc(jrows(q.s,q.cols),f.a,q.cols,sc,f.ln)}
  if(f.t==='vals'){const rows=f.rows.map(r=>r.map(x=>val(x,{sc,pl:'select'})));if(rows.some(r=>r.length!==f.cols.length))throw new TE(8159,f.ln,`'${f.a}' has a different number of columns than were specified in the column list.`);const cols=f.cols.map((n,i)=>({n,ty:unify(rows.map(r=>r[i]))}));return jsrc(`json_array(${rows.map((r,k)=>`json_array(${r.map((x,i)=>cols[i].ty.k==='str'?toStr(x):x.s).join(', ')})`).join(', ')})`,f.a,cols,sc,f.ln)}
  if(f.t==='tvf')return tvf(f,sc,sc);return from(f,sc)}
 const ren=(o,pre)=>{const al=new Map(),src=new Set(['table','derived','vals','tvf','pivot','unpivot']);(function w(x){if(!x||typeof x!=='object')return;if(Array.isArray(x))return x.forEach(w);if(src.has(x.t)&&typeof x.a==='string')al.set(x.a.toLowerCase(),pre+x.a);for(const k in x)if(k!=='tk')w(x[k])})(o);
  return(function c(x){if(!x||typeof x!=='object')return x;if(Array.isArray(x))return x.map(c);const y={};for(const k in x)y[k]=k==='tk'?x[k]:c(x[k]);if(src.has(x.t)&&typeof x.a==='string')y.a=al.get(x.a.toLowerCase());if((x.t==='col'||x.t==='star'||x.star)&&typeof x.q==='string'&&al.has(x.q.toLowerCase()))y.q=al.get(x.q.toLowerCase());return y})(o)};
 function tvf(f,sc,lat){const nm=f.n.n.toLowerCase(),A=f.args,C={sc:lat,pl:'select'},l=f.ln,re=cs=>f.cols?cs.map((c,i)=>({...c,n:f.cols[i]??c.n})):cs,str=i=>toStr(val(A[i],C)),num=i=>toNum(val(A[i],C),A[i],'int');
  if(!f.n.sch){if(nm==='string_split'){if(A.length<2||A.length>3)throw new TE(A.length<2?313:8144,l,'An insufficient number of arguments were supplied for the procedure or function STRING_SPLIT.');return jsrc(`__split(${str(0)}, ${str(1)})`,f.a,re([{n:'value',ty:S},...(A[2]&&A[2].v==='1'?[{n:'ordinal',ty:I}]:[])]),sc,l)}
   if(nm==='generate_series'){if(A.length<2)throw new TE(313,l,'An insufficient number of arguments were supplied for the procedure or function generate_series.');return jsrc(`__series(${num(0)}, ${num(1)}, ${A[2]?num(2):1})`,f.a,re([{n:'value',ty:I}]),sc,l)}
   if(nm==='openjson'){const j=str(0),p=A[1]?str(1):"'$'";if(f.with){const cs=f.with.map(c=>({n:c.n,ty:toType(c.ty,badCast)}));return jsrc(`__ojson(${j}, ${p}, ${L(JSON.stringify(f.with.map((c,i)=>({p:c.path||'$.'+(/^\w+$/.test(c.n)?c.n:`"${c.n}"`),j:c.json?1:0,k:cs[i].ty.k,s:cs[i].ty.s}))))})`,f.a,cs,sc,l)}return jsrc(`__ojson(${j}, ${p}, NULL)`,f.a,re([{n:'key',ty:S},{n:'value',ty:S},{n:'type',ty:I}]),sc,l)}}
  const o=cat.objs&&cat.objs.get(nm);if(!o||!['IF','TF'].includes(o.k))throw new TE(208,l,`Invalid object name '${f.n.sch?f.n.sch+'.':''}${f.n.n}'.`);const ps=o.ast.ps;if(A.length<ps.length)throw new TE(313,l,`An insufficient number of arguments were supplied for the procedure or function ${f.n.n}.`);if(A.length>ps.length)throw new TE(8144,l,`Procedure or function ${f.n.n} has too many arguments specified.`);
  const as=ps.map((q,i)=>{const t=toType(q.ty,badCast),x=A[i].t==='default'?q.def||{t:'null',tk:{ln:l}}:A[i];return{s:coerce(val(x,C),x,t),ty:t}});
  if(o.k==='IF'){const b=binder(cat,new Map(ps.map((q,i)=>[q.n.toLowerCase(),{raw:`(${as[i].s})`,ty:as[i].ty}])),EX),a=ren({w:o.ast.w,q:o.ast.q},'_'+f.a+'_');const w=b.withs(a.w),r=b.named(a.q,f.a,f.cols||null,{sc:null,sub:1});if(lat)return jsrc(jrows(w+r.s,r.cols),f.a,r.cols,sc,l);addSrc(sc,{a:f.a,cols:r.cols},l);return`(${w}${r.s}) AS ${Q(f.a)}`}
  if(lat&&A.some(function u(x){return x.t==='col'||kids(x).some(u)}))throw na('APPLY with a multi-statement function (an inline function works)',l);const cs=re(mkspec('t',o.ast.tb).cols.map(c=>({n:c.n,ty:toType(c.ty,badType)})));const rows=EX.tf(o,as.map(x=>x.s));addSrc(sc,{a:f.a,cols:cs},l);return`${virt(cs,rows)} AS ${Q(f.a)}`}

 function named(q,nm,names,env){let r=genQuery(q,env);if(names&&names.length!==r.cols.length)throw new TE(8158,q.ln,`'${nm}' has ${r.cols.length>names.length?'more':'fewer'} columns than were specified in the column list.`);const cols=r.cols.map((c,i)=>({n:names?names[i]:c.n,ty:c.ty}));
  cols.forEach((c,i)=>{if(!c.n)throw new TE(8155,q.ln,`No column name was specified for column ${i+1} of '${nm}'.`)});const seen=new Set();for(const c of cols){const k=c.n.toLowerCase();if(seen.has(k))throw new TE(8156,q.ln,`The column '${c.n}' was specified multiple times for '${nm}'.`);seen.add(k)}
  if(names)r=genQuery(q,{...env,names});return{s:r.s,cols}}
 const anchorOf=b=>{while(b.t==='set')b=b.a;return b};
 const refs=(q,n)=>{let f=false;(function w(x){if(f||!x||typeof x!=='object')return;if(Array.isArray(x)){x.forEach(w);return}if(x.t==='table'&&!x.n.sch&&x.n.n.toLowerCase()===n){f=true;return}for(const k in x)if(k!=='tk'&&k!=='n')w(x[k])})(q);return f};
 function withs(w){if(!w||!w.length)return'';const out=w.map(c=>{const k=c.n.toLowerCase();if(ctes.has(k))throw new TE(239,c.ln,`Duplicate common table expression name '${c.n}' was specified.`);const rec=refs(c.q,k);const e={n:c.n,cols:null,rec};if(rec&&!(c.q.b.t==='set'&&c.q.b.op==='UNION ALL'))throw new TE(252,c.ln,`Recursive common table expression '${c.n}' does not contain a top-level UNION ALL operator.`);const env={sc:null,sub:1,lv:rec?{k,mx:c.mx??100}:null};
   if(rec){e.anchor=()=>{const a=genBody(anchorOf(c.q.b),{sc:null,sub:1},{});return a.cols.map((x,i)=>({n:c.cols?c.cols[i]:x.n,ty:x.ty}))};ctes.set(k,e)}
   const r=named(c.q,c.n,c.cols,env);if(!rec){e.cols=r.cols;ctes.set(k,e)}e.cols=r.cols;return`${Q(c.n)}(${r.cols.map(x=>Q(x.n)).join(', ')}${rec?', `__lv`':''}) AS (${r.s})`});
  return`WITH RECURSIVE ${out.join(', ')} `}

 function genQuery(q,env){const b=q.b;
  if(q.ord&&env.sub&&!q.off&&!q.json&&!q.xml&&!(b.t==='select'&&b.top))throw new TE(1033,q.ln,'The ORDER BY clause is invalid in views, inline functions, derived tables, subqueries, and common table expressions, unless TOP, OFFSET or FOR XML is also specified.');
  if(q.off&&b.t==='select'&&b.top)throw new TE(10741,q.ln,'A TOP can not be used in the same query or sub-query as a OFFSET.');
  if(q.json||q.xml){const r=genBody(b,{...env,names:null},q);
   if(q.xml){if(r.cols.length!==1)throw na("FOR XML PATH('') with more than one column",q.ln);const one=genBody(b,{...env,names:['v']},q);return{s:`SELECT group_concat(v, '') AS ${Q((env.names||['XML_F52E2B61-18A1-11d1-B105-00805F49916B'])[0])} FROM (${one.s})`,cols:[{n:'XML_F52E2B61-18A1-11d1-B105-00805F49916B',ty:S}],one:true}}
   r.cols.forEach((c,i)=>{if(!c.n)throw new TE(13605,q.ln,`Column expressions and data sources without names or aliases cannot be formatted as JSON text using FOR JSON clause. Add alias to the unnamed column or table.`)});const ns=r.cols.map((_,i)=>'c'+i),g=genBody(b,{...env,names:ns},q);const o={c:r.cols.map(c=>c.n),p:q.json.m==='PATH'?1:0,nl:q.json.nl,one:q.json.one,root:q.json.root,k:r.cols.map(c=>c.ty.k),sc:r.cols.map(c=>c.ty.k==='dec'?Math.min(c.ty.s,6):null),js:r.cols.map(c=>c.js?1:0)};
   return{s:`SELECT __forjson(json_group_array(json_array(${ns.map(Q).join(', ')})), ${L(JSON.stringify(o))}) AS ${Q((env.names||['JSON_F52E2B61-18A1-11d1-B105-00805F49916B'])[0])} FROM (${g.s})`,cols:[{n:'JSON_F52E2B61-18A1-11d1-B105-00805F49916B',ty:S,js:1}],one:true}}
  return genBody(b,env,q)}
 function genBody(b,env,q){
  if(b.t==='select')return genSelect(b,env,q);
  const parts=[];(function flat(x,top){if(x.t==='set'&&!(x.par&&!top)&&(top||x.op!=='INTERSECT'||0)){flat(x.a,false);parts.push(x.op);const y=x.b;parts.push(y)}else parts.push(x)})(b,true);
  let cols=null;const s=parts.map((x,i)=>{if(typeof x==='string')return x;const r=genBody(x,{...env,names:i?null:env.names},{});if(!cols)cols=r.cols;else if(cols.length!==r.cols.length)throw new TE(205,b.ln,'All queries combined using a UNION, INTERSECT or EXCEPT operator must have an equal number of expressions in their target lists.');else cols=cols.map((c,j)=>c.ty.k==='null'?{...c,ty:r.cols[j].ty}:c);return{x,r}}).map((o,i,all)=>{if(typeof o==='string')return o;const{x,r}=o,ps=all.filter(z=>z.r),ty=cols.map((_,j)=>unify(ps.map(z=>z.r.cols[j])));if(!env.lv&&r.cols.some((c,j)=>c.ty.k==='str'&&NUM.has(ty[j].k))){const un=cols.map((_,j)=>'u'+j),z=genBody(x,{...env,names:un},{});const nm=j=>i===0&&env.names?env.names[j]:r.cols[j].n||'(No column name)';if(i===0)cols=cols.map((c,j)=>c.ty.k==='str'&&NUM.has(ty[j].k)?{...c,ty:ty[j]}:c);return`SELECT ${r.cols.map((c,j)=>`${c.ty.k==='str'&&NUM.has(ty[j].k)?toNum({s:Q(un[j]),ty:c.ty},{t:'x'},ty[j].k):Q(un[j])} AS ${Q(nm(j))}`).join(', ')} FROM (${z.s})`}return x.t==='set'||x.top||r.lim?`SELECT * FROM (${r.s})`:r.s}).join(' ');
  let o='';if(q.ord)o=' ORDER BY '+q.ord.map(x=>{const e=x.e;let i=-1;if(e.t==='num'&&/^\d+$/.test(e.v)){i=+e.v-1;if(i<0||i>=cols.length)throw new TE(108,ln(e),`The ORDER BY position number ${e.v} is out of range of the number of items in the select list.`)}else if(e.t==='col'&&!e.q)i=cols.findIndex(c=>c.n&&c.n.toLowerCase()===e.n.toLowerCase());if(i<0){if(e.t==='col'&&!parts.some(x=>x.from&&x.from.some(f=>f.t==='table'&&(cat.get(f.n.n.toLowerCase())||{cols:[]}).cols.some(c=>c.n.toLowerCase()===e.n.toLowerCase()))))throw new TE(207,ln(e),`Invalid column name '${e.n}'.`);throw new TE(104,ln(e),'ORDER BY items must appear in the select list if the statement contains a UNION, INTERSECT or EXCEPT operator.')}return(i+1)+x.d}).join(', ');
  return{s:s+o+limit(q,env),cols,lim:!!q.off}}
 const limit=(q,env)=>q.off?` LIMIT ${q.fet?toNum(val(q.fet,{sc:env.sc,pl:'select'}),q.fet,'int'):-1} OFFSET ${toNum(val(q.off,{sc:env.sc,pl:'select'}),q.off,'int')}`:'';
 function genSets(s,env,q){const ord=q.ord||[],n=s.items.length;const oe=e=>{if(e.t==='num'&&/^\d+$/.test(e.v))return(s.items[+e.v-1]||{}).e||e;if(e.t==='col'&&!e.q){const h=s.items.find(i=>i.as&&i.as.toLowerCase()===e.n.toLowerCase());if(h)return h.e}return e};
  const items=[...s.items,...ord.map((o,i)=>({e:oe(o.e),as:'o'+i,tk:o.e.tk}))],names=items.map((_,i)=>'c'+i);const parts=s.sets.map(g=>genSelect({...s,sets:null,gon:g,top:null,dis:0,into:null,items},{...env,names,lv:null},{}));const cols=parts[0].cols.slice(0,n);const nm=i=>env.names?env.names[i]:cols[i].n;
  let lim=limit(q,env);if(s.top)lim=` LIMIT ${toNum(val(s.top,{sc:env.sc,pl:'select'}),s.top,'int')}`;return{s:`SELECT ${s.dis?'DISTINCT ':''}${cols.map((c,i)=>`c${i} AS ${Q(nm(i)||'(No column name)')}`).join(', ')}${env.lv?', 0 AS `__lv`':''} FROM (${parts.map(p=>p.s).join(' UNION ALL ')})${ord.length?' ORDER BY '+ord.map((o,i)=>`c${n+i}${o.d}`).join(', '):''}${lim}`,cols,lim:!!lim}}
 function genSelect(s,env,q){if(s.sets)return genSets(s,env,q);const sc={src:[],up:env.sc};let gnull=null;
  const fr=s.from?` FROM ${s.from.map(f=>from(f,sc)).join(', ')}`:'';
  const wh=s.where?` WHERE ${cond(s.where,{sc,pl:'where'}).s}`:'';
  let grp=null,gb='';if(s.group||s.having||s.items.some(i=>i.e&&hasAgg(i.e))||(q.ord||[]).some(o=>hasAgg(o.e))){grp=new Set();
   if(s.group){const gc=[],g=s.group.map(e=>{if(e.t==='num'||e.t==='str')throw new TE(164,ln(e),'Each GROUP BY expression must contain at least one column that is not an outer reference.');const r=val(e,{sc,pl:'group'});grp.add(r.s.toLowerCase());grp.add(r.s.toLowerCase().replace(/^\((.*)\)$/,'$1'));gc.push(ci(r));return r.s});if(s.gon){gnull=new Set();g.forEach((x,i)=>{if(!s.gon.includes(i)){gnull.add(x.toLowerCase());gnull.add(x.toLowerCase().replace(/^\((.*)\)$/,'$1'))}});const on=gc.filter((_,i)=>s.gon.includes(i));gb=on.length?' GROUP BY '+on.join(', '):''}else gb=' GROUP BY '+gc.join(', ')}}
  const gx=s.gon?{gnull,gsets:1}:{};
  const hv=s.having?` HAVING ${cond(s.having,{sc,pl:'having',grp,...gx}).s}`:'';
  const cols=[],its=[];const put=(r,n)=>{cols.push({n,ty:r.ty,js:r.js});its.push(r)};
  for(const it of s.items){if(it.star){const rs=it.q?sc.src.filter(r=>r.a.toLowerCase()===it.q.toLowerCase()):sc.src;if(!rs.length){if(it.q)throw new TE(107,it.tk.ln,`The column prefix '${it.q}' does not match with a table name or alias name used in the query.`);throw new TE(263,it.tk.ln,'Must specify table to select from.')}
    if(env.ex){its.push({s:'1',ty:I});cols.push({n:'x',ty:I});continue}for(const r of rs)for(const c of r.cols)put(gen({t:'col',n:c.n,q:r.a,tk:it.tk},{sc,pl:'select',grp,...gx}),c.n);continue}
   const r=val(it.e,{sc,pl:'select',grp,...gx});let e=it.e;while(e.t==='par')e=e.e;put(r,it.as||(e.t==='col'?r.nm:null))}
  const ordx=(q.ord||[]).map(o=>{let e=o.e;
   if(e.t==='num'&&/^\d+$/.test(e.v)){const i=+e.v;if(i<1||i>cols.length)throw new TE(108,ln(e),`The ORDER BY position number ${e.v} is out of range of the number of items in the select list.`);return{s:String(i),x:its[i-1].s,d:o.d}}
   if(e.t==='col'&&!e.q){const h=cols.map((c,i)=>c.n&&c.n.toLowerCase()===e.n.toLowerCase()?i:-1).filter(i=>i>=0);if(new Set(h.map(i=>its[i].s)).size>1)throw new TE(209,ln(e),`Ambiguous column name '${e.n}'.`);if(h.length)return{s:String(h[0]+1),x:its[h[0]].s,d:o.d}}
   const r=val(e,{sc,pl:'order',grp});const k=its.findIndex(x=>x.s.toLowerCase()===r.s.toLowerCase());if(s.dis&&k<0)throw new TE(145,ln(e),'ORDER BY items must appear in the select list if SELECT DISTINCT is specified.');return{s:k>=0?String(k+1):ci(r),x:r.s,d:o.d}});
  const ob=ordx.length?' ORDER BY '+ordx.map(o=>o.s+o.d).join(', '):'';
  let lim=limit(q,env);if(s.top){const n=toNum(val(s.top,{sc:env.sc,pl:'select'}),s.top,'int');if(s.ties){if(!ordx.length)throw new TE(1062,s.ln,'The TOP N WITH TIES clause is not allowed without a corresponding ORDER BY clause.');
    lim=` LIMIT (SELECT COUNT(*) FROM (SELECT RANK() OVER (ORDER BY ${ordx.map((o,i)=>`o${i}${o.d}`).join(', ')}) AS r FROM (SELECT ${ordx.map((o,i)=>`${o.x} AS o${i}`).join(', ')}${fr}${wh}${gb}${hv})) WHERE r <= ${n})`}
   else lim=s.pct?` LIMIT (SELECT CAST(__m('ceil',COUNT(*) * ${n} / 100.0,NULL) AS INTEGER) FROM (SELECT 1${fr}${wh}${gb}${hv}))`:` LIMIT ${n}`}
  const nm=i=>env.names?env.names[i]:cols[i].n;
  /* a recursive CTE carries the number of rounds in a hidden column, so it stops at MAXRECURSION like SQL Server */
  const self=env.lv&&sc.src.find(r=>r.cte===env.lv.k),lv=env.lv?`, ${self?`__rlv(${Q(self.a)}.\`__lv\`, ${env.lv.mx})`:0} AS \`__lv\``:'';
  return{s:`SELECT ${s.dis?'DISTINCT ':''}${its.map((r,i)=>`${ci(fits(r))} AS ${Q(nm(i)||'(No column name)')}`).join(', ')}${lv}${fr}${wh}${gb}${hv}${ob}${lim}`,cols,lim:!!lim,one:!!(grp&&!s.group)||(s.top&&s.top.t==='num'&&+s.top.v===1&&!s.ties)||(s.top&&s.top.t==='par'&&s.top.e.v==='1'&&!s.ties)||!s.from,
   pk:s.from&&s.from.length===1&&s.from[0].t==='table'&&sc.src[0].base?{t:sc.src[0].base,s:`SELECT ${Q(sc.src[0].a)}.rowid${fr}${wh}${grp||s.dis?'':(ordx.length?' ORDER BY '+ordx.map(o=>o.x+o.d).join(', '):'')+lim}`}:null}}

 /* INSERT / UPDATE / DELETE */
 const target=(n,l)=>{if(n.tv){const v=vars.get(n.n.toLowerCase());if(!v||!v.tbl)throw new TE(1087,l,`Must declare the table variable "${n.n}".`);return cat.get(v.tbl.toLowerCase())}const t=cat.get(n.n.toLowerCase());if(!t)throw new TE(208,l,`Invalid object name '${n.n}'.`);if(t.virt)throw new TE(286,l,'The logical tables INSERTED and DELETED cannot be updated.');return t};
 function put(r,node,col,t){if(r.ty.k==='null')return r.s;const ty=col.ty,lt=litNum(node);let s;if(ty.k==='unk')return r.s;
  if(ty.k==='int'&&isN(r.ty)){const w=ty.w||'int',b=LIM[w];if(lt!==null){const v=Math.trunc(lt);if(b&&(v<b[0]||v>b[1]))throw new TE(over(w,v)[0],ln(node),over(w,v)[1]);return r.ty.k==='int'?r.s:`CAST(${r.s} AS INTEGER)`}if(b&&(r.ar||r.ty.k==='dec'||r.ty.k==='float'||WIDE(r.ty)>WIDE(ty)))return`CAST(__irg(${r.s},'${w}',0,0) AS INTEGER)`;return r.s}
  if(ty.k==='dec'&&lt!==null&&Math.abs(rnd(lt,ty.s))>=10**(ty.p-ty.s))throw new TE(8115,ln(node),`Arithmetic overflow error converting ${r.ty.k==='int'?'int':'numeric'} to data type numeric.`);
  if((ty.k==='int')&&(r.ty.k==='dec'||r.ty.k==='float'))s=`CAST(${r.s} AS INTEGER)`;else if(ty.k==='dec'){s=coerce(r,node,ty);if(lt===null&&r.ty.k==='int'&&ty.p-ty.s<10)s=`__dec(${s},${ty.p},${ty.s},0,'int')`;else if(r.ty.k==='dec'&&(r.ty.s>ty.s||lt===null&&r.ty.p-r.ty.s>ty.p-ty.s)||r.ty.k==='float')s=`__dec(${s},${ty.p},${ty.s},0,NULL)`}else if(ty.k==='bit'&&isN(r.ty))s=/^[01]$/.test(r.s)?r.s:`(CASE WHEN ${r.s} = 0 THEN 0 ELSE 1 END)`;else s=coerce(r,node,ty);
  if(ty.k==='str'&&ty.n){const v=litOf(node);if(v===null?(!r.ty.n||r.ty.n>ty.n):v.length>ty.n)s=`__len(${s},${ty.n},${L(t.n)},${L(col.n)})`}return s}
 /* writing through a CTE or a view works when one table is underneath */
 function via(q,nm,cols,l,upd){const b=q.b,no=()=>new TE(4405,l,`View or function '${nm}' is not updatable because the modification affects multiple base tables.`);if(b.t==='select'&&(b.group||b.having||b.items.some(i=>i.e&&hasAgg(i.e)))&&(upd||[]).some(x=>{const i=b.items.findIndex((i,j)=>((cols&&cols[j])||i.as||(i.e&&i.e.n)||'').toLowerCase()===x.toLowerCase());return i>=0&&b.items[i].e&&b.items[i].e.t!=='col'}))throw new TE(4406,l,`Update or insert of view or function '${nm}' failed because it contains a derived or constant field.`);if(b.t!=='select'||b.group||b.sets||b.having||b.dis||b.items.some(i=>i.e&&hasAgg(i.e)))throw new TE(4403,l,`Cannot update the view or function '${nm}' because it contains aggregates, or a DISTINCT or GROUP BY clause, or PIVOT or UNPIVOT operator.`);if(!b.from||b.from.length!==1||b.from[0].t!=='table'||b.from[0].n.tv)throw no();const f=b.from[0],t=cat.get(f.n.n.toLowerCase());if(!t)throw new TE(208,l,`Invalid object name '${f.n.n}'.`);if(t.view||t.virt)throw no();
  const r=named({...q,b:{...b,items:[...b.items,{e:{t:'raw',s:`${Q(f.a)}.rowid`,ty:I},as:'__rid',tk:{ln:l}}]}},nm,cols?[...cols,'__rid']:null,{sc:null,sub:1});const src=b.items.flatMap(i=>i.star?t.cols.map(c=>c.n):[i.e.t==='col'?i.e.n:null]);const map=new Map(r.cols.slice(0,-1).map((c,i)=>[c.n.toLowerCase(),src[i]]));return{t,s:r.s,cols:r.cols.slice(0,-1),map}}
 const mapped=(v,n,l,nm)=>{const k=n.toLowerCase();if(!v.map.has(k))throw new TE(207,l,`Invalid column name '${n}'.`);const c=v.map.get(k);if(!c)throw new TE(4406,l,`Update or insert of view or function '${nm}' failed because it contains a derived or constant field.`);return c};
 function insert(s){let t=target(s.n,s.ln),chk=null;if(t.view){const nm=t.n,v=binder(cat,new Map(),EX).via(t.ast.q,t.n,t.ast.cols,s.ln);if(t.ast.chk)chk=v.s;s={...s,n:{n:v.t.n},cols:(s.cols||v.cols.map(c=>c.n)).map(c=>mapped(v,c,s.ln,nm))};t=v.t}
  const w=withs(s.w);const cols=s.cols?s.cols.map(c=>{const h=t.cols.find(x=>!x.hid&&x.n.toLowerCase()===c.toLowerCase());if(!h)throw new TE(207,s.ln,`Invalid column name '${c}'.`);if(h.comp)throw new TE(271,s.ln,`The column "${h.n}" cannot be modified because it is either a computed column or is the result of a UNION operator.`);if(h.id&&EX.idins!==t.n.toLowerCase())throw new TE(544,s.ln,`Cannot insert explicit value for identity column in table '${t.n}' when IDENTITY_INSERT is set to OFF.`);return h}):t.cols.filter(c=>!c.id&&!c.comp);
  const idc=t.cols.find(c=>c.id&&!cols.includes(c)),iv=idc?`__ident(${L(t.n.toLowerCase())})`:'';if(idc)identInit(EX.db,t);const out=x=>({t,s:x,chk});
  const hc=[...(idc?[idc]:[]),...cols],head=`${w}INSERT INTO ${Q(t.n)}${hc.length?` (${hc.map(c=>Q(c.n)).join(', ')})`:''}`,I0=idc?iv+', ':'';
  if(s.rows){if(s.rows.length===1&&!s.rows[0].length)return out(idc?`${w}INSERT INTO ${Q(t.n)} (${Q(idc.n)}) VALUES (${iv})`:`${w}INSERT INTO ${Q(t.n)} DEFAULT VALUES`);const mis=s.rows.find(r=>r.length!==cols.length);if(mis){if(!s.cols)throw new TE(213,s.ln,'Column name or number of supplied values does not match table definition.');throw mis.length>cols.length?new TE(110,s.ln,'There are fewer columns in the INSERT statement than values specified in the VALUES clause. The number of values in the VALUES clause must match the number of columns specified in the INSERT statement.'):new TE(109,s.ln,'There are more columns in the INSERT statement than values specified in the VALUES clause. The number of values in the VALUES clause must match the number of columns specified in the INSERT statement.')}
   return out(`${head} VALUES ${s.rows.map(r=>`(${I0}${r.map((e,i)=>e.t==='default'?cols[i].df??'NULL':put(val(e,{sc:null,pl:'select'}),e,cols[i],t)).join(', ')})`).join(', ')}`)}
  const names=cols.map((_,i)=>'c'+i);const r=genQuery(s.q,{sc:null});if(r.cols.length!==cols.length)throw s.cols?new TE(r.cols.length>cols.length?121:120,s.ln,`The select list for the INSERT statement contains ${r.cols.length>cols.length?'more':'fewer'} items than the insert list. The number of SELECT values must match the number of INSERT columns.`):new TE(213,s.ln,'Column name or number of supplied values does not match table definition.');
  const g=genQuery(s.q,{sc:null,names});return out(`${head} SELECT ${I0}${cols.map((c,i)=>put({s:Q('c'+i),ty:r.cols[i].ty},{t:'x'},c,t)).join(', ')} FROM (${g.s})`)}
 function dml(s){const w=withs(s.w);let t,a,fr,rid,v=null,chk=null,sc={src:[],up:null};const nm=s.n.n,ct=!s.n.tv&&(s.w||[]).find(c=>c.n.toLowerCase()===nm.toLowerCase()),vw=!ct&&!s.n.tv&&cat.get(nm.toLowerCase());
  if(!s.from&&(ct||vw&&vw.view)){const up=(s.set||[]).map(x=>x.c.n);v=ct?via(ct.q,ct.n,ct.cols,s.ln,up):binder(cat,new Map(),EX).via(vw.ast.q,vw.n,vw.ast.cols,s.ln,up);t=v.t;a=nm;rid=`${Q(a)}.\`__rid\``;sc.src.push({a,cols:v.cols,base:t.n});fr=`(${v.s}) AS ${Q(a)}`;if(vw&&vw.ast.chk)chk=v.s}
  else if(s.from){fr=s.from.map(f=>from(f,sc)).join(', ');const h=sc.src.find(r=>r.a.toLowerCase()===nm.toLowerCase())||sc.src.find(r=>r.base&&r.base.toLowerCase()===nm.toLowerCase());if(!h||!h.base)throw new TE(208,s.ln,`Invalid object name '${nm}'.`);t=cat.get(h.base.toLowerCase());a=h.a;rid=`${Q(a)}.rowid`}
  else{t=target(s.n,s.ln);a=t.n;rid=`${Q(a)}.rowid`;sc.src.push({a,cols:t.cols,base:t.n});fr=null}
  const wh=s.where?` WHERE ${cond(s.where,{sc,pl:'where'}).s}`:'',lim=s.top?` LIMIT ${toNum(val(s.top,{sc:null,pl:'select'}),s.top,'int')}`:'';const sel=`${w}SELECT ${rid} FROM ${fr||Q(t.n)}${wh}${lim}`;
  if(s.t==='delete')return{t,sel,chk:null,s:fr||lim?`${w}DELETE FROM ${Q(t.n)} WHERE rowid IN (SELECT ${rid} FROM ${fr||Q(t.n)}${wh}${lim})`:`${w}DELETE FROM ${Q(t.n)}${wh}`};
  const set=s.set.map(({c,e})=>{const cn=v?mapped(v,c.n,c.ln,nm):c.n;const h=t.cols.find(x=>!x.hid&&x.n.toLowerCase()===cn.toLowerCase());if(!h)throw new TE(207,c.ln,`Invalid column name '${c.n}'.`);if(h.id)throw new TE(8102,c.ln,`Cannot update identity column '${h.n}'.`);if(h.comp)throw new TE(271,c.ln,`The column "${h.n}" cannot be modified because it is either a computed column or is the result of a UNION operator.`);if(hasWin(e))throw new TE(4108,c.ln,'Windowed functions can only appear in the SELECT or ORDER BY clauses.');return[h.n,put(e.t==='default'?{s:h.df??'NULL',ty:h.ty}:val(e,{sc,pl:'set'}),e,h,t)]});const cols=set.map(x=>x[0]);
  if(!fr&&!lim)return{t,sel,chk,cols,s:`${w}UPDATE ${Q(t.n)} SET ${set.map(([n,v])=>`${Q(n)} = ${v}`).join(', ')}${wh}`};
  return{t,sel,chk,cols,s:`${w}UPDATE ${Q(t.n)} SET ${set.map(([n],i)=>`${Q(n)} = \`__s\`.v${i}`).join(', ')} FROM (SELECT ${rid} AS r, ${set.map(([,v],i)=>`${v} AS v${i}`).join(', ')} FROM ${fr||Q(t.n)}${wh}${lim}) AS \`__s\` WHERE ${Q(t.n)}.rowid = \`__s\`.r`}}
 /* tables: built from a stored definition (spec), so ALTER TABLE can change it later */
 function tableSQL(sp){const tn=sp.n,all=[];const bare=e=>({sc:{src:[{a:tn,cols:all}],up:null},pl:'check',bare:1});
  for(const c of sp.cols)if(!c.comp)all.push({n:c.n,ty:toType(c.ty,badType)});
  for(const c of sp.cols)if(c.comp){const r=val(pexp(c.comp),bare());if(/__[a-z]/.test(r.s))throw na('A computed column built on this function',1);c.cs=r.s;c.ty=tyNode(r.ty);all.push({n:c.n,ty:r.ty})}
  const pk=sp.cons.find(k=>k.k==='pk'&&!k.late),one=pk&&pk.c.length===1?pk.c[0].toLowerCase():null;
  const cols=sp.cols.map(c=>{const y=toType(c.ty,badType),ip=c.n.toLowerCase()===one;let s=`${Q(c.n)} ${c.ident&&ip?'INTEGER':declOf(c.ty)}`;if(y.k==='str')s+=' COLLATE NOCASE';if(c.comp)return s+` AS (${c.cs})`;
   if(ip)s+=c.ident?' PRIMARY KEY':' NOT NULL PRIMARY KEY';else if(c.nn)s+=' NOT NULL';
   if(c.def!=null){const e=pexp(c.def),v=coerce(val(e,{sc:null,pl:'select'}),e,y);s+=/^(-?[\d.]+|'(?:[^']|'')*'|NULL)$/.test(v)?` DEFAULT ${v}`:` DEFAULT (${v})`}return s});
  for(const k of sp.cons){if(k.k==='pk'&&!k.late&&!one)cols.push(`CONSTRAINT ${Q(k.n)} PRIMARY KEY (${k.c.map(Q).join(', ')})`);if(k.k==='chk')cols.push(`CONSTRAINT ${Q(k.n)} CHECK (${cond(pexp(k.x),bare()).s})`);
   if(k.k==='fk'){const r=k.r,self=r.n.toLowerCase()===tn.toLowerCase(),p=self?{n:tn,cols:null}:cat.get(r.n.toLowerCase());if(!p||p.view)throw new TE(1767,1,`Foreign key '${k.n}' references invalid table '${r.n}'.`);
    if(p.cols&&r.cols)for(const x of r.cols)if(!p.cols.some(y=>y.n.toLowerCase()===x.toLowerCase()))throw new TE(1770,1,`Foreign key '${k.n}' references invalid column '${x}' in referenced table '${p.n}'.`);
    const pc=r.cols||(self?(pk?pk.c:[]):p.cols.filter(x=>x.pk).map(x=>x.n));cols.push(`CONSTRAINT ${Q(k.n)} FOREIGN KEY (${k.c.map(Q).join(', ')}) REFERENCES ${Q(p.n)}${pc.length?`(${pc.map(Q).join(', ')})`:''}${r.del?` ON DELETE ${r.del}`:''}${r.upd?` ON UPDATE ${r.upd}`:''}`)}}
  return`CREATE TABLE ${Q(tn)} (${cols.join(', ')})`}
 const con1=k=>`NOT (${cond(pexp(k.x),{sc:{src:[{a:'x',cols:k.cols}],up:null},pl:'check',bare:1}).s})`;
 function view(t){const A=t.ast,w=withs(A.w),r=named(A.q,t.n,A.cols,{sc:null,sub:1});return{s:w+r.s,cols:r.cols}}
 /* rows for OUTPUT: inserted / deleted (and the MERGE source) side by side */
 function outq(items,srcs){const sc={src:[],up:null};const fr=srcs.map((x,i)=>{addSrc(sc,{a:x.a,cols:x.cols},1);return`${virt([{n:'__k',ty:I},...x.cols],x.rows.map((r,j)=>[j,...(r||x.cols.map(()=>null))]))} AS ${Q(x.a)}${i?` ON ${Q(x.a)}.__k = ${Q(srcs[0].a)}.__k`:''}`}).join(' JOIN ');
  const cols=[],its=[];for(const it of items){if(it.star){const r=sc.src.find(r=>r.a.toLowerCase()===(it.q||'').toLowerCase());if(!r)throw new TE(107,it.tk.ln,`The column prefix '${it.q||''}' does not match with a table name or alias name used in the query.`);for(const c of r.cols){cols.push(c);its.push(`${Q(r.a)}.${Q(c.n)}`)}continue}const r=val(it.e,{sc,pl:'select'});cols.push({n:it.as||r.nm||null,ty:r.ty});its.push(r.s)}
  return{cols,s:`SELECT ${its.map((x,i)=>`${x} AS ${Q(cols[i].n||'(No column name)')}`).join(', ')} FROM ${fr} ORDER BY ${Q(srcs[0].a)}.__k`}}
 function merge(s){const w=withs(s.w),t=target(s.n,s.ln);const sc={src:[],up:null};addSrc(sc,{a:s.a,cols:t.cols,base:t.n},s.ln);const ss=from(s.src,sc),sr=sc.src[1];const T1=`${Q(t.n)} AS ${Q(s.a)}`,on=cond(s.on,{sc,pl:'on'}).s,rid=`${Q(s.a)}.rowid`;
  const scol=sr.cols.map(c=>c.x||`${Q(sr.a)}.${Q(c.n)}`);const col=(c,l)=>{const h=t.cols.find(x=>x.n.toLowerCase()===c.toLowerCase());if(!h)throw new TE(207,l,`Invalid column name '${c}'.`);return h};
  const part=(k,scx,fr)=>{const ws=s.wh.filter(x=>x.k===k);if(!ws.length)return null;const br=`CASE ${ws.map((x,i)=>`WHEN ${x.c?cond(x.c,{sc:scx,pl:'where'}).s:'1'} THEN ${i+1}`).join(' ')} ELSE 0 END`;const vals=[],acts=ws.map(x=>{const a={a:x.a,at:vals.length,cols:[]};
    if(x.a==='U')for(const{c,e}of x.set){const h=col(c.n,c.ln);if(h.id)throw new TE(8102,c.ln,`Cannot update identity column '${h.n}'.`);a.cols.push(h.n);vals.push(e.t==='default'?h.df??'NULL':put(val(e,{sc:scx,pl:'set'}),e,h,t))}
    if(x.a==='I'){const cs=x.cols?x.cols.map(c=>col(c,x.ln)):t.cols.filter(c=>!c.id&&!c.comp);if(cs.length!==x.vals.length)throw new TE(x.vals.length>cs.length?110:109,x.ln,'The number of values in the VALUES clause must match the number of columns specified in the INSERT statement.');cs.forEach((h,i)=>{a.cols.push(h.n);const e=x.vals[i];vals.push(e.t==='default'?h.df??'NULL':put(val(e,{sc:scx,pl:'set'}),e,h,t))})}return a});
   return{acts,nv:vals.length,s:`${w}SELECT ${k==='I'?'NULL':rid} AS r, ${br} AS b${vals.map((v,i)=>`, ${v} AS v${i}`).join('')}${k==='S'?'':scol.map((c,i)=>`, ${c} AS s${i}`).join('')} FROM ${fr}`}};
  return{t,sr,M:part('M',sc,`${T1} JOIN ${ss} ON ${on}`),I:part('I',{src:[sr],up:null},`${ss} WHERE NOT EXISTS (SELECT 1 FROM ${T1} WHERE ${on})`),S:part('S',{src:[sc.src[0]],up:null},`${T1} WHERE NOT EXISTS (SELECT 1 FROM ${ss} WHERE ${on})`)}}
 const castcol=(t,h,ty)=>val({t:'cast',e:{t:'col',n:h.n,tk:{ln:1}},ty,tk:{ln:1}},{sc:{src:[{a:t.n,cols:t.cols}],up:null},pl:'select',bare:1}).s;
 return{withs,genQuery,insert,dml,castcol,tableSQL,con1,view,outq,merge,named,via,val:e=>val(e,{sc:null,pl:'select'}),str:e=>toStr(val(e,{sc:null,pl:'select'})),cond:e=>cond(e,{sc:null,pl:'where'}).s,target}}

/* ---------- objects kept beside the tables: definitions of tables, views, procedures, functions, triggers ---------- */
const PX=new Map(),pexp=x=>{let e=PX.get(x);if(!e)PX.set(x,e=parse(x,'expr'));return e};
const AST=new Map(),astOf=d=>{let a=AST.get(d);if(!a)AST.set(d,a=parse(d)[0]);return a};
const tyNode=t=>t.k==='str'?{n:'VARCHAR',a:t.n||'MAX',raw:'varchar'}:t.k==='dec'?{n:'DECIMAL',a:t.p,b:t.s,raw:'decimal'}:{n:({int:(t.w||'int').toUpperCase(),bit:'BIT',float:'FLOAT',date:'DATE',dt:t.fs===undefined?'DATETIME':'DATETIME2'})[t.k]||'INT',raw:'int'};
const litv=(v,ty)=>v===null||v===undefined?'NULL':typeof v==='number'?(Number.isInteger(v)&&ty&&(ty.k==='dec'||ty.k==='float')?v+'.0':String(v)):L(v);
const virt=(cols,rows)=>rows.length?`(SELECT ${cols.map((c,i)=>`column${i+1}${c.ty.k==='str'?' COLLATE NOCASE':''} AS ${Q(c.n)}`).join(', ')} FROM (VALUES ${rows.map(r=>`(${r.map((v,i)=>litv(v,cols[i].ty)).join(', ')})`).join(', ')}))`:`(SELECT ${cols.map(c=>`NULL AS ${Q(c.n)}`).join(', ')} WHERE 0)`;
const lit=v=>{const tk={ln:1,v:String(v)};return v===null||v===undefined?{t:'null',tk}:typeof v==='number'?(v<0?{t:'un',op:'-',e:{t:'num',v:String(-v),tk},tk}:{t:'num',v:String(v),tk}):{t:'str',v:String(v),tk}};
const short=n=>n.replace(/^#/,'').replace(/^@(\w+)__\d+$/,'$1');
function mkspec(tn,b){const sp={n:tn,cols:[],cons:[]},s0=short(tn),names=new Set(),seen=new Set();const nm=(g,a)=>{let n=g||a,i=2;while(names.has(n.toLowerCase()))n=a+'_'+i++;names.add(n.toLowerCase());return n};const T=y=>({n:y.n,a:y.a,b:y.b,raw:y.raw});
 for(const c of b.cols){const k=c.n.toLowerCase();if(seen.has(k))throw new TE(2705,c.ln,`Column names in each table must be unique. Column name '${c.n}' in table '${tn}' is specified more than once.`);seen.add(k);
  if(c.comp){sp.cols.push({n:c.n,comp:c.comp});continue}toType(c.ty,badType);const d={n:c.n,ty:T(c.ty)};if(c.nn||c.pk||c.ident)d.nn=1;if(c.ident){if(toType(c.ty,badType).k!=='int')throw new TE(2749,c.ln,`Identity column '${c.n}' must be of data type int, bigint, smallint, tinyint, or decimal or numeric with a scale of 0, unencrypted, and constrained to be nonnullable.`);d.ident=c.ident}
  if(c.def!=null){d.def=c.def;d.dfn=nm(c.dfn,`DF__${s0}__${c.n}`)}sp.cols.push(d);
  if(c.pk)sp.cons.push({k:'pk',n:nm(c.pkn,`PK__${s0}`),c:[c.n]});if(c.uq)sp.cons.push({k:'uq',n:nm(c.uqn,`UQ__${s0}__${c.n}`),c:[c.n]});for(const x of c.chk||[])sp.cons.push({k:'chk',n:nm(x.n,`CK__${s0}__${c.n}`),x:x.x,col:c.n});
  if(c.ref)sp.cons.push({k:'fk',n:nm(c.ref.nm,`FK__${s0}__${c.n}`),c:[c.n],r:{n:c.ref.n.n,cols:c.ref.cols,del:c.ref.DELETE,upd:c.ref.UPDATE}})}
 (b.cons||[]).forEach((k,i)=>addcon(sp,k,nm,i+1));return sp}
function addcon(sp,k,nm,i){const s0=short(sp.n);nm=nm||((g,a)=>{let n=g||a,j=2;while(sp.cons.some(x=>x.n.toLowerCase()===n.toLowerCase()))n=a+'_'+j++;return n});const cs=(k.c||[]).map(x=>{const c=sp.cols.find(y=>y.n.toLowerCase()===x.toLowerCase());if(!c)throw new TE(1911,1,`Column name '${x}' does not exist in the target table, index or view.`);return c});const c=cs.map(x=>x.n);
 if(k.k==='pk'){if(sp.cons.some(x=>x.k==='pk'))throw new TE(1779,1,`Table '${sp.n}' already has a primary key defined on it.`);cs.forEach(x=>x.nn=1);sp.cons.push({k:'pk',n:nm(k.n,`PK__${s0}`),c})}
 else if(k.k==='uq')sp.cons.push({k:'uq',n:nm(k.n,`UQ__${s0}__${c[0]}`),c});else if(k.k==='chk'){const cs=new Set();try{(function w(n){if(n.t==='col')cs.add(n.n.toLowerCase());kids(n).forEach(w)})(pexp(k.x))}catch(e){}const one=cs.size===1&&sp.cols.find(c=>cs.has(c.n.toLowerCase()));sp.cons.push({k:'chk',n:nm(k.n,`CK__${s0}__${i||sp.cons.length+1}`),x:k.x,...(one?{col:one.n}:{})})}
 else if(k.k==='fk')sp.cons.push({k:'fk',n:nm(k.n,`FK__${s0}__${c[0]}`),c,r:{n:k.r.n.n,cols:k.r.cols,del:k.r.DELETE,upd:k.r.UPDATE}});else{if(cs[0].def!=null)throw new TE(1781,1,'Column already has a DEFAULT bound to it.');cs[0].def=k.x;cs[0].dfn=nm(k.n,`DF__${s0}__${c[0]}`)}
 return sp.cons[sp.cons.length-1]}
function putObj(db,k,n,o){db.exec('CREATE TABLE IF NOT EXISTS __obj(k TEXT, n TEXT, j TEXT, PRIMARY KEY(k,n))');db.run('INSERT INTO __obj(k,n,j) VALUES(?,?,?) ON CONFLICT(k,n) DO UPDATE SET j=excluded.j',[k,n.toLowerCase(),JSON.stringify(o)]);ses(db).ov++}
function delObj(db,k,n){db.run('DELETE FROM __obj WHERE k=? AND n=?',[k,n.toLowerCase()]);ses(db).ov++}

/* ---------- user-defined functions, called from inside queries ---------- */
let UN=0,DEPTH=0;
const newS=(db,q)=>({db,Z:ses(db),sets:[],msgs:[],errs:[],changes:0,rc:0,lerr:0,fs:-1,pick:null,wrote:false,trace:[],steps:0,t0:performance.now(),depth:0,tryd:0,trg:0,chain:[],err:null,flow:false,quiet:q});
function armUdf(db,o){const z=ses(db);let nm=z.udf.get(o.def);if(nm)return nm;nm='__u'+(++UN);z.udf.set(o.def,nm);const f=(...a)=>{try{return callFn(db,o,a)}catch(e){throw e instanceof TE?X(e.n,e.m):e}};Object.defineProperty(f,'length',{value:o.ast.ps.length});db.create_function(nm,f);return nm}
function callFn(db,o,a){if(++DEPTH>32){DEPTH=0;throw new TE(217,1,'Maximum stored procedure, function, trigger, or view nesting level exceeded (limit 32).')}const S=newS(db,1),fr=frame(S,o.def);fr.proc=o.n;fr.fn=o.ast.ret;S.trg=1;
 try{o.ast.ps.forEach((p,i)=>fr.vars.set(p.n.toLowerCase(),{nm:p.n,ty:toType(p.ty,badCast),tn:p.ty,v:a[i]??null}));seq(S,fr,o.ast.b);return fr.ret??null}finally{DEPTH=Math.max(0,DEPTH-1);leave(S,fr)}}
function callTF(db,o,args){const vals=args.length?raw(db,'SELECT '+args.join(', '))[0].values[0]:[];const S=newS(db,1),fr=frame(S,o.def);fr.proc=o.n;S.trg=1;
 try{o.ast.ps.forEach((p,i)=>fr.vars.set(p.n.toLowerCase(),{nm:p.n,ty:toType(p.ty,badCast),tn:p.ty,v:vals[i]??null}));tvar(S,fr,o.ast.tv,o.ast.tb);seq(S,fr,o.ast.b);const r=raw(db,`SELECT * FROM ${Q(fr.vars.get(o.ast.tv.toLowerCase()).tbl)}`)[0];return r?r.values:[]}finally{leave(S,fr)}}

/* ---------- running ---------- */
const SOFT=new Set([515,547,550,2601,2627,2628,8134,8115,512,3701,3902,3903,8102,544,2812,201,8144,8145,8162,50000,16905,16915,16916,16917,3621]);/* these end the statement; the batch goes on */
const COMPILE=new Set([102,104,107,108,109,110,111,116,120,121,128,130,137,144,145,147,156,164,174,189,195,205,207,208,209,213,263,319,1013,1033,1062,1087,4104,4108,4112,4121,8120,8121,8127,8155,8156]);
const SES=new WeakMap();
function ses(db){let z=SES.get(db);if(!z){SES.set(db,z={id:new Map(),tx:0,ov:0,opt:{},last:null,udf:new Map(),sq:new Map(),cat:null});try{for(const [q] of (db.exec("SELECT sql FROM sqlite_master WHERE sql LIKE '%\\_\\_%' ESCAPE '\\'")[0]||{values:[]}).values)arm(db,q)}catch(e){}}return z}
const frame=(S,src)=>({vars:new Map(),src,tmp:[],had:new Set(catalog(S.db).keys()),pend:[],cur:new Map(),up:null,proc:null});
function leave(S,fr,top){for(const n of fr.tmp.reverse()){if(top&&n[0]!=='@')continue;try{S.db.exec(`DROP TABLE IF EXISTS ${Q(n)}`);delObj(S.db,'U',n)}catch(e){}}fr.tmp=[]}
function getcat(S,fr){let c=catalog(S.db);let v=null;for(let f=fr;f&&!v;f=f.up)v=f.virt;if(fr.pend.length||v){const d=new Map(c);d.objs=c.objs;d.spec=c.spec;d.ix=c.ix;d.db=c.db;if(v)for(const[k,x]of v)d.set(k,x);
  for(const[t,n]of fr.pend){const x=d.get(t);if(x)d.set(t,{...x,cols:x.cols.map(y=>y.n===n?{...y,hid:1}:y)})}return d}return c}
const ctx=(S,fr)=>({db:S.db,err:S.err,trig:(function f(x){return x?x.trig||f(x.up):null})(fr),idins:S.Z.opt.IDINS,udf:o=>armUdf(S.db,o),tf:(o,a)=>callTF(S.db,o,a),tx:S.Z.tx,
 sys:n=>({'@@rowcount':S.rc,'@@error':S.lerr,'@@trancount':S.Z.tx+(S.trg&&!S.quiet&&!S.Z.tx?1:0),'@@identity':S.Z.last,'@@fetch_status':S.fs,'@@nestlevel':S.depth,'@@spid':51,'@@servername':'PRACTICE','@@version':'Practice engine for Microsoft SQL Server syntax, running in your browser'})[n]});
const bind=(S,fr)=>binder(getcat(S,fr),fr.vars,ctx(S,fr));
const evalCast=(S,fr,e,ty)=>raw(S.db,`SELECT ${bind(S,fr).val({t:'cast',e,ty,tk:e.tk||{ln:1}}).s}`)[0].values[0][0];
const setvar=(fr,n,l)=>{const v=fr.vars.get(n.toLowerCase());if(!v||v.tbl)throw new TE(137,l,`Must declare the scalar variable "${n}".`);return v};
const strOf=(S,fr,e)=>raw(S.db,`SELECT ${bind(S,fr).str(e)}`)[0].values[0][0];
const test=(S,fr,s)=>!!raw(S.db,`SELECT CASE WHEN ${bind(S,fr).cond(s.c)} THEN 1 ELSE 0 END`)[0].values[0][0];
const fmsg=(m,a)=>{let i=0;return String(m??'').replace(/%[-+0# ]*\d*(?:\.\d+)?([sdiuoxX%])/g,(x,k)=>k==='%'?'%':i<a.length?(a[i++]??'(null)'):'(null)')};
function log(S,fr,s,note){if(S.quiet||S.trace.length>=400)return;const v={};for(const x of fr.vars.values())if(!x.tbl&&x.nm)v[x.nm]=x.v;S.trace.push({ln:s.ln,p:fr.proc||'',d:S.depth,x:fr.src.slice(s.s0,s.c1||s.s1).replace(/--[^\n]*/g,'').replace(/\s+/g,' ').trim().slice(0,140),note:note||'',v})}
/* the value that was there already: the same statement runs on a copy of the table without its rules */
function dupKey(db,b,t,c){try{const own=Q(t),q=b.replace(/^((?:WITH [\s\S]*?)?)(INSERT INTO|UPDATE) (`(?:[^`]|``)*`)/,(m,w,k,n)=>n.toLowerCase()===own.toLowerCase()&&!w?`${k} __dup`:m);if(q===b||/__ident\(/.test(b))return'';db.exec('SAVEPOINT __dk');
  try{const cs=db.exec(`SELECT name FROM pragma_table_info(${L(t)})`)[0].values.map(v=>Q(v[0]));db.exec(`CREATE TABLE __dup (${cs.join(', ')})`);const up=/^UPDATE/.test(q);if(up)db.exec(`INSERT INTO __dup(rowid, ${cs.join(', ')}) SELECT rowid, ${cs.join(', ')} FROM ${own}`);raw(db,up?q.split(own+'.').join('__dup.'):q);
   const k=c.map(Q),eq=k.map(x=>`a.${x} IS b.${x} COLLATE NOCASE`).join(' AND '),v=db.exec(`SELECT ${k.map(x=>'a.'+x).join(', ')} FROM __dup a WHERE ${up?'':`EXISTS (SELECT 1 FROM ${own} b WHERE ${eq}) OR `}EXISTS (SELECT 1 FROM __dup b WHERE b.rowid < a.rowid AND ${eq}) ORDER BY a.rowid LIMIT 1`)[0];return v?keyText(v.values[0]):''}finally{db.exec('ROLLBACK TO __dk;RELEASE __dk')}}catch(x){return''}}
const keyText=v=>` The duplicate key value is (${v.map(x=>x===null?'<NULL>':x).join(', ')}).`;
const firstDup=(db,t,c)=>{try{const k=c.map(x=>Q(x)+' COLLATE NOCASE').join(', ');return keyText(db.exec(`SELECT ${c.map(Q).join(', ')} FROM ${Q(t)} GROUP BY ${k} HAVING COUNT(*) > 1 ORDER BY ${k} LIMIT 1`)[0].values[0])}catch(e){return''}};
function explain(e,s,db,b){if(e instanceof TE)return e;const m=String(e&&e.message||e);let r;if(HIT||m==='interrupted')return slow(s.ln,1);if(r=/@@(\d+)@@([\s\S]*)/.exec(m))return new TE(+r[1],s.ln,r[2]);const cat=catalog(db),D=n=>`${n[0]==='#'?'tempdb':DB}.dbo.${short(n)===n?n:n[0]==='#'?n:'@'+short(n)}`,O=n=>/^dbo\./.test(n)?n:`dbo.${n}`;
 const verb=({insert:'INSERT',update:'UPDATE',delete:'DELETE',merge:'MERGE',truncate:'DELETE'})[s.t]||'INSERT';const spec=t=>cat.spec.get(t.toLowerCase());
 if(r=/NOT NULL constraint failed: (.+)\.(.+)/.exec(m))return new TE(515,s.ln,`Cannot insert the value NULL into column '${r[2]}', table '${D(r[1])}'; column does not allow nulls. ${verb==='MERGE'?'UPDATE':verb} fails.`);
 if(r=/UNIQUE constraint failed: (.+)/.exec(m)){const cs=r[1].split(', ').map(x=>x.split('.')),t=cs[0][0],c=cs.map(x=>x[1].toLowerCase()).join();const k=(spec(t)||{cons:[]}).cons.find(k=>(k.k==='pk'||k.k==='uq')&&k.c.map(x=>x.toLowerCase()).join()===c);
  if(k)return new TE(2627,s.ln,`Violation of ${k.k==='pk'?'PRIMARY KEY':'UNIQUE KEY'} constraint '${k.n}'. Cannot insert duplicate key in object '${O(t)}'.${dupKey(db,b,t,cs.map(x=>x[1]))}`,14);const x=cat.ix.find(x=>x.uq&&x.t.toLowerCase()===t.toLowerCase());return new TE(2601,s.ln,`Cannot insert duplicate key row in object '${O(t)}' with unique index '${x?x.n:c}'.${dupKey(db,b,t,cs.map(x=>x[1]))}`,14)}
 if(r=/CHECK constraint failed: (.*)/.exec(m)){let tn='',col='';for(const sp of cat.spec.values())for(const k of sp.cons)if(k.n===r[1]){tn=sp.n;col=k.col||''}return new TE(547,s.ln,`The ${verb} statement conflicted with the CHECK constraint "${r[1]}". The conflict occurred in database "${DB}", table "${O(tn)}"${col?`, column '${col}'`:''}.`)}
 if(/FOREIGN KEY constraint failed/.test(m)){let d='';try{db.exec('SAVEPOINT fk;PRAGMA defer_foreign_keys=ON');try{raw(db,b);const v=db.exec('PRAGMA foreign_key_check')[0].values[0];const k=db.exec(`SELECT "from","to","table" FROM pragma_foreign_key_list('${v[0]}') WHERE id=${v[3]}`)[0].values[0];const t=s.n&&s.n.n;
   const nm=((spec(v[0])||{cons:[]}).cons.find(x=>x.k==='fk'&&x.c[0].toLowerCase()===k[0].toLowerCase()&&x.r.n.toLowerCase()===k[2].toLowerCase())||{}).n||`FK__${v[0]}__${k[0]}`;const own=t&&v[0].toLowerCase()===t.toLowerCase()&&verb!=='DELETE';
   d=own?`The ${verb} statement conflicted with the FOREIGN KEY constraint "${nm}". The conflict occurred in database "${DB}", table "dbo.${k[2]}", column '${k[1]||'id'}'.`:`The ${verb} statement conflicted with the REFERENCE constraint "${nm}". The conflict occurred in database "${DB}", table "dbo.${v[0]}", column '${k[0]}'.`}finally{db.exec('ROLLBACK TO fk;RELEASE fk')}}catch(x){}
  return new TE(547,s.ln,d||`The ${verb} statement conflicted with a FOREIGN KEY constraint.`)}
 if(r=/no such column: (.*)/.exec(m))return new TE(207,s.ln,`Invalid column name '${r[1].replace(/`/g,'').replace(/^.*\./,'')}'.`);if(r=/no such table: (.*)/.exec(m))return new TE(208,s.ln,`Invalid object name '${r[1]}'.`);
 return new TE(0,s.ln,m)}
const ENDED=new Set([515,547,550,1505,2601,2627,2628]);
const record=(S,e)=>{if(e.pre)record(S,e.pre);e.dress();S.errs.push(e);S.msgs.push({t:'e',x:e.message});if(ENDED.has(e.n)&&!e.trg)S.msgs.push({t:'p',x:'The statement has been terminated.'});if(e.post)record(S,e.post);S.lerr=e.n||50000};
function undoTx(S){if(S.Z.tx){try{S.db.exec('ROLLBACK')}catch(e){}S.Z.tx=0;S.Z.ov++}}
function seq(S,fr,l){for(const s of l){const r=step(S,fr,s);if(r)return r}return 0}
const slow=(l,q)=>Object.assign(new TE(0,l,q?`This query ran for more than ${LIMIT/1000} seconds, so it was stopped. It probably combines far too many rows: check that every JOIN has an ON condition that links the two tables.`:`This script ran for more than ${LIMIT/1000} seconds, so it was stopped. Check that the WHILE condition becomes false at some point.`),{fatal:1});
function step(S,fr,s){if(HIT)throw slow(s.ln,1);if(++S.steps>20000)throw Object.assign(new TE(0,s.ln,'This script ran more than 20,000 statements, so it was stopped. Check that the WHILE condition becomes false at some point.'),{fatal:1});if(!(S.steps%64)&&performance.now()-S.t0>LIMIT)throw slow(s.ln);
 const guard=f=>{try{return f()}catch(e0){const e=explain(e0,s,S.db,S.lastq||'');e.fr=e.fr||fr;if(fr.proc&&!e.proc)e.proc=fr.proc;throw e.dress()}};
 switch(s.t){case'block':return seq(S,fr,s.b);
  case'if':{S.flow=true;const ok=guard(()=>test(S,fr,s));log(S,fr,s,ok?'true':s.b?'false → ELSE':'false');S.rc=0;return ok?step(S,fr,s.a):s.b?step(S,fr,s.b):0}
  case'while':S.flow=true;for(;;){const ok=guard(()=>test(S,fr,s));log(S,fr,s,ok?'true: run the block':'false: leave the loop');if(!ok)return 0;const r=step(S,fr,s.a);if(r==='break')return 0;if(r==='return')return r;if(++S.steps>20000)step(S,fr,s)}
  case'break':case'continue':log(S,fr,s);return s.t;
  case'return':guard(()=>{if(s.e){if(fr.top)throw new TE(178,s.ln,'A RETURN statement with a return value cannot be used in this context.');fr.ret=evalCast(S,fr,s.e,fr.fn||{n:'INT',raw:'int'})}});log(S,fr,s);return'return';
  case'try':{S.flow=true;S.tryd++;let live=true;try{const r=seq(S,fr,s.b);S.tryd--;live=false;return r}catch(e){if(live)S.tryd--;if(!(e instanceof TE)||e.fatal||COMPILE.has(e.n)&&e.fr===fr)throw e;const old=S.err;S.err=e;S.lerr=e.n;log(S,fr,{ln:s.ln,s0:0,s1:0},`error ${e.n} on line ${e.line}: jump to CATCH`);try{return seq(S,fr,s.c)}finally{S.err=old}}}}
 try{const n0=S.trace.length;guard(()=>exec1(S,fr,s));if(S.trace.length===n0)log(S,fr,s);if(s.t!=='raise')S.lerr=0;return 0}
 catch(e){for(const[t,c]of e.n===207?fr.pend:[])try{S.db.exec(`ALTER TABLE ${Q(t)} DROP COLUMN ${Q(c)}`);const sp=catalog(S.db).spec.get(t);if(sp)putObj(S.db,'U',t,{...sp,cols:sp.cols.filter(x=>x.n!==c)})}catch(x){}
  if(e instanceof TE&&!S.tryd&&!e.fatal&&!e.hard&&SOFT.has(e.n)&&!S.Z.opt.XACT_ABORT&&(!S.trg||s.t==='raise')){log(S,fr,s,'error '+e.n);record(S,e);return 0}
  if(!S.tryd&&S.Z.opt.XACT_ABORT)undoTx(S);throw e}}
function tvar(S,fr,n,tb){const t=`${n}__${++UN}`;mktable(S,fr,mkspec(t,tb));fr.vars.set(n.toLowerCase(),{nm:null,tbl:t})}
/* SQL Server allows one NULL in a UNIQUE column; the engine underneath allows many, so a guard keeps count */
function oneNull(db,t,n,c){const cols=(db.exec(`SELECT name FROM pragma_table_info(${L(t)}) WHERE "notnull" = 0 AND pk = 0`)[0]||{values:[]}).values.map(v=>v[0].toLowerCase());if(!c.some(x=>cols.includes(x.toLowerCase())))return;const k=c.map(Q),any=p=>k.map(x=>p+x+' IS NULL').join(' OR ');
 if(db.exec(`SELECT 1 FROM ${Q(t)} WHERE ${any('')} GROUP BY ${k.join(', ')} HAVING COUNT(*) > 1 LIMIT 1`).length){manyNull(db,n);db.exec(`DROP INDEX ${Q(n)}`);throw Error('UNIQUE constraint failed')}
 const fail=x=>`WHEN ${any('NEW.')} BEGIN SELECT RAISE(ABORT, ${L('UNIQUE constraint failed: '+c.map(y=>t+'.'+y).join(', '))}) WHERE EXISTS (SELECT 1 FROM ${Q(t)} WHERE ${k.map(y=>`${y} IS NEW.${y}`).join(' AND ')}${x}); END`;db.exec(`CREATE TRIGGER ${Q('__one_'+n)} BEFORE INSERT ON ${Q(t)} ${fail('')};CREATE TRIGGER ${Q('__onu_'+n)} BEFORE UPDATE OF ${k.join(', ')} ON ${Q(t)} ${fail(' AND rowid <> OLD.rowid')}`)}
const manyNull=(db,n)=>db.exec(`DROP TRIGGER IF EXISTS ${Q('__one_'+n)};DROP TRIGGER IF EXISTS ${Q('__onu_'+n)}`);
function mktable(S,fr,sp){raw(S.db,bind(S,fr).tableSQL(sp));for(const k of sp.cons)if(k.k==='uq'){S.db.exec(`CREATE UNIQUE INDEX ${Q(k.n)} ON ${Q(sp.n)} (${k.c.map(Q).join(', ')})`);oneNull(S.db,sp.n,k.n,k.c)}putObj(S.db,'U',sp.n,sp);S.Z.id.delete(sp.n.toLowerCase());if(/^[#@]/.test(sp.n))fr.tmp.push(sp.n)}
function respec(S,fr,sp){const q=bind(S,fr).tableSQL(sp);arm(S.db,q);S.db.exec('PRAGMA writable_schema=ON');S.db.run("UPDATE sqlite_master SET sql=? WHERE type='table' AND name=?",[q,sp.n]);S.db.exec('PRAGMA writable_schema=RESET');putObj(S.db,'U',sp.n,sp)}
const trigs=(cat,t,ev)=>[...cat.objs.values()].filter(o=>o.k==='TR'&&!o.off&&o.on.toLowerCase()===t.toLowerCase()&&o.ast.ev.includes(ev));
function fire(S,fr,list,t,ins,del,sets){for(const o of list){if(S.chain.includes(o.n))continue;if(++S.depth>32)throw new TE(217,1,'Maximum stored procedure, function, trigger, or view nesting level exceeded (limit 32).');S.flow=true;if(o===list[0]&&S.cur)log(S,fr,S.cur);const nf=frame(S,o.def);nf.proc=o.n;nf.up=fr;nf.trig={cols:sets};const cols=t.cols.map(c=>({n:c.n,ty:c.ty}));
  nf.virt=new Map([['inserted',{n:'inserted',cols,virt:virt(cols,ins)}],['deleted',{n:'deleted',cols,virt:virt(cols,del)}]]);S.chain.push(o.n);S.trg++;S.trace.push({ln:'',p:o.n,d:S.depth,x:`trigger ${o.n} fires (inserted: ${ins.length}, deleted: ${del.length})`,note:'',v:{}});const opt={...S.Z.opt};S.Z.opt.XACT_ABORT=false;const nv=nf.vars;nf.vars=new Map(nv);
  try{seq(S,nf,o.ast.b)}catch(e){e.trg=1;e.hard=1;throw e}finally{S.Z.opt=opt;S.chain.pop();S.trg--;S.depth--;leave(S,nf)}
  if(nf.rb)throw Object.assign(new TE(3609,1,'The transaction ended in the trigger. The batch has been aborted.'),{hard:1,trg:1,proc:null})}}
const said=(S,k)=>{S.changes=k;S.rc=k;if(!S.Z.opt.NOCOUNT)S.msgs.push({t:'i',x:`(${k} row${k===1?'':'s'} affected)`})};
const show=(S,res)=>{S.sets.push(res);S.msgs.push({t:'r',i:S.sets.length-1})};
const mark=c=>c.ty.k==='dec'&&c.ty.s<3?c.ty.s:null;
function rowsOf(S,t,ids){if(!ids.length)return[];const m=new Map();for(const r of (raw(S.db,`SELECT rowid AS __r, ${t.cols.map(c=>Q(c.n)).join(', ')} FROM ${Q(t.n)} WHERE rowid IN (${ids.join(',')})`)[0]||{values:[]}).values)m.set(r[0],r.slice(1));return ids.map(i=>m.get(i)||null)}
function output(S,fr,o,srcs){const q=bind(S,fr).outq(o.items,srcs);const r=raw(S.db,q.s)[0]||{columns:q.cols.map(c=>c.n||'(No column name)'),values:[]};if(!o.into){r.dec=q.cols.map(mark);show(S,r);return}
 if(r.values.length)raw(S.db,bind(S,fr).insert({t:'insert',n:o.into,cols:o.cols,w:[],rows:r.values.map(v=>v.map(lit)),ln:1}).s)}
function atomic(S,f){const db=S.db;db.exec('SAVEPOINT __dml');try{const r=f();db.exec('RELEASE __dml');return r}catch(e){try{db.exec('ROLLBACK TO __dml;RELEASE __dml')}catch(x){}S.Z.ov++;if(e.trg)undoTx(S);throw e}}
function doDML(S,fr,s){S.cur=s.s1?s:null;const db=S.db,cat=getcat(S,fr),b=bind(S,fr);const d=s.t==='insert'?b.insert(s):b.dml(s),t=d.t;const ev=s.t.toUpperCase(),tr=t.n[0]==='@'?[]:trigs(cat,t.n,ev);S.lastq=d.s;S.wrote=S.dml=true;
 if(!s.out&&!tr.length&&!d.chk){raw(db,d.s);said(S,db.getRowsModified());return}
 atomic(S,()=>{let ids=[],del=[],ins=[];const all=()=>(db.exec(`SELECT rowid FROM ${Q(t.n)} ORDER BY rowid`)[0]||{values:[]}).values.map(v=>v[0]);const io=tr.find(o=>o.ast.io);
  if(s.t==='insert'){const h=new Set(all());if(io)db.exec('SAVEPOINT __io');raw(db,d.s);ids=all().filter(i=>!h.has(i));ins=rowsOf(S,t,ids)}
  else{ids=(raw(db,d.sel)[0]||{values:[]}).values.map(v=>v[0]);ids=[...new Set(ids)];del=rowsOf(S,t,ids);if(io)db.exec('SAVEPOINT __io');if(ids.length)raw(db,d.s);if(s.t==='update')ins=rowsOf(S,t,ids)}
  if(io){db.exec('ROLLBACK TO __io;RELEASE __io')}
  if(d.chk&&ids.length&&raw(db,`SELECT COUNT(*) FROM ${Q(t.n)} WHERE rowid IN (${ids.join(',')}) AND rowid NOT IN (SELECT __rid FROM (${d.chk}))`)[0].values[0][0])throw new TE(550,s.ln,'The attempted insert or update failed because the target view either specifies WITH CHECK OPTION or spans a view that specifies WITH CHECK OPTION and one or more rows resulting from the operation did not qualify under the CHECK OPTION constraint.');
  if(s.out){const no=ids.map(()=>null),cs=t.cols.map(c=>({n:c.n,ty:c.ty}));output(S,fr,s.out,[{a:'inserted',cols:cs,rows:ins.length?ins:no},{a:'deleted',cols:cs,rows:del.length?del:no}])}
  const n=ids.length;fire(S,fr,io?[io]:tr,t,ins,del,new Set((d.cols||t.cols.map(c=>c.n)).map(x=>x.toLowerCase())));said(S,n)})}
function doMerge(S,fr,s){S.cur=s;const db=S.db,b=bind(S,fr),m=b.merge(s),t=m.t,cat=getcat(S,fr);S.wrote=S.dml=true;S.lastq='';const get=x=>x?(raw(db,x.s)[0]||{values:[]}).values.filter(r=>r[1]):[];const R={M:get(m.M),S:get(m.S),I:get(m.I)};const seen=new Set();for(const r of R.M){if(seen.has(r[0]))throw new TE(8672,s.ln,'The MERGE statement attempted to UPDATE or DELETE the same row more than once. This happens when a target row matches more than one source row. A MERGE statement cannot UPDATE/DELETE the same row of the target table multiple times. Refine the ON clause to ensure a target row matches at most one source row, or use the GROUP BY clause to group the source rows.');seen.add(r[0])}
 atomic(S,()=>{const out=[],cols=t.cols.map(c=>({n:c.n,ty:c.ty})),idc=t.cols.find(c=>c.id);const go=q=>{S.lastq=q;raw(db,q)};
  for(const k of ['M','S','I'])for(const r of R[k]){const P=m[k],a=P.acts[r[1]-1],v=a.cols.map((_,i)=>r[2+a.at+i]),src=k==='S'?null:r.slice(2+P.nv);const ty=n=>t.cols.find(c=>c.n===n).ty;
   if(a.a==='I'){const cn=[...(idc&&!a.cols.includes(idc.n)?[idc.n]:[]),...a.cols];if(cn.length>a.cols.length)identInit(db,t);go(`INSERT INTO ${Q(t.n)} (${cn.map(Q).join(', ')}) VALUES (${[...(cn.length>a.cols.length?[`__ident(${L(t.n.toLowerCase())})`]:[]),...v.map((x,i)=>litv(x,ty(a.cols[i])))].join(', ')})`);const id=db.exec('SELECT last_insert_rowid()')[0].values[0][0];out.push({act:'INSERT',i:rowsOf(S,t,[id])[0],d:null,src})}
   else{const d=rowsOf(S,t,[r[0]])[0];if(a.a==='D'){go(`DELETE FROM ${Q(t.n)} WHERE rowid = ${r[0]}`);out.push({act:'DELETE',i:null,d,src})}else{go(`UPDATE ${Q(t.n)} SET ${a.cols.map((c,i)=>`${Q(c)} = ${litv(v[i],ty(c))}`).join(', ')} WHERE rowid = ${r[0]}`);out.push({act:'UPDATE',i:rowsOf(S,t,[r[0]])[0],d,src})}}}
  if(s.out)output(S,fr,s.out,[{a:'inserted',cols,rows:out.map(x=>x.i)},{a:'deleted',cols,rows:out.map(x=>x.d)},{a:m.sr.a,cols:m.sr.cols.map(c=>({n:c.n,ty:c.ty})),rows:out.map(x=>x.src)},{a:'__act',cols:[{n:'$action',ty:{k:'str'}}],rows:out.map(x=>[x.act])}]);
  for(const ev of ['INSERT','UPDATE','DELETE']){const x=out.filter(y=>y.act===ev);if(x.length)fire(S,fr,trigs(cat,t.n,ev),t,x.map(y=>y.i).filter(Boolean),x.map(y=>y.d).filter(Boolean),new Set(cols.map(c=>c.n.toLowerCase())))}
  said(S,out.length)})}
function call(S,fr,o,args,s){const ps=o.ast.ps,got=new Map();let named=false;args.forEach((a,i)=>{if(a.nm){named=true;const p=ps.find(p=>p.n.toLowerCase()===a.nm.toLowerCase());if(!p)throw new TE(8145,s.ln,`${a.nm} is not a parameter for procedure ${o.n}.`);got.set(p,a)}else{if(named)throw new TE(119,s.ln,`Must pass parameter number ${i+1} and subsequent parameters as '@name = value'. After the form '@name = value' has been used, all subsequent parameters must be passed in the form '@name = value'.`);if(!ps[i])throw new TE(8144,s.ln,`Procedure or function ${o.n} has too many arguments specified.`);got.set(ps[i],a)}});
 if(++S.depth>32){S.depth=0;throw Object.assign(new TE(217,s.ln,'Maximum stored procedure, function, trigger, or view nesting level exceeded (limit 32).'),{hard:1})}
 const nf=frame(S,o.def);nf.proc=o.n;nf.up=fr;
 for(const p of ps){const a=got.get(p);let v;if(a&&!a.df){if(a.out&&!p.out)throw new TE(8162,s.ln,`The formal parameter "${p.n}" was not declared as an OUTPUT parameter, but the actual parameter passed in requested output.`);v=evalCast(S,fr,a.e,p.ty)}else if(p.def)v=evalCast(S,fr,p.def,p.ty);else throw(S.depth--,new TE(201,s.ln,`Procedure or function '${o.n}' expects parameter '${p.n}', which was not supplied.`));nf.vars.set(p.n.toLowerCase(),{nm:p.n,ty:toType(p.ty,badCast),tn:p.ty,v})}
 log(S,fr,s,`enter ${o.n}`);const opt={...S.Z.opt};try{seq(S,nf,o.ast.b)}finally{S.depth--;S.Z.opt={...opt,IDINS:S.Z.opt.IDINS};leave(S,nf)}
 for(const p of ps){const a=got.get(p);if(a&&a.out){const v=setvar(fr,a.e.n,s.ln);v.v=evalCast(S,fr,lit(nf.vars.get(p.n.toLowerCase()).v),v.tn)}}return nf.ret??0}
function dyn(S,fr,text,ps,s){const prog=parse(String(text??''));if(++S.depth>32)throw new TE(217,s.ln,'Maximum stored procedure, function, trigger, or view nesting level exceeded (limit 32).');const nf=frame(S,String(text??''));nf.up=fr;for(const p of ps||[])nf.vars.set(p.nm.toLowerCase(),p);try{seq(S,nf,prog)}finally{S.depth--;leave(S,nf)}return nf}
function identInit(db,t){const z=ses(db),k=t.n.toLowerCase();if(z.id.has(k))return;const c=t.cols.find(c=>c.id);const m=db.exec(`SELECT MAX(${Q(c.n)}) FROM ${Q(t.n)}`)[0].values[0][0];z.id.set(k,m===null?c.id[0]-c.id[1]:m)}
const depOn=(cat,t,c)=>{const l=c.toLowerCase(),w=new RegExp('\\b'+l+'\\b','i');const sp=cat.spec.get(t.toLowerCase());const k=sp&&sp.cons.find(k=>(k.c||[]).some(x=>x.toLowerCase()===l)||k.x&&w.test(k.x));if(k)return k.n;const d=sp&&sp.cols.find(x=>x.n.toLowerCase()===l);if(d&&d.dfn)return d.dfn;const i=cat.ix.find(i=>i.t.toLowerCase()===t.toLowerCase()&&[...i.c.map(x=>x[0]),...i.inc].some(x=>x.toLowerCase()===l));return i?i.n:null};
function exec1(S,fr,s){const db=S.db,Z=S.Z,ex=q=>{S.lastq=q;return raw(db,q)};
 const realT=n=>{const c=getcat(S,fr),t=c.get((n.tv?(fr.vars.get(n.n.toLowerCase())||{}).tbl||'':n.n).toLowerCase());if(!t||t.view)throw new TE(n.tv?1087:4902,s.ln,n.tv?`Must declare the table variable "${n.n}".`:`Cannot find the object "${n.n}" because it does not exist or you do not have permissions.`);return t};
 const noside=()=>{if(S.quiet)throw new TE(443,s.ln,`Invalid use of a side-effecting operator '${s.t.toUpperCase()}' within a function.`)};
 switch(s.t){
 case'select':{const b=bind(S,fr),w=b.withs(s.w),body=s.q.b,sel=body.t==='select',into=sel&&body.into;
  if(into){if(getcat(S,fr).has(into.n.toLowerCase()))throw new TE(2714,s.ln,`There is already an object named '${into.n}' in the database.`,16,6);const r=b.named(s.q,into.n,null,{sc:null});mktable(S,fr,{n:into.n,cols:r.cols.map(c=>({n:c.n,ty:tyNode(c.ty)})),cons:[]});ex(`${w}INSERT INTO ${Q(into.n)} ${r.s}`);said(S,db.getRowsModified());S.wrote=true;return}
  if(sel&&body.items.some(i=>i.setv)){S.flow=true;if(body.items.some(i=>!i.setv))throw new TE(141,s.ln,'A SELECT statement that assigns a value to a variable must not be combined with data-retrieval operations.');const vs=body.items.map(i=>setvar(fr,i.setv,s.ln));
   const self=body.from&&body.items.some(i=>JSON.stringify(i.e,(k,v)=>k==='tk'?undefined:v).toLowerCase().includes(`"n":"${i.setv.toLowerCase()}"`));if(self){Z.fr=fr;for(const v of vs)v.raw=`__getv(${L(v.nm.toLowerCase())})`}
   try{const r=bind(S,fr).genQuery({...s.q,b:{...body,items:body.items.map((i,j)=>{const e={t:'cast',e:i.e,ty:vs[j].tn,tk:i.tk};return{e,as:'v'+j,tk:i.tk}})}},{sc:null});const sql=self?`${w}SELECT ${vs.map((v,j)=>`__setv(${L(v.nm.toLowerCase())}, v${j})`).join(', ')} FROM (${r.s})`:w+r.s;const x=ex(sql)[0];if(!self&&x)vs.forEach((v,j)=>v.v=x.values[x.values.length-1][j]);S.rc=x?x.values.length:0}finally{for(const v of vs)delete v.raw}return}
  if(S.quiet)throw new TE(444,s.ln,'Select statements included within a function cannot return data to a client.');
  const r=b.genQuery(s.q,{sc:null});let res=ex(w+r.s)[0];let k=null;if(s.q.json&&res&&S.depth===0)try{const t=res.values[0][0];if(t===null){res.values=[];k=0}else{const v=JSON.parse(s.q.json.one&&!s.q.json.root?`[${t}]`:t);k=(Array.isArray(v)?v:[].concat(...Object.values(v))).length}}catch(e){}
  if(!res)res={columns:r.cols.map(c=>c.n||'(No column name)'),values:[]};res.dec=r.cols.map(mark);show(S,res);said(S,k??res.values.length);S.pick=r.pk&&!s.w.length&&S.depth===0?r.pk:null;return}
 case'insert':if(!s.n.tv)noside();if(s.exec){const keep=S.sets,km=S.msgs;S.sets=[];S.msgs=[];let got;try{exec1(S,fr,s.exec)}finally{got=S.sets;S.sets=keep;const m=S.msgs.filter(x=>x.t==='p'||x.t==='e');S.msgs=km;km.push(...m)}const rows=got.flatMap(g=>g.values.map(v=>v.map(lit)));if(rows.length)doDML(S,fr,{...s,exec:null,rows});else said(S,0);return}doDML(S,fr,s);return;
 case'update':case'delete':if(!s.n.tv)noside();doDML(S,fr,s);return;
 case'merge':noside();doMerge(S,fr,s);return;
 case'truncate':{noside();const t=realT(s.n);for(const x of getcat(S,fr).values())if(!x.view&&!x.virt&&x.n!==t.n){const f=db.exec(`SELECT 1 FROM pragma_foreign_key_list('${x.n}') WHERE lower("table")='${t.n.toLowerCase()}'`);if(f.length)throw new TE(4712,s.ln,`Cannot truncate table '${t.n}' because it is being referenced by a FOREIGN KEY constraint.`)}ex(`DELETE FROM ${Q(t.n)}`);Z.id.delete(t.n.toLowerCase());S.changes=0;S.rc=0;S.wrote=true;return}
 case'begin':if(!Z.tx)ex('BEGIN');Z.tx++;S.wrote=true;S.flow=S.flow||false;return;
 case'commit':if(S.trg)return;if(!Z.tx)throw new TE(3902,s.ln,'The COMMIT TRANSACTION request has no corresponding BEGIN TRANSACTION.');if(Z.tx===1)ex('COMMIT');Z.tx--;return;
 case'save':if(!Z.tx)throw new TE(628,s.ln,'Cannot issue SAVE TRANSACTION when there is no active transaction.');ex(`SAVEPOINT ${Q('sp_'+s.sp.toLowerCase())}`);(Z.sps=Z.sps||new Set()).add(s.sp.toLowerCase());return;
 case'rollback':{let f=fr;while(f&&!f.trig)f=f.up;if(f){f.rb=1;return}if(!Z.tx)throw new TE(3903,s.ln,'The ROLLBACK TRANSACTION request has no corresponding BEGIN TRANSACTION.');if(s.sp&&Z.sps&&Z.sps.has(s.sp.toLowerCase())){ex(`ROLLBACK TO ${Q('sp_'+s.sp.toLowerCase())}`);Z.ov++;return}ex('ROLLBACK');Z.tx=0;Z.ov++;Z.sps=null;S.changes=0;return}
 case'declare':S.flow=true;for(const v of s.v){const k=v.n.toLowerCase();if(fr.vars.has(k))throw new TE(134,s.ln,`The variable name '${v.n}' has already been declared. Variable names must be unique within a query batch or stored procedure.`);if(v.tb){if(S.quiet)throw na('A table variable inside a scalar function',s.ln);tvar(S,fr,v.n,v.tb);continue}const ty=toType(v.ty,badCast);const x=v.e?evalCast(S,fr,v.e,v.ty):null;fr.vars.set(k,{nm:v.n,ty,tn:v.ty,v:x})}return;
 case'setv':{S.flow=true;const o=setvar(fr,s.n,s.ln);o.v=evalCast(S,fr,s.e,o.tn);S.rc=1;return}
 case'print':S.msgs.push({t:'p',x:strOf(S,fr,s.e)??''});S.rc=0;return;
 case'note':S.msgs.push({t:'p',x:s.x});return;
 case'wait':S.msgs.push({t:'p',x:`(WAITFOR ${s.k.toUpperCase()}: the practice engine doesn’t wait)`});return;
 case'opt':if(s.o==='IDENTITY_INSERT'){const t=realT(s.tb);Z.opt.IDINS=s.v?t.n.toLowerCase():null}else if(s.o==='ISOLATION')S.msgs.push({t:'p',x:`(Isolation level set to ${s.v}. The practice engine has one user, so nothing can block you here.)`});else Z.opt[s.o]=s.v;return;
 case'sec':{const pr=catalog(db).pr,FIX=/^(public|dbo|guest|db_\w+)$/i,has=n=>FIX.test(n)||pr.has(n.toLowerCase())&&pr.get(n.toLowerCase()).k!=='LOGIN',no=(w,n)=>new TE(15151,s.ln,`Cannot ${w} '${n}', because it does not exist or you do not have permission.`),lg=n=>pr.has('login '+n.toLowerCase());
  if(s.u==='CREATE'){if(s.k==='LOGIN')putObj(db,'PR','login '+s.n,{n:s.n,k:'LOGIN'});else{if(has(s.n))throw new TE(15023,s.ln,`User, group, or role '${s.n}' already exists in the current database.`);if(s.k==='USER'&&s.lg!==1&&!lg(typeof s.lg==='string'?s.lg:s.n))throw new TE(15007,s.ln,`'${typeof s.lg==='string'?s.lg:s.n}' is not a valid login or you do not have permission.`);putObj(db,'PR',s.n,{n:s.n,k:s.k})}}
  else if(s.u==='DROP'){const k=s.k==='LOGIN'?'login '+s.n.toLowerCase():s.n.toLowerCase();if(!pr.has(k)){if(!s.ife)throw no('drop the '+s.k.toLowerCase(),s.n);return}delObj(db,'PR',k)}
  else if(s.u==='ALTER'){if(!has(s.n))throw no('alter the '+s.k.toLowerCase(),s.n);if(s.m&&!has(s.m))throw no('add the principal',s.m)}
  else{if(s.on){const c=getcat(S,fr),n=s.on.n.toLowerCase();if(!c.has(n)&&!c.objs.has(n))throw no('find the object',s.on.n)}for(const n of s.to)if(!has(n))throw no('find the user',n)}
  S.wrote=true;S.msgs.push({t:'p',x:'(Accepted. The practice engine has one user, so permissions aren’t enforced here.)'});return}case'noop':return;
 case'throw':{if(!s.n){if(!S.err)throw new TE(10704,s.ln,"To rethrow an error, a THROW statement must be used inside a CATCH block. Insert the THROW statement inside a CATCH block, or add error parameters to the THROW statement.");throw Object.assign(new TE(S.err.n,S.err.line,S.err.m,S.err.lv,S.err.st),{hard:1,proc:S.err.proc})}const n=evalCast(S,fr,s.n,{n:'INT'});if(n<50000)throw new TE(35100,s.ln,`Error number ${n} in the THROW statement is outside the valid range. Specify an error number in the valid range of 50000 to 2147483647.`);throw Object.assign(new TE(n,s.ln,strOf(S,fr,s.m),16,evalCast(S,fr,s.st,{n:'INT'})),{hard:1})}
 case'raise':{const v=s.a.map(e=>raw(db,`SELECT ${bind(S,fr).val(e).s}`)[0].values[0][0]);const m=fmsg(v[0],v.slice(3)),lv=+v[1];if(lv<=10){S.msgs.push({t:'p',x:m});return}throw new TE(50000,s.ln,m,lv,+v[2]||1)}
 case'exec':{S.flow=true;const nm=s.n.n.toLowerCase(),A=i=>evalCast(S,fr,s.args[i].e,{n:'NVARCHAR',a:'MAX'});
  if(nm==='sp_executesql'){const q=A(0);const ps=[];if(s.args[1]){const defs=parse('CREATE PROCEDURE __x '+A(1)+' AS SELECT 1')[0].ps;const rest=s.args.slice(2);defs.forEach((d,i)=>{const a=rest.find(x=>x.nm&&x.nm.toLowerCase()===d.n.toLowerCase())||(!rest[i]||rest[i].nm?null:rest[i]);if(!a)throw new TE(8178,s.ln,`The parameterized query '${A(1)}' expects the parameter '${d.n}', which was not supplied.`);ps.push({nm:d.n,ty:toType(d.ty,badCast),tn:d.ty,v:evalCast(S,fr,a.e,d.ty),a})})}log(S,fr,s,'run the text');dyn(S,fr,q,ps,s);for(const p of ps)if(p.a.out)setvar(fr,p.a.e.n,s.ln).v=p.v;return}
  if(nm==='sp_helptext'){const o=getcat(S,fr).objs.get(A(0).replace(/^dbo\./i,'').toLowerCase());if(!o)throw new TE(15009,s.ln,`The object '${A(0)}' does not exist in database '${DB}' or is invalid for this operation.`);show(S,{columns:['Text'],values:o.def.split('\n').map(x=>[x])});return}
  if(nm==='sp_help'&&s.args.length){const c=getcat(S,fr),n=A(0).replace(/^dbo\./i,'').toLowerCase(),t=c.get(n);if(!t)throw new TE(15009,s.ln,`The object '${A(0)}' does not exist in database '${DB}' or is invalid for this operation.`);show(S,{columns:['Column_name','Type','Nullable','Identity'],values:t.cols.map(x=>[x.n,x.decl.toLowerCase()||TNAME[x.ty.k],x.nn?'no':'yes',x.id?'yes':'no'])});const sp=c.spec.get(n);if(sp&&sp.cons.length)show(S,{columns:['constraint_type','constraint_name','constraint_keys'],values:sp.cons.map(k=>[({pk:'PRIMARY KEY',uq:'UNIQUE',chk:'CHECK',fk:'FOREIGN KEY'})[k.k],k.n,k.x||k.c.join(', ')+(k.r?` → ${k.r.n}`:'')])});return}
  if(nm==='sp_rename'){const a=A(0).replace(/^dbo\./i,'').split('.'),to=A(1),c=getcat(S,fr),t=c.get(a[0].toLowerCase());if(!t||t.view)throw new TE(15225,s.ln,`No item by the name of '${A(0)}' could be found in the current database '${DB}', given that @itemtype was input as '(null)'.`);const sp=JSON.parse(JSON.stringify(c.spec.get(t.n.toLowerCase())||{n:t.n,cols:[],cons:[]}));const re=x=>new RegExp('\\b'+x+'\\b','gi');
   if(a[1]){const old=t.cols.find(x=>x.n.toLowerCase()===a[1].toLowerCase());if(!old)throw new TE(15248,s.ln,'Either the parameter @objname is ambiguous or the claimed @objtype (COLUMN) is wrong.');ex(`ALTER TABLE ${Q(t.n)} RENAME COLUMN ${Q(old.n)} TO ${Q(to)}`);for(const x of sp.cols){if(x.n===old.n)x.n=to;if(x.comp)x.comp=x.comp.replace(re(old.n),to)}for(const k of sp.cons){if(k.c)k.c=k.c.map(x=>x===old.n?to:x);if(k.x)k.x=k.x.replace(re(old.n),to);if(k.col===old.n)k.col=to}putObj(db,'U',t.n,sp)}
   else{ex(`ALTER TABLE ${Q(t.n)} RENAME TO ${Q(to)}`);delObj(db,'U',t.n);sp.n=to;putObj(db,'U',to,sp);for(const o of c.spec.values())if(o.cons.some(k=>k.r&&k.r.n.toLowerCase()===t.n.toLowerCase()))putObj(db,'U',o.n,{...o,cons:o.cons.map(k=>k.r&&k.r.n.toLowerCase()===t.n.toLowerCase()?{...k,r:{...k.r,n:to}}:k)});for(const i of c.ix)if(i.t.toLowerCase()===t.n.toLowerCase())putObj(db,'IX',i.n,{...i,t:to})}
   S.wrote=true;S.msgs.push({t:'p',x:'Caution: Changing any part of an object name could break scripts and stored procedures.'});return}
  const o=getcat(S,fr).objs.get(nm);if(!o||o.k!=='P'){if(!o&&/^(sp|xp)_/.test(nm))throw na(s.n.n,s.ln);throw new TE(2812,s.ln,`Could not find stored procedure '${s.n.n}'.`,16,62)}S.wrote=true;const rc=call(S,fr,o,s.args,s);if(s.rv)setvar(fr,s.rv,s.ln).v=rc;return}
 case'execs':S.flow=true;{const q=strOf(S,fr,s.e);log(S,fr,s,'run the text');dyn(S,fr,q,null,s)}return;
 case'cur':S.flow=true;fr.cur.set(s.n.toLowerCase(),{s,rows:null,i:-1});return;
 case'open':case'close':case'deallocate':case'fetch':{let f=fr,c;const k=s.n.toLowerCase();while(f&&!(c=f.cur.get(k)))f=f.up;if(!c)throw new TE(16916,s.ln,`A cursor with the name '${s.n}' does not exist.`);
  if(s.t==='open'){if(c.rows)throw new TE(16905,s.ln,'The cursor is already open.');const b=bind(S,fr),w=b.withs(c.s.w),r=b.genQuery(c.s.q,{sc:null});c.rows=(ex(w+r.s)[0]||{values:[]}).values;c.i=-1;c.nc=r.cols.length;return}
  if(s.t==='close'){if(!c.rows)throw new TE(16917,s.ln,'Cursor is not open.');c.rows=null;return}if(s.t==='deallocate'){f.cur.delete(k);return}
  if(!c.rows)throw new TE(16917,s.ln,'Cursor is not open.');c.i=s.d==='NEXT'?Math.min(c.i+1,c.rows.length):s.d==='PRIOR'?Math.max(c.i-1,-1):s.d==='FIRST'?0:c.rows.length-1;const r=c.rows[c.i];S.fs=r?0:-1;if(!r)return;if(s.into){if(s.into.length!==c.nc)throw new TE(16924,s.ln,'Cursorfetch: The number of variables declared in the INTO list must match that of selected columns.');s.into.forEach((n,i)=>{const v=setvar(fr,n,s.ln);v.v=evalCast(S,fr,lit(r[i]),v.tn)})}else show(S,{columns:r.map((_,i)=>'column'+(i+1)),values:[r]});return}
 case'ctable':{noside();if(getcat(S,fr).has(s.n.n.toLowerCase()))throw new TE(2714,s.ln,`There is already an object named '${s.n.n}' in the database.`,16,6);let sp;try{sp=mkspec(s.n.n,s);mktable(S,fr,sp)}catch(e){if(e instanceof TE){e.line=e.line===1?s.ln:e.line;e.dress()}throw e}for(const i of s.ix||[])exec1(S,fr,{t:'cindex',n:i.n,tb:s.n,c:i.c,inc:[],ln:s.ln});S.changes=0;S.wrote=true;return}
 case'cindex':{noside();const t=realT(s.tb),c=getcat(S,fr);for(const n of[...s.c.map(x=>x[0]),...s.inc])if(!t.cols.some(x=>x.n.toLowerCase()===n.toLowerCase()))throw new TE(1911,s.ln,`Column name '${n}' does not exist in the target table, index or view.`);if(c.ix.some(i=>i.n.toLowerCase()===s.n.toLowerCase()&&i.t.toLowerCase()===t.n.toLowerCase()))throw new TE(1913,s.ln,`The operation failed because an index or statistics with name '${s.n}' already exists on table 'dbo.${t.n}'.`);
   if(s.cl&&(c.spec.get(t.n.toLowerCase())||{cons:[]}).cons.some(k=>k.k==='pk'))throw new TE(1902,s.ln,`Cannot create more than one clustered index on table 'dbo.${t.n}'. Drop the existing clustered index '${c.spec.get(t.n.toLowerCase()).cons.find(k=>k.k==='pk').n}' before creating another.`);
   const wx=s.wx?` WHERE ${binder(c,fr.vars,ctx(S,fr)).con1({x:s.wx,cols:t.cols}).replace(/^NOT \((.*)\)$/,'$1')}`:'';try{ex(`CREATE ${s.uq?'UNIQUE ':''}INDEX ${Q(s.n)} ON ${Q(t.n)} (${[...s.c.map(([c,d])=>Q(c)+d),...(s.uq?[]:s.inc.map(Q))].join(', ')})${wx}`);if(s.uq&&!wx)oneNull(db,t.n,s.n,s.c.map(x=>x[0]))}catch(e){if(/UNIQUE constraint failed/.test(e.message))throw new TE(1505,s.ln,`The CREATE UNIQUE INDEX statement terminated because a duplicate key was found for the object name 'dbo.${t.n}' and the index name '${s.n}'.${firstDup(db,t.n,s.c.map(x=>x[0]))}`);throw e}putObj(db,'IX',s.n,{n:s.n,t:t.n,c:s.c,uq:!!s.uq,cl:!!s.cl,inc:s.inc,wx:s.wx||null});S.wrote=true;return}
 case'cseq':noside();if(getcat(S,fr).objs.has(s.n.n.toLowerCase()))throw new TE(2714,s.ln,`There is already an object named '${s.n.n}' in the database.`);putObj(db,'SO',s.n.n,{n:s.n.n,st:s.st,by:s.by,def:`CREATE SEQUENCE ${s.n.n} START WITH ${s.st} INCREMENT BY ${s.by}`});Z.sq.delete(s.n.n.toLowerCase());S.wrote=true;return;
 case'module':{noside();const c=getcat(S,fr),k=s.k==='VIEW'?'V':s.k==='PROCEDURE'?'P':s.k==='TRIGGER'?'TR':s.inl?'IF':s.tv?'TF':'FN',key=s.n.n.toLowerCase(),old=c.objs.get(key)||c.get(key);
  if(old&&s.how==='new')throw new TE(2714,s.ln,`There is already an object named '${s.n.n}' in the database.`,16,3);if(!old&&s.how==='alter')throw new TE(208,s.ln,`Invalid object name '${s.n.n}'.`,16,6);if(old&&(old.k||'U')!==k&&!(old.view&&k==='V'))throw new TE(2010,s.ln,`Cannot perform alter on '${s.n.n}' because it is an incompatible object type.`);
  const def=s.def.replace(/^\s*(CREATE\s+OR\s+ALTER|ALTER)\b/i,'CREATE'),X2=ctx(S,fr),nocol=e=>{if(e.n===8155)throw new TE(4511,s.ln,`Create View or Function failed because no column name was specified for column ${(/column (\d+)/.exec(e.m)||[])[1]}.`);throw e};
  if(k==='V')try{binder(c,new Map(),X2).view({n:s.n.n,ast:s})}catch(e){nocol(e)}
  if(k==='IF')try{const b=binder(c,new Map(s.ps.map(p=>[p.n.toLowerCase(),{raw:'NULL',ty:toType(p.ty,badCast)}])),X2);b.withs(s.w);b.named(s.q,s.n.n,null,{sc:null,sub:1})}catch(e){nocol(e)}
  if(k==='FN'||k==='TF'){const l=s.b[0].b;if(l[l.length-1].t!=='return')throw new TE(455,s.ln,'The last statement included within a function must be a return statement.')}
  if(k==='TR'){const t=c.get(s.on.n.toLowerCase());if(!t)throw new TE(8197,s.ln,`The object '${s.on.n}' does not exist or is invalid for this operation.`);if(t.view)throw na('A trigger on a view',s.ln)}
  putObj(db,k,s.n.n,{n:s.n.n,def,...(k==='TR'?{on:c.get(s.on.n.toLowerCase()).n}:{})});S.changes=0;S.wrote=true;return}
 case'addcol':{noside();const t=realT(s.n),k=t.n.toLowerCase(),c=getcat(S,fr),sp=JSON.parse(JSON.stringify(c.spec.get(k)));const cnt=db.exec(`SELECT COUNT(*) FROM ${Q(t.n)}`)[0].values[0][0];
  for(const x of s.cols){if(t.cols.some(y=>y.n.toLowerCase()===x.n.toLowerCase()))throw new TE(2705,s.ln,`Column names in each table must be unique. Column name '${x.n}' in table '${t.n}' is specified more than once.`);if(x.nn&&x.def==null&&!x.ident&&cnt)throw new TE(4901,s.ln,`ALTER TABLE only allows columns to be added that can contain nulls, or have a DEFAULT definition specified, or the column being added is an identity or timestamp column, or alternatively if none of the previous conditions are satisfied the table must be empty to allow addition of this column. Column '${x.n}' cannot be added to non-empty table '${t.n}' because it does not satisfy these conditions.`)}
  const one=mkspec(t.n,{cols:s.cols});for(const k2 of one.cons){if(k2.k==='pk')k2.late=1;let n=k2.n,i=2;while(sp.cons.some(z=>z.n===n))n=k2.n+'_'+i++;k2.n=n}sp.cols.push(...one.cols);sp.cons.push(...one.cons);respec(S,fr,sp);const b=bind(S,fr);
  for(const x of one.cols){if(x.comp)continue;if(x.ident){Z.id.delete(k);let i=x.ident[0];for(const [r] of (db.exec(`SELECT rowid FROM ${Q(t.n)} ORDER BY rowid`)[0]||{values:[]}).values){db.exec(`UPDATE ${Q(t.n)} SET ${Q(x.n)} = ${i} WHERE rowid = ${r}`);i+=x.ident[1]}continue}if(cnt&&x.def!=null){const e=pexp(x.def);raw(db,x.nn||s.wv?`UPDATE ${Q(t.n)} SET ${Q(x.n)} = ${b.val({t:'cast',e,ty:x.ty,tk:{ln:s.ln}}).s}`:`UPDATE ${Q(t.n)} SET ${Q(x.n)} = NULL`)}}
  for(const k2 of one.cons)if(k2.k==='uq'||k2.k==='pk')ex(`CREATE UNIQUE INDEX ${Q(k2.n)} ON ${Q(t.n)} (${k2.c.map(Q).join(', ')})`);if(fr.had.has(k))for(const x of one.cols)fr.pend.push([k,x.n]);S.changes=0;S.wrote=true;return}
 case'addcon':{noside();const t=realT(s.n),c=getcat(S,fr),sp=JSON.parse(JSON.stringify(c.spec.get(t.n.toLowerCase())));for(const k of s.cons){if(k.n&&[...c.spec.values()].some(z=>z.cons.some(y=>y.n.toLowerCase()===k.n.toLowerCase())||z.cols.some(y=>(y.dfn||'').toLowerCase()===k.n.toLowerCase())))throw new TE(2714,s.ln,`There is already an object named '${k.n}' in the database.`);const a=addcon(sp,k);if(k.k==='df')continue;
    if(a.k==='chk'&&raw(db,`SELECT COUNT(*) FROM ${Q(t.n)} WHERE ${bind(S,fr).con1({x:a.x,cols:t.cols})}`)[0].values[0][0])throw new TE(547,s.ln,`The ALTER TABLE statement conflicted with the CHECK constraint "${a.n}". The conflict occurred in database "${DB}", table "dbo.${t.n}".`);
    if(a.k==='fk'){const p=c.get(a.r.n.toLowerCase());if(!p)throw new TE(1767,s.ln,`Foreign key '${a.n}' references invalid table '${a.r.n}'.`);const pc=a.r.cols||p.cols.filter(x=>x.pk).map(x=>x.n);if(raw(db,`SELECT COUNT(*) FROM ${Q(t.n)} x WHERE ${a.c.map(z=>`x.${Q(z)} IS NOT NULL`).join(' AND ')} AND NOT EXISTS (SELECT 1 FROM ${Q(p.n)} p WHERE ${a.c.map((z,i)=>`p.${Q(pc[i])} = x.${Q(z)}`).join(' AND ')})`)[0].values[0][0])throw new TE(547,s.ln,`The ALTER TABLE statement conflicted with the FOREIGN KEY constraint "${a.n}". The conflict occurred in database "${DB}", table "dbo.${p.n}", column '${pc[0]}'.`)}
    if(a.k==='pk'){a.late=1;if(a.c.some(z=>!t.cols.find(y=>y.n===z).nn&&db.exec(`SELECT 1 FROM ${Q(t.n)} WHERE ${Q(z)} IS NULL LIMIT 1`).length))throw new TE(8111,s.ln,`Cannot define PRIMARY KEY constraint on nullable column in table '${t.n}'.`)}
    if(a.k==='pk'||a.k==='uq')try{ex(`CREATE UNIQUE INDEX ${Q(a.n)} ON ${Q(t.n)} (${a.c.map(Q).join(', ')})`);if(a.k==='uq')oneNull(db,t.n,a.n,a.c)}catch(e){if(/UNIQUE/.test(e.message))throw new TE(1505,s.ln,`The CREATE UNIQUE INDEX statement terminated because a duplicate key was found for the object name 'dbo.${t.n}' and the index name '${a.n}'.${firstDup(db,t.n,a.c)}`);throw e}}
  respec(S,fr,sp);S.wrote=true;S.changes=0;return}
 case'dropcon':{noside();const t=realT(s.n),sp=JSON.parse(JSON.stringify(getcat(S,fr).spec.get(t.n.toLowerCase())));for(const n of s.ns){const k=sp.cons.find(x=>x.n.toLowerCase()===n.toLowerCase()),d=sp.cols.find(x=>(x.dfn||'').toLowerCase()===n.toLowerCase());if(d){delete d.def;delete d.dfn;continue}if(!k){if(s.ife)continue;throw new TE(3728,s.ln,`'${n}' is not a constraint.`)}if(k.k==='pk'&&!k.late)throw na('Dropping a PRIMARY KEY that was created with the table',s.ln);if(k.k==='pk'||k.k==='uq'){manyNull(db,k.n);ex(`DROP INDEX ${Q(k.n)}`)}sp.cons=sp.cons.filter(x=>x!==k)}respec(S,fr,sp);S.wrote=true;S.changes=0;return}
 case'dropcol':{noside();const t=realT(s.n),c=getcat(S,fr);let sp=JSON.parse(JSON.stringify(c.spec.get(t.n.toLowerCase())));for(const n of s.cols){const h=t.cols.find(x=>x.n.toLowerCase()===n.toLowerCase());if(!h){if(s.ife)continue;throw new TE(4924,s.ln,`ALTER TABLE DROP COLUMN failed because column '${n}' does not exist in table '${t.n}'.`)}const d=depOn(c,t.n,n)||(sp.cols.find(x=>x.comp&&new RegExp('\\b'+n+'\\b','i').test(x.comp))||{}).n;if(d)throw Object.assign(new TE(5074,s.ln,`The object '${d}' is dependent on column '${h.n}'.`),{post:new TE(4922,s.ln,`ALTER TABLE DROP COLUMN ${n} failed because one or more objects access this column.`,16,9)});ex(`ALTER TABLE ${Q(t.n)} DROP COLUMN ${Q(h.n)}`);sp.cols=sp.cols.filter(x=>x.n!==h.n)}putObj(db,'U',t.n,sp);S.wrote=true;S.changes=0;return}
 case'altcol':{noside();const t=realT(s.n),c=getcat(S,fr),h=t.cols.find(x=>x.n.toLowerCase()===s.c.n.toLowerCase());if(!h)throw new TE(4924,s.ln,`ALTER TABLE ALTER COLUMN failed because column '${s.c.n}' does not exist in table '${t.n}'.`);const ty=toType(s.c.ty,badType);const d=depOn(c,t.n,h.n);if(d&&!(ty.k==='str'&&h.ty.k==='str'&&(!ty.n||ty.n>=h.ty.n)))throw new TE(5074,s.ln,`The object '${d}' is dependent on column '${h.n}'.`);
   if(s.c.nn&&db.exec(`SELECT 1 FROM ${Q(t.n)} WHERE ${Q(h.n)} IS NULL LIMIT 1`).length)throw new TE(515,s.ln,`Cannot insert the value NULL into column '${h.n}', table '${DB}.dbo.${t.n}'; column does not allow nulls. UPDATE fails.`);
   if(ty.k==='str'&&ty.n&&db.exec(`SELECT 1 FROM ${Q(t.n)} WHERE length(${Q(h.n)}) > ${ty.n} LIMIT 1`).length)throw new TE(2628,s.ln,`String or binary data would be truncated in table '${DB}.dbo.${t.n}', column '${h.n}'. Truncated value: ''.`);
   const sp=JSON.parse(JSON.stringify(c.spec.get(t.n.toLowerCase()))),y=sp.cols.find(x=>x.n===h.n);y.ty={n:s.c.ty.n,a:s.c.ty.a,b:s.c.ty.b,raw:s.c.ty.raw};if(s.c.nn)y.nn=1;else delete y.nn;const v=!(ty.k===h.ty.k&&ty.k!=='dec');const vals=v?raw(db,`SELECT rowid, ${bind(S,fr).castcol(t,h,s.c.ty)} FROM ${Q(t.n)}`)[0]:null;respec(S,fr,sp);if(vals)for(const[r,x]of vals.values)db.exec(`UPDATE ${Q(t.n)} SET ${Q(h.n)} = ${litv(x,ty)} WHERE rowid = ${r}`);S.wrote=true;S.changes=0;return}
 case'trgsw':{const c=getcat(S,fr),t=realT(s.n);for(const o of[...c.objs.values()])if(o.k==='TR'&&o.on.toLowerCase()===t.n.toLowerCase()&&(!s.g||o.n.toLowerCase()===s.g.toLowerCase()))putObj(db,'TR',o.n,{n:o.n,def:o.def,on:o.on,off:!s.on});return}
 case'drop':{noside();const c=getcat(S,fr),what={TABLE:'table',VIEW:'view',PROCEDURE:'procedure',FUNCTION:'function',TRIGGER:'trigger',SEQUENCE:'sequence object'};for(const n of s.ns){const k=n.n.toLowerCase();if(s.k==='INDEX'){const i=c.ix.find(x=>x.n.toLowerCase()===k&&x.t.toLowerCase()===s.on.n.toLowerCase());if(!i){if(s.ife)continue;throw new TE(3701,s.ln,`Cannot drop the index '${s.on.n}.${n.n}', because it does not exist or you do not have permission.`)}manyNull(db,i.n);ex(`DROP INDEX ${Q(i.n)}`);delObj(db,'IX',i.n);continue}
   const o=s.k==='TABLE'?c.get(k):c.objs.get(k);const okk={TABLE:()=>!o.view,VIEW:()=>o.k==='V',PROCEDURE:()=>o.k==='P',FUNCTION:()=>['FN','IF','TF'].includes(o.k),TRIGGER:()=>o.k==='TR',SEQUENCE:()=>o.k==='SO'};if(!o||!okk[s.k]()){if(s.ife&&!o)continue;throw new TE(3701,s.ln,`Cannot drop the ${what[s.k]} '${n.n}', because it does not exist or you do not have permission.`)}
   if(s.k!=='TABLE'){delObj(db,o.k,o.n);continue}for(const x of c.values())if(!x.view&&!x.virt&&x.n!==o.n&&db.exec(`SELECT 1 FROM pragma_foreign_key_list('${x.n}') WHERE lower("table")='${k}'`).length)throw new TE(3726,s.ln,`Could not drop object '${o.n}' because it is referenced by a FOREIGN KEY constraint.`);
   ex(`DROP TABLE ${Q(o.n)}`);delObj(db,'U',o.n);for(const i of c.ix)if(i.t.toLowerCase()===k)delObj(db,'IX',i.n);for(const x of c.objs.values())if(x.k==='TR'&&x.on.toLowerCase()===k)delObj(db,'TR',x.n);fr.tmp=fr.tmp.filter(x=>x!==o.n);Z.id.delete(k)}S.changes=0;S.wrote=true;return}}
 throw new TE(0,s.ln,'This statement isn’t supported here.')}
function run(sql,db){if(DL!==Infinity)return run0(sql,db);HIT=false;DL=performance.now()+LIMIT;try{return run0(sql,db)}finally{DL=Infinity;HIT=false}}
function run0(sql,db){const prog=parse(sql,'batches'),S=newS(db);const fin=()=>({sets:S.sets,msgs:S.msgs.length?S.msgs:[{t:'i',x:'Commands completed successfully.'}],changes:S.changes,pick:S.dml||!prog.length||prog[prog.length-1].t!=='select'?null:S.pick,wrote:S.wrote,trace:S.flow?S.trace:null});
 S.Z.opt={IDINS:S.Z.opt.IDINS};for(let i=0;i<prog.length;){const b=prog[i].batch,l=[];while(i<prog.length&&prog[i].batch===b)l.push(prog[i++]);if(l[0].t==='syntax'){record(S,l[0].e);continue}const fr=frame(S,sql);fr.top=1;try{seq(S,fr,l)}catch(e){if(!(e instanceof TE))throw e;S.depth=0;S.tryd=0;S.trg=0;S.chain=[];/* the engine has already undone the transaction it was stopped in */const stop=HIT;if(stop)undoTx(S);record(S,e);if(stop){leave(S,fr,1);break}}finally{leave(S,fr,1)}}
 if(S.errs.length){const e=S.errs[0];e.partial=fin();throw e}return fin()}

/* ---------- what the explorer and the plan view show ---------- */
function objects(db){const c=catalog(db),tb=[],o={tables:tb,views:[],procs:[],funcs:[],trigs:[],seqs:[]};for(const t of c.values()){if(t.n[0]==='@')continue;let cols=[];try{cols=t.cols.map(x=>({n:x.n,ty:x.decl||showDecl(declOf(tyNode(x.ty))),pk:!!x.pk,nn:x.nn,id:!!x.id,comp:!!x.comp}))}catch(e){}
  if(t.view){o.views.push({n:t.n,cols,def:t.def});continue}const sp=c.spec.get(t.n.toLowerCase())||{cons:[],cols:[]};for(const k of sp.cons)if(k.k==='fk')for(const x of k.c){const y=cols.find(z=>z.n===x);if(y)y.fk=k.r.n}tb.push({n:t.n,temp:t.n[0]==='#',cols,cons:sp.cons.map(k=>({k:k.k,n:k.n,c:k.c,x:k.x,r:k.r})),ix:c.ix.filter(i=>i.t.toLowerCase()===t.n.toLowerCase()),rows:db.exec(`SELECT COUNT(*) FROM ${Q(t.n)}`)[0].values[0][0]})}
 const sig=a=>(a.ps||[]).map(p=>`${p.n} ${showDecl(declOf(p.ty))}${p.def?' = …':''}${p.out?' OUTPUT':''}`).join(', ');for(const x of c.objs.values()){if(x.k==='P')o.procs.push({n:x.n,sig:sig(x.ast),def:x.def,ps:x.ast.ps.map(p=>({n:p.n,k:toType(p.ty,badCast).k,out:p.out,def:!!p.def}))});else if(['FN','IF','TF'].includes(x.k))o.funcs.push({n:x.n,k:x.k,sig:sig(x.ast),def:x.def,ps:x.ast.ps.map(p=>({n:p.n,k:toType(p.ty,badCast).k}))});else if(x.k==='TR')o.trigs.push({n:x.n,on:x.on,ev:x.ast.ev,io:!!x.ast.io,off:!!x.off,def:x.def});else if(x.k==='SO')o.seqs.push({n:x.n,def:x.def})}return o}
function plan(sql,db){const p=parse(sql),s=[...p].reverse().find(x=>x.t==='select');if(!s)return null;const S=newS(db),fr=frame(S,sql);for(const x of p)if(x.t==='declare')try{exec1(S,fr,x)}catch(e){}const b=bind(S,fr),w=b.withs(s.w),r=b.genQuery(s.q,{sc:null});const rows=(raw(db,'EXPLAIN QUERY PLAN '+w+r.s)[0]||{values:[]}).values,c=catalog(db);const out=[];const al=new Map();(function f(x){if(!x||typeof x!=='object')return;if(Array.isArray(x))return x.forEach(f);if(x.t==='table')al.set(String(x.a).toLowerCase(),x.n.n);for(const k in x)if(k!=='tk')f(x[k])})(s);
 const nice=t=>{const k=t.replace(/`/g,'').toLowerCase();return c.get((al.get(k)||k).toLowerCase())};for(const [,,,d] of rows){let m;if(m=/^(SCAN|SEARCH) (\S+)(?: (?:USING|AS) (.*))?/.exec(d)){const t=nice(m[2]);if(!t||t.view){if(/^SCAN/.test(d))continue}const nm=t?t.n:m[2],n=t&&!t.view?db.exec(`SELECT COUNT(*) FROM ${Q(t.n)}`)[0].values[0][0]:null,how=m[3]||'',ix=/INDEX (\S+)/.exec(how);const auto=ix&&/^sqlite_autoindex/.test(ix[1]);const pk=t&&((c.spec.get(nm.toLowerCase())||{cons:[]}).cons.some(k=>k.k==='pk'));
   if(m[1]==='SEARCH'){if(/AUTOMATIC/.test(how))out.push({op:'Hash Match',on:nm,n,why:'no index fits, so a temporary lookup is built'});else if(auto||/INTEGER PRIMARY KEY/.test(how))out.push({op:'Clustered Index Seek',on:nm,ix:'PRIMARY KEY',n,seek:1});else{const cov=/COVERING/.test(how);out.push({op:'Index Seek',on:nm,ix:ix?ix[1]:'',n,seek:1});if(!cov)out.push({op:'Key Lookup',on:nm,why:'fetches the columns that are not in the index'})}}
   else if(ix&&!auto)out.push({op:'Index Scan',on:nm,ix:ix[1],n});else out.push({op:pk?'Clustered Index Scan':'Table Scan',on:nm,n})}
  else if(/USE TEMP B-TREE FOR (.*ORDER BY)/.test(d))out.push({op:'Sort',why:'for ORDER BY'});else if(/USE TEMP B-TREE FOR GROUP BY/.test(d))out.push({op:'Hash Match (Aggregate)',why:'for GROUP BY'});else if(/USE TEMP B-TREE FOR (DISTINCT|.*UNION)/i.test(d))out.push({op:'Hash Match (Distinct)',why:'to remove duplicates'})}
 const nt=out.filter(x=>x.n!==undefined&&x.n!==null).length;if(nt>1)out.splice(out.map(x=>x.n!=null).lastIndexOf(true)+1+(out[out.map(x=>x.n!=null).lastIndexOf(true)+1]?.op==='Key Lookup'?1:0),0,{op:'Nested Loops',why:'joins the rows'});leave(S,fr);return out}
return{run,parse,raw,catalog,objects,plan,watch,TE}})();
