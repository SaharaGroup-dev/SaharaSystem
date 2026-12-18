import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const web = new URL('../apps/web/dist/', import.meta.url);
const api = new URL('../apps/api/dist/', import.meta.url);
const demo = readFileSync(new URL('../docs/referensi/Prototipe-V1.html', import.meta.url));

for (const directory of [web, api]) {
  const files = readdirSync(directory, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile());
  assert(files.length > 0);
  for (const file of files) {
    assert(!/prototipe-v1/i.test(file.name), file.name);
    const content = readFileSync(join(file.parentPath, file.name));
    assert(!content.equals(demo), file.name);
    assert(!content.includes('<title>Prototipe V1</title>'), file.name);
  }
}

console.log('Artefak web dan API bebas dari dokumen Prototipe V1.');
