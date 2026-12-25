// 発表の中継の形。発表しているスライドの枠（./Deck.svelte）と、手元で原稿を見てめくる発表者の画面の間を、使う側が用意する中継がつなぐ。
// deck は発表している間、今の位置を送り続け、pad で押された「次へ・前へ」を受け取る。全部のスライドの見出しと原稿（TalkDeck）は、変わったときと中継が持っていないときだけ送る。
// pad（発表者の画面）は原稿を一度受け取って手元に持ち、中継に届かなくなっても、手元の原稿を自分でめくって発表を続けられる。

import type { Section } from './voice.ts';

/** 全部のスライドの題と原稿の文と、原稿の区切り（見出しと、最初の文の番号。無ければ空）と、話す予定の長さ [s]（読み上げで測った長さ。測れなければ字数からの見積もり）。version は中身から作る印で、同じ中身なら同じ。 */
export type TalkDeck = { version: string; titles: string[]; lines: string[][]; sections: Section[][]; seconds: number[] };

/** 今の位置。at は何枚目（0 始まり）、line は読み上げている文（読んでいなければ null）、started は発表を始めた時刻 [ms]（Unix 時刻）。 */
export type TalkSlide = { at: number; line: number | null; started: number };

/** pad で押すもの。数は飛ぶ先のスライド（0 始まり。シークバーで選んだもの）。 */
export type TalkCommand = 'next' | 'prev' | number;

/** deck は今の位置と原稿の印を送り、中継が持つ印と違えば原稿も添える。pad は手元の原稿の印（無ければ null）と、押したものを送る。 */
export type TalkRequest =
  | { from: 'deck'; slide: TalkSlide; version: string; deck?: TalkDeck }
  | { from: 'pad'; have: string | null; command?: TalkCommand };

/** slide は deck が最後に送った位置（まだ無ければ null）、age はそれから経った時間 [ms]、version は中継が持つ原稿の印、
 * deck は pad の手元の印と違うときだけ返す原稿、commands は deck がまだ受け取っていない押したもの（deck にだけ返し、渡したら消す）。 */
export type TalkReply = {
  slide: TalkSlide | null;
  age: number;
  version: string | null;
  deck: TalkDeck | null;
  commands: TalkCommand[];
};

/** 中継へ 1 回送る。届かなければ投げてよい（発表は止まらない）。 */
export type Relay = (body: TalkRequest) => Promise<TalkReply>;
