const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

const root = path.join(__dirname, '..');
const svgPath = path.join(root, 'assets', 'app-icon.svg');
const svg = fs.readFileSync(svgPath);
const androidRes = path.join(root, 'android', 'app', 'src', 'main', 'res');

async function writePng(file, size, contain = false) {
  await fs.promises.mkdir(path.dirname(file), { recursive: true });
  let image = sharp(svg).resize(size, size, { fit: contain ? 'contain' : 'cover' });
  await image.png().toFile(file);
}
async function main() {
  for (const size of [192, 512]) await writePng(path.join(root, 'www', `icon-${size}.png`), size);
  const densities = { mdpi:48, hdpi:72, xhdpi:96, xxhdpi:144, xxxhdpi:192 };
  for (const [density, size] of Object.entries(densities)) {
    await writePng(path.join(androidRes, `mipmap-${density}`, 'ic_launcher.png'), size);
    await writePng(path.join(androidRes, `mipmap-${density}`, 'ic_launcher_round.png'), size);
  }
  await fs.promises.mkdir(path.join(androidRes, 'mipmap-xxxhdpi'), { recursive: true });
  await writePng(path.join(androidRes, 'mipmap-xxxhdpi', 'ic_launcher_foreground.png'), 432, true);
  const adaptiveDir = path.join(androidRes, 'mipmap-anydpi-v26');
  await fs.promises.mkdir(adaptiveDir, { recursive: true });
  const adaptive = `<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
  <background android:drawable="@color/ic_launcher_background"/>
  <foreground android:drawable="@mipmap/ic_launcher_foreground"/>
</adaptive-icon>`;
  await fs.promises.writeFile(path.join(adaptiveDir, 'ic_launcher.xml'), adaptive);
  await fs.promises.writeFile(path.join(adaptiveDir, 'ic_launcher_round.xml'), adaptive);
  const values = path.join(androidRes, 'values');
  await fs.promises.mkdir(values, { recursive: true });
  const colors = `<?xml version="1.0" encoding="utf-8"?>
<resources><color name="ic_launcher_background">#0B4D39</color></resources>`;
  await fs.promises.writeFile(path.join(values, 'ic_launcher_background.xml'), colors);
  console.log('Generated Digital Khairpur Android and PWA icons.');
}
main().catch(err => { console.error(err); process.exit(1); });
