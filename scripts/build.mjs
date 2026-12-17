// Builds dist/chrome and dist/firefox from src/. No dependencies.
// Usage: node scripts/build.mjs [--check]   (--check validates without writing)
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = join(root, 'src');
const check = process.argv.includes('--check');
const readJson = (path) => JSON.parse(readFileSync(path, 'utf8'));

const domains = readJson(join(src, 'rules/domains.json'));
const cosmetic = readJson(join(src, 'rules/cosmetic.json'));

// Validate the curated lists.
const errors = [];
const domainRe = /^[a-z0-9-]+(\.[a-z0-9-]+)+$/;
for (const list of ['tools', 'companies', 'apis']) {
  const seen = new Set();
  for (const d of domains[list] ?? errors.push(`domains.json: missing "${list}"`) ?? []) {
    if (!domainRe.test(d)) errors.push(`domains.json ${list}: invalid domain "${d}"`);
    if (seen.has(d)) errors.push(`domains.json ${list}: duplicate "${d}"`);
    seen.add(d);
  }
}
const ids = new Set();
for (const rule of cosmetic.rules) {
  if (!rule.id || ids.has(rule.id)) errors.push(`cosmetic.json: missing or duplicate id "${rule.id}"`);
  ids.add(rule.id);
  if (!['features', 'labeled'].includes(rule.category)) errors.push(`cosmetic.json ${rule.id}: bad category`);
  if (!Array.isArray(rule.hosts) || !rule.hosts.length) errors.push(`cosmetic.json ${rule.id}: no hosts`);
  if (!rule.selectors && !rule.text) errors.push(`cosmetic.json ${rule.id}: needs "selectors" or "text"`);
  if (rule.text && (!rule.text.selector || !rule.text.patterns?.length)) errors.push(`cosmetic.json ${rule.id}: incomplete "text"`);
}
if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}

// Network rulesets generated from the domain lists.
const dnr = {
  ai_tools: [
    {
      id: 1,
      priority: 1,
      action: { type: 'redirect', redirect: { extensionPath: '/blocked/blocked.html' } },
      condition: { requestDomains: domains.tools, resourceTypes: ['main_frame'] },
    },
    {
      id: 2,
      priority: 1,
      action: { type: 'block' },
      condition: { requestDomains: domains.tools, resourceTypes: ['sub_frame'] },
    },
  ],
  ai_apis: [
    {
      id: 1,
      priority: 1,
      action: { type: 'block' },
      condition: {
        requestDomains: domains.apis,
        resourceTypes: ['xmlhttprequest', 'websocket', 'sub_frame', 'script', 'image', 'media', 'ping', 'other'],
      },
    },
  ],
};

// Overwrites files in place, so a browser that has dist/ loaded never sees a file disappear.
function copyDir(from, to) {
  mkdirSync(to, { recursive: true });
  for (const entry of readdirSync(from, { withFileTypes: true })) {
    if (entry.isDirectory()) copyDir(join(from, entry.name), join(to, entry.name));
    else if (!/^manifest\.[a-z]+\.json$/.test(entry.name)) writeFileSync(join(to, entry.name), readFileSync(join(from, entry.name)));
  }
}

const base = readJson(join(src, 'manifest.base.json'));
const version = readJson(join(root, 'package.json')).version;

for (const target of ['chrome', 'firefox']) {
  const manifest = { ...base, ...readJson(join(src, `manifest.${target}.json`)), version };
  if (check) continue;
  const out = join(root, 'dist', target);
  mkdirSync(join(out, 'rules/dnr'), { recursive: true });
  copyDir(src, out);
  writeFileSync(join(out, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
  for (const [id, rules] of Object.entries(dnr)) {
    writeFileSync(join(out, 'rules/dnr', `${id}.json`), JSON.stringify(rules, null, 2) + '\n');
  }
  console.log(`built dist/${target}`);
}
if (check) console.log(`ok: ${domains.tools.length} tool sites, ${domains.apis.length} API hosts, ${cosmetic.rules.length} cosmetic rules`);
