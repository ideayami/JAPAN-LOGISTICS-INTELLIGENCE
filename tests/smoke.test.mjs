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
test('実データ件数と出典表示がある', () => {
  const stats = JSON.parse(readFileSync(new URL('../public/data/statistics.json', import.meta.url), 'utf8'));
  assert.equal(stats.indicators.length, 14);
  assert.equal(stats.total, 8355);
  assert.match(stats.license, /PDL1\.0/);
  const fac = JSON.parse(readFileSync(new URL('../public/data/facilities.json', import.meta.url), 'utf8'));
  assert.equal(fac.total, 14791);
  assert.match(fac.license, /ODbL/);
  assert.match(main, /出典：\$\{i\.source/);
});
test('実データ比較・前年差・有効期限表示がある', () => {
  assert.match(main, /施設比較（最大4件）/);
  assert.match(main, /前年との差/);
  assert.match(main, /期限切れのため要確認/);
  assert.match(main, /公式統計8,355件・施設14,791件/);
});
