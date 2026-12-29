/// <reference types="node" />
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const APP = join(__dirname, '../../app');

/** `_layout.tsx` içinde yazılı olmayan ekran karşılamadan önce de açılabilir ve ilk ekran olur. */
it('bütün ekranlar karşılama koşulunun içindedir', () => {
  const layout = readFileSync(join(APP, '_layout.tsx'), 'utf8');
  const listed = [...layout.matchAll(/<Stack\.Screen name="([^"]+)"/g)].map((m) => m[1]);
  const files = readdirSync(APP, { recursive: true })
    .map(String)
    .filter((f) => f.endsWith('.tsx') && !f.includes('_layout') && !f.startsWith('+') && !f.startsWith('(tabs)'))
    .map((f) => f.replace(/\.tsx$/, ''));
  expect([...files, '(tabs)'].sort()).toEqual([...listed].sort());
});
