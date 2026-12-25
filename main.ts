// Sandbox entrypoint for predicted-stocks-week-01 (program/v1, Node 22, stdlib only).
// Copies PREDICTED.json from the repository root (/bot in the grading sandbox)
// to /output/PREDICTED.json. Nothing else written here is scored.
// Live trading runs on our own infrastructure via node/bot.mjs; this sandbox
// runs with no network and env_secrets: false, so no keys are read here.

import { copyFileSync, existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

const BOT_DIR = process.env.MAKEFUN_BOT_DIR ?? '/bot';
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// In the sandbox the repo is mounted at /bot. Locally (dry-run verification)
// fall back to the current directory so the same file can be exercised as-is.
const source = existsSync(join(BOT_DIR, 'PREDICTED.json'))
  ? join(BOT_DIR, 'PREDICTED.json')
  : join(process.cwd(), 'PREDICTED.json');

mkdirSync(OUTPUT_DIR, { recursive: true });
try {
  copyFileSync(source, join(OUTPUT_DIR, 'PREDICTED.json'));
} catch (err) {
  console.error(`PREDICTED.json could not be copied from ${source}: ${(err as Error).message}`);
  process.exit(1);
}
console.log(`Copied ${source} -> ${join(OUTPUT_DIR, 'PREDICTED.json')}`);
