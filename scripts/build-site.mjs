// Builds the site in docs/ from site/templates and site/i18n, in every language,
// plus the public lists in docs/lists. Static output: no scripts on the pages.
// Usage: npm run site            (publishes only accounts a human has checked)
//        npm run site -- --draft (also shows unchecked accounts, for local preview only)
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const draft = process.argv.includes('--draft');
const SITE = 'https://www.webforhumans.org';
const REPO = 'https://github.com/aurelienmontigny/web-for-humans';
const KOFI = 'https://ko-fi.com/aurelienmontigny';
const LANGS = ['en', 'fr', 'es', 'de']; // the first one is served at the root
const PAGES = [{ id: 'index', key: 'i', nav: 'c.home' }, { id: 'block', key: 'b', nav: 'c.block' }, { id: 'method', key: 'm', nav: 'c.method' }];

const read = (p) => readFileSync(join(root, p), 'utf8');
const readJson = (p) => JSON.parse(read(p));
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const today = new Date().toISOString().slice(0, 10);
const fill = (s, vars) => s.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m));

const domains = readJson('src/rules/domains.json');
const { platforms, accounts } = readJson('data/accounts.json');
const en = readJson('site/i18n/en.json');

// --- public lists (the same for every language) -----------------------------------------------
const sets = [
  { id: 'ai-tools', key: 'tools', title: 'AI tool websites', list: domains.tools },
  { id: 'ai-services', key: 'services', title: 'AI services called by pages', list: domains.apis },
];
const formats = [
  { ext: 'ublock.txt', key: 'ublock', line: (d) => `||${d}^`, comment: '!' },
  { ext: 'hosts.txt', key: 'hosts', line: (d) => `0.0.0.0 ${d}`, comment: '#' },
  { ext: 'domains.txt', key: 'domains', line: (d) => d, comment: '#' },
];
mkdirSync(join(root, 'docs/lists'), { recursive: true });
for (const set of sets) {
  const sorted = [...set.list].sort();
  for (const f of formats) {
    const head = [`Title: Web for Humans - ${set.title}`, `Homepage: ${SITE}/block`, `Last modified: ${today}`, `Entries: ${sorted.length}`, 'License: GPL-3.0-or-later']
      .map((l) => `${f.comment} ${l}`);
    writeFileSync(join(root, 'docs/lists', `${set.id}.${f.ext}`), [...head, '', ...sorted.map(f.line), ''].join('\n'));
  }
}

// --- pages --------------------------------------------------------------------------------------
const missing = [];
const unchecked = accounts.filter((a) => !a.checked);
const shown = draft ? accounts : accounts.filter((a) => a.checked);
const dir = (lang) => (lang === LANGS[0] ? '' : `${lang}/`);
const cleanUrl = (lang, page) => `${SITE}/${dir(lang)}${page === 'index' ? '' : page}`;

for (const lang of LANGS) {
  const strings = lang === 'en' ? en : readJson(`site/i18n/${lang}.json`);
  const rel = lang === LANGS[0] ? '' : '../'; // path back to the site root, so the pages work from any folder
  const vars = { root: rel, repo: REPO, issues: `${REPO}/issues`, kofi: KOFI };
  const t = (key) => {
    let s = strings[key];
    if (s == null) { missing.push(`${lang}: ${key}`); s = en[key] ?? key; }
    if (lang === 'fr') s = s.replace(/ ([:;!?»])/g, '\u00a0$1').replace(/« /g, '«\u00a0'); // French spacing
    return fill(s, vars);
  };
  const render = (tpl) => fill(tpl, vars)
    .replace(/\{cap:([^|}]+)\|([^|}]+)\|([^}]+)\}/g, (_, title, series, year) => esc(fill(t('c.cap'), { title, series, year })))
    .replace(/\{\{([\w.]+)\}\}/g, (_, key) => t(key));

  const sitesHtml = sets.map((set) => `      <h3 class="gap">${t(`b.set_${set.key}_t`)}</h3>
      <p class="text">${t(`b.set_${set.key}_d`)} ${fill(t('b.entries'), { n: set.list.length, date: today })}</p>
      <ul class="files">
${formats.map((f) => `        <li>${t(`b.fmt_${f.key}`)} <code>${SITE}/lists/${set.id}.${f.ext}</code> <a href="${rel}lists/${set.id}.${f.ext}">${t('b.open')}</a></li>`).join('\n')}
      </ul>`).join('\n');

  const byPlatform = Object.entries(platforms).map(([id, p]) => ({ id, ...p, rows: shown.filter((a) => a.platform === id) }));
  const reason = (a) => esc(fill(t({ product: 'b.reason_product', division: 'b.reason_division' }[a.kind] ?? 'b.reason_company'), { name: a.name, owner: a.owner }));
  const platformNav = `      <ul class="platforms">\n${byPlatform.map((p) => (p.rows.length
    ? `        <li><a href="#${p.id}">${esc(p.name)} ${p.rows.length}</a></li>`
    : `        <li><span>${esc(p.name)}, ${t('b.acc_checking')}</span></li>`)).join('\n')}\n      </ul>`;
  const tables = byPlatform.filter((p) => p.rows.length).map((p) => `      <h3 id="${p.id}" class="gap">${esc(p.name)}</h3>
      <table>
        <thead><tr><th>${t('b.th_account')}</th><th>${t('b.th_handle')}</th><th>${t('b.th_why')}</th></tr></thead>
        <tbody>
${p.rows.map((a) => `          <tr><td>${esc(a.name)}</td><td><a href="${esc(a.url ?? p.url.replace('{handle}', a.handle))}" rel="noopener nofollow">${a.handle ? `@${esc(a.handle)}` : esc(p.name)}</a></td><td>${reason(a)}${a.checked ? '' : ` <span class="note">${t('b.draft')}</span>`}</td></tr>`).join('\n')}
        </tbody>
      </table>`).join('\n');
  const accountsHtml = shown.length ? `${platformNav}\n${tables}` : `${platformNav}\n      <p class="text">${t('b.acc_empty')}</p>`;

  for (const page of PAGES) {
    const file = page.id === 'index' ? '' : `${page.id}.html`;
    const body = render(read(`site/templates/${page.id}.html`)).replace('{accounts}', accountsHtml).replace('{sites}', sitesHtml);
    const alternates = [...LANGS.map((l) => `<link rel="alternate" hreflang="${l}" href="${cleanUrl(l, page.id)}">`),
      `<link rel="alternate" hreflang="x-default" href="${cleanUrl(LANGS[0], page.id)}">`].join('\n');
    const html = `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(t(`${page.key}.title`))}</title>
<meta name="description" content="${esc(t(`${page.key}.desc`))}">
<meta property="og:title" content="${esc(t(`${page.key}.title`))}">
<meta property="og:description" content="${esc(t(`${page.key}.desc`))}">
<meta property="og:type" content="website">
<meta property="og:url" content="${cleanUrl(lang, page.id)}">
<meta property="og:image" content="${SITE}/img/card.jpg">
<link rel="canonical" href="${cleanUrl(lang, page.id)}">
${alternates}
<link rel="icon" href="${rel}icon.png">
<link rel="stylesheet" href="${rel}style.css">
</head>
<body>
<header class="nav">
  <div class="wrap">
    <a href="./" class="brand">Web for Humans</a>
    <div class="menus">
      <nav aria-label="Web for Humans">
        <ul>
${PAGES.map((p) => `          <li><a href="${p.id === 'index' ? './' : `${p.id}.html`}"${p.id === page.id ? ' aria-current="page"' : ''}>${t(p.nav)}</a></li>`).join('\n')}
          <li><a href="${KOFI}">${t('c.support')}</a></li>
        </ul>
      </nav>
      <nav aria-label="${esc(t('c.langs'))}">
        <ul class="langs">
${LANGS.map((l) => `          <li><a href="${rel}${dir(l)}${file}${!dir(l) && !file && !rel ? './' : ''}" lang="${l}" hreflang="${l}" title="${esc(readJson(`site/i18n/${l}.json`)._name)}"${l === lang ? ' aria-current="true"' : ''}>${l.toUpperCase()}</a></li>`).join('\n')}
        </ul>
      </nav>
    </div>
  </div>
</header>
${body}
<footer>
  <div class="wrap">
    <p>${t('f.made')}</p>
    <p><a href="block.html">${t('c.block')}</a>, <a href="method.html">${t('f.method')}</a>, <a href="method.html#legal">${t('f.legal')}</a>, <a href="${REPO}">${t('f.code')}</a>, <a href="${KOFI}">${t('f.kofi')}</a>.</p>
    <p>${t('f.claim')}</p>
  </div>
</footer>
</body>
</html>
`;
    mkdirSync(join(root, 'docs', dir(lang)), { recursive: true });
    writeFileSync(join(root, 'docs', dir(lang), page.id === 'index' ? 'index.html' : `${page.id}.html`), html);
  }
}

console.log(`site: ${LANGS.length} languages x ${PAGES.length} pages, ${shown.length} accounts published${draft ? ' (DRAFT, includes unchecked)' : ''}, ${sets.map((s) => `${s.list.length} ${s.id}`).join(', ')}`);
if (missing.length) console.log(`warning: ${missing.length} missing translations (English used instead):\n  ${[...new Set(missing)].join('\n  ')}`);
if (unchecked.length) console.log(`note: ${unchecked.length} accounts are waiting for a human check (set "checked" to a date in data/accounts.json)`);
