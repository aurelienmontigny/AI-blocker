// Zips dist/chrome and dist/firefox into release/, ready to upload to the stores.
// Usage: npm run package   (needs the `zip` command, present on macOS and Linux)
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const { version } = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
mkdirSync(join(root, 'release'), { recursive: true });

for (const target of ['chrome', 'firefox']) {
  const out = join(root, 'release', `web-for-humans-${target}-${version}.zip`);
  rmSync(out, { force: true });
  // -X drops extra file attributes, -r recurses; the manifest must sit at the root of the zip
  execFileSync('zip', ['-q', '-X', '-r', out, '.', '-x', '.*', '-x', '*/.*'], { cwd: join(root, 'dist', target) });
  console.log(`packaged release/web-for-humans-${target}-${version}.zip`);
}
