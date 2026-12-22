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
  assert.equal(stats.indicators.length, 18);
  assert.equal(stats.total, 11363);
  assert.match(stats.license, /PDL1\.0/);
  const fac = JSON.parse(readFileSync(new URL('../public/data/facilities.json', import.meta.url), 'utf8'));
  assert.equal(fac.total, 15606);
  assert.match(fac.license, /ODbL/);
  assert.match(main, /出典：\$\{i\.source/);
});
test('実データ比較・前年差・有効期限表示がある', () => {
  assert.match(main, /施設比較（最大4件）/);
  assert.match(main, /前年との差/);
  assert.match(main, /期限切れのため要確認/);
  assert.match(main, /公式統計11,363件・施設15,606件/);
});
test('フェリーターミナルとブックマーク・CSVがある', () => {
  assert.match(main, /ブックマークのみ表示/);
  assert.match(main, /絞り込み結果をCSVで保存/);
  assert.match(main, /表示分の合計/);
  const fac = JSON.parse(readFileSync(new URL('../public/data/facilities.json', import.meta.url), 'utf8'));
  assert.match(fac.note, /フェリーターミナル815件/);
});
test('見積もり依頼文・推移グラフ・近い順表示がある', () => {
  assert.match(main, /見積もり依頼文の作成/);
  assert.match(main, /金額を算出・保証しません/);
  assert.match(main, /推移：/);
  assert.match(main, /値は補完していません/);
  assert.match(main, /近い順に表示/);
  assert.match(main, /直線距離（概算）/);
  assert.match(main, /道路距離・所要時間ではありません/);
});
test('募集フィルタ・代替輸送メモ・現在地近い順がある', () => {
  assert.match(main, /有効期限内のみ表示/);
  assert.match(main, /有効期限まであと/);
  assert.match(main, /代替輸送チェックメモの作成/);
  assert.match(main, /通行可否・安全な経路・施設稼働はこのページでは判断・保証しません/);
  assert.match(main, /現在地から近い順に表示/);
  assert.match(main, /位置情報は保存・送信していません/);
  assert.match(main, /公式サイトありのみ表示/);
});
