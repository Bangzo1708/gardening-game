// Sunny Allotment — the entrypoint (Node 22, standard library only)
//
// Copies this directory's game/ and screenshots/ into the output directory
// and writes dossier.json there, the summary the judge reads, with the
// vendored make.fun library.
//
// Run it locally with:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Serve the game locally with `node serve.ts`, then open http://localhost:8080.

import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's own caps (reference/gate.json): only text_max_bytes shapes the
// bytes; the others refuse an entry the scorer would refuse (more than 4
// screenshots or one over 256 KiB; more than 993 files in game/ or 48 MiB of
// game files, in all, or a path under game/ over 1000 bytes).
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

/**
 * Every plain file under `dir`, by path relative to it, with its size.
 * Symbolic links and anything that is neither a plain file nor a directory
 * are refused: game/ holds plain files only.
 */
function listFiles(dir: string, prefix = ''): FoundFile[] {
  const found: FoundFile[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const rel = prefix === '' ? entry.name : `${prefix}/${entry.name}`;
    const full = join(dir, entry.name);
    if (entry.isSymbolicLink()) {
      throw new Error(`${rel} is a symbolic link (game/ holds plain files only)`);
    }
    if (entry.isDirectory()) {
      found.push(...listFiles(full, rel));
    } else if (entry.isFile()) {
      found.push({ rel, bytes: statSync(full).size });
    } else {
      throw new Error(`${rel} is neither a plain file nor a directory (game/ holds plain files only)`);
    }
  }
  return found;
}

/** Copies a whole tree of plain files and directories from `src` to `dest`. */
function copyTree(src: string, dest: string): void {
  mkdirSync(dest, { recursive: true });
  for (const entry of readdirSync(src, { withFileTypes: true })) {
    const from = join(src, entry.name);
    const to = join(dest, entry.name);
    if (entry.isDirectory()) {
      copyTree(from, to);
    } else if (entry.isFile()) {
      copyFileSync(from, to);
    } else {
      throw new Error(`${relative(here, from)} is neither a plain file nor a directory`);
    }
  }
}

/**
 * Every problem with the entry beside this file that would make the scorer
 * refuse it, one line each: game/index.html missing or over 1 MiB, game/
 * past its file or byte cap, a path under game/ over 1000 bytes, or
 * screenshots/ holding other than 3 or 4 PNG or JPEG images under the byte cap.
 */
function checkEntry(root: string): string[] {
  const problems: string[] = [];
  const n = (v: number): string => v.toLocaleString('en-US');

  const gameDir = join(root, 'game');
  if (!existsSync(gameDir)) {
    problems.push('game/index.html is missing (the page a browser opens)');
  } else {
    const gameFiles = listFiles(gameDir);
    const index = gameFiles.find((f) => f.rel === 'index.html');
    if (index === undefined) {
      problems.push('game/index.html is missing (the page a browser opens)');
    } else if (index.bytes > INDEX_HTML_MAX) {
      problems.push(`game/index.html is ${n(index.bytes)} bytes (max ${n(INDEX_HTML_MAX)})`);
    }
    if (gameFiles.length > GAME_FILES_MAX) {
      problems.push(`game/ has ${n(gameFiles.length)} files (max ${n(GAME_FILES_MAX)})`);
    }
    const totalBytes = gameFiles.reduce((sum, f) => sum + f.bytes, 0);
    if (totalBytes > GAME_BYTES_MAX) {
      problems.push(`game/'s files come to ${n(totalBytes)} bytes (max ${n(GAME_BYTES_MAX)})`);
    }
    const longPaths = gameFiles.filter((f) => Buffer.byteLength(`game/${f.rel}`, 'utf8') > 1000);
    for (const f of longPaths.slice(0, 3)) {
      problems.push(`game/${f.rel} is a path of ${n(Buffer.byteLength(`game/${f.rel}`, 'utf8'))} bytes (max 1,000)`);
    }
    if (longPaths.length > 3) {
      problems.push(`... and ${n(longPaths.length - 3)} more paths under game/ over 1,000 bytes`);
    }
  }

  const shotsDir = join(root, 'screenshots');
  if (!existsSync(shotsDir)) {
    problems.push('screenshots/ is missing (it holds your PNG or JPEG screenshots, the first by name the cover)');
  } else {
    const shots = readdirSync(shotsDir, { withFileTypes: true })
      .filter((e) => e.isFile() && !e.name.startsWith('.'))
      .map((e) => e.name)
      .sort();
    if (shots.length < 3 || shots.length > 4) {
      problems.push(`screenshots/ has ${n(shots.length)} files (needs 3 or 4)`);
    }
    const pngMagic = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
    for (const name of shots) {
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
        problems.push(`screenshots/${name}: a name is letters, digits and . _ -, 1 to 128 characters, not starting with . or -`);
      }
      const full = join(shotsDir, name);
      const bytes = statSync(full).size;
      if (bytes > SHOT_BYTES_MAX) {
        problems.push(`screenshots/${name} is ${n(bytes)} bytes (max ${n(SHOT_BYTES_MAX)})`);
      }
      const head = readFileSync(full).subarray(0, 8);
      const isPng = pngMagic.every((b, i) => head[i] === b);
      const isJpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
      if (!isPng && !isJpeg) {
        problems.push(`screenshots/${name} is neither a PNG nor a JPEG`);
      }
    }
  }
  return problems;
}

function main(): void {
  let problems: string[];
  try {
    problems = checkEntry(here);
  } catch (err) {
    console.error(`main.ts: cannot read the entry: ${(err as Error).message}`);
    process.exitCode = 1;
    return;
  }
  if (problems.length > 0) {
    for (const problem of problems) console.error(`main.ts: ${problem}`);
    process.exitCode = 1;
    return;
  }

  // Prepare the output directory: create it if needed, then empty only what
  // is inside it. The output directory itself is never removed, renamed or
  // chmodded: on the grader it is a volume mount, and removing it fails with
  // "Device or resource busy".
  mkdirSync(outDir, { recursive: true });
  try {
    for (const name of readdirSync(outDir)) {
      rmSync(join(outDir, name), { recursive: true, force: true });
    }
  } catch (err) {
    console.error(`main.ts: cannot empty the output directory: ${(err as Error).message}`);
    process.exitCode = 1;
    return;
  }

  copyTree(join(here, 'game'), join(outDir, 'game'));
  copyTree(join(here, 'screenshots'), join(outDir, 'screenshots'));

  let dossier: Uint8Array;
  try {
    dossier = buildDossier(outDir, CAPS);
  } catch (err) {
    if (!(err instanceof DossierError)) throw err;
    console.error(`main.ts: no dossier.json written: ${(err as Error).message}`);
    process.exitCode = 1;
    return;
  }
  writeFileSync(join(outDir, 'dossier.json'), dossier);

  const gameFiles = listFiles(join(outDir, 'game'));
  const gameBytes = gameFiles.reduce((sum, f) => sum + f.bytes, 0);
  const shots = readdirSync(join(outDir, 'screenshots'), { withFileTypes: true })
    .filter((e) => e.isFile() && !e.name.startsWith('.')).length;
  const n = (v: number): string => v.toLocaleString('en-US');
  console.log(`Sunny Allotment handed in: ${n(gameFiles.length)} game files (${n(gameBytes)} bytes), ${n(shots)} screenshots, dossier.json ${n(dossier.length)} bytes.`);
}

main();
