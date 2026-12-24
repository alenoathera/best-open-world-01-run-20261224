import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const entryRoot = process.env.MAKEFUN_BOT_DIR || fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(outputDir, { recursive: true });
cpSync(join(entryRoot, 'game'), join(outputDir, 'game'), { recursive: true });

const destShots = join(outputDir, 'screenshots');
mkdirSync(destShots, { recursive: true });
const srcShots = join(entryRoot, 'screenshots');
if (existsSync(srcShots)) {
  cpSync(srcShots, destShots, { recursive: true });
}

try {
  const dossierBytes = buildDossier(outputDir, caps);
  writeFileSync(join(outputDir, 'dossier.json'), dossierBytes);
} catch (error) {
  if (error instanceof DossierError) {
    console.error(`Dossier refused (${error.limit ?? 'input'}): ${error.message}`);
    process.exitCode = 1;
  } else {
    throw error;
  }
}
