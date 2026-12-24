// スライドを、1 枚ずつ画像に撮って 1 枚 1 ページの PDF に綴じる。印刷の CSS を通さないので、画面の見え方（3D も）がそのまま写る。
// 撮った画像をそのまま並べて、エージェントが画面を確かめる口にもする。手元の Google Chrome を裏で開くので、スライドを出す画面が動いている間だけ書き出せる。
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { PDFDocument } from 'pdf-lib';
import { chromium } from 'playwright-core';

/** 撮る窓の大きさ [px] と画素の倍率。スライドは窓の幅に合わせて組まれる。 */
const VIEWPORT = { width: 1600, height: 1000 };
const SCALE = 2;
/** PDF の 1 ページ [pt]（印刷と同じ 254 mm × 142.875 mm、16:9）。 */
const PAGE = { width: 720, height: 405 };
/** 図を読み終わるまで待つ上限 [ms]。 */
const LOAD_TIMEOUT = 180_000;

/** スライドを 1 枚ずつ PNG に撮る。 */
export async function capture(url: string): Promise<Buffer[]> {
  const browser = await chromium.launch({ channel: 'chrome' });
  try {
    const page = await browser.newPage({ viewport: VIEWPORT, deviceScaleFactor: SCALE });
    await page.goto(url);
    await page.waitForSelector('.deck-stage > section.slide');
    await page.waitForFunction(() => !document.body.innerText.includes('（図を読んでいる）'), null, {
      timeout: LOAD_TIMEOUT,
    });
    // 上に留まる操作の列が、スライドに重なって写らないようにする
    await page.addStyleTag({ content: '.deck-controls { display: none !important; }' });
    const slides = await page.$$('.deck-stage > section.slide');
    const shots: Buffer[] = [];
    for (const slide of slides) {
      await slide.scrollIntoViewIfNeeded();
      // 3D の描画が追いつくのを待つ
      await page.waitForTimeout(400);
      shots.push(await slide.screenshot());
    }
    return shots;
  } finally {
    await browser.close();
  }
}

/** PNG を 1 枚 1 ページの PDF に綴じる。 */
async function bind(shots: Buffer[]): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  for (const shot of shots) {
    const image = await pdf.embedPng(shot);
    const page = pdf.addPage([PAGE.width, PAGE.height]);
    page.drawImage(image, { x: 0, y: 0, width: PAGE.width, height: PAGE.height });
  }
  return await pdf.save();
}

/** スライドを開いた URL から PDF を pdf に書き出し、枚数と置き場の文を返す。 */
export async function exportSlides(url: string, pdf: string): Promise<string> {
  const shots = await capture(url);
  mkdirSync(dirname(pdf), { recursive: true });
  writeFileSync(pdf, await bind(shots));
  return `${shots.length} 枚を ${pdf} に書いた`;
}

/** スライドを 1 枚ずつ dir/<番号>.png に撮り直し（dir は空にする）、置いたパスを 1 行ずつ返す。 */
export async function writeShots(url: string, dir: string): Promise<string> {
  const shots = await capture(url);
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  return shots
    .map((shot, i) => {
      const file = join(dir, `${i + 1}.png`);
      writeFileSync(file, shot);
      return file;
    })
    .join('\n');
}
