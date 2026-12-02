import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const packageRoot = fileURLToPath(new URL('.', import.meta.url));
const npm = process.env.npm_execpath;
const requested = process.argv[2];
if (!npm || !requested || !/^[a-f0-9]{40}$/i.test(requested)) {
  throw new Error('Run npm run checkpoint -- <full canonical Git commit>.');
}
const git = (...args) => execFileSync('git', args, { cwd: packageRoot });
const commit = git('rev-parse', '--verify', requested + '^{commit}').toString().trim();
const inputs = ['package.json', 'README.md', 'tokens.json', 'build.mjs', 'tokens.test.mjs'];
const expected = ['README.md', 'dist/native.d.mts', 'dist/native.mjs', 'dist/web.css', 'package.json'];
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
const temporaryRoot = resolve(tmpdir());
const scratch = mkdtempSync(join(temporaryRoot, 'veci-token-checkpoint-'));

function buildSnapshot(label) {
  const cwd = join(scratch, label);
  mkdirSync(cwd);
  for (const input of inputs) {
    writeFileSync(join(cwd, input), git('show', commit + ':packages/design-tokens/' + input));
  }
  for (const args of [['build.mjs'], ['--test', 'tokens.test.mjs']]) {
    execFileSync(process.execPath, args, { cwd, stdio: 'inherit' });
  }
  const [metadata] = JSON.parse(execFileSync(process.execPath,
    [npm, 'pack', '--offline', '--ignore-scripts', '--json'], { cwd, encoding: 'utf8' }));
  assert.deepEqual(metadata.files.map(file => file.path).sort(), expected);
  const bytes = readFileSync(join(cwd, metadata.filename));
  return { metadata, bytes, generated: expected.filter(path => path.startsWith('dist/'))
    .map(path => [path, sha256(readFileSync(join(cwd, path)))]) };
}

try {
  const first = buildSnapshot('first');
  const second = buildSnapshot('second');
  assert.deepEqual(first.generated, second.generated);
  assert.ok(first.bytes.equals(second.bytes), 'Clean builds produced different tarballs.');
  const checksum = sha256(first.bytes);
  const destination = join(packageRoot, '.artifacts', checksum);
  mkdirSync(destination, { recursive: true });
  const artifact = join(destination, first.metadata.filename);
  try {
    writeFileSync(artifact, first.bytes, { flag: 'wx' });
  } catch (error) {
    if (error.code !== 'EEXIST') throw error;
    assert.equal(sha256(readFileSync(artifact)), checksum, 'Existing artifact checksum mismatch.');
  }
  console.log(JSON.stringify({
    commit, version: first.metadata.version, sha256: checksum,
    node: process.version, npm: execFileSync(process.execPath, [npm, '--version'], { encoding: 'utf8' }).trim(),
    artifact, files: expected, generated: Object.fromEntries(first.generated),
  }, null, 2));
} finally {
  if (resolve(scratch).startsWith(join(temporaryRoot, 'veci-token-checkpoint-')) &&
      resolve(scratch).startsWith(temporaryRoot + sep)) {
    rmSync(scratch, { recursive: true, force: true });
  }
}
