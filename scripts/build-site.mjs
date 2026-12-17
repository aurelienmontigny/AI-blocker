// Generates the public lists and the list sections of docs/block.html from the data files,
// so the site, the downloadable lists and the extension all come from the same source.
// Usage: npm run site            (publishes only accounts a human has checked)
//        npm run site -- --draft (also shows unchecked accounts, for local preview only)
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const draft = process.argv.includes('--draft');
const SITE = 'https://webforhumans.org';
const readJson = (p) => JSON.parse(readFileSync(join(root, p), 'utf8'));
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const today = new Date().toISOString().slice(0, 10);

const domains = readJson('src/rules/domains.json');
const { platforms, accounts } = readJson('data/accounts.json');

// --- downloadable website lists -------------------------------------------------------------
const sets = [
  { id: 'ai-tools', title: 'AI tool websites', what: 'Chatbots and image, video and voice generators.', list: domains.tools },
  { id: 'ai-services', title: 'AI services called by pages', what: 'Addresses that pages contact in the background to reach an AI provider.', list: domains.apis },
];
const formats = [
  { ext: 'ublock.txt', label: 'uBlock Origin', line: (d) => `||${d}^`, comment: '!' },
  { ext: 'hosts.txt', label: 'hosts', line: (d) => `0.0.0.0 ${d}`, comment: '#' },
  { ext: 'domains.txt', label: 'plain domains', line: (d) => d, comment: '#' },
];
mkdirSync(join(root, 'docs/lists'), { recursive: true });
for (const set of sets) {
  const sorted = [...set.list].sort();
  for (const f of formats) {
    const head = [`Title: Web for Humans - ${set.title}`, `Homepage: ${SITE}/block.html`, `Last modified: ${today}`, `Entries: ${sorted.length}`, 'License: GPL-3.0-or-later']
      .map((l) => `${f.comment} ${l}`);
    writeFileSync(join(root, 'docs/lists', `${set.id}.${f.ext}`), [...head, '', ...sorted.map(f.line), ''].join('\n'));
  }
}
const sitesHtml = sets.map((set) => `      <h3 style="margin-top:2rem">${esc(set.title)}</h3>
      <p class="text">${esc(set.what)} ${set.list.length} entries, updated ${today}.</p>
      <ul class="files">
${formats.map((f) => `        <li>${esc(f.label)} <code>${SITE}/lists/${set.id}.${f.ext}</code> <a href="lists/${set.id}.${f.ext}">Open</a></li>`).join('\n')}
      </ul>`).join('\n');

// --- accounts -------------------------------------------------------------------------------
const unchecked = accounts.filter((a) => !a.checked);
const shown = draft ? accounts : accounts.filter((a) => a.checked);
const byPlatform = Object.entries(platforms).map(([id, p]) => ({ id, ...p, rows: shown.filter((a) => a.platform === id) }));
const nav = `      <ul class="platforms">\n${byPlatform.map((p) => p.rows.length
  ? `        <li><a href="#${p.id}">${esc(p.name)} ${p.rows.length}</a></li>`
  : `        <li><span>${esc(p.name)}, being checked</span></li>`).join('\n')}\n      </ul>`;
const tables = byPlatform.filter((p) => p.rows.length).map((p) => `      <h3 id="${p.id}" style="margin-top:2rem">${esc(p.name)}</h3>
      <table>
        <thead><tr><th>Account</th><th>Handle</th><th>Why it is listed</th></tr></thead>
        <tbody>
${p.rows.map((a) => `          <tr><td>${esc(a.name)}</td><td><a href="${esc(p.url.replace('{handle}', a.handle))}" rel="noopener nofollow">@${esc(a.handle)}</a></td><td>${esc(a.reason)}${a.checked ? '' : ' <span class="note">Draft: not checked yet.</span>'}</td></tr>`).join('\n')}
        </tbody>
      </table>`).join('\n');
const accountsHtml = shown.length ? `${nav}\n${tables}` : `${nav}\n      <p class="text">The first account lists are being checked by hand and will appear here.</p>`;

// --- inject between the markers in docs/block.html --------------------------------------------
const file = join(root, 'docs/block.html');
let html = readFileSync(file, 'utf8');
for (const [name, content] of [['accounts', accountsHtml], ['sites', sitesHtml]]) {
  const re = new RegExp(`(<!-- ${name}:start -->)[\\s\\S]*?(<!-- ${name}:end -->)`);
  if (!re.test(html)) throw new Error(`marker "${name}" not found in docs/block.html`);
  html = html.replace(re, (_, a, b) => `${a}\n${content}\n${b}`);
}
writeFileSync(file, html);

console.log(`site: ${shown.length} accounts published${draft ? ' (DRAFT, includes unchecked)' : ''}, ${sets.map((s) => `${s.list.length} ${s.id}`).join(', ')}`);
if (unchecked.length) console.log(`note: ${unchecked.length} accounts are waiting for a human check (set "checked" to a date in data/accounts.json)`);
