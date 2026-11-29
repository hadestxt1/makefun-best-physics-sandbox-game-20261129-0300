// CRASHYARD — the make.fun hand-in for "Make the best physics sandbox game".
// Node 22, standard library only. It copies this entry's game/ and
// screenshots/ into the output directory and writes the dossier the judge
// reads, using the kit's vendored library. Outside the grader, set
// MAKEFUN_OUTPUT_DIR to choose where the hand-in lands:
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// The run is deterministic: the same repository always writes the same bytes.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  DOSSIER_MAX_BYTES,
  DossierError,
  GAME_PATH_MAX_BYTES,
  buildDossier,
  type DossierCaps,
} from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

try {
  const dossier = buildDossier(out, caps);
  writeFileSync(join(out, 'dossier.json'), dossier);
  console.log(`CRASHYARD dossier written: ${dossier.length} bytes (cap ${DOSSIER_MAX_BYTES})`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`dossier refused: ${err.message}`);
  console.error(
    `caps: game paths at most ${GAME_PATH_MAX_BYTES} bytes, game at most ${caps.game_max_files} files / ${caps.game_max_bytes} bytes, screenshots at most ${caps.screenshots.max} files of ${caps.screenshots.max_bytes} bytes each`,
  );
  process.exitCode = 1;
}
