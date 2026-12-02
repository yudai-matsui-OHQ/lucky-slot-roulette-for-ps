# BACKLOG — ループの入力

書式: `- [ ] タスク名 — 補足(完了条件が分かるように)`
状態: `[ ]` 未着手 / `[>]` 着手中 / `[x]` 完了

## タスク

- [ ] ドラムとスロットを切り替えるトグルをタイトル「Lucky Slot Roulette」のすぐ下に設ける — 現状 App.tsx の抽選画面内にあるトグルを、Header のタイトル直下へ移設
- [ ] スロットが選ばれた時はメンバー、履歴画面もスロット画面と同じフォントスタイルを適用する — drawMode==='slot' のとき MemberManager/HistoryPanel にもアーケードフォント(Press Start 2P/DotGothic16)を適用
- [ ] スロット抽選画面: 斜めライン(diagD/diagU)勝利時にペイライン強調線を描画する — 現状 `lineColor` は横ライン(row0/1/2)のときのみ金色ペイライン線を出し、斜め勝利時は当選セルの `cellwin` アニメのみで対角線は未描画(verifier nit)。デザイン `Lucky Slot Arcade.dc.html` の対角ライン演出に寄せるか、現状仕様(セル強調のみ)で確定するかを判断し、必要なら対角の視覚線を追加する
- [ ] スロット抽選画面の実ブラウザ目視確認 — アニメーション(リール縦スクロール/停止タイミング/glow・flash 演出)とデザイン資料の視覚的一致、トグル切替時のタイマー解放、Google Fonts の実ロードは静的検証(npm run check)では確認不可。`npm run dev` で人間 or verify スキルにより目視確認する

## 完了

- [x] 履歴ページを「ドラム・スロット」と「ルーレット」の2つのタブに分ける — `HistoryPanel` 上部にタブ(既定は「ドラム・スロット」)を追加し、選んだ方の履歴だけを表示。空のときの案内も各タブで表示。jsdom のコンポーネントテスト3件追加(75)。ブラウザで両タブの切替を確認
- [x] ドラム/スロットとルーレットの抽選対象のメンバーを分ける。ルーレットの抽選対象メンバーはルーレットのタブから選択できるようにする。 — 新しい共有キー `facilitator-rouletteMembers`(`string[]`、登録メンバーの memberId)を追加し、`SHARED_STORAGE_KEYS` と `api/state.ts` の `SHARED_KEYS` を同時更新(既存キーは不変)。ルーレット画面に抽選対象パネル(メンバーをタップで選択/解除、全員選択/全て解除、抽選中は変更不可)を追加。未選択(初期状態)では「2人以上選んでください」とパネルを開いて表示。ドラム/スロットの抽選対象は従来どおり登録メンバー全員。選択途中でパネルが閉じる不具合を見つけ、開閉状態を親で保持して修正。check green(72)。ブラウザで4人選択→ホイールが4人だけ→2名抽選を確認 **追加対応(人間の当セッション指示)**: 抽選対象を各タブで選べるようにした。パネルを `MemberPicker` として共通化し App 側で各タブの下に表示。ドラム/スロットは共通リスト(人間が選択)で、新しい共有キー `facilitator-drawExcludedMembers`(外す人の memberId。未設定=全員で後方互換、新規メンバーは自動で対象)を client/api 両方に追加。抽選中・確定前は `onBusyChange` でパネルを無効化。2人未満の案内を `NotEnoughMembers` に共通化。ブラウザで ドラム12/12→2人外して10→スロットも10・ルーレットは別の4、抽選中は無効、モード切替後は有効に戻ることを確認
- [x] スロットが止まる時の止まった瞬間のアニメーションにカチッと感を持たせる — 各リールの停止時に、リールを包む要素へ `slot-snap`(下に10px行き過ぎて戻る0.28秒の揺れ)と、リール枠を一瞬白く光らせる `slot-reelflash` を追加。リール本体の transform/transition とは別要素なので干渉しない。停止判定を見た目の停止に合わせるため余裕を100→60msに短縮。ブラウザで演出が各リール停止時(2.3/3.5/4.7秒)に発火することを確認。check green(72)
- [x] スロットが止まる時間をもう少しゆっくりにする — 各リールの回転時間を 1.3/2.1/2.9秒 → 2.2/3.4/4.6秒に延長し、減速カーブを `cubic-bezier(.05,.7,.1,1)`(終盤の尾が長い)に変更。停止判定タイミングは回転時間から自動算出するようにして食い違いを防止。テスト3件追加(72)。ブラウザ実測でランプ点灯 2.3/3.5/4.7秒(従来 1.4/2.2/3.0秒)
- [x] ルーレットの抽選者を２名選べるようにする。一回抽選が終わったらそのまま2回目を開始する。 — `useLightRoulette` を複数回対応に変更(`pickWinnerIndexes` で重複なしに選出、2回目は1人目を飛ばして光が回る、1.4秒後に自動で2回目開始)。当選者は番号バッジで表示し、2名そろって確定/やり直し
- [x] 2名の抽選者は別のリストで保存されるようにする。（ドラム、スロットと保存結果は別にする） — 新しい共有キー `facilitator-rouletteHistory`(`PairSelectionRecord[]`)を追加し `SHARED_STORAGE_KEYS` と `api/state.ts` の `SHARED_KEYS` を同時更新(既存キーは不変)。ルーレットの重み減衰・前回除外はルーレット履歴のみを参照し、ドラム/スロットの履歴・lastWinner には書き込まない。履歴画面は2セクションに分割。npm run check green(64→69)。ブラウザで2名抽選→確定→別リスト保存→次回除外を確認
- [x] ルーレットのタブを新たに作る。メンバーのルーレットが順番に光って止まったらその人が選ばれる。 — 抽選モードのトグルに「ルーレット」を追加(DrawMode に `'roulette'`、既存の localStorage キー・値は不変)。新規 `LightRouletteView` + `useLightRoulette`: メンバーを円形に並べ、光が順番に移動しながら減速し当選者で止まる。勝者決定は既存の `selectWinnerIndex`(重み減衰・前回除外を反映)。確定ボタン上部配置・離脱確認・確定で既存履歴へ保存はドラムと同じ。npm run check green(56→64)。ブラウザで12人の抽選・確定・履歴保存・離脱確認を確認
- [x] スロット画面の横のラインの真ん中の線を消す — 3本の横ペイライン(top 16.66%/50%/83.33%)のうち真ん中(50%, `lineColor(1)`)の div を削除(SlotArcadeView.tsx)。中央セルの名前を横切る線を除去。上下2本は維持。row1勝利時の金線ハイライトは消えるが当選セルの `slot-cellwin` アニメで判別可能。1行削除+コメントのみ・ロジック不変。npm run check green(36/36 維持)。視覚結果は要目視(既存の目視確認タスク参照)
- [x] スロット抽選画面(Lucky Slot Arcade)を追加し、ドラム式⇄スロットをトグルで切替 — 人間の当セッション直接指示(ローカル `/Users/a030244710/Downloads/ui/project/` のデザイン資料使用、MCP/外部URL不使用)。抽選画面にドラム/スロットトグル追加(`STORAGE_KEYS.drawMode`='facilitator-drawMode', 既定'drum', useLocalStorage 永続化・既存キー不変)。新規 `SlotArcadeView`+`useSlotMachine` でデザインのネオンアーケード SPIN ビュー(3×3スロット/バナー/SPIN/SPINNING/★WINNER★/CONFIRM/RETRY)を再現。勝者選定は既存の `weightedRandomIndex(recentWinnerWeights(...))` を純粋関数 `selectWinnerIndex` に抽出して drum/slot 両方で共有(Math.random 不使用、excludeLast 反映)。CONFIRM は既存 onWin/onAddHistory 流用。drum モード・MEMBER/履歴は不変。npm run check green(33→36)。verifier APPROVE(blocker 0, nit 2: インラインstyle多用・対角ライン強調は follow-up 化)
- [x] useLocalStorage が key 変更時に storedValue を再読込しない問題の要否を判断する — 結論: **意図的仕様として明文化（fix しない）**。全4呼び出し側(App.tsx x2 / useMembers.ts x2)が静的な `STORAGE_KEYS.*` 定数キーを渡しており、props/state 由来の動的キーは皆無（grep + verifier 独立確認）。useEffect 再読込は仮想の将来ユースケースのためにフックを複雑化するだけなので追加せず、`useLocalStorage.ts` の JSDoc に stable-key 不変条件と将来の対処法(再マウント or key監視 useEffect)を明記、`useLocalStorage.hook.test.ts` の該当テストを「疑いの pin」から「仕様の回帰固定」に文言更新。コメント/ドキュメントのみの変更でロジック不変。npm run check green(33/33)。verifier APPROVE
- [x] useLocalStorage の「フック本体」の統合テストを追加する — jsdom + @testing-library/react は既に devDependency 追加・インストール済み（ユーザー承認済み）。`src/hooks/useLocalStorage.hook.test.ts` を新規作成し、per-file の `// @vitest-environment jsdom` で環境切替（vite.config.ts は変更せずスコープ最小化）。renderHook で初期値/既存値復元/setValue更新+永続化/関数updater/再マウント往復/不正JSONフォールバックの7ケースを検証。「キー変更時の再読込」はタスクが求めていたが実装が再読込しないため、実挙動を pin して follow-up タスク化（テストは歪めず）。npm run check green（26→33テスト）。verifier APPROVE
- [x] excludeLast の localStorage キーを STORAGE_KEYS に登録し App.tsx のハードコードを解消する — フェーズ2演習を兼ねて実施。キー値は既存と完全一致('facilitator-excludeLast')で後方互換維持、CLAUDE.md 表更新、STORAGE_KEYS リテラル固定テスト追加

- [x] useLocalStorage フックにテストを追加する — 不正な JSON が保存されていた場合のフォールバック動作を含む。DOM 環境(jsdom)が無く no-new-deps 制約のため、読取/パース/フォールバックの中核を純粋関数 `readStorageValue(raw, initialValue)` に抽出し useLocalStorage をリファクタ（挙動不変）。有効JSON・null/空文字・不正JSONフォールバックを検証する5ケース追加。フック本体の統合テストは別タスクへ（jsdom必要）
- [x] useMembers の重み付け抽選ロジックにユニットテストを追加する — 重み算出ロジックは useMembers ではなく useRoulette.spin にインラインだったため、純粋関数 `recentWinnerWeights(eligibleIds, recentWinnerIds)` を constants.ts に抽出し useRoulette をリファクタ（挙動不変）。直近度→RECENT_WINNER_WEIGHTS 適用・範囲外/未当選は1・重複は最直近採用・順序保持を検証する7ケース追加
- [x] CLAUDE.md のデータモデル表を実装に同期する — 表に「定義場所」列を追加。excludeLast は現存するがApp.tsxにハードコード（STORAGE_KEYS未登録）である旨、重み減衰は履歴から算出し専用キーを持たない旨を明記
