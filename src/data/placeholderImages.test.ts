import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it } from 'vitest';
import placeholders from './placeholder-images.json';

it('points every tracked placeholder image at a file that exists', () => {
  const missing = (placeholders as Array<{ file: string }>).filter(({ file }) => !existsSync(join(process.cwd(), file)));
  expect(missing).toEqual([]);
});
