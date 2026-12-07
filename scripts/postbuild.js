const fs = require('fs');
const path = require('path');

const appDir = path.join(__dirname, '..', 'release', 'win-unpacked', 'resources', 'app');

function copyDir(from, to) {
  fs.mkdirSync(to, { recursive: true });
  for (const item of fs.readdirSync(from)) {
    const s = path.join(from, item);
    const d = path.join(to, item);
    if (fs.statSync(s).isDirectory()) copyDir(s, d);
    else fs.copyFileSync(s, d);
  }
}

// Copy .prisma/client (electron-builder skips dot-directories)
const src = path.join(__dirname, '..', 'node_modules', '.prisma');
const dest = path.join(appDir, 'node_modules', '.prisma');

if (fs.existsSync(src)) {
  console.log('Copying .prisma/client into build...');
  copyDir(src, dest);

  // Verify the query engine exists
  const clientDir = path.join(dest, 'client');
  const files = fs.readdirSync(clientDir);
  const engine = files.find(f => f.includes('query_engine') || f.endsWith('.node'));
  console.log('  Files:', files.length, '| Engine:', engine || 'NOT FOUND');
  console.log('Build ready! Run: release\\win-unpacked\\JIIMS.exe');
} else {
  console.error('ERROR: node_modules/.prisma not found!');
  process.exit(1);
}
