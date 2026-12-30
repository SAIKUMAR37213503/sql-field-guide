/* Writes one readable page per lesson and per cheat sheet topic, plus the two index pages and sitemap.xml.
   The text, queries and pictures come from the course files, and every result is produced by running the query,
   so these pages always say the same as the interactive course. Started by build.py; needs sql.js 1.17.0. */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..'), SITE = process.argv[2];
const NOW = '2026-01-15T09:00:00Z', NOWT = '15 January 2026';/* a fixed clock, so a rebuild changes only what was edited */

/* ---------- load the course without a browser ---------- */
const src = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const app = src.slice(src.lastIndexOf('<script>') + 8, src.lastIndexOf('</script>'));
const cut = app.indexOf('/* ---------- camera:');
if (cut < 0) throw new Error('pages.js: the camera section of app.js was not found');
function load(SQL) {
  const RealDate = Date, t0 = RealDate.parse(NOW);
  class FixedDate extends RealDate { constructor(...a) { a.length ? super(...a) : super(t0) } static now() { return t0 } }
  let seed = 7;
  const M = Object.create(Math, Object.getOwnPropertyDescriptors(Math));
  M.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const box = { console, Date: FixedDate, Math: M, performance: { now: () => 0 }, __SQL: SQL, document: null };
  vm.runInNewContext(app.slice(0, cut) + `
SQL=__SQL;globalThis.X={L,PATH,LEVELS,TOPICS,VG,LVN,esc,hl,fmtSql,setHTML,msgHTML,msgList,planHTML,errHTML,dbCard,strip,logHTML,objCard,runsAs,
 step(l,i){les=l;si=i;custom=null;return compute()}}}`, box);
  return box.X;
}

/* ---------- small helpers ---------- */
const text = h => h.replace(/<\/(p|li|ul|pre|div)>/g, ' ').replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/&[lr]squo;/g, '’').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/\s+/g, ' ').trim();
/* whole sentences, or whole words, up to n characters */
function short(t, n) {
  if (t.length <= n) return t;
  const c = t.slice(0, n + 1), s = Math.max(c.lastIndexOf('. '), c.lastIndexOf('? '));
  return s > n * .55 ? c.slice(0, s + 1) : c.slice(0, c.lastIndexOf(' ', n - 1)).replace(/[,;:]$/, '') + '…';
}
const LOGO = '<svg width="28" height="28" viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="8" fill="#0d2a4f"/><ellipse cx="16" cy="9.5" rx="8" ry="3" fill="#4493f8"/><path d="M8 9.5v12c0 1.7 3.6 3 8 3s8-1.3 8-3v-12c0 1.7-3.6 3-8 3s-8-1.3-8-3z" fill="#1f6feb"/><path d="M8 15.5c0 1.7 3.6 3 8 3s8-1.3 8-3" stroke="#0d2a4f" stroke-width="1.4" fill="none"/><rect x="17" y="17" width="9" height="9" rx="2" fill="#fb8f44" stroke="#0d2a4f" stroke-width="1.4"/></svg>';

(async () => {
  const X = load(await require('sql.js/dist/sql-wasm.js')({ useOldExtensionFunctions: false }));
  const { L, PATH, LEVELS, TOPICS, VG, LVN, esc, hl, fmtSql } = X;
  const urls = [];
  const lessonURL = l => `/learn/${l.id}/`, topicURL = t => `/cheatsheet/${t.id}/`;

  function write(url, { title, desc, crumbs, body, on }) {
    const ld = { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: crumbs.map(([n, u], i) => ({ '@type': 'ListItem', position: i + 1, name: n, item: SITE + u })) };
    const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${SITE}${url}">
<meta property="og:type" content="article">
<meta property="og:site_name" content="SQL Field Guide">
<meta property="og:title" content="${esc(title.replace(/ \| SQL Field Guide$/, ''))}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${SITE}${url}">
<meta property="og:image" content="${SITE}/og.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="A SQL query, the table it reads and the result it returns">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/icon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="manifest" href="/manifest.webmanifest">
<meta name="theme-color" content="#0d2a4f">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Mona+Sans:wght@400..800&family=JetBrains+Mono:wght@400;600&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/site.css">
<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>
</head>
<body class="doc">
<header class="top"><a class="brand" href="/" aria-label="SQL Field Guide home">${LOGO}<span>SQL <b>Field Guide</b></span></a>
<nav class="nav" aria-label="Main"><a href="/learn/"${on === 'learn' ? ' class="on"' : ''}>Lessons</a><a href="/#playground">Playground</a><a href="/cheatsheet/"${on === 'sheet' ? ' class="on"' : ''}>Cheat sheet</a><a href="/#today">Today</a></nav></header>
<main class="dw">
<nav class="crumb" aria-label="Breadcrumb">${crumbs.map(([n, u], i) => i < crumbs.length - 1 ? `<a href="${u}">${esc(n)}</a><span aria-hidden="true">›</span>` : `<span aria-current="page">${esc(n)}</span>`).join('')}</nav>
${body}
</main>
<footer class="df"><p><a href="/">SQL Field Guide</a> is a free, independent course in SQL Server’s language, T-SQL. It is not affiliated with Microsoft. The results on this page come from the course’s own practice engine, which follows SQL Server’s rules.</p></footer>
</body>
</html>
`;
    const dir = path.join(ROOT, url); fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'index.html'), html); urls.push(url);
  }
  const code = q => `<pre class="sqlc"><code>${hl(q)}</code></pre>`;
  const reveal = (t, b) => `<details class="rv"><summary>${t}</summary>${b}</details>`;
  const MAXR = 12;
  /* the course text sometimes points at things only the interactive version has */
  const reword = h => h.replace(/\s*Edit it and press Run to explore\./g, '').replace(/<p class="note">Hover over[^<]*<\/p>/g, '').replace(/\s*Hover a result row[^.<]*\./g, '')
    .replace(/Change (.{1,80}?) and press Run/g, 'In the interactive lesson, change $1 and press Run').replace(/ on the canvas/g, '').replace(/strip under the editor/g, 'strip under the query');
  /* long results are cut on the page; the count always tells how many rows there were */
  function rows(s) { const n = s.values.length; return `<p class="rn">${n} row${n === 1 ? '' : 's'}${n > MAXR ? `, the first ${MAXR} shown` : ''}</p>${X.setHTML(n > MAXR ? { ...s, values: s.values.slice(0, MAXR) } : s)}` }
  const differs = (c, t) => { const a = c.after[t], b = c.before && c.before[t]; return !b || JSON.stringify(a.rows) !== JSON.stringify(b.rows) || a.n !== b.n };
  const cards = (c, ts) => ts.slice(0, 3).map(t => X.dbCard(t, 0, c)).join('');
  /* seen: what earlier steps already printed, so the same query is not shown twice */
  function outcome(c, said, seen, no) {
    if (!c.q || !c.r) return '';
    const r = c.r, there = c.shown.filter(t => c.after[t]); let h = '';
    const look = /faded|light up|highlighted|picked/i.test(said) && !c.isWrite && there.length;
    if (look) h += `<p class="rs">What the query reads</p>${cards(c, there)}`;
    if (c.ph !== 'done') return h && `<div class="out">${h}</div>`;
    const key = c.q + JSON.stringify(r.sets.map(s => s.values)), dup = r.sets.length && seen.get(key);
    if (r.err) h += `<div class="rerr">${X.errHTML(r.err, c.q)}</div>`;
    if (dup) h += `<p class="rn">The result is the same as in step ${dup}.</p>`;
    else if (r.sets.length) { seen.set(key, no); h += r.sets.slice(-3).map((s, i, a) => (r.sets.length > 1 ? `<p class="rs">Result ${r.sets.length - a.length + i + 1}</p>` : look ? '<p class="rs">What comes back</p>' : '') + rows(s)).join('') }
    const ms = X.msgList(r); if (ms.length && ms.some(m => m.t !== 'i')) h += `<p class="rs">Messages</p>${X.msgHTML(ms)}`;
    if (c.isWrite && !r.err && !c.defn) { const ch = there.filter(t => c.before && differs(c, t)), t = ch.length ? ch : r.sets.length ? [] : there.slice(0, 2); if (t.length) h += `<p class="rs">${ch.length ? `The table${t.length > 1 ? 's' : ''} afterwards` : 'The rows afterwards, unchanged'}</p>` + cards(c, t) }
    if (/saved objects/i.test(said)) h += X.objCard(c);
    if (/run log/i.test(said) && r.trace && r.trace.length) h += `<p class="rs">Run log</p><div class="tw">${X.logHTML(r.trace)}</div>`;
    if (/Runs as/.test(said)) h += X.runsAs(c.q);
    if (!h) h = `<div class="rok">${r.changes ? `OK · ${r.changes} row${r.changes === 1 ? '' : 's'} affected` : 'Commands completed successfully.'}</div>`;
    if (c.plan) h += `<p class="rs">How the rows were found</p>${X.planHTML(c.plan)}`;
    if (/\b(GETDATE|SYSDATETIME)\s*\(/i.test(X.strip(c.q))) h += `<p class="rn">Shown as if today were ${NOWT}.</p>`;
    return `<div class="out"><h3>Result</h3>${h}</div>`;
  }

  /* ---------- lessons ---------- */
  L.forEach((l, n) => {
    const ch = PATH[l.c], prev = L[n - 1], next = L[n + 1], steps = l.steps.filter(s => s.k !== 'practice'), tp = TOPICS.find(t => t.les === l.id);
    const lead = short(text(steps[0].p || l.task), 300), live = `/#${l.id}`, seen = new Map();
    const body = `<article><p class="ey">${LEVELS[ch.lv]} · Lesson ${n + 1} of ${L.length}</p><h1>${esc(l.t)}</h1>
<div class="cta"><a class="btn pri" href="${live}">Open the interactive lesson</a><span>Watch each query run, change it, and run it again. Free, no sign-up.</span></div>
${steps.map((s, i) => { const c = X.step(l, l.steps.indexOf(s)); return `<section class="st1"><h2><span>${i + 1}</span>${esc(s.t)}</h2>
${s.p ? `<div class="txt">${reword(s.p)}</div>` : ''}${c.fig ? `<div class="pic">${c.fig}</div>` : ''}${s.q && !c.fig ? code(s.q) : ''}${outcome(c, text(s.p || ''), seen, i + 1)}</section>` }).join('\n')}
<section class="st1 yt"><h2><span>${steps.length + 1}</span>Your turn</h2><p class="task">${esc(l.task)}</p>
${reveal('Hint', `<p>${l.h}</p>`)}${reveal('One solution', code(fmtSql(l.sol)))}
<a class="btn pri" href="${live}-${l.steps.length}">Write it and have it checked</a></section>
${tp ? `<p class="rel">On one page: <a href="${topicURL(tp)}">${esc(tp.t)}, the cheat sheet picture and syntax</a></p>` : ''}
<nav class="pn" aria-label="Lessons">${prev ? `<a href="${lessonURL(prev)}"><small>Previous lesson</small>${esc(prev.t)}</a>` : '<span></span>'}${next ? `<a class="nx" href="${lessonURL(next)}"><small>Next lesson</small>${esc(next.t)}</a>` : '<span></span>'}</nav></article>`;
    write(lessonURL(l), { title: `${l.t}: SQL Server lesson with examples | SQL Field Guide`, desc: short(lead, 155), on: 'learn', body, crumbs: [['Home', '/'], ['Lessons', '/learn/'], [l.t, lessonURL(l)]] });
  });
  write('/learn/', {
    title: `${L.length} SQL Server lessons, beginner to expert | SQL Field Guide`, on: 'learn', crumbs: [['Home', '/'], ['Lessons', '/learn/']],
    desc: `Learn T-SQL step by step: ${L.length} free lessons with real queries and their results, from SELECT and joins to stored procedures, triggers and indexes.`,
    body: `<h1>All ${L.length} lessons</h1><p class="lede">From your first SELECT to stored procedures, triggers and indexes. Each lesson shows real queries with their results, and opens in an interactive version where you can change them.</p>
${LEVELS.map((lv, k) => `<section class="ll"><h2>${lv}</h2><div class="lg3">${PATH.map((p, i) => ({ p, i })).filter(x => x.p.lv === k).map(({ p, i }) => `<div><h3>${esc(p.t)}</h3><p>${esc(p.w)}</p><ul>${L.filter(l => l.c === i).map(l => `<li><a href="${lessonURL(l)}">${esc(l.t)}</a></li>`).join('')}</ul></div>`).join('')}</div></section>`).join('\n')}`
  });

  /* ---------- cheat sheet topics ---------- */
  TOPICS.forEach((t, n) => {
    const les = L.find(l => l.id === t.les), prev = TOPICS[n - 1], next = TOPICS[n + 1];
    const body = `<article><p class="ey">Cheat sheet · ${esc(t.g)}</p><h1>${esc(t.t)}</h1><p class="lede">${t.w}</p>
<section class="st1"><h2>The picture</h2><div class="pic">${t.pic()}</div></section>
<section class="st1"><h2>Syntax</h2>${code(t.c)}<p class="tipx"><b>Remember</b> ${esc(t.tip)}</p></section>
${t.qs.length ? `<section class="st1"><h2>Practice questions</h2>${t.qs.map(q => `<div class="q1"><p><span class="lvb ${q.lv}">${LVN[q.lv]}</span> ${q.q}</p>${reveal('Hint', `<p>${esc(q.h)}</p>`)}${reveal('One solution', code(fmtSql(q.sol)))}<a href="/#practice/${q.id}">Solve it in the editor</a></div>`).join('')}</section>` : ''}
${les ? `<p class="rel">Step by step: <a href="${lessonURL(les)}">the lesson “${esc(les.t)}”</a></p>` : ''}
<nav class="pn" aria-label="Topics">${prev ? `<a href="${topicURL(prev)}"><small>Previous topic</small>${esc(prev.t)}</a>` : '<span></span>'}${next ? `<a class="nx" href="${topicURL(next)}"><small>Next topic</small>${esc(next.t)}</a>` : '<span></span>'}</nav></article>`;
    write(topicURL(t), { title: `${t.t}: T-SQL cheat sheet with syntax | SQL Field Guide`, desc: short(text(t.w + ' ' + esc(t.tip)), 155), on: 'sheet', body, crumbs: [['Home', '/'], ['Cheat sheet', '/cheatsheet/'], [t.t, topicURL(t)]] });
  });
  write('/cheatsheet/', {
    title: `SQL Server cheat sheet: ${TOPICS.length} T-SQL topics in pictures | SQL Field Guide`, on: 'sheet', crumbs: [['Home', '/'], ['Cheat sheet', '/cheatsheet/']],
    desc: `A visual T-SQL cheat sheet: ${TOPICS.length} topics from SELECT and joins to MERGE, triggers and indexes, each with a picture, the syntax and practice questions.`,
    body: `<h1>Visual cheat sheet</h1><p class="lede">${TOPICS.length} topics, each as a picture with its syntax, one thing to remember and practice questions.</p>
${VG.map(([g, ids]) => `<section class="ll"><h2>${esc(g)}</h2><ul class="tcs">${ids.map(id => { const t = TOPICS.find(x => x.id === id); return `<li><a href="${topicURL(t)}"><b>${esc(t.t)}</b><span>${esc(short(text(t.w), 95))}</span></a></li>` }).join('')}</ul></section>`).join('\n')}`
  });

  /* ---------- styles and sitemap; pages of removed lessons go away ---------- */
  const css = src.slice(src.indexOf('<style>') + 7, src.indexOf('</style>')).trim();
  fs.writeFileSync(path.join(ROOT, 'site.css'), css + '\n' + fs.readFileSync(path.join(__dirname, 'pages.css'), 'utf8'));
  fs.writeFileSync(path.join(ROOT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${['/', ...urls].map(u => `<url><loc>${SITE}${u}</loc></url>`).join('\n')}\n</urlset>\n`);
  fs.writeFileSync(path.join(ROOT, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`);
  const keep = new Set(urls);
  for (const top of ['learn', 'cheatsheet']) for (const d of fs.readdirSync(path.join(ROOT, top), { withFileTypes: true }))
    if (d.isDirectory() && !keep.has(`/${top}/${d.name}/`)) { fs.rmSync(path.join(ROOT, top, d.name), { recursive: true }); console.log('removed', top + '/' + d.name) }
  console.log(`${urls.length} pages, ${L.length} lessons, ${TOPICS.length} topics`);
})().catch(e => { console.error(e); process.exit(1) });
