// 声で言い直した文字の直し方の検査。
import { expect, test } from 'bun:test';
import { termsOf, tidied } from './dictation.ts';

test('言いよどみだけを落とし、似た字の語は残す', () => {
  expect(tidied('えーと、まず、えー、ゲートです。あのー、その式は、ああ、ええと正しい。', '')).toBe(
    'まず、ゲートです。その式は、ええと正しい。',
  );
  expect(tidied('あの図と、その式です。うんと速い。', '')).toBe('あの図と、その式です。うんと速い。');
});

test('読みで書かれた語は、原稿にある綴りへ戻す', () => {
  const readings = { KAM: 'カム', ψ: 'プサイ', GPU: 'ジーピーユー' };
  expect(tidied('カムはプサイを使う。カムラとジーピーユー。', 'KAMはプサイを使います。', readings)).toBe(
    'KAMはプサイを使う。カムラとジーピーユー。',
  );
});

test('用語は重ねずに拾う', () => {
  expect(termsOf('KAMのゲート変数。KAMとゲートとCA3。')).toEqual(['KAM', 'ゲート', 'CA3']);
});
