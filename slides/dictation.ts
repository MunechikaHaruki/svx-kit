// 原稿を声で言い直すときの、画面に依らない部分：マイクの録り方と、聞き取った文字の直し方。文字にするのは使う側が渡す口（./voice.ts の Hear）。

const RATE = 16000;

/** マイクを開いて録り始める。stop は録った音を返し、cancel は捨てる。どちらもマイクを閉じる。 */
export async function record(): Promise<{ stop: () => Promise<Int16Array>; cancel: () => void }> {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  const recorder = new MediaRecorder(stream);
  const parts: Blob[] = [];
  recorder.ondataavailable = event => parts.push(event.data);
  const ended = new Promise<void>(resolve => (recorder.onstop = () => resolve()));
  recorder.start();
  const close = () => {
    if (recorder.state !== 'inactive') recorder.stop();
    stream.getTracks().forEach(track => track.stop());
  };
  return {
    cancel: close,
    async stop() {
      close();
      await ended;
      const bytes = await new Blob(parts, { type: recorder.mimeType }).arrayBuffer();
      const decoded = await new OfflineAudioContext(1, 1, RATE).decodeAudioData(bytes);
      return Int16Array.from(decoded.getChannelData(0), v => Math.max(-1, Math.min(1, v)) * 32767);
    },
  };
}

/** 原稿に出てくる用語（片仮名、英字、漢字の続き）。聞き取りの手がかりにする。 */
export const termsOf = (script: string): string[] =>
  [...new Set(script.match(/[ァ-ヴー]{3,}|[A-Za-z][A-Za-z0-9]+|[一-龠]{3,}/g) ?? [])].slice(0, 40);

/**
 * 聞き取った文字を、原稿の書き方に寄せる。「えーと」の類いを落とし、読みで書かれた語（カム）を原稿の綴り（KAM）に戻す。文は整えない。
 * 戻すのは、綴りが原稿 script に出てきて、読みの方は出てこない語だけ。
 */
export function tidied(heard: string, script: string, readings: Record<string, string> = {}): string {
  let text = heard.replace(/(?<=^|[、。？！\s])(?:え[ーえ]*っ?と[ー]*|え[ーえ]+|あ[ーあ]+|う[ーう]*ん+と?[ー]*|あの[ーう]+|その[ーう]+)(?:[、。\s]+|$)/g, '');
  const words = Object.entries(readings).sort(([, a], [, b]) => b.length - a.length);
  for (const [word, reading] of words)
    if (script.includes(word) && !script.includes(reading) && /^[ァ-ヴー・]+$/.test(reading))
      text = text.replace(new RegExp(`(?<![ァ-ヴー])${reading}(?![ァ-ヴー])`, 'g'), () => word);
  return text.trim();
}
