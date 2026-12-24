// 画面が自分でファイルに書いた中身（ファイル → 中身）。書いた画面はもう新しい中身なので、開発サーバー（./vite.ts の keepOwnWrites）が描き直さない。
// 書く側と開発サーバーは別々に読み込まれるので、globalThis で渡す。
const shared = globalThis as { ownWrites?: Map<string, string> };
export const ownWrites = (shared.ownWrites ??= new Map<string, string>());
