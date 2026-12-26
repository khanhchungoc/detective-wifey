import fs from 'node:fs';
import path from 'node:path';
import { expect, it } from 'vitest';

const src = path.resolve(__dirname, '..');
const COLOUR_OPACITY = /\b(?:bg|text|border|from|to|via|ring|outline|divide|shadow)-(?:\[#[0-9A-Fa-f]+\]|[a-z][a-z-]*(?:-\d+)?)\/(\d+)(?![\d.%])/g;

// Tailwind drops other steps without a warning, so the element loses its colour. Use /[0.92] for a value in between.
it('uses only colour opacity steps that Tailwind generates', () => {
  const ignored = fs.readdirSync(src, { recursive: true, encoding: 'utf8' })
    .filter(file => /\.(tsx|ts|css)$/.test(file) && !/\.test\.tsx?$/.test(file))
    .flatMap(file => [...fs.readFileSync(path.join(src, file), 'utf8').matchAll(COLOUR_OPACITY)]
      .filter(match => Number(match[1]) % 5 !== 0)
      .map(match => `${file}: ${match[0]}`));
  expect(ignored).toEqual([]);
});
