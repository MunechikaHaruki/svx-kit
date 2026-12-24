// 画面と図の色の正本。Plot や 3D など CSS のクラスが届かない描画はこの値を使い、Tailwind の色（text-green など）は
// 既定の書き出しを look.css の @config が読んで作る。色を変えるときはここだけを直す。
export const PALETTE = {
  /** ページと操作欄の地 */
  paper: '#f8f7f2',
  ink: '#273530',
  green: '#2d7565',
  rust: '#ae5939',
  blue: '#5a6fa3',
  amber: '#e0a526',
  sky: '#2f6db5',
  violet: '#8a4fb0',
  /** 補助線、つながりの線、符号 0 */
  neutral: '#929f93',
  /** 図の中の添え字（列の名前、線の重み、目盛り） */
  subtle: '#68736d',
  /** 軸の 0 の線など、地に近い線 */
  line: '#dce1d8',
} as const;

/** スライドの色。beamer の既定のテーマの structure（rgb 0.2, 0.2, 0.7）と alert（red）。 */
export const BEAMER = { structure: 'rgb(51 51 179)', alert: 'rgb(255 0 0)' } as const;

/** 折れ線と曲線の系列の色。並べた順に使う。 */
export const SERIES = [
  '#1f2a26',
  '#c26935',
  PALETTE.blue,
  '#8a7f3b',
  '#2f8f8a',
  '#a3496b',
  '#7a5230',
  '#6f9a3d',
  '#7b61a8',
];

/** Tailwind の設定（look.css の @config が読む）。色の名前は PALETTE と同じ */
export default { theme: { extend: { colors: PALETTE } } };
