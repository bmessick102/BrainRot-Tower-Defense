// Builds submission/iBTD_Final_Project.zip: every file `git ls-files` lists at the current HEAD plus the WHOLE .git
// folder (the version history is part of the grading evidence).
//
//   node scripts/make-submission-zip.mjs            build the ZIP
//   node scripts/make-submission-zip.mjs --dry-run  run every check and print the projection, write nothing
//
// No dependencies: it uses git and the system's tar (Windows 10+ ships bsdtar as C:\Windows\System32\tar.exe, which
// writes ZIP64 archives, so a ZIP over 2 GB works; PowerShell's Compress-Archive does not). The ZIP has no top folder:
// unzip it into an empty folder.
//
// The script refuses to run while tracked files have uncommitted changes, so the ZIP always equals a commit.
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, rmSync, statSync, writeFileSync, readdirSync, lstatSync } from 'node:fs';
import { join, dirname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const OUT_DIR = join(ROOT, 'submission');
const OUT = join(OUT_DIR, 'iBTD_Final_Project.zip');

const dryRun = process.argv.includes('--dry-run');

const git = (...args) => execFileSync('git', args, { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 28 });
const mb = (n) => (n / 1024 / 1024).toFixed(1) + ' MB';
const fail = (msg) => { console.error('\nSTOP: ' + msg); process.exit(1); };

// 1. The ZIP must equal a commit.
const dirty = git('status', '--porcelain', '--untracked-files=no').trim();
if (dirty && !dryRun) fail('tracked files have uncommitted changes; commit or stash them first:\n' + dirty);
if (dirty) console.warn('WARNING (dry run only; a real run stops here): tracked files have uncommitted changes:\n' + dirty);
const untracked = git('ls-files', '--others', '--exclude-standard').split('\n').filter(Boolean);
if (untracked.length) console.warn(`WARNING: ${untracked.length} untracked, non-ignored file(s) are NOT in the ZIP (commit them if they should be):\n  ` + untracked.slice(0, 20).join('\n  ') + (untracked.length > 20 ? '\n  ...' : ''));
const head = git('rev-parse', '--short', 'HEAD').trim();
console.log(`HEAD ${head}, ${git('rev-list', '--count', 'HEAD').trim()} commits`);

// 2. The committed tree.
const files = git('ls-files', '-z').split('\0').filter(Boolean);

// 3. Assert nothing that must stay out is in the committed tree.
const forbiddenPrefixes = ['node_modules/', 'dist/', 'trailer/node_modules/', 'trailer/out/', 'trailer/public/clips/',
  'trailer/public/game/', 'Screenshots/', 'submission/', 'unused-assets/root/', '.vite/', '.cache/', 'coverage/'];
const bad = files.filter((f) => {
  const base = f.split('/').pop();
  return forbiddenPrefixes.some((p) => f.startsWith(p) || f.includes('/' + p))
    || (!f.includes('/') && /\.(png|webp|jpe?g|mp3|wav|zip)$/i.test(f)) // root-level art/audio/zip drops
    || /^\.env(\.|$)/.test(base) || /\.(log|tmp|swp)$/i.test(base) || /^npm-debug\.log/.test(base)
    || base === 'Thumbs.db' || base === '.DS_Store';
});
if (bad.length) fail('the committed tree contains files that must stay out of the ZIP:\n  ' + bad.slice(0, 30).join('\n  '));
// and the files must actually exist on disk (a tracked file deleted from disk would show as dirty above, but be sure)
const missing = files.filter((f) => !existsSync(join(ROOT, f)));
if (missing.length && dryRun) { console.warn('dry run: skipping ' + missing.length + ' tracked file(s) deleted on disk'); files.splice(0, files.length, ...files.filter((f) => !missing.includes(f))); }
else if (missing.length) fail('tracked files missing on disk:\n  ' + missing.slice(0, 20).join('\n  '));

// 4. History size before zipping.
console.log('\n$ git count-objects -vH');
console.log(git('count-objects', '-vH').trim());

// 5. Projection: uncompressed size per top-level folder, .git included.
const sizes = new Map();
const add = (key, n) => sizes.set(key, (sizes.get(key) || 0) + n);
let total = 0;
for (const f of files) {
  const n = statSync(join(ROOT, f)).size;
  total += n;
  add(f.includes('/') ? f.split('/')[0] + '/' : '(root files)', n);
}
const dirSize = (d) => readdirSync(d).reduce((s, e) => {
  const p = join(d, e); const st = lstatSync(p);
  return s + (st.isDirectory() ? dirSize(p) : st.size);
}, 0);
const gitBytes = dirSize(join(ROOT, '.git'));
add('.git/', gitBytes); total += gitBytes;
console.log(`\n${files.length} tracked files + .git: ${mb(total)} uncompressed`);
console.log('10 biggest top-level folders (uncompressed):');
[...sizes].sort((a, b) => b[1] - a[1]).slice(0, 10).forEach(([k, v]) => console.log('  ' + mb(v).padStart(10) + '  ' + k));
if (dryRun) { console.log('\n--dry-run: nothing written.'); process.exit(0); }

// 6. Zip. The file list goes into a temp file (too long for a command line); .git is added as a directory.
const tarExe = process.platform === 'win32' ? join(process.env.SystemRoot || 'C:\Windows', 'System32', 'tar.exe') : 'tar';
mkdirSync(OUT_DIR, { recursive: true });
rmSync(OUT, { force: true });
const list = join(tmpdir(), `ibtd-zip-list-${process.pid}.txt`);
writeFileSync(list, files.join('\n') + '\n.git\n');
console.log(`\nZipping to ${OUT} (a few minutes) ...`);
const t0 = Date.now();
// -a picks the format from the .zip extension; -T reads the file list.
const r = spawnSync(tarExe, ['-a', '-c', '-f', OUT, '-C', ROOT, '-T', list], { stdio: 'inherit' });
rmSync(list, { force: true });
if (r.status !== 0) { rmSync(OUT, { force: true }); fail('tar failed (status ' + r.status + '). Is a system tar with ZIP support installed?'); }

// 7. Report.
console.log(`\nDone in ${((Date.now() - t0) / 1000).toFixed(0)} s: ${OUT}`);
console.log('ZIP size: ' + mb(statSync(OUT).size) + `  (commit ${head})`);
