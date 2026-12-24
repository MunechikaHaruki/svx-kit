// スライドの枠（./Deck.svelte）が、原稿と声の設定をファイルと行き来させる口の形。
// ブラウザはファイルを書けないので、画面を出しているサーバーが口を一つ持つ：GET ?name=<名前> は今のファイルの中身、POST は Change を書いて、書いた後の中身を返す。サーバーの側は ./script.ts の scriptsIn で作る。
import { askHost, posted } from './host.ts';
import type { Voice } from './voice.ts';

/** ファイルの今の中身。scripts はスライドの順の原稿（無ければ空）、voice は声の設定。 */
export type Written = { scripts: string[]; voice?: Voice };
/** 書き換え 1 つ。原稿は at 枚目（0 始まり）を from から to へ（ファイルの側が from でなければ断られる）、または声の設定。 */
export type Change = { name: string } & ({ at: number; from: string; to: string } | { voice: Voice });
/** 原稿の置き場。last はページを閉じるときの最後の 1 回。 */
export type Files = {
  written: (name: string) => Promise<Written>;
  rewrite: (change: Change, last?: boolean) => Promise<Written>;
};

/** 口の URL から、原稿の置き場。 */
export const filesAt = (url: string): Files => ({
  written: name => askHost<Written>(`${url}?${new URLSearchParams({ name })}`),
  rewrite: (change, last = false) => askHost<Written>(url, posted(change, last)),
});
