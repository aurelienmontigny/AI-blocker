// Refreshes data/ai-crawlers.json from the community list at github.com/ai-robots-txt/ai.robots.txt (MIT licence).
// The site's robots.txt is built from that file by scripts/build-site.mjs. The names in "allow" are never blocked.
// Usage: npm run crawlers            (downloads the current list)
//        npm run crawlers -- <file>  (reads a robots.txt already downloaded)
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const SOURCE = 'https://raw.githubusercontent.com/ai-robots-txt/ai.robots.txt/main/robots.txt';
const file = join(dirname(fileURLToPath(import.meta.url)), '..', 'data/ai-crawlers.json');
const current = JSON.parse(readFileSync(file, 'utf8'));
const local = process.argv[2];
const text = local ? readFileSync(local, 'utf8') : await (await fetch(SOURCE)).text();

const agents = [...new Set(text.split('\n').map((l) => l.match(/^User-agent:\s*(.+?)\s*$/i)?.[1]).filter(Boolean))].filter((a) => a !== '*');
if (agents.length < 50 || !agents.includes('GPTBot')) throw new Error(`this does not look like the list (${agents.length} names): nothing was changed`);

const before = new Set(current.agents);
const added = agents.filter((a) => !before.has(a));
const removed = current.agents.filter((a) => !agents.includes(a));
writeFileSync(file, `${JSON.stringify({ ...current, updated: new Date().toISOString().slice(0, 10), agents }, null, 2)}\n`);
console.log(`ai-crawlers: ${agents.length} names (${added.length} new, ${removed.length} gone), ${current.allow.length} never blocked: ${current.allow.join(', ')}`);
if (added.length) console.log(`new: ${added.join(', ')}`);
if (removed.length) console.log(`gone: ${removed.join(', ')}`);
