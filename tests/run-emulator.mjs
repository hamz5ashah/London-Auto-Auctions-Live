import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { setTimeout as sleep } from 'node:timers/promises';
import { existsSync } from 'node:fs';
const jar = process.argv[2];
if (!jar || !existsSync(jar)) throw Error('Supply a local Firestore emulator JAR path.');
const host = '127.0.0.1:8902';
const project = 'demo-london-auctions';
const reachable = async () =>
  fetch('http://' + host, { signal: AbortSignal.timeout(800) }).then(
    () => true,
    () => false,
  );
if (await reachable()) throw Error('Port 8902 already in use. Stop any running emulator first.');
const emulator = spawn(
  'java',
  [
    '-jar',
    jar,
    '--host',
    '127.0.0.1',
    '--port',
    '8902',
    '--project_id',
    project,
    '--rules',
    'firestore.rules',
  ],
  { stdio: 'inherit' },
);
const stop = () => emulator.kill();
process.once('exit', stop);
try {
  let up = false;
  for (let i = 0; i < 100 && emulator.exitCode === null; i++) {
    if (await reachable()) {
      up = true;
      break;
    }
    await sleep(300);
  }
  if (!up) throw Error('Firestore emulator did not start.');
  const env = {
    ...process.env,
    FIRESTORE_EMULATOR_HOST: host,
    GCLOUD_PROJECT: project,
    FIRESTORE_DATABASE_ID: '(default)',
    NO_PROXY: 'localhost,127.0.0.1',
    no_proxy: 'localhost,127.0.0.1',
  };
  const test = spawn(process.execPath, ['--import', 'tsx', 'tests/emulator.cjs'], {
    stdio: 'inherit',
    env,
  });
  const [code] = await once(test, 'exit');
  process.exitCode = code ?? 1;
} finally {
  stop();
}
