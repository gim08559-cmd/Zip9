import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, access } from 'node:fs/promises';

const root = new URL('../', import.meta.url);
const read = path => readFile(new URL(path, root), 'utf8');

test('한국어 앱 셸과 로컬 자산 참조가 존재한다', async () => {
  const html = await read('index.html');
  assert.match(html, /<html lang="ko">/);
  assert.match(html, /href="\.\/styles\.css"/);
  assert.match(html, /src="\.\/app\.js"/);
  assert.match(html, /id="app-main"/);
  await access(new URL('styles.css', root));
  await access(new URL('app.js', root));
  await access(new URL('logic.js', root));
  await access(new URL('assets/zip9-mark.svg', root));
});

test('필수 메뉴 라우트와 IndexedDB 저장소가 구현되어 있다', async () => {
  const app = await read('app.js');
  for (const route of ['home','records','detail','compare','contract','documents','fee','guide']) {
    assert.match(app, new RegExp(`${route}:render`));
  }
  assert.match(app, /indexedDB\.open\(DB_NAME,DB_VERSION\)/);
  assert.match(app, /createObjectStore\(STORE_HOUSES/);
  assert.match(app, /createObjectStore\(STORE_ATTACHMENTS/);
  assert.match(app, /blob:file/);
});

test('요청한 저장·백업·인쇄·계약 기능의 이벤트 경로가 포함되어 있다', async () => {
  const app = await read('app.js');
  for (const marker of [
    'new-defect-form','defect-edit-form','data-room-check','data-precheck','data-clause',
    'data-upload-room','data-upload-defect','data-upload-document','exportBackup()',
    'importBackupFile(file)','printHouse()','printContract()','printCompare()',
    'downloadAttachment(id)','previewAttachment(id)'
  ]) assert.ok(app.includes(marker), `missing ${marker}`);
});

test('외부 서버 API 또는 외부 스크립트 의존성이 없다', async () => {
  const html = await read('index.html');
  const app = await read('app.js');
  assert.doesNotMatch(html, /<script[^>]+src="https?:/i);
  assert.doesNotMatch(html, /<link[^>]+href="https?:/i);
  assert.doesNotMatch(app, /\bfetch\s*\(|XMLHttpRequest|WebSocket\s*\(/);
});
