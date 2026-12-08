// Gera dist/index.html: um único arquivo com JS e CSS embutidos.
// Funciona com duplo clique (file://), sem servidor e sem internet.
import { build } from 'esbuild';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'dist');

const res = await build({
  entryPoints: [path.join(root, 'src/main.js')],
  bundle: true, format: 'iife', minify: true, write: false, target: 'es2020', legalComments: 'none',
});
const js = res.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const css = await readFile(path.join(root, 'src/ui/style.css'), 'utf8');
let html = await readFile(path.join(root, 'index.html'), 'utf8');
html = html
  .replace('<title>Cinzas do Trono</title>', '<title>Cinzas do Trono</title>\n<meta name="claude:search" content="Cinzas do Trono — action RPG 2D em pixel art, fantasia sombria, jogável no navegador">')
  .replace('<link rel="stylesheet" href="src/ui/style.css">', () => `<style>\n${css}\n</style>`)
  .replace('<script type="module" src="src/main.js"></script>', () => `<script>\n${js}\n</script>`);
await mkdir(out, { recursive: true });
await writeFile(path.join(out, 'index.html'), html);
console.log(`dist/index.html — ${(html.length / 1024).toFixed(0)} KB`);
