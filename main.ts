// Cinder Clash — hand-in program.
//
// Copies game/ and screenshots/ from this repository into the output
// directory and writes dossier.json there with buildDossier from the
// kit's vendor/makefun-game.ts.
//
// Run it as:  MAKEFUN_OUTPUT_DIR=out node main.ts
// (no MAKEFUN_OUTPUT_DIR means /output). Node 22 standard library only,
// no build step, no network. Running it twice writes the same bytes.

import { chmodSync, cpSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

// Empty the output dir's CONTENTS only — never remove the dir itself:
// on the grader /output is a mount point the entry may write into but
// not remove, and removing it as user 65534 throws EACCES (exit code 1).
// cpSync preserves the read-only modes of the grader's read-only /bot
// copy, so a previous run's output tree must be made writable first or
// a second run into the same dir would fail to remove it (EACCES again).
function makeWritable(path) {
  for (const entry of readdirSync(path, { withFileTypes: true })) {
    const child = join(path, entry.name);
    if (entry.isDirectory()) makeWritable(child);
    chmodSync(child, entry.isDirectory() ? 0o755 : 0o644);
  }
  chmodSync(path, 0o755);
}
mkdirSync(outDir, { recursive: true });
for (const entry of readdirSync(outDir, { withFileTypes: true })) {
  const child = join(outDir, entry.name);
  if (entry.isDirectory()) makeWritable(child);
  else chmodSync(child, 0o644);
  rmSync(child, { recursive: true, force: true });
}
cpSync(join(repoRoot, 'game'), join(outDir, 'game'), { recursive: true });
cpSync(join(repoRoot, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });

const dossier = buildDossier(outDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
});
writeFileSync(join(outDir, 'dossier.json'), dossier);

console.log(`Cinder Clash handed in: ${outDir} (${dossier.length} byte dossier)`);
