import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const main = readFileSync(new URL('../src/main.ts', import.meta.url), 'utf8');
test('確認状況と未確認表示がある', () => {
  assert.match(main, /事業者自己申告/);
  assert.match(main, /未確認/);
});
test('公的情報源リンクがある', () => {
  assert.match(main, /mlit\.go\.jp/);
  assert.match(main, /jma\.go\.jp/);
});
test('公開サイトにGit情報がない', () => {
  assert.doesNotMatch(main, /github/i);
});
