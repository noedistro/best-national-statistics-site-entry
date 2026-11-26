// Gate / limits tests (PLAN §7.1 + §7.5 placeholder scan).
// Derived from RULES.txt: app_files, references, screenshots rows.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync, lstatSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const repo = join(dirname(fileURLToPath(import.meta.url)), '..');
const appDir = join(repo, 'app');
const shotsDir = join(repo, 'screenshots');

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    const st = lstatSync(p);
    out.push(p);
    if (st.isDirectory()) walk(p, out);
  }
  return out;
}

function pngSize(buf) {
  // PNG: width/height are big-endian uint32 at bytes 16/20.
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
}

function jpegSize(buf) {
  // Walk JPEG markers to the first SOFn (0xC0-0xCF except 0xC4, 0xC8, 0xCC).
  let i = 2;
  while (i < buf.length - 1) {
    if (buf[i] !== 0xff) { i += 1; continue; }
    const marker = buf[i + 1];
    if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
      return { height: buf.readUInt16BE(i + 5), width: buf.readUInt16BE(i + 7) };
    }
    const len = buf.readUInt16BE(i + 2);
    i += 2 + len;
  }
  throw new Error('no SOF marker in JPEG');
}

// T01 — app_files: ≤993 entries, ≤16 MiB, plain files/dirs only, paths ≤1000 bytes, index.html ≤1 MiB.
test('T01 app_files limits', () => {
  const entries = walk(appDir);
  assert.ok(entries.length <= 993, `app/ entries ${entries.length} > 993`);
  let bytes = 0;
  for (const p of entries) {
    const st = lstatSync(p);
    assert.ok(st.isFile() || st.isDirectory(), `${p} is not a plain file/dir`);
    assert.ok(!st.isSymbolicLink(), `${p} is a symlink`);
    assert.ok(Buffer.byteLength(p, 'utf8') <= 1000, `path too long: ${p}`);
    if (st.isFile()) bytes += st.size;
  }
  assert.ok(bytes <= 16 * 1024 * 1024, `app/ bytes ${bytes} > 16 MiB`);
  const index = join(appDir, 'index.html');
  assert.ok(existsSync(index), 'app/index.html missing');
  assert.ok(statSync(index).isFile(), 'app/index.html is not a regular file');
  assert.ok(statSync(index).size <= 1024 * 1024, 'app/index.html > 1 MiB');
});

// T02 — screenshots: 3-4 files, valid names, each ≤256 KiB, whole PNG/JPEG,
// long side ≤1280, short side ≥360.
test('T02 screenshots', () => {
  const names = readdirSync(shotsDir).filter((n) => !n.startsWith('.'));
  assert.ok(names.length >= 3 && names.length <= 4, `screenshots count ${names.length}, want 3-4`);
  const sorted = [...names].sort();
  assert.equal(sorted[0].startsWith('1-'), true, 'first screenshot by name must be the cover (1-…)');
  for (const name of names) {
    assert.match(name, /^[A-Za-z0-9._-]+$/, `bad screenshot name: ${name}`);
    assert.ok(name.length >= 1 && name.length <= 128, `bad screenshot name length: ${name}`);
    assert.ok(!name.startsWith('-'), `screenshot name starts with -: ${name}`);
    const buf = readFileSync(join(shotsDir, name));
    assert.ok(buf.length <= 256 * 1024, `${name} is ${buf.length} bytes > 256 KiB`);
    let dims;
    if (buf[0] === 0x89 && buf[1] === 0x50) {
      dims = pngSize(buf);
    } else if (buf[0] === 0xff && buf[1] === 0xd8) {
      dims = jpegSize(buf);
    } else {
      assert.fail(`${name} is neither PNG nor JPEG`);
    }
    const long = Math.max(dims.width, dims.height);
    const short = Math.min(dims.width, dims.height);
    assert.ok(long <= 1280, `${name} long side ${long} > 1280`);
    assert.ok(short >= 360, `${name} short side ${short} < 360`);
  }
});

// T05 — main.ts never deletes the output dir itself (per-child clearing only).
test('T05 main.ts never rmSyncs the output dir itself', () => {
  const src = readFileSync(join(repo, 'main.ts'), 'utf8');
  // Direct removal of the output dir variable itself is forbidden; removing a
  // child path computed inside the dir (e.g. rmSync(child, …)) is allowed.
  assert.doesNotMatch(src, /rmSync\s*\(\s*(out|outDir|outputDir)\b/, 'main.ts removes the output dir itself');
  assert.doesNotMatch(src, /rm\s*\(\s*(out|outDir|outputDir)\b/, 'main.ts removes the output dir itself');
});

// T06 — references: no absolute/network URLs anywhere in app/ source; no
// forbidden runtime loading primitives; every local reference resolves.
test('T06 references: no network, no forbidden primitives', () => {
  const bad = [];
  const files = walk(appDir).filter((p) => /\.(html|js|mjs|css)$/.test(p));
  assert.ok(files.length >= 10, `expected >=10 app source files, found ${files.length}`);
  for (const p of files) {
    const src = readFileSync(p, 'utf8');
    for (const pat of ['http://', 'https://', 'ws://', 'wss://']) {
      if (src.includes(pat)) bad.push(`${p}: contains ${pat}`);
    }
    // Protocol-relative URLs only in reference contexts (attribute / url() / import).
    for (const pat of ['src="//', 'href="//', 'url(//', 'url("//', "url('//", 'from "//', "from '//", 'import("//', "import('//"]) {
      if (src.includes(pat)) bad.push(`${p}: contains protocol-relative ${pat}`);
    }
    if (/[^/]\bfetch\s*\(/.test(src)) bad.push(`${p}: fetch(`);
    if (src.includes('XMLHttpRequest')) bad.push(`${p}: XMLHttpRequest`);
    if (src.includes('WebSocket')) bad.push(`${p}: WebSocket`);
    if (/[^A-Za-z0-9_$]eval\s*\(/.test(src)) bad.push(`${p}: eval(`);
    if (src.includes('new Function')) bad.push(`${p}: new Function`);
    if (src.includes('serviceWorker')) bad.push(`${p}: serviceWorker`);
    if (src.includes('document.cookie')) bad.push(`${p}: document.cookie`);
    if (src.includes('data:text/javascript')) bad.push(`${p}: data: script`);
    if (/import\s*\(/.test(src)) bad.push(`${p}: dynamic import(`);
    if (/^import\s*\(/m.test(src)) bad.push(`${p}: dynamic import(`);
  }
  // Every <script src> / <link href> / <img src> in index.html resolves inside app/.
  const index = readFileSync(join(appDir, 'index.html'), 'utf8');
  for (const m of index.matchAll(/(?:src|href)="([^"]+)"/g)) {
    const ref = m[1];
    if (ref.startsWith('#') || ref.startsWith('data:')) continue;
    const target = join(appDir, ref.replace(/^\//, ''));
    assert.ok(existsSync(target), `index.html references missing file: ${ref}`);
  }
  assert.deepEqual(bad, [], `forbidden references:\n${bad.join('\n')}`);
});

// T13 — no placeholder tokens anywhere in data files or app source.
test('T13 no placeholder tokens', () => {
  const bad = [];
  const files = walk(appDir).filter((p) => /\.(html|js|mjs|css)$/.test(p));
  for (const p of files) {
    const src = readFileSync(p, 'utf8');
    for (const tok of ['TODO', 'lorem', 'Lorem', 'TBD', 'xxx', 'XXX', 'NaN']) {
      if (src.includes(tok)) bad.push(`${p}: contains ${tok}`);
    }
  }
  assert.deepEqual(bad, [], `placeholder tokens:\n${bad.join('\n')}`);
});
