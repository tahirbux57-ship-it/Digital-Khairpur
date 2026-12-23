const fs = require('fs');
const path = require('path');
const out = path.join(__dirname, '..', 'www');
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
for (const file of ['index.html', 'manifest.webmanifest', 'sw.js', 'icon.svg']) {
  if (fs.existsSync(path.join(__dirname, '..', file))) fs.copyFileSync(path.join(__dirname, '..', file), path.join(out, file));
}
