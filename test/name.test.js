import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { NAME } from '../src/name.js';

const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');

test('Der Name des Spiels ist überall gleich', () => {
  const html = read('index.html'), app = JSON.parse(read('manifest.webmanifest'));
  assert.ok(html.includes(`<title>${NAME}</title>`));
  assert.ok(html.includes(`<h1>${NAME}</h1>`));
  assert.deepEqual([app.name, app.short_name], [NAME, NAME]);
  assert.ok(read('README.md').startsWith(`# ${NAME}\n`));
});

test('Alle Dateien sind offline dabei, alle Pfade relativ', () => {
  const sw = read('sw.js');
  for (const f of readdirSync(new URL('../src', import.meta.url))) if (f !== 'name.js') assert.ok(sw.includes(`'${f.replace('.js', '')}'`), f);
  assert.doesNotMatch(read('index.html'), /(src|href)="\//);
});
