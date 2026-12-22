// Stage the finished single-file edition for the official v3 packer. Keep
// editable JS, build scripts and test files out of the runtime archive.
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, existsSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { pack } from './pack.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const folder = mkdtempSync(join(tmpdir(), 'snowballz-'));
const check = process.argv.includes('--check');
try {
  mkdirSync(join(folder, 'src'));
  mkdirSync(join(folder, 'preview'));
  copyFileSync(join(root, 'tilt.json'), join(folder, 'tilt.json'));
  copyFileSync(join(root, 'attract.mp4'), join(folder, 'attract.mp4'));
  copyFileSync(join(root, 'index.html'), join(folder, 'src/index.html'));
  copyFileSync(join(root, 'cover.webp'), join(folder, 'preview/cover.webp'));
  const extras = join(root, 'preview');
  if (existsSync(extras)) {
    for (const name of readdirSync(extras)) {
      if (['marquee.webp','panel.webp'].includes(name)) {
        copyFileSync(join(extras, name), join(folder, 'preview', name));
      }
    }
  }
  const m = pack(folder);
  const names = ['game.zip', 'preview.zip', 'tilt.json'];
  if (check) {
    const saved = pack(root, {checkOnly: true});
    for (const kind of ['game','preview']) {
      if (saved[kind].sha256 !== m[kind].sha256) throw Error('Stale ' + kind + '.zip. Run node tools/cartridge.mjs again.');
    }
  } else {
    for (const name of names) copyFileSync(join(folder, name), join(root, name));
    pack(root, {checkOnly: true});
  }
  console.log((check ? 'Verified ' : 'Packed ') + m.name + ' v' + m.version +
    ' • game ' + m.game.bytes + ' bytes • preview ' + m.preview.bytes + ' bytes');
} finally {
  rmSync(folder, {recursive: true, force: true});
}
