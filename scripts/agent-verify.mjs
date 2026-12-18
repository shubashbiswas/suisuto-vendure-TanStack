import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const mode = (process.argv[2] || 'quick').toLowerCase();

const STEPS = {
  quick: [
    { name: 'build:packages', cmd: 'pnpm run build:packages' },
    { name: 'test:geoip', cmd: 'pnpm run test:geoip' },
    { name: 'test:multi-hub', cmd: 'pnpm run test:multi-hub' },
    { name: 'test:multi-market', cmd: 'pnpm run test:multi-market' },
    { name: 'storefront:check-types', cmd: 'pnpm --filter storefront check-types' },
  ],
  full: [
    { name: 'build:packages', cmd: 'pnpm run build:packages' },
    { name: 'test:geoip', cmd: 'pnpm run test:geoip' },
    { name: 'test:multi-hub', cmd: 'pnpm run test:multi-hub' },
    { name: 'test:multi-market', cmd: 'pnpm run test:multi-market' },
    { name: 'storefront:check-types', cmd: 'pnpm --filter storefront check-types' },
    { name: 'storefront:build', cmd: 'pnpm --filter storefront build' },
    { name: 'server:build', cmd: 'pnpm --filter server build' },
    { name: 'server:migrate', cmd: 'cd apps/server && npx vendure migrate -r' },
  ],
};

const selected = STEPS[mode];
if (!selected) {
  console.error(`Unknown mode "${mode}". Use "quick" or "full".`);
  process.exit(1);
}

function summarizeOutput(raw) {
  const cleaned = raw
    .replace(/\x1b\[[0-9;?]*[A-Za-z]/g, '')
    .split(/\r\n|\n|\r/)
    .map((l) => l.trimEnd())
    .filter((l) => {
      if (!l.trim()) return false;
      if (/^(transforming|rendering chunks|computing gzip|\s*[◐◓◑◒⠋⠙⠹⠸⠼⠴⠦⠧⠇⠏])/.test(l)) return false;
      if (/Building (dashboard|server and worker) with (vite|tsc)/.test(l) && !/Built /.test(l)) return false;
      return true;
    });

  return cleaned.slice(-15).join('\n');
}

let allOk = true;
for (const step of selected) {
  const start = Date.now();
  const res = spawnSync(step.cmd, {
    cwd: rootDir,
    shell: true,
    encoding: 'utf8',
    env: { ...process.env, CI: 'true', NO_COLOR: '1', FORCE_COLOR: '0' },
    maxBuffer: 32 * 1024 * 1024,
  });
  const sec = ((Date.now() - start) / 1000).toFixed(1);

  if (res.status === 0) {
    const infoLine = summarizeOutput(`${res.stdout || ''}\n${res.stderr || ''}`)
      .split('\n')
      .filter((l) => /pass|Built |✓|No pending|Successfully/i.test(l))
      .slice(-3)
      .join(' | ');
    console.log(`PASS [${step.name}] (${sec}s)${infoLine ? ` -> ${infoLine}` : ''}`);
  } else {
    allOk = false;
    console.error(`FAIL [${step.name}] (${sec}s, exit ${res.status})`);
    console.error(summarizeOutput(`${res.stdout || ''}\n${res.stderr || ''}`));
    break;
  }
}

process.exit(allOk ? 0 : 1);
