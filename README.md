---
description: "svx-kit の README。使い方と、入れるものの線引き"
---

# svx-kit

Markdown に数式と Svelte の部品を置いた文章（svx）を、Vite で画面にするための道具一式。

## 使い方

`package.json` に、使う commit を書く。Svelte と Vite は使う側が持つ。

```json
{
  "dependencies": {
    "svelte": "^5.57.0",
    "svx-kit": "github:MunechikaHaruki/svx-kit#<commit>",
    "vite": "^8.3.0"
  }
}
```

`vite.config.ts`：

```ts
import { svx } from 'svx-kit/vite';
import { defineConfig } from 'vite';

export default defineConfig({ plugins: [svx()] });
```

画面の CSS。Tailwind のクラスを拾う場所は、使う側が `@source` で足す。

```css
@import 'svx-kit/look.css';
@source './**/*.{svelte,svx,ts}';
```

数式を使う画面は、`katex/dist/katex.min.css` も読む。

## 入っているもの

```ts
import { svx } from 'svx-kit/vite'; // svx、数式（$…$ と $$…$$）、YAML、Tailwind の組み立て
import { PALETTE, SERIES } from 'svx-kit/palette'; // 図と画面の色
import Card from 'svx-kit/Card.svelte'; // 図のカード
```

`look.css` が持つのは、文章の列 `.prose-column`、操作欄 `.control`、補足 `.note` と、色の名前（Tailwind では `text-green`、素の CSS では `var(--svx-green)` など）。

## スライド

frontmatter に `slides: true` を書いた svx は、本文を `---` で区切ったスライドになる。スライドごとの `<aside>` が原稿、その中の `### 見出し` が原稿の区切り（読み上げず、発表者の画面の題になる）。

```svelte
<script>
  import Deck from 'svx-kit/Deck.svelte';
  import { filesAt } from 'svx-kit/slides/files';
  import Body, { metadata } from './slide.svx';
</script>

<Deck name="slide" voice={metadata.voice} files={filesAt('/api/script')}><Body /></Deck>
```

- `voice` があれば、手元の VOICEVOX が原稿を読み、字幕を出してめくる。
- `files` があれば、画面で直した原稿を svx に書き戻す。サーバーの側は `svx-kit/slides/script` の `scriptsIn` で作る。
- `hear`（声を文字にする関数）があれば、原稿の区切りごとのマイクで、話した文に差し替えられる。
- `below`（スライドの番号を受け取る snippet）があれば、スライドごとのすぐ下に出す。全画面では出さない。
- `relay` があれば、発表中の位置と原稿を別の端末の発表者の画面へ送り、そこからめくれる。中継と発表者の画面は使う側が持つ（形は `svx-kit/slides/talk`）。
- `svx-kit/slides/export` が PDF と画像、`svx-kit/slides/video` が字幕と読み上げの付いた動画を書き出す（手元の Google Chrome と ffmpeg を使う）。

書き方の例は、各ファイルの先頭のコメントにある。

## 入れるものの線引き

入れるのは、svx を画面にするための三つだけ：組み立て（`vite`、`look.css`）、図の枠（色、カード）、スライド。

- 三つのどれでもないものは、二か所で使っていても入れない。使う側がそれぞれ持つ。
- 図の枠でも、一か所でしか使わないものは使う側に置く。グラフの描き方と、部品の中の数式は入れない（使う側が Observable Plot や KaTeX を直接使う）。
- 一つの使う側のためだけの引数や分岐を足さない。要るなら使う側に書く。
- `look.css` の `.control`・`.note`・`.prose-column` は名前だけで効き、改名しても検査に掛からない。改名するときは使う側を全部探す。

使う側の名前やパスは書かない。TypeScript と Svelte のまま配るので、組み立ては使う側の Vite がする。
