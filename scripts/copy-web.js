const fs = require('fs');
const path = require('path');
const out = path.join(__dirname, '..', 'www');
const root = path.join(__dirname, '..');
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
// Keep every runtime module beside index.html in the Android WebView.
// Omitting these two files makes the Account page appear completely blank.
for (const file of [
  'index.html',
  'manifest.webmanifest',
  'sw.js',
  'icon.svg',
  'supabase-config.js',
  'supabase-integration.js'
]) {
  const source = path.join(root, file);
  if (fs.existsSync(source)) fs.copyFileSync(source, path.join(out, file));
  else if (file.startsWith('supabase-')) throw new Error('Required app file missing: ' + file);
}
