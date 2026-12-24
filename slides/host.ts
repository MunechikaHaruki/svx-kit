// 画面を出しているサーバーの口への頼み方。ブラウザは手元のファイルを触れないので、読み書きはサーバーの口に JSON で頼む。口は断る理由を { message } で返す。

/** 頼み方を JSON で POST する fetch の設定。keepalive は、ページを閉じても送り切る。 */
export const posted = (body: unknown, keepalive = false): RequestInit => ({
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
  keepalive,
});

/** 口へ頼む。断られれば、その文で投げる。 */
export async function askHost<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, init);
  if (response.ok) return (await response.json()) as T;
  const text = await response.text();
  let message = text;
  try {
    message = (JSON.parse(text) as { message: string }).message;
  } catch {
    // JSON でない応答は本文のまま出す
  }
  throw new Error(message);
}
