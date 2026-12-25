import assert from 'node:assert/strict';
import {mkdir, readdir, readFile, rename, rm, writeFile} from 'node:fs/promises';
import {dirname, extname, join, relative, sep} from 'node:path';
import {build} from 'vite';

const target = 'assets/local/spiel/Backwater.html';
const {output} = await build({
  mode: 'portable', envDir: false,
  // KTX2Loader resolves the decoder next to Three. Keep both URLs inside
  // the module on file://; the web build emits the same pair as hashed assets.
  build: {write: false, copyPublicDir: false, modulePreload: false,
    rolldownOptions: {output: {codeSplitting: false}},
    assetsInlineLimit: path => /\/basis_transcoder\.(?:js|wasm)$/.test(path) ? true : undefined}
});
const entry = output.find(file => file.fileName === 'index.html');
const style = output.find(file => file.fileName.endsWith('.css'));
const script = output.find(file => file.type === 'chunk' && file.isEntry);
assert(entry && style && script && output.length === 3, 'Expected one HTML, CSS and JS bundle');
assert(!script.imports.length && !script.dynamicImports.length, 'The game must bundle without imports');
assert(!/<\/script/i.test(script.code), 'Cannot embed an unescaped script end tag');

const mime = {
  '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.webp': 'image/webp', '.png': 'image/png',
  '.mp3': 'audio/mpeg', '.json': 'application/json', '.bin': 'application/octet-stream'
};
const files = (await readdir('public', {recursive: true, withFileTypes: true}))
  .filter(file => file.isFile() && !file.name.startsWith('.') && file.name !== 'share.jpg' && file.name !== 'portrait.jpg' && file.name !== 'wide.jpg')
  .map(file => relative('public', join(file.parentPath, file.name)).split(sep).join('/')).sort();
const inline = new Map();
const media = [];
const licenses = new Map([['three/LICENSE', new URL('../LICENSE', import.meta.resolve('three'))]]);
for (const name of files) {
  assert(/^[\w./-]+$/.test(name), `Unsupported public path: ${name}`);
  const ext = extname(name);
  if (ext === '.txt') licenses.set(name, `public/${name}`);
  else if (ext === '.svg' || ext === '.woff2') {
    const data = await readFile(`public/${name}`, 'base64');
    inline.set('/' + name, `data:${mime[ext]};base64,${data}`);
  } else {
    assert(mime[ext], `Unsupported public asset: ${name}`);
    media.push(name);
  }
}

// The loading icon and fonts need to render before the game module starts.
function dataURL(path) {
  assert(inline.has(path), `Unresolved static asset: ${path}`);
  return inline.get(path);
}
const css = style.source.replace(/url\((["']?)([^"')]+)\1\)/g, (_, quote, path) => `url(${dataURL(path)})`);
// Link cards describe the page, not the file. Pages may reissue them for a
// version whose offline copy is already out.
const html = entry.source
  .replace(/^\s*<meta (?:property="og:|name="twitter:)[^>]*>\n/gm, '')
  .replace(/<link rel="preload" [^>]*as="font"[^>]*>/g, '')
  .replaceAll('./reed.svg', dataURL('/reed.svg'))
  .replace(/<link rel="stylesheet" [^>]*>/, () => `<style>${css}</style>`)
  .replace(/<script [^>]*src="[^"]+"><\/script>/, '');
assert(html.includes('<style>') && !/\b(?:href|src)="(?!data:)/.test(html), 'External resource left in HTML');
const end = html.indexOf('</body>');
assert(end !== -1, 'Missing body end tag');

// Stream one asset at a time instead of building another copy of the game in JS.
async function* page() {
  yield html.slice(0, end);
  for (const [name, path] of licenses) {
    const text = await readFile(path, 'utf8');
    assert(!/<\/script/i.test(text), `Cannot embed license: ${name}`);
    yield `<script type="text/plain" data-license="${name}">${text}</script>\n`;
  }
  for (const name of media) {
    yield `<script type="application/x-base64" data-asset="/${name}" data-mime="${mime[extname(name)]}">`;
    yield await readFile(`public/${name}`, 'base64');
    yield '</script>\n';
  }
  yield '<script type="module">\n';
  yield script.code;
  yield '\n</script>\n';
  yield html.slice(end);
}

await mkdir(dirname(target), {recursive: true});
const temp = `${target}.${process.pid}.tmp`;
try {
  await writeFile(temp, page());
  await rename(temp, target);
} finally {
  await rm(temp, {force: true});
}
console.log(`Portable game: ${target}`);
