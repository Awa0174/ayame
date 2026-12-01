import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

// Inline the compiled bundle, not the TypeScript source. No fetches, imports,
// CDN dependencies or file:// cross-origin requests remain in the deliverable.
const root = resolve(import.meta.dirname, '..');
let html = await readFile(resolve(root, 'dist/index.html'), 'utf8');
// Remove the source entry's file:// redirect from the standalone output.
html = html.replace(/\s*<script>\s*\/\/ The TypeScript entry[\s\S]*?<\/script>/, '');
const scripts = [...html.matchAll(/<script\b[^>]*src="([^"]+)"[^>]*><\/script>/g)];
for (const [tag, source] of scripts) {
  const code = await readFile(resolve(root, 'dist', source.replace(/^\//, '')), 'utf8');
  html = html.replace(tag, () => `<script type="module">${code.replace(/<\/script/gi, '<\\/script')}</script>`);
}
const styles = [...html.matchAll(/<link\b[^>]*rel="stylesheet"[^>]*href="([^"]+)"[^>]*>/g)];
for (const [tag, source] of styles) {
  const css = await readFile(resolve(root, 'dist', source.replace(/^\//, '')), 'utf8');
  html = html.replace(tag, () => `<style>${css}</style>`);
}
const track = await readFile(resolve(root, 'dist/my-love.mp3'));
html = html.replace('data-src="./my-love.mp3"', `data-src="data:audio/mpeg;base64,${track.toString('base64')}"`);
await writeFile(resolve(root, 'Ayame.html'), html);
await writeFile(resolve(root, 'dist/index.html'), html);
console.log('Ayame.html erstellt – direkt per Doppelklick öffnen.');
