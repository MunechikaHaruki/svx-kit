// 文章（svx）と Svelte の部品と YAML を画面にする Vite の設定。使う側は plugins に svx() を展開して入れ、見た目は ./look.css を読む。
// svx は mdsvex の Markdown で、中に Svelte の部品を置ける。数式は $…$ と $$…$$ で書き、KaTeX で組む。
import { svelte } from '@sveltejs/vite-plugin-svelte';
import tailwindcss from '@tailwindcss/vite';
import katex from 'katex';
import { mdsvex } from 'mdsvex';
import { katex_math } from 'mdsvex/math';
import { readFileSync } from 'node:fs';
import type { Plugin, PluginOption, ViteDevServer } from 'vite';
import { parseAllDocuments } from 'yaml';
import { ownWrites } from './own-writes.ts';

/** YAML の import を Bun と同じ値にする（マージキー <<: も Bun と同じく展開する）。文書が一つならその値、frontmatter の付いたもののように二つ以上なら文書の配列。?raw は Vite の既定のまま文字列。 */
const yamlLikeBun = {
  name: 'yaml-like-bun',
  transform(code: string, id: string) {
    if (!/\.ya?ml$/.test(id)) return;
    const docs = parseAllDocuments(code, { merge: true }).map(doc => {
      if (doc.errors.length > 0) throw doc.errors[0];
      return doc.toJS() as unknown;
    });
    return { code: `export default ${JSON.stringify(docs.length === 1 ? docs[0] : docs)};`, map: null };
  },
};

/** svx の $…$ と $$…$$ を、mdsvex の数式（$`…`$ と math のフェンス）に直す。コードのフェンスと、もう $` で書いた式は触らない。 */
const dollarMath = {
  name: 'dollar-math',
  enforce: 'pre' as const,
  transform(code: string, id: string) {
    // 使う側が ?t=<更新の時刻> を付けて読むことがあるので、後ろは落として見る。中身を文字で読む ?raw・?url と、Svelte が切り出した部分（?svelte&type=…）は触らない
    const [path, query = ''] = id.split('?');
    if (!path!.endsWith('.svx') || /(^|&)(raw|url|svelte)\b/.test(query)) return;
    const parts = code.split(/(^```[^\n]*\n[\s\S]*?^```$)/m);
    return parts
      .map((part, i) =>
        i % 2 === 1
          ? part
          : part
              .replace(/\$\$([\s\S]+?)\$\$/g, (_, tex: string) => `\n\`\`\`math\n${tex.trim()}\n\`\`\`\n`)
              .replace(/(?<![$\\])\$(?!`)([^$\n]+?)\$(?!\$)/g, (_, tex: string) => `$\`${tex}\`$`),
      )
      .join('');
  },
};

/**
 * 画面の外でファイルが増えたり消えたりしても、Vite は import.meta.glob を組み直さない。
 * pages に当たるファイルを足したり消したりしたら、glob を持つモジュールを作り直させ、画面を読み直させる。
 */
const regroupGlobs = (pages: RegExp) => ({
  name: 'regroup-globs',
  configureServer(server: ViteDevServer) {
    const regroup = (file: string): void => {
      if (!pages.test(file)) return;
      let stale = false;
      for (const mod of server.moduleGraph.idToModuleMap.values()) {
        if (!mod.file || !/\.(svelte|ts)$/.test(mod.file)) continue;
        let code = '';
        try {
          code = readFileSync(mod.file, 'utf8');
        } catch {
          continue;
        }
        if (!code.includes('import.meta.glob')) continue;
        server.moduleGraph.invalidateModule(mod);
        stale = true;
      }
      if (stale) server.ws.send({ type: 'full-reload' });
    };
    server.watcher.on('add', regroup);
    server.watcher.on('unlink', regroup);
  },
});

/**
 * 画面が自分でファイルに書いたとき（スライドの原稿。./slides/script.ts）は、書いた画面がもう新しい中身なので描き直さない。打っている途中のカーソルが外れるため。
 * ファイルの中身が書いたものと違えば、ほかから書き換えられたものとして普通に描き直す。
 */
const keepOwnWrites: Plugin = {
  name: 'keep-own-writes',
  hotUpdate: {
    order: 'pre',
    async handler({ file, read }) {
      if (!ownWrites.has(file)) return;
      if ((await read()) === ownWrites.get(file)) return [];
      ownWrites.delete(file);
    },
  },
};

/** 図の依存は開いてから見つけると組み直しで一度読み込みに失敗するので、起動のときに用意する。道具そのものは TS と Svelte のまま配るので、まとめない。 */
const figureDeps = {
  name: 'svx-kit-deps',
  config: () => ({
    optimizeDeps: {
      include: ['svx-kit > @observablehq/plot', 'svx-kit > katex'],
      exclude: ['svx-kit'],
    },
  }),
};

/** 文章を組む Vite の plugin 一式。pages は import.meta.glob で並べるページのパスの形（足したときに目次へ出す）で、省けば組み直さない。 */
export function svx({ pages }: { pages?: RegExp } = {}): PluginOption[] {
  return [
    figureDeps,
    tailwindcss(),
    dollarMath,
    mdsvex({ extensions: ['.svx'], math: katex_math(katex, { output: 'html' }), highlight: false }),
    yamlLikeBun,
    svelte({ configFile: false, extensions: ['.svelte', '.svx'] }),
    keepOwnWrites,
    pages && regroupGlobs(pages),
  ];
}
