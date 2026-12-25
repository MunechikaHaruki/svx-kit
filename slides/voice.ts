// スライドの原稿を読み上げる声。手元で開いている VOICEVOX のエンジンに、ブラウザから直に頼む（既定の設定で、手元の画面からの呼び出しを許している）。
// 原稿は文ごとに分けて読み、字幕もその文を出す。字幕と読みが違う語は、スライドの frontmatter の voice.readings に書く。

/** 読み上げの設定。speaker と style は VOICEVOX の話者とスタイルの名前、speed は話す速さ（1 が標準）、pause は文と文の間の休み [s]、slidePause はスライドをめくるときの休み [s]（pause より短ければ pause）、readings は語 → 読み（カタカナ）。 */
export type Voice = {
  speaker: string;
  style: string;
  speed: number;
  pause: number;
  slidePause: number;
  readings?: Record<string, string>;
};

/** 声を文字にする口。sound は 16 kHz・16 bit・モノラルの音、terms は出てきそうな用語。空の音は「これから話す」の合図で、支度だけして空を返す。 */
export type Hear = (sound: Int16Array, terms: string[]) => Promise<string>;

/** 音の設計図（audio_query の答え）のうち、長さを出すのに読む欄。長さは秒で、speedScale で割る前の値。 */
type Mora = { consonant_length: number | null; vowel_length: number };
export type Query = {
  accent_phrases: { moras: Mora[]; pause_mora: Mora | null }[];
  speedScale: number;
  prePhonemeLength: number;
  postPhonemeLength: number;
};

/** VOICEVOX のエンジンの既定の場所。 */
const ENGINE = 'http://127.0.0.1:50021';

/** 原稿の中の 1 文。text は字幕に出す文、start と end は原稿の中の位置（end は含まない）。 */
export type Sentence = { text: string; start: number; end: number };

/** 原稿の区切りの見出し（### で始まる行）。読み上げず、字幕にも出さない。 */
const HEADING = /^###[ \t]+(.+)$/gm;

/** 原稿の区切り 1 つ。title は見出し、line は区切りの最初の文の番号（sentences の添字）。 */
export type Section = { title: string; line: number };

/** 原稿の区切りを、書いてある順に。 */
export function sections(script: string): Section[] {
  const starts = sentences(script).map(s => s.start);
  return Array.from(script.matchAll(HEADING), ({ 1: title, index }) => ({
    title: title!.trim(),
    line: starts.filter(start => start < index).length,
  }));
}

/** 原稿の区切りの本文。title は見出し（最初の見出しより前か、見出しの無い原稿なら空）、start と end は原稿の中の位置（前後の空白は含まない）。 */
export type Passage = { title: string; start: number; end: number };

/** 原稿を区切りごとの本文に分ける。見出しの無い原稿は、全部で 1 つ。 */
export function passages(script: string): Passage[] {
  const heads = Array.from(script.matchAll(HEADING), ({ 0: line, 1: title, index }) => ({
    title: title!.trim(),
    from: index,
    body: index + line.length,
  }));
  const found = [{ title: '', from: 0, body: 0 }, ...heads].map(({ title, body }, i) => {
    const raw = script.slice(body, heads[i]?.from);
    const text = raw.trim();
    const start = text ? body + raw.indexOf(text) : body;
    return { title, start, end: start + text.length };
  });
  return found.filter((p, i) => i > 0 || heads.length === 0 || p.end > p.start);
}

/** 区切り 1 つの本文を body に替えた原稿。 */
export function withPassage(script: string, { title, start, end }: Passage, body: string): string {
  const gap = title && start === end ? '\n\n' : '';
  return script.slice(0, start) + gap + body.trim() + script.slice(end);
}

/** 原稿を文に分ける。見出しは除く。句点・？・！（と続く閉じ括弧）か空行で切り、文の途中の改行は詰めて、英単語の間の空白だけ残す。 */
export function sentences(script: string): Sentence[] {
  const found: Sentence[] = [];
  // 見出しは同じ長さの空白にして、文の位置を動かさずに空行として切る
  const spokenPart = script.replace(HEADING, line => ' '.repeat(line.length));
  for (const { 0: raw, index } of spokenPart.matchAll(/(?:(?!\n\s*\n)[^。？！])+[。？！]*[」』）]*/g)) {
    const start = index + raw.length - raw.trimStart().length;
    const text = raw
      .trim()
      .replace(/\s+/g, ' ')
      .replace(/(?<![!-~]) | (?![!-~])/g, '');
    if (/[\p{L}\p{N}]/u.test(text)) found.push({ text, start, end: start + raw.trim().length });
  }
  return found;
}

/** 字幕の文を、読ませる文にする。長い語から先に置き換える。 */
export function spoken(text: string, readings: Record<string, string> = {}): string {
  const words = Object.keys(readings).sort((a, b) => b.length - a.length);
  return words.reduce((t, word) => t.replaceAll(word, readings[word]!), text);
}

/** 設計図に、話す速さと文の間の休みを入れる。休みは前後の無音に分けて持たせ、速さで縮まないよう先に掛けておく。 */
export function paced<Q extends Query>(query: Q, { speed, pause }: Pick<Voice, 'speed' | 'pause'>): Q {
  const silence = (pause * speed) / 2;
  return { ...query, speedScale: speed, prePhonemeLength: silence, postPhonemeLength: silence };
}

/** 設計図どおりに読んだときの長さ [s]。 */
export function secondsOf(query: Query): number {
  const moras = query.accent_phrases.flatMap(p => (p.pause_mora ? [...p.moras, p.pause_mora] : p.moras));
  const sum = moras.reduce((s, m) => s + (m.consonant_length ?? 0) + m.vowel_length, 0);
  return (query.prePhonemeLength + sum + query.postPhonemeLength) / query.speedScale;
}

/** エンジンへ頼む。つながらなければ、VOICEVOX を開くように言う。 */
async function ask(path: string, init?: RequestInit): Promise<Response> {
  const response = await fetch(`${ENGINE}/${path}`, init).catch(() => {
    throw new Error('VOICEVOX につながらない。アプリを開いてから、もう一度押す');
  });
  if (!response.ok) throw new Error(`VOICEVOX：${await response.text()}`);
  return response;
}

/** 話者と、そのスタイル。id はエンジンがスタイルに振った番号。 */
export type Speaker = { name: string; styles: { name: string; id: number }[] };

/** エンジンにいる話者の一覧。 */
export const speakers = async () => (await (await ask('speakers')).json()) as Speaker[];

/** 設定の声で読む人。同じ文の設計図と音は、一度作れば覚えておく。 */
export function narrator(voice: Voice) {
  /** 覚えておく。失敗は忘れて、次に頼み直せるようにする。 */
  function remember<T>(make: (key: string) => Promise<T>): (key: string) => Promise<T> {
    const kept = new Map<string, Promise<T>>();
    return key => {
      const made = kept.get(key) ?? make(key);
      kept.set(key, made);
      made.catch(() => kept.delete(key));
      return made;
    };
  }
  /** 話者とスタイルの名前から、エンジンの番号。 */
  const style = remember(async () => {
    const found = (await speakers()).find(s => s.name === voice.speaker)?.styles.find(s => s.name === voice.style);
    if (!found) throw new Error(`VOICEVOX に ${voice.speaker}（${voice.style}）がいない`);
    return found.id;
  });
  const query = remember(async (text: string) => {
    const params = new URLSearchParams({ text: spoken(text, voice.readings), speaker: String(await style('')) });
    return paced((await (await ask(`audio_query?${params}`, { method: 'POST' })).json()) as Query, voice);
  });
  const wave = remember(async (text: string) => {
    const body = JSON.stringify(await query(text));
    const init = { method: 'POST', headers: { 'Content-Type': 'application/json' }, body };
    return await (await ask(`synthesis?speaker=${await style('')}`, init)).arrayBuffer();
  });
  const sound = remember(async (text: string) =>
    URL.createObjectURL(new Blob([await wave(text)], { type: 'audio/wav' })),
  );
  return {
    /** めくってから読み始めるまでに足す休み [s]。文の前後の無音（合わせて pause）の分を引く。 */
    flip: Math.max(0, voice.slidePause - voice.pause),
    /** 文の音（ブラウザの中の URL）。 */
    sound,
    /** 文の音そのもの（WAV）。動画に綴じるときに使う。 */
    wave,
    /** 文の並びを読む長さ [s]。音は作らないので速い。 */
    async seconds(texts: string[]): Promise<number> {
      let sum = 0;
      for (const text of texts) sum += secondsOf(await query(text));
      return sum;
    },
  };
}
