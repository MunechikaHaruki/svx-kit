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

| 名前 | 中身 |
| --- | --- |
| `svx-kit/vite` | svx、数式（`$…$`、`$$…$$`）、YAML、Tailwind の組み立て |
| `svx-kit/look.css` | 文章の列 `.prose-column`、操作欄 `.control`、補足 `.note` |
| `svx-kit/palette` | 図と画面の色 |
| `svx-kit/Card.svelte` | 図のカード |
| `svx-kit/plot` | Observable Plot の図を描く土台 |
| `svx-kit/mermaid` | Mermaid の図 |

書き方の例は、各ファイルの先頭のコメントにある。

## 入れるものの線引き

二つ以上の所で既に使っているものだけを入れる。使う側の名前やパスは書かない。TypeScript と Svelte のまま配るので、組み立ては使う側の Vite がする。
