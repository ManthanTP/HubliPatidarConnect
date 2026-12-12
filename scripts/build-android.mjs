import { spawnSync } from 'node:child_process';

const env = { ...process.env, CAPACITOR_BUILD: 'true' };

const buildRes = spawnSync('npm', ['run', 'build'], {
  stdio: 'inherit',
  shell: true,
  env,
});
if (buildRes.status !== 0) {
  process.exit(buildRes.status ?? 1);
}

const syncRes = spawnSync('npx', ['cap', 'sync', 'android'], {
  stdio: 'inherit',
  shell: true,
  env,
});
process.exit(syncRes.status ?? 0);
