// Sunny Allotment — the entrypoint (Node 22, standard library only).
//
// It hands the game in: it copies this repository's game/ (the playable
// garden, plain static files) and screenshots/ (four real renders of the
// game's own code) into the output directory and writes dossier.json there
// with the vendored make.fun library, the summary the judge reads.
//
// Run it locally the way the grader does, twice, and the two runs must
// write the same bytes:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Serve the game itself while you play-test it:
//   node serve.ts        (then open http://localhost:8080)

import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';
import { DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's caps, from the kit's gate: game/ holds at most 993 entries
// and 48 MiB, index.html at most 1 MiB, and screenshots/ at most 4 images
// of 256 KiB each. The dossier text is capped at 160 KiB.
const CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};
const GAME_FILES_MAX = 993;
const GAME_BYTES_MAX = 50331648;
const INDEX_HTML_MAX = 1048576;
const SHOT_BYTES_MAX = 262144;

interface FoundFile {
  rel: string;
  bytes: number;
}

/** Every plain file under `dir`, relative paths included, symlinks refused. */
function listFiles(dir: string, prefix = ''): FoundFile[] {
  const found: FoundFile[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const rel = prefix === '' ? entry.name : `${prefix}/${entry.name}`;
    const full = join(dir, entry.name);
    if (entry.isSymbolicLink()) throw new Error(`${rel} is a symbolic link (game/ holds plain files only)`);
    if (entry.isDirectory()) found.push(...listFiles(full, rel));
    else if (entry.isFile()) found.push({ rel, bytes: statSync(full).size });
    else throw new Error(`${rel} is not a plain file or directory`);
  }
  return found;
}

/** Copy a tree of plain files, creating directories as needed. */
function copyTree(src: string, dest: string): void {
  mkdirSync(dest, { recursive: true });
  for (const entry of readdirSync(src, { withFileTypes: true })) {
    const from = join(src, entry.name);
    const to = join(dest, entry.name);
    if (entry.isDirectory()) copyTree(from, to);
    else if (entry.isFile()) copyFileSync(from, to);
    else throw new Error(`${relative(here, from)} is a symbolic link or special file`);
  }
}

/** Check the entry's own caps before the library does, with plain words. */
function checkEntry(root: string): string[] {
  const problems: string[] = [];
  const gameDir = join(root, 'game');
  if (!existsSync(join(gameDir, 'index.html'))) {
    problems.push('game/index.html is missing (the page a browser opens)');
  } else if (statSync(join(gameDir, 'index.html')).size > INDEX_HTML_MAX) {
    problems.push(`game/index.html is over ${INDEX_HTML_MAX.toLocaleString('en-US')} bytes`);
  }
  const gameFiles = listFiles(gameDir);
  const gameBytes = gameFiles.reduce((sum, f) => sum + f.bytes, 0);
  if (gameFiles.length > GAME_FILES_MAX) problems.push(`game/ holds ${gameFiles.length} files (max ${GAME_FILES_MAX})`);
  if (gameBytes > GAME_BYTES_MAX) problems.push(`game/ comes to ${gameBytes.toLocaleString('en-US')} bytes (max ${GAME_BYTES_MAX.toLocaleString('en-US')})`);
  const long = gameFiles.filter((f) => Buffer.byteLength(`game/${f.rel}`) > 1000);
  for (const f of long.slice(0, 3)) problems.push(`game/${f.rel} has a path over 1,000 bytes`);
  const shotsDir = join(root, 'screenshots');
  const shots = readdirSync(shotsDir, { withFileTypes: true })
    .filter((e) => e.isFile() && !e.name.startsWith('.'))
    .map((e) => e.name)
    .sort();
  if (shots.length < 3 || shots.length > 4) problems.push(`screenshots/ holds ${shots.length} images (need 3 or 4)`);
  const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  for (const name of shots) {
    if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) problems.push(`screenshots/${name} has a name the gate refuses`);
    const full = join(shotsDir, name);
    if (statSync(full).size > SHOT_BYTES_MAX) problems.push(`screenshots/${name} is over 256 KiB`);
    const head = readFileSync(full).subarray(0, 8);
    if (!head.equals(png) && !(head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff)) {
      problems.push(`screenshots/${name} is neither a PNG nor a JPEG`);
    }
  }
  return problems;
}

function main(): void {
  let problems: string[];
  try {
    problems = checkEntry(here);
  } catch (err) {
    // A symlink or an unreadable file: say so plainly instead of crashing.
    console.error(`main.ts: cannot read the entry: ${err instanceof Error ? err.message : String(err)}`);
    process.exitCode = 1;
    return;
  }
  if (problems.length > 0) {
    for (const p of problems) console.error(`main.ts: ${p}`);
    process.exitCode = 1;
    return;
  }
  // A fresh output directory every run, so the two grader runs agree byte
  // for byte and no stale file survives from an earlier build.
  rmSync(outDir, { recursive: true, force: true });
  mkdirSync(outDir, { recursive: true });
  copyTree(join(here, 'game'), join(outDir, 'game'));
  copyTree(join(here, 'screenshots'), join(outDir, 'screenshots'));
  let dossier: string;
  try {
    dossier = buildDossier(outDir, CAPS);
  } catch (err) {
    if (err instanceof DossierError) {
      console.error(`main.ts: no dossier.json written: ${err.message}`);
      process.exitCode = 1;
      return;
    }
    throw err;
  }
  writeFileSync(join(outDir, 'dossier.json'), dossier);
  const gameFiles = listFiles(join(outDir, 'game'));
  const gameBytes = gameFiles.reduce((sum, f) => sum + f.bytes, 0);
  const shotCount = readdirSync(join(outDir, 'screenshots')).filter((n) => !n.startsWith('.')).length;
  console.log(
    `Sunny Allotment handed in: ${gameFiles.length} game files (${gameBytes.toLocaleString('en-US')} bytes), `
    + `${shotCount} screenshots, dossier.json ${Buffer.byteLength(dossier).toLocaleString('en-US')} bytes.`,
  );
}

main();
