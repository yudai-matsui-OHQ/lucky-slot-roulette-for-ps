# Lucky Slot Roulette - プロジェクトガイド

## 概要
スロットルーレットでラッキーパーソンをランダムに選出するWebアプリ。
元々は毎週木曜のStandUpミーティングでファシリテーターを抽選する用途で作成。
汎用的な「ラッキーパーソン決め」として使えるよう文言を調整済み。

## 技術スタック
- **React 19.2 + TypeScript 5.9 + Vite 7.3**
- **Tailwind CSS v4.2** (`@tailwindcss/vite` プラグイン)
- **Framer Motion 12.35** - 当選者リビールアニメーション
- **canvas-confetti 1.9** - 紙吹雪演出
- **データ永続化**: Upstash Redis（Vercel Functions `api/state.ts` 経由）+ localStorage キャッシュ
- **アクセス制御**: `middleware.ts`（Vercel Routing Middleware）による Basic 認証

## コマンド
- `npm run dev` - 開発サーバー起動 (port 5173)
- `npm run build` - プロダクションビルド (`tsc -b && vite build`)
- `npm run preview` - ビルド結果のプレビュー
- `npm run lint` - ESLintによるコード検証

## プロジェクト構成
```
src/
├── components/
│   ├── App.tsx              # ルート。ビュー切替 (roulette / members / history)
│   ├── Header.tsx           # タイトル「Lucky Slot Roulette」+ ナビタブ + 除外トグル
│   ├── RouletteView.tsx     # メイン抽選画面。SPIN → 結果表示 → 確定/やり直し
│   ├── SlotMachine.tsx      # CSSトランジションによるスロット縦スクロールアニメーション
│   ├── SlotArcadeView.tsx   # スロット式の抽選画面 (3×3 リール)
│   ├── LightRouletteView.tsx # ルーレット式の抽選画面 (円形に並べたメンバーを光が順に回る)
│   ├── MemberPicker.tsx     # 各抽選タブ下の「抽選対象」パネル
│   ├── NotEnoughMembers.tsx # 抽選対象が2人未満のときの案内
│   ├── WinnerReveal.tsx     # 当選者発表 + 紙吹雪 (Framer Motion + canvas-confetti)
│   ├── MemberManager.tsx    # メンバー追加/一覧画面
│   ├── MemberCard.tsx       # 個別メンバーカード (編集/削除)
│   └── HistoryPanel.tsx     # 過去の抽選履歴一覧 (ドラム・スロット / ルーレットのタブ切替)
├── hooks/
│   ├── useLocalStorage.ts   # localStorage汎用フック
│   ├── useMembers.ts        # メンバーCRUD + 前回当選者除外ロジック
│   ├── useRoulette.ts       # ドラムのアニメーション状態管理 (idle → spinning → celebrating)
│   ├── useSlotMachine.ts    # スロットのリール制御
│   └── useLightRoulette.ts  # ルーレットの光の移動・減速制御
├── types/index.ts           # Member, SelectionRecord, View 型定義
├── utils/
│   ├── constants.ts         # localStorageキー, メンバーカラー, getNextMonday()
│   └── random.ts            # crypto.getRandomValues() による公平な乱数
├── main.tsx                 # エントリーポイント
└── index.css                # Tailwind CSS import
```

## データ共有の仕組み
- `api/state.ts`: GET で共有キー全件、PUT `{key, value}` で1キーを上書き保存。Redis には `lucky-slot:<key>` に `{ v: value }` で格納（未保存と null を区別するため）
- `src/utils/sharedStore.ts`: クライアント側ストア。localStorage にキャッシュしつつ、ページ読み込み時と、タブに戻ってきたとき（`visibilitychange` → visible）にサーバーから取得（ポーリングなし。他の人の変更は再読み込みかタブに戻ったときに反映）。書き込みは楽観的反映 + PUT（キー単位の last-write-wins）。サーバー未保存のキーは localStorage の既存値をアップロード（初回移行）
- `useSharedState` は `useLocalStorage` と同じ API。共有キーは `SHARED_STORAGE_KEYS`（`api/state.ts` の `SHARED_KEYS` と一致させる）
- `npm run dev` では /api が無いので 'local' モード（localStorage のみ）で動く
- 環境変数: `KV_REST_API_URL` / `KV_REST_API_TOKEN`（Upstash 連携で自動設定）、`BASIC_AUTH_USER` / `BASIC_AUTH_PASSWORD`（未設定なら全リクエスト拒否）

## データモデル (共有キーはサーバー、それ以外は localStorage)
| キー | 型 | 定義場所 | 説明 |
|------|------|------|------|
| `facilitator-members` | `Member[]` | `STORAGE_KEYS.members` | 登録メンバー一覧 |
| `facilitator-history` | `SelectionRecord[]` | `STORAGE_KEYS.history` | 抽選履歴。直近5件が重み減衰の入力になる |
| `facilitator-lastWinner` | `string \| null` | `STORAGE_KEYS.lastWinner` | 前回当選者のmemberId。除外トグル専用（重み減衰には未使用） |
| `facilitator-excludeLast` | `boolean` | `STORAGE_KEYS.excludeLast` | 前回当選者除外のON/OFF (デフォルト: true) |
| `facilitator-rouletteHistory` | `PairSelectionRecord[]` | `STORAGE_KEYS.rouletteHistory` | ルーレット(2名抽選)の履歴。ドラム/スロットの履歴とは別。ルーレットの重み減衰・前回除外の入力 |
| `facilitator-rouletteMembers` | `string[]` | `STORAGE_KEYS.rouletteMembers` | ルーレットの抽選対象メンバーの memberId。ルーレットタブ下の「抽選対象」パネルで選択する。ドラム/スロットの抽選対象(登録メンバー全員)とは別枠。未保存時は空(誰も選ばれていない) |
| `facilitator-drawExcludedMembers` | `string[]` | `STORAGE_KEYS.drawExcludedMembers` | ドラム/スロット共通の抽選対象から外すメンバーの memberId。各抽選タブ下の「抽選対象」パネルで変更。未保存時は空(全員が対象、新規登録メンバーも自動で対象) |
| `facilitator-drawMode` | `DrawMode` (`'drum' \| 'slot' \| 'roulette'`) | `STORAGE_KEYS.drawMode` | 抽選画面の表示モード。ドラム式/スロット式/ルーレット式の切替 (デフォルト: `'drum'`) |

## 主要な仕様
- **除外ルール**: `facilitator-lastWinner` に記録した前回当選者1人を、`facilitator-excludeLast` トグルで抽選対象から除外できる (UIでON/OFF切替、デフォルトON)
- **直近当選者の重み減衰**: `facilitator-history` の直近5件 (App.tsxで`slice(-5)`) の当選者について選出確率を下げ、`RECENT_WINNER_WEIGHTS = [0.2, 0.35, 0.5, 0.7, 0.85]` (index 0 = 前回当選者) で5週間かけて段階的に重み1へ復帰させる。専用のlocalStorageキーは持たず履歴から算出する
- **最低人数**: 抽選対象2人以上で抽選可能
- **抽選対象**: 各抽選タブの下の `MemberPicker` で選ぶ。ドラム/スロットは共通のリスト(`facilitator-drawExcludedMembers` = 外す人)、ルーレットは別のリスト(`facilitator-rouletteMembers` = 含める人)。抽選中・確定前は変更不可
- **ルーレット(2名抽選)**: 抽選対象は `facilitator-rouletteMembers` で選んだメンバーのみ。1回で `ROULETTE_PICKS`(=2)名を続けて選ぶ。結果は `facilitator-rouletteHistory` に保存し、ドラム/スロットの履歴・`lastWinner` には影響しない。「前回当選者を除外」はルーレットでは前回の2名を除外し、重み減衰もルーレット履歴の直近5名から算出する
- **ドラムアニメーション**: requestAnimationFrame で約7秒、easeOutQuint で減速しカード境界で「カチッ」と揺れる (`useRoulette`)
- **スロットアニメーション**: 3リールが左から順に 2.2/3.4/4.6秒で停止。CSS transition + cubic-bezier(.05,.7,.1,1) で終盤ゆっくり減速 (`useSlotMachine` の `REEL_DURATIONS`)
- **確定**: 抽選後は「✓ 確定して履歴に保存」を押すまで履歴に残らない。押し忘れ防止のため操作ボタンはマシンの上に表示し、確定前のページ離脱時は確認ダイアログを出す (`useLeaveConfirmation`)
- **テーマ**: ダークネイビー背景、ゴールド + ブルーのアクセント

## 開発サーバーとビルド
- 開発サーバー: `npm run dev` でポート5173で起動
- ビルド: `npm run build` でdist/ディレクトリに出力
- プレビュー: `npm run preview` でビルド済みファイルを確認可能

## 注意事項
- `drawMode` のみ localStorage 保存のため、ブラウザごとに異なる

## Claude Code 設定ファイルの取り扱い（最重要・厳守）

このディレクトリは **`direnv` (`.envrc`) により専用の `CLAUDE_CONFIG_DIR` を使用する**。
Claude の設定ファイル・スキル・その他の構成ファイルは **必ず `$CLAUDE_CONFIG_DIR` 配下** に置き、
グローバルの `~/.claude/` は**編集・作成の対象にしない**こと。

- **`$CLAUDE_CONFIG_DIR` の実体**: `~/.claude-config/lucky-slot-roulette-for-ps/`
  （常にハードコードせず、環境変数 `$CLAUDE_CONFIG_DIR` を参照して解決する）

### 対象と配置先の対応

| 種類 | 編集/作成すべき場所 | ❌ 触ってはいけない場所 |
|------|--------------------|------------------------|
| ユーザー設定 (settings.json) | `$CLAUDE_CONFIG_DIR/settings.json` | `~/.claude/settings.json` |
| スキル | `$CLAUDE_CONFIG_DIR/skills/` | `~/.claude/skills/` |
| プラグイン/その他構成 | `$CLAUDE_CONFIG_DIR/` 配下 | `~/.claude/` 配下 |

### 編集・作成前のチェック手順（必須）

1. 設定ファイルやスキルを編集/作成する前に、必ず `echo $CLAUDE_CONFIG_DIR` で実際のパスを確認する。
2. 書き込み先パスが `$CLAUDE_CONFIG_DIR`（= `~/.claude-config/lucky-slot-roulette-for-ps/`）配下であることを確認してから実行する。
3. `~/.claude/` 直下を書き込み先にしようとしていることに気づいたら**中断し**、`$CLAUDE_CONFIG_DIR` 配下に読み替える。
4. ユーザーが明示的に「グローバル（`~/.claude`）を変更してほしい」と指示した場合のみ、例外として `~/.claude/` を編集してよい。

### 例外（読み取りは可）

- `~/.claude/statusline-command.sh` のように、**両アカウント共通で参照するスクリプト**は例外的に `~/.claude/` に置く場合がある。
  その場合も設定ファイル本体（`settings.json` の `statusLine` 参照など）は `$CLAUDE_CONFIG_DIR/settings.json` 側に記述する。
