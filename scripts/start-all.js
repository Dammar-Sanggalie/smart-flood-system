// ─────────────────────────────────────────────────────────────────────────────
// scripts/start-all.js — Run both Backend (8080) and Next.js Frontend (3000)
// Zero-dependency Node.js runner for simultaneous local development
// ─────────────────────────────────────────────────────────────────────────────
const { spawn } = require('child_process');
const path = require('path');

const rootDir = path.resolve(__dirname, '..');
const frontendDir = path.join(rootDir, 'frontend');

console.log('\x1b[36m%s\x1b[0m', '=====================================================');
console.log('\x1b[36m%s\x1b[0m', ' [SmartFlood] Menjalankan Server Lengkap (Fullstack)');
console.log('\x1b[36m%s\x1b[0m', ' • Backend API:  http://localhost:8080');
console.log('\x1b[36m%s\x1b[0m', ' • Web Frontend: http://localhost:3000');
console.log('\x1b[36m%s\x1b[0m', '=====================================================');

// 1. Jalankan Mock Backend di Port 8080
const backend = spawn('node', [path.join(__dirname, 'mock-backend.js')], {
  cwd: rootDir,
  stdio: 'inherit',
});

// 2. Jalankan Next.js Frontend di Port 3000
const isWindows = process.platform === 'win32';
const npmCmd = isWindows ? 'npm.cmd' : 'npm';
const frontend = spawn(npmCmd, ['run', 'dev'], {
  cwd: frontendDir,
  shell: true,
  stdio: 'inherit',
});

function handleExit() {
  console.log('\n\x1b[33m[SmartFlood] Menghentikan seluruh proses server...\x1b[0m');
  try { backend.kill(); } catch (e) {}
  try { frontend.kill(); } catch (e) {}
  process.exit();
}

process.on('SIGINT', handleExit);
process.on('SIGTERM', handleExit);
backend.on('exit', (code) => {
  if (code !== 0 && code !== null) {
    console.error(`[SmartFlood] Backend berhenti dengan kode: ${code}`);
  }
});
frontend.on('exit', (code) => {
  if (code !== 0 && code !== null) {
    console.error(`[SmartFlood] Frontend berhenti dengan kode: ${code}`);
  }
});
