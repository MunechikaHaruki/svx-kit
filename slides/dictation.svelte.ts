// 原稿の区切り 1 つを声で言い直すときの、画面の側の状態。録る → 文字にする → 案を見て直す → 差し替える（戻せる）。一度に扱うのは 1 つだけ。
import { record, termsOf, tidied } from './dictation.ts';
import type { Scripts } from './scripts.svelte.ts';
import { type Hear, passages, withPassage } from './voice.ts';

export class Dictation {
  /** 今していること。録音中・聞き取り中の間は、ほかの区切りを始められない。 */
  phase = $state<'なし' | '支度中' | '録音中' | '聞き取り中' | '案' | '済み'>('なし');
  /** 言い直しているのは at 枚目の、上から part 番目の区切り。 */
  at = $state(-1);
  part = $state(-1);
  title = $state('');
  /** 話した文の案。画面で直せる。 */
  draft = $state('');
  /** 録り始めてからの秒。 */
  seconds = $state(0);
  trouble = $state('');

  #scripts: Scripts;
  #hear: Hear;
  #mic: Awaited<ReturnType<typeof record>> | undefined;
  #timer: ReturnType<typeof setInterval> | undefined;
  /** 何回目か。やめると増え、待っていた答えを捨てる。 */
  #turn = 0;
  /** 差し替える前と後の、その 1 枚の原稿。 */
  #undo = { before: '', after: '' };

  constructor(scripts: Scripts, hear: Hear) {
    this.#scripts = scripts;
    this.#hear = hear;
  }

  /** ほかの区切りを始めてよいか。手を入れるかもしれない案を、黙って捨てない。 */
  get free(): boolean {
    return this.phase === 'なし' || this.phase === '済み';
  }

  /** at 枚目の part 番目の区切りを録り始める。 */
  async start(at: number, part: number): Promise<void> {
    this.close();
    const mine = this.#turn;
    this.at = at;
    this.part = part;
    this.title = passages(this.#scripts.texts[at]!)[part]!.title;
    this.phase = '支度中';
    // 話している間に、聞き取る側の支度を済ませてもらう。届かなければ、話し終えたときに分かる
    this.#hear(new Int16Array(), []).catch(() => {});
    try {
      const mic = await record();
      if (mine !== this.#turn) return mic.cancel();
      this.#mic = mic;
      this.phase = '録音中';
      this.#timer = setInterval(() => this.seconds++, 1000);
    } catch (e) {
      if (mine === this.#turn) this.#fail(e, 'マイクを開けない');
    }
  }

  /** 話し終えて、文字にする。 */
  async finish(): Promise<void> {
    const mine = this.#turn;
    const mic = this.#mic!;
    this.#mic = undefined;
    clearInterval(this.#timer);
    this.phase = '聞き取り中';
    try {
      const script = this.#scripts.texts.join('\n');
      const heard = await this.#hear(await mic.stop(), termsOf(this.#scripts.texts[this.at]!));
      if (mine !== this.#turn) return;
      this.draft = tidied(heard, script, this.#scripts.voice?.readings);
      if (!this.draft) throw new Error('声が聞こえなかった');
      this.phase = '案';
    } catch (e) {
      if (mine === this.#turn) this.#fail(e, '文字にできない');
    }
  }

  /** 案を原稿に入れて、ファイルに書く。録っている間に見出しが変わっていたら入れない。 */
  accept(): void {
    const before = this.#scripts.texts[this.at]!;
    const passage = passages(before)[this.part];
    if (passage?.title !== this.title) {
      this.trouble = '見出しが変わっている。案を控えて、言い直す';
      return;
    }
    const after = withPassage(before, passage, this.draft);
    this.#undo = { before, after };
    this.#put(after);
    this.trouble = '';
    this.phase = '済み';
  }

  /** 差し替える前に戻せるか。差し替えたあとに手で直していれば、それを消さないよう戻さない。 */
  get undoable(): boolean {
    return this.phase === '済み' && this.#scripts.texts[this.at] === this.#undo.after;
  }
  undo(): void {
    this.#put(this.#undo.before);
    this.close();
  }

  /** 録っているものや案を捨てて閉じる。 */
  close(): void {
    this.#turn++;
    this.#mic?.cancel();
    this.#mic = undefined;
    clearInterval(this.#timer);
    this.phase = 'なし';
    this.at = this.part = -1;
    this.seconds = 0;
    this.draft = this.trouble = '';
  }

  #put(text: string): void {
    this.#scripts.edit(this.at, text);
    this.#scripts.flush();
  }

  #fail(e: unknown, what: string): void {
    const { at, part, title } = this;
    this.close();
    Object.assign(this, { at, part, title });
    this.trouble = `${what}：${e instanceof Error ? e.message : String(e)}`;
  }
}
