// Release gate: the live site must not ship temporary images.
import { readFileSync } from 'node:fs';

const tracker = 'src/data/placeholder-images.json';
const left = JSON.parse(readFileSync(new URL(`../${tracker}`, import.meta.url), 'utf8'));
if (left.length) {
  console.error(`::error::Cannot publish: ${left.length} placeholder image(s) left. Add the real art under the same file name, then remove its entry from ${tracker}.`);
  for (const { file, name } of left) console.error(`- ${file} (${name})`);
  process.exit(1);
}
