import { execFileSync } from 'node:child_process';
import { readFileSync, realpathSync } from 'node:fs';
import { join } from 'node:path';

const [branch, scope, version, ...flags] = process.argv.slice(2);
const allowedFlags = new Set(['--clean', '--local-backend', '--local-web', '--local-mobile']);
const worktreeFlags = flags.filter(flag => flag.startsWith('--worktree='));
if (!branch || !scope || !version || worktreeFlags.length > 1 ||
    flags.some(flag => !allowedFlags.has(flag) && !flag.startsWith('--worktree='))) {
  console.error('Usage: node veci-preflight.mjs <expected-branch> <scope-prefix|.> <contract-version> [--worktree=<absolute-path>] [--clean] [--local-backend|--local-web|--local-mobile]');
  process.exit(2);
}

const git = (cwd, ...args) => execFileSync('git', args, { cwd, encoding: 'utf8' });
const root = git(process.cwd(), 'rev-parse', '--show-toplevel').trim();
const problems = [];
if (worktreeFlags.length) {
  try {
    const expected = realpathSync.native(worktreeFlags[0].slice('--worktree='.length));
    if (expected !== realpathSync.native(root)) throw new Error();
  } catch {
    problems.push('Physical checkout differs from the assigned worktree.');
  }
}
const current = git(root, 'branch', '--show-current').trim();
if (current !== branch) problems.push('Branch differs from task assignment.');

const changed = new Set([
  ...git(root, 'diff', '--cached', '--name-only', '--no-renames', '-z', 'HEAD', '--').split('\0'),
  ...git(root, 'diff', '--name-only', '--no-renames', '-z', '--').split('\0'),
  ...git(root, 'ls-files', '--others', '--exclude-standard', '-z').split('\0'),
].filter(Boolean));
const prefix = scope.replace(/\/+$/, '') + '/';
for (const path of changed) {
  if (scope !== '.' && !path.startsWith(prefix)) problems.push('Outside assigned scope: ' + path);
  if (path === 'package-lock.json' || path.endsWith('/package-lock.json')) {
    problems.push('Lockfile requires Integration review: ' + path);
  }
}
if (flags.includes('--clean') && changed.size) problems.push('Working tree has pending changes.');

const json = path => JSON.parse(readFileSync(join(root, path), 'utf8'));
const packageName = '@ndrs92/contracts';
const manifest = json('package.json');
const lock = json('package-lock.json');
if (manifest.dependencies?.[packageName] !== version ||
    (lock.packages?.['node_modules/' + packageName]?.version ??
      lock.packages?.['packages/contracts']?.version) !== version) {
  problems.push('Contracts manifest or lockfile differs from expected version.');
}
if (manifest.workspaces?.includes('packages/contracts') &&
    (json('packages/contracts/package.json').version !== version ||
     json('apps/mobile/package.json').dependencies?.[packageName] !== version)) {
  problems.push('Workspace contract versions disagree.');
}

function verifyUrl(name, protocols, hosts, database = false) {
  try {
    const url = new URL(process.env[name]);
    if (!protocols.includes(url.protocol) || !hosts.includes(url.hostname) ||
        (database && !/^\/veci_[a-z0-9_]+$/.test(url.pathname))) throw new Error();
  } catch {
    problems.push(name + ' must explicitly point to the assigned local service.');
  }
}
const loopback = ['localhost', '127.0.0.1', '[::1]'];
if (flags.some(flag => flag.startsWith('--local-')) && process.env.NODE_ENV === 'production') {
  problems.push('NODE_ENV=production is incompatible with local test preflight.');
}
if (flags.includes('--local-backend')) verifyUrl('MONGO_URI', ['mongodb:'], loopback, true);
if (flags.includes('--local-web')) verifyUrl('NEXT_PUBLIC_API_URL', ['http:', 'https:'], loopback);
if (flags.includes('--local-mobile')) verifyUrl('EXPO_PUBLIC_API_URL', ['http:', 'https:'], [...loopback, '10.0.2.2']);
for (const problem of problems) console.error(problem);
if (!problems.length) console.log('Advisory VECI preflight passed.');
process.exitCode = Number(problems.length > 0);
