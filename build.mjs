import { build } from 'esbuild';
import fs from 'node:fs';
const js = await build({
  entryPoints: ['src/main.js'],
  bundle: true,
  target: 'safari14',
  minify: true,
  write: false,
});
let html = fs
  .readFileSync('src/template.html', 'utf8')
  .replace(/@@(.*?)@@/g, (_, p) => fs.readFileSync(p).toString('base64'));
const licenses = ['three', '@fontsource/lilita-one']
  .map((name) => fs.readFileSync('node_modules/' + name + '/LICENSE', 'utf8'))
  .join('\n');
html = html.replace('</html>', '<!--\n' + licenses + '\n-->\n</html>');
fs.writeFileSync(
  'index.html',
  html.replace('/*game*/', () =>
    js.outputFiles[0].text.replace(/<\/script/gi, '<\\/script'),
  ),
);
fs.writeFileSync('Mac.html',fs.readFileSync('index.html','utf8').replace('<html lang="en">','<html lang="en" data-lite>'));
