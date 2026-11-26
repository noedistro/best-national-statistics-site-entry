// Entrypoint tests (PLAN §7.1): T03 determinism, T04 mounted output.
// These run main.ts for real, twice, and compare bytes.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, execSync } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync, statSync, existsSync, rmSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';

const repo = join(dirname(fileURLToPath(import.meta.url)), '..');

function treeHashes(root) {
  const out = {};
  const walk = (dir, rel = '') => {
    for (const name of readdirSync(dir).sort()) {
      const p = join(dir, name);
      const r = rel ? `${rel}/${name}` : name;
      if (statSync(p).isDirectory()) walk(p, r);
      else out[r] = createHash('sha256').update(readFileSync(p)).digest('hex');
    }
  };
  walk(root);
  return out;
}

function runMain(outDir) {
  execFileSync('node', ['main.ts'], {
    cwd: repo,
    env: { ...process.env, MAKEFUN_OUTPUT_DIR: outDir },
    timeout: 30000,
    stdio: 'pipe',
  });
}

// T03 — two runs into two fresh dirs write byte-identical output;
// dossier.json ≤1.5 MiB and its text ≤163,840 bytes.
test('T03 main.ts runs twice with byte-identical output', () => {
  const a = mkdtempSync(join(tmpdir(), 'velmarra-out-a-'));
  const b = mkdtempSync(join(tmpdir(), 'velmarra-out-b-'));
  try {
    runMain(a);
    runMain(b);
    const ha = treeHashes(a);
    const hb = treeHashes(b);
    assert.deepEqual(Object.keys(ha).sort(), Object.keys(hb).sort(), 'output file lists differ');
    for (const k of Object.keys(ha)) assert.equal(ha[k], hb[k], `output file differs: ${k}`);
    const dossier = JSON.parse(readFileSync(join(a, 'dossier.json'), 'utf8'));
    assert.ok(existsSync(join(a, 'app', 'index.html')), 'output has app/index.html');
    assert.ok(existsSync(join(a, 'screenshots')), 'output has screenshots/');
    assert.ok(statSync(join(a, 'dossier.json')).size <= 1.5 * 1024 * 1024, 'dossier.json > 1.5 MiB');
    assert.ok(dossier.text.length <= 163840, `dossier text ${dossier.text.length} > 163840 bytes`);
    assert.ok(!/https?:\/\//.test(dossier.text.split('###')[0]), 'Load block must list zero absolute URLs');
  } finally {
    rmSync(a, { recursive: true, force: true });
    rmSync(b, { recursive: true, force: true });
  }
});

// T04 — mounted-output test (2026-11-26 lesson): main.ts must exit 0 when
// the output dir is a mounted volume (the grader mounts /output; rmSync of
// the dir itself throws EBUSY there). A plain-dir run does NOT catch this.
test('T04 main.ts exits 0 with a tmpfs-mounted output dir', { timeout: 60000 }, () => {
  const mnt = mkdtempSync(join(tmpdir(), 'velmarra-mnt-'));
  try {
    execSync(
      `unshare -rm sh -c 'mount -t tmpfs tmpfs ${mnt} && MAKEFUN_OUTPUT_DIR=${mnt} node main.ts'`,
      { cwd: repo, timeout: 30000, stdio: 'pipe' },
    );
    // The mount namespace is gone; verify by re-running into the plain dir is
    // NOT the check — instead assert the mounted run wrote files by running
    // the same command with a marker file check inside the namespace.
    const probe = execSync(
      `unshare -rm sh -c 'mount -t tmpfs tmpfs ${mnt} && MAKEFUN_OUTPUT_DIR=${mnt} node main.ts && test -f ${mnt}/dossier.json && test -f ${mnt}/app/index.html && echo MOUNTED_OK'`,
      { cwd: repo, timeout: 30000, encoding: 'utf8' },
    );
    assert.match(probe, /MOUNTED_OK/);
  } finally {
    rmSync(mnt, { recursive: true, force: true });
  }
});
