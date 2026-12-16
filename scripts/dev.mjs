import { spawn } from 'node:child_process';
import process from 'node:process';

const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
const children = [];
let shuttingDown = false;

function run(args, name) {
  const child = spawn(npm, args, {
    stdio: 'inherit',
    shell: process.platform === 'win32',
    env: { ...process.env, FORCE_COLOR: '1' },
  });

  children.push(child);

  child.on('exit', (code) => {
    if (shuttingDown) return;
    // Si l'un des deux serveurs s'arrête, on arrête l'autre.
    shutdown(code ?? 0);
  });

  child.on('error', (error) => {
    console.error(`[${name}] Impossible de démarrer : ${error.message}`);
    shutdown(1);
  });

  return child;
}

function shutdown(code) {
  if (shuttingDown) return;
  shuttingDown = true;
  for (const child of children) {
    if (!child.killed) {
      try {
        if (process.platform === 'win32' && child.pid) {
          spawn('taskkill', ['/pid', String(child.pid), '/t', '/f'], { stdio: 'ignore' });
        } else {
          child.kill('SIGTERM');
        }
      } catch {
        // Le processus est déjà terminé.
      }
    }
  }
  setTimeout(() => process.exit(code), 300);
}

process.on('SIGINT', () => shutdown(0));
process.on('SIGTERM', () => shutdown(0));

console.log('Démarrage de Nash Présence (API :5000 + interface :5173)...');
run(['--prefix', 'server', 'run', 'dev'], 'API');
run(['--prefix', 'client', 'run', 'dev'], 'WEB');
