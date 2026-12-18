// Ember & Tide — hand-in program for the best-card-game bounty.
// Copies game/ and screenshots/ from this repository to the output
// directory and writes dossier.json with the kit's buildDossier,
// byte for byte as the gate rebuilds it. Runs on Node 22, stdlib only,
// no network, and writes identical bytes on every run.

import { cpSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";

// The bounty's caps: 160 KiB of dossier text, at most 4 screenshots of
// 256 KiB, game/ at most 993 entries and 48 MiB, paths at most 1000 bytes.
const CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
};

function copyTree(name: string): void {
  cpSync(join(repoRoot, name), join(outputDir, name), {
    recursive: true,
    dereference: false,
  });
}

mkdirSync(outputDir, { recursive: true });
copyTree("game");
copyTree("screenshots");

const dossier = buildDossier(repoRoot, CAPS);
writeFileSync(join(outputDir, "dossier.json"), dossier);
console.log("Ember & Tide handed in: game/, screenshots/, dossier.json (" +
  dossier.length + " bytes)");
