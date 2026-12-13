// Tideledger hand-in program (Node 22, standard library only).
// The game is the static site under game/ (canvas + ES modules, no network,
// no build step). This program copies game/ and screenshots/ from beside
// itself into the output directory — /output in the grader, or
// MAKEFUN_OUTPUT_DIR locally — and writes dossier.json there with the
// vendored make.fun library, exactly as the kit requires. Running it twice
// writes the same bytes both times.
//
// Local check:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Play locally: node serve.ts   then open the printed address.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyEntryTree(): void {
  mkdirSync(outDir, { recursive: true });
  cpSync(join(here, 'game'), join(outDir, 'game'), { recursive: true });
  mkdirSync(join(outDir, 'screenshots'), { recursive: true });
  if (existsSync(join(here, 'screenshots'))) {
    cpSync(join(here, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });
  }
}

copyEntryTree();
try {
  const dossier = buildDossier(outDir, caps);
  writeFileSync(join(outDir, 'dossier.json'), dossier);
  console.log(`Tideledger dossier written to ${join(outDir, 'dossier.json')} (${dossier.length} bytes)`);
} catch (err) {
  // Surface the library's refusal verbatim locally; the grader keeps output.
  console.error(`Tideledger hand-in refused: ${err instanceof Error ? err.message : String(err)}`);
  process.exitCode = 1;
}
