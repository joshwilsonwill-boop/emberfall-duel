// main.ts - Emberfall Duel entry builder.
// Copies game/ and screenshots/ into the output directory and writes
// dossier.json via the vendored makefun helper. Node standard library only,
// deterministic: sorted copies, no timestamps.

import { cpSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const root = dirname(fileURLToPath(import.meta.url));
const out = resolve(process.env.MAKEFUN_OUTPUT_DIR ?? '/output');

if (out === root) {
  throw new Error('MAKEFUN_OUTPUT_DIR must not be the entry root');
}

mkdirSync(out, { recursive: true });
for (const name of ['game', 'screenshots']) {
  const dest = join(out, name);
  rmSync(dest, { recursive: true, force: true });
  cpSync(join(root, name), dest, { recursive: true });
}

const dossier = buildDossier(root, {
  text_max_bytes: 262144,
  screenshots: { max: 4, max_bytes: 262144 }
});
writeFileSync(join(out, 'dossier.json'), dossier);

console.log(`Emberfall Duel written to ${out}`);
