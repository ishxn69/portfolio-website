// Claude Code Stop hook: runs the fast layout check when an agent finishes a turn.
// It blocks the agent only for failures its change added (compared with the last
// accepted result), so an agent is never held up by a failure that was already there.
// After MAX_BLOCKS blocks in a row it lets the agent finish and the master agent follows up.
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, existsSync, appendFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const MAX_BLOCKS = 2;
const here = path.dirname(fileURLToPath(import.meta.url));
const site = path.join(here, '..', 'docs', 'index.html');
const stateFile = path.join(here, '.hook-state.json');
const designLog = path.join(here, '..', 'DESIGN-LOG.md');

let input = {};
try { input = JSON.parse(readFileSync(0, 'utf8') || '{}'); } catch {}
const firstRun = !existsSync(stateFile);
const state = firstRun ? { hash: null, fails: {}, blocks: {} } : JSON.parse(readFileSync(stateFile, 'utf8'));
const save = () => writeFileSync(stateFile, JSON.stringify(state, null, 2));

// Nothing changed since the last accepted result: finish at once.
const hash = createHash('sha1').update(readFileSync(site)).digest('hex');
if (hash === state.hash) process.exit(0);

const run = spawnSync(process.execPath, [path.join(here, 'check.mjs'), '--json'], { encoding: 'utf8', timeout: 110000 });
let now;
try { now = JSON.parse(run.stdout.trim().split('\n').pop()); }
catch { process.exit(0); } // the check itself broke: never trap the agent over that

// First run: what fails today is the starting point, not something an agent just added.
if (firstRun) { state.hash = hash; state.fails = now; save(); process.exit(0); }

// [320, 330, 340, 900] → "320–340, 900px"
const ranges = ws => { const out = [];
  for (const w of [...ws].sort((a, b) => a - b)) { const l = out[out.length - 1]; if (l && w - l[1] <= 10) l[1] = w; else out.push([w, w]); }
  return out.map(([a, b]) => a === b ? `${a}` : `${a}–${b}`).join(', ') + 'px'; };

// New = a failure at a width where it did not happen before.
const added = [];
for (const [fail, widths] of Object.entries(now)) {
  const before = new Set(state.fails[fail] || []);
  const fresh = widths.filter(w => !before.has(w));
  if (fresh.length) added.push(`- ${fail} at ${ranges(fresh)}`);
}

const session = input.session_id || 'unknown';
if (!added.length || (state.blocks[session] || 0) >= MAX_BLOCKS) {
  if (added.length) {
    const day = new Date().toISOString().slice(0, 10);
    appendFileSync(designLog, `- ${day} · layout hook · Let an agent finish with new failures still open (master to follow up): ${added.map(a => a.slice(2)).join('; ')}\n`);
  }
  state.hash = hash; state.fails = now; delete state.blocks[session];
  save();
  process.exit(0);
}

state.blocks[session] = (state.blocks[session] || 0) + 1;
save();
process.stderr.write(
`Automatic layout check: your change to docs/index.html added these failures (Chrome, width sweep):
${added.join('\n')}

Fix them before you finish, then run \`npm run check\` in tools/ for the full check in Chrome and Safari.
If the fix belongs to the other agent's part, say so in a REQUEST line. This check lets you finish after ${MAX_BLOCKS} tries, and the master agent follows up (try ${state.blocks[session]} of ${MAX_BLOCKS}).
`);
process.exit(2);
