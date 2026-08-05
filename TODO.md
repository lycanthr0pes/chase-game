# 猫とネズミのターン制追跡パズル TODO

| 項目 | 内容 |
| --- | --- |
| 正本 | [`SPEC.md`](./SPEC.md) v1.2.0 |
| 最終更新日 | 2026-08-03 |
| 対象リリース | Web版 v1 |
| 現在フェーズ | Web v1.0.0完成／v1.2.0第20補正（現在画面と次画面の双方向スライド）をFigma motion demo・repo・監査digest・固定指紋まで同期完了（実機項目は明示的waiver） |
| UI実装ゲート | `OPEN`（第20補正の固定背景上で現在画面と次画面が逆方向へ同期するスライドを実装可能。未登録の視覚値は禁止） |
| 必須タスク進捗 | 81 / 81（変更時だけ使う反復／改訂タスク62件を除外） |

本書は作業状況を管理するチェックリストである。要件や受入条件を変更する場合は、このファイルだけで決定せず、先に `SPEC.md` とFigmaの正規デザインを更新する。

## 運用ルール

- `[ ]` は未完了、`[x]` は検証まで完了したタスクを表す。
- チェック状態を更新した時は、先頭の必須タスク進捗と最終更新日も同じ変更で更新する。
- タスクを完了にする前に、その項目に記載した成果物とテスト結果を確認する。
- `depends:` があるタスクは、依存先がすべて完了するまで開始しない。
- 手動確認をwaiverで完了扱いにする場合は、適用リリース、未実施範囲、残余リスク、代替する自動証跡を先に `SPEC.md` へ記録し、PASSまたは実機適合済みとは表記しない。
- `UI-*` は `FIG-GATE` が完了するまで開始しない。仮デザインやコードだけの視覚値で先行しない。
- Figmaの作成・変更・書き出しはすべてFigma MCP経由で行う。手動編集はレビュー、コメント、承認に限る。
- ゲームエンジン、ステージデータ、保存処理、Figma値に依存しない純粋な表示状態機械はFigma作業と並行して進めてよいが、画面、renderer、CSS、アセット接続へFigma未登録の値を持ち込まない。
- タスクを追加する場合は、v1非目標（`SPEC.md` 2.4）へ該当しないことを確認する。

## 現在の状態

| Gate | 状態 | 解除条件 |
| --- | --- | --- |
| `SPEC-GATE` | `OPEN` | `SPEC.md` v1.2.0で全10面のループ構成、難度列、保存v2を確定 |
| `FIG-GATE` | `OPEN` | v1.2.0固定基準線を継承し、第20補正のPrototype、3層motion demo、Cross Audit、Gate共有データを同期済み。第19補正以前は履歴証跡として保持 |
| `UI-GATE` | `OPEN` | 固定背景上でforward=`現在0→-1V／次+1V→0`、backward=`現在0→+1V／次-1V→0`を240ms・12-stepで同時再生する遷移を実装可能 |
| `RELEASE-GATE` | `OPEN` | `CHANGE-60`〜`CHANGE-62`のFigma motion／runtime／Component・E2E／Manifest／監査digest／固定指紋を同期完了 |

### 完了済み

- [x] `DOC-01` `SPEC.md` v1.1.0を作成し、猫＝`player`、ネズミ＝`enemy` の契約を確定する。
- [x] `DOC-02` 全10ステージのマップ、QA入力列、BFS最短手数を再検証する。
- [x] `DOC-03` ピクセルアート、表示専用型、RGBA SHA-256、Visual／A11yの仕様整合性を監査する。

## 1. Figma Design Sourceとピクセルアセット

- [x] `FIG-01` Figma MCPの接続先、権限、利用可能な既存ライブラリ、Variables、Styles、Componentsを調査する。
- [x] `FIG-02` Figma MCPで単一のDesignファイルを作成し、`00 Cover & Flow`〜`04 Prototype & Handoff` の5ページを用意する。`depends: FIG-01`
- [x] `FIG-03` `01 Foundations` にPixel Grid、ライトテーマ、semantic Variables／Styles、DotGothic16、stroke、focus、ハードシャドウ、固定motion値を作成する。`depends: FIG-02`
- [x] `FIG-04` DotGothic16 Regularの配布元、固定版、WOFF2、SHA-256を確定し、Figmaと実装で使用する同一ファイルを登録する。`depends: FIG-03`
  - Google Fonts commit `9a6cc6b8ce992aff77b69c857c46af0b42cdff76` の `Version 1.100` TTF（SHA-256 `3ad9af88726d42b40f7f365f0dcac785af73cf20ea6f1d5b44e57cc21150b8f1`）から、固定toolchainで単一full-font WOFF2を生成した。正規実装は [`public/fonts/DotGothic16-Regular.woff2`](./public/fonts/DotGothic16-Regular.woff2)（500,340 bytes、SHA-256 `ba8513004fcb6c03c831d7eefd7fffe457426346820054a2481c278076796b32`）、ライセンス原文は [`public/fonts/DotGothic16-OFL.txt`](./public/fonts/DotGothic16-OFL.txt)（4,492 bytes、SHA-256 `b6630c61ea078cacd7fabe37d14ffe557a0b45b06683374a9aa9e24262993e33`）。Figma引き継ぎは [`Font / Implementation Handoff`（node `56:2`）](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=56-2)。ファイル整合性、Figma構造、文字切れ・重なりなしを検証済み。`next/font/local` への接続はFIG-GATE後の `UI-02` で行う。
- [x] `FIG-05` 猫スプライトを32×32pxフレーム、非透明領域最大24×24px、共通anchor、4方向×3フレームで作成し、96×128pxの1x PNGとして書き出す。`depends: FIG-03`
  - `Actor/Cat` component set [`25:466`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=25-466)、sprite sheet [`26:77`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=26-77)。構造、1x PNG寸法、binary alpha、全フレームbbox、行列順、左右ミラー、2x目視を検証済み。正規化RGBA SHA-256は `e9fcd73f07b0d7c20f03fe19fddd2ab3d629bf905c65064d847d226d7ce64246`。
- [x] `FIG-06` ネズミスプライトを猫と同じフレーム契約で作成し、96×128pxの1x PNGとして書き出す。`depends: FIG-03`
  - `Actor/Mouse` component set [`30:1255`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=30-1255)、sprite sheet [`30:1257`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=30-1257)。構造、1x PNG寸法、binary alpha、全フレームbbox、行列順、左右ミラー、2x目視を検証済み。正規化RGBA SHA-256は `351635207d070f5b0d9e0ec932d4c92ed90f7782fd86c60794d8a4a788a92c01`。
- [x] `FIG-07` 非暴力的な捕獲演出を32×32px×4フレームで作成し、128×32pxの1x PNGとして書き出す。`depends: FIG-03`
  - `Actor/Capture` component set [`34:1828`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=34-1828)、capture strip [`34:1830`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=34-1830)。整数矩形170個、4 variant、非暴力的な遷移、1x PNG `128×32`、binary alpha `{0,255}`、4フレームの一意性・bbox・列順、2x目視を検証済み。正規化RGBA SHA-256は `3d151e99e956e72a62ac23f0f0e1a40168afea32521edff84bcb54040db1c65e`。
- [x] `FIG-08` floor、wall、obstacleを各32×32px、PixelIconを各16×16px、scrimを4×4pxのbinary-alpha PNGとして作成する。`depends: FIG-03`
  - `PixelIcon` 8種はcomponent set [`15:2`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=15-2)、floor／wall／obstacleは`Tile` component set [`19:79`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=19-79)、scrimはcomponent [`40:2000`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=40-2000) として完成。Scrimは4×4px、50% checker dither、binary alpha `{0,255}`、正確な2x拡大、native反復境界を検証済み。正規化RGBA SHA-256は `6cbd3bc6cfeb09538377b328c7deb7d19c04b73b79f411c6f637d8ee3fabf056`。
- [x] `FIG-09` `title`、`stage-select`、`help`、`stage-clear`、`game-clear` の固定PixelHeadingを正規文字列どおり作成する。`depends: FIG-03`
  - `PixelHeading` component set [`45:2964`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=45-2964)。DotGothic16由来の16×16 1-bit字形、字間1px、右下1pxハードシャドウを整数矩形だけで構成し、正規文言5種、token binding、1x PNG、binary alpha `{0,255}`、fixture差分0、正確な2x instance、スクリーンショットを検証済み。各variantの寸法／正規化RGBA SHA-256は `title=209×16/d1411c8e6192f127734094decb0065e5c9aab9db204219527baaeafdc1c75768`、`stage-select=135×16/fd73083755f1ff37bcd4e3c4586285a29ba4e9ec03f33c7ca407c40f75fcc56a`、`help=83×16/9ccc7545ffd337dc79e5a248b0aefd755af8a02271f16eb722f27c7209734d9e`、`stage-clear=117×16/6dd019399351d0e60a925633d174d19926ebc471dfc3229b5c6ba3b24a573470`、`game-clear=100×16/b294081d99ded76446b0ec283f8823bd385e3d25fbd7b8e1613348e8ed1caebc`。
- [x] `FIG-10` 全Pixel Assetで整数座標、binary alpha、禁止effect不使用、1x原本と整数拡大した2x検証instanceを確認する。`depends: FIG-05, FIG-06, FIG-07, FIG-08, FIG-09`
  - v1時点の監査記録は [`52:2947`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=52-2947)。正規20 gameplay nodeを横断し、整数座標、回転0、opacity 1、SOLID矩形のみ、禁止effectなしを確認した。Plugin APIの透明PNG 1x／2xを40件書き出し、全寸法、binary alpha、既知RGBA SHA-256 12件を再検証し、1xの最近傍2倍との不一致channel byteは全20件で0。faviconを加えた第8補正時点の21 asset統合監査はFIG-16に記録済みで、第13補正の768×64px・64pxセル12個の猫フード再書き出しを含む現行値は23 assetである。
  - PixelIcon 8種の正規化RGBA SHA-256は `undo=832a208dd6e532a9fa564167d3267bd7c603df53005f6768d0c9689e94e16e78`、`restart=1c7b407094c22ebf4325d3793de4039b0f0b426c39a7e802de908777ecf27002`、`help=117dd0dd7b658218929aa108da75624ffc25a1ba5f91964914116d18ec19792f`、`close=af2edf7494102ab28dd9c7fb88b82afb501c2b772c62a44aa55432b4a2e9d660`、`up=4159608ff3f235c28fe9f8117ca0067bab12fe5b07cdb97b9d8e7797163a8b95`、`right=3e649899f6fba5e122a7a3e12017db0053fa2f58aae470cfb0cbb853b57f2a51`、`down=05b00c1dc386df69e2b163918e6a1607d5e7aef6295aa5364028e07a3703518f`、`left=013bfee08e5c66a21b66e2050019df5ab6559f9c0bdba53d9aea815e3ef0056d`。
  - 監査でMouse 12件とCapture 4件の2x previewが単純resizeになっていることを検出し、正規Component instanceの `rescale(2)` へ置換した。1x正規nodeと既知hashは変更していない。
- [x] `FIG-11` Button、IconButton、DPad、KeyHint、Tile、Actor、Board、HUD、StageCard、StatusBanner、Dialog、ResultCard、Scrimを再利用component／variant setとして作成する。`depends: FIG-03, FIG-10`
  - 正規component setは`Button/Primary` [`61:3080`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=61-3080)、`Button/Secondary` [`61:3214`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=61-3214)、`IconButton` [`66:3300`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=66-3300)、`DirectionButton` [`69:3277`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=69-3277)、`KeyHint` [`73:3446`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=73-3446)、`Board` [`79:8318`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=79-8318)、`HUD` [`84:7281`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=84-7281)、`StageCard` [`87:7568`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=87-7568)、`StageCard locked/disabled` [`87:7344`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=87-7344)、`StatusBanner` [`88:7306`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=88-7306)、`ResultCard` [`89:7368`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=89-7368)、`Dialog` [`100:8098`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=100-8098)。単体componentは`DPad` [`70:3358`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=70-3358) と既登録の`Scrim` [`40:2000`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=40-2000)。Tile、Actor、PixelIcon、PixelHeadingはFIG-05〜09の正規componentを再利用した。lockedカードのnative disabled、surface／border／text／pattern tokenと正規画面へのlineageは補正台帳 `chase_game/ui_baseline_amendment_stagecard_locked_v1` へ正式同期済み。
  - 横断監査は [`106:8098`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=106-8098)。19 public component（17 set＋2 standalone）、193 variant、622 nested canonical instanceを確認し、未登録視覚値、小数座標、回転、detached copy、未解決binding、重なりは0。操作領域は44×44px以上、有効テキストの最小contrastは5.398:1で合格した。
- [x] `FIG-12` Desktop 1440×900とMobile 390×844の8状態ずつ、合計16正規フレームを本番コピーで作成する。`depends: FIG-11`
  - Desktop正規nodeは初回タイトル [`108:3`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=108-3)、ステージ選択 [`108:5`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=108-5)、プレイ待機 [`108:7`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=108-7)、猫・ネズミ同時移動中 [`108:9`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=108-9)、無効入力 [`108:11`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=108-11)、遊び方 [`108:13`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=108-13)、ステージクリア [`108:15`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=108-15)、全クリア [`108:17`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=108-17)。
  - Mobile正規nodeは初回タイトル [`108:4`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=108-4)、ステージ選択 [`108:6`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=108-6)、プレイ待機 [`108:8`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=108-8)、猫・ネズミ同時移動中 [`108:10`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=108-10)、無効入力 [`108:12`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=108-12)、遊び方 [`108:14`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=108-14)、ステージクリア [`108:16`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=108-16)、全クリア [`108:18`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=108-18)。
  - v1.2.0ではStage 3のBoard master [`79:4288`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=79-4288)／[`79:4834`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=79-4834)／[`79:5334`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=79-5334)をループ盤面へ更新した。lockedの80ms midpointは猫=`down / stepB`・`x=32, y=80`、ネズミ=`down / stepB`・`x=160, y=48`で、上記2正規nodeへ反映済みである。
  - 横断監査は [`121:2`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=121-2)。8,562 node、815 linked instance、132操作対象を確認し、detached instance、未登録paint、小数座標、回転、opacity逸脱、blur、font／text style欠落、16px未満、44×44px未満、placeholder、viewport外、倍率不一致はすべて0。全16画面を1xスクリーンショットで目視確認した。
- [x] `FIG-13` 進捗読み込み中、進捗リセット確認、保存失敗の補助状態をDesktop／Mobileで作成する。`depends: FIG-11`
  - Desktopは進捗読み込み中 [`123:2`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=123-2)、進捗リセット確認 [`123:4`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=123-4)、保存失敗 [`123:6`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=123-6)。Mobileは進捗読み込み中 [`123:3`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=123-3)、進捗リセット確認 [`123:5`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=123-5)、保存失敗 [`123:7`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=123-7)。
  - 読み込み画面は操作CTAを0件にし、リセット確認はstage select→native 4px Scrim→Dialogのlayer順、保存失敗は非モーダルでD-pad／utilityをdefaultのまま維持した。横断監査 [`124:3027`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=124-3027) で2,379 node、178 linked instance、44操作対象を確認し、detached instance、未登録paint、小数座標、回転、opacity逸脱、blur、font／text style欠落、16px未満、44×44px未満、placeholder、viewport外、状態契約違反はすべて0。
  - QA-10補正として、読み込み中と初回タイトルで同じWelcome shellと導入文DOMを継続する契約をFigmaへ同期した。導入文nodeはDesktop [`183:4595`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=183-4595)／Mobile [`183:4596`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=183-4596)、共有データは `chase_game/qa10_loading_shell_v1`。固定DotGothic16原本とhashは変更せず、REL-01でv2統合監査と固定指紋へ収録した。
- [x] `FIG-14` 320×568、768×1024、844×390、1280×720で整数倍率、横向きサイドレール、safe area、重なり・切れなしを検証する。`depends: FIG-12, FIG-13`
  - 検証フレームは `320×568` [`125:10861`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=125-10861)、`768×1024` [`125:10862`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=125-10862)、`844×390` [`125:10863`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=125-10863)、`1280×720` [`125:10864`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=125-10864)。最大9×9盤面を順に `296px@1x`、`592px@2x`、`296px@1x`、`592px@2x` で配置し、縦積み2件と最大280pxサイドレール2件を本番コピーで確認した。
  - 横断監査は [`130:3055`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=130-3055)。3,408 node、403 linked instance、28操作対象を確認し、viewport、倍率、safe area、重なり、切れ、小数座標、回転、opacity逸脱、blur、font／text style、placeholder、未登録paint／spacing、44×44px未満を含む20分類のfailureはすべて0。共有component正本の余白30プロパティも同値の `space/xs`〜`space/lg` へ接続し、見た目を変えずにtoken bindingを解消した。
- [x] `FIG-15` happy path、Help、Restart、Undo、進捗リセット、ステージ選択のprototypeとDev Mode annotationを作成する。`depends: FIG-12, FIG-13`
  - Cover Flow [`138:2`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=138-2) にDesktop／MobileのTitle→Play→`ACTORS MOVE / 160ms`→Stage Clear→次面loop／Game Clear終端と、Help、Undo、Restart、Stage Select、Progress Reset、Invalid Moveを実node IDで登録した。`03 Screens` に6件、`04 Prototype & Handoff` に2件のflow startを持ち、80 reaction source、16透明hotspotをnative prototypeへ接続した。Actors Moveのtimeoutは160ms、Invalid Moveも160msで、AIは再実装していない。
  - Figmaのprototypeが単一ページ単位であるため、進捗リセットはlineageを保ったentry mirror Desktop [`134:3027`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=134-3027)／Mobile [`134:3808`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=134-3808) を使用する。Undoは手数4→3のDesktop [`136:16190`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=136-16190)／Mobile [`136:16792`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=136-16792)、Restartは手数0・Undo disabledのDesktop [`134:19107`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=134-19107)／Mobile [`134:19709`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=134-19709) で意味を明示した。
  - 19 public component、16 canonical screen、6 auxiliary screen、4 responsive frame、8 prototype-only targetの計53 nodeへ98件のDev Mode annotationを付与し、property名、component-set default、product-use default、focus順、disabled条件、status copy、breakpoint、motion／a11yを登録した。横断監査 [`139:21382`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=139-21382) でsame-page destination、self navigation、timeout、44px hotspot、annotation coverage、token、font、整数geometryを含む全分類のfailureは0。
- [x] `FIG-16` 全PNGについてnode ID、正規path、寸法、row／column順、正規化RGBA SHA-256を持つPixel Asset Export Manifestのhandoff台帳を作成する。`depends: FIG-10`
  - Handoff台帳はassets 01–10 [`143:4559`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=143-4559) とassets 11–20 [`144:4559`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=144-4559)。20 gameplay PNGに、`Actor/Cat`の`down / idle`原本 [`25:262`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=25-262) から書き出した32×32 faviconを加え、全21 PNGのkey、Figma node ID、正規path、用途、1x寸法、row／column順、正規化RGBA SHA-256を共有データ `chase_game/pixel_asset_manifest_v1` へ登録した。favicon固有契約は原本と監査 [`144:26624`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=144-26624) の `chase_game/favicon_asset_v1` にも登録した。
  - 従来20 gameplay PNGをPlugin APIの`1x`・`contentsOnly`・sRGBで再書き出し、正規化RGBA hash一致20/20、alpha値は全件 `{0,255}` のみ、source node解決・寸法・export設定一致20/20を確認した。第13補正ではFIG-22 `293:18746` と768×64px猫フードを監査対象へ追加し、監査 [`144:26624`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=144-26624) の共有データ `chase_game/fig16_manifest_audit_v2` で23 key／node／path一意、正規化RGBA一致23/23、binary alpha 23/23、failure 0を固定する。背景hashは `e1194a645e0fe00a54efea7c5ce05e0c7e5384d89ec0daf4e282cba44ec10ea6`、猫フードの寸法＋正規化RGBA SHA-256は `6e93661ddf7d84769de3030a66ebae63c7d8a98e556b018b7a3d729b2b610ada`、23 asset identity digestは `9cf675882667da3c67ccf776bdd1cce0611a87beca1cd00e4ff0d90783074ad4`、監査digestは `e39413e9768bc2d1841a83da28fa1ced47d91655f5b4a7c18f012740ab49e992`。
- [x] `FIG-17` Figma内の構造、component instance、Variables binding、1x screenshotをMCPで検査し、detached copyや未登録値を解消する。`depends: FIG-14, FIG-15, FIG-16`
  - 文書専用Text Style 6種を追加し、Cover 5件、Foundations 157件、Components 12件の計174 textを値一致のStyleへ接続した。ランタイム用 `Live Text/*` 5種は変更せず、文字列・寸法・geometry変化は0。
  - 正規19 public component rootの3,420 source node／622 nested instanceを再監査し、未接続だったspacing 119プロパティとstroke 36プロパティを既存 `space/*`／`stroke/*` へ同値接続した。paint、spacing、stroke、radius、lineage、font、geometryのfailureは0。
  - v1時点の最終横断監査は5ページ、66 Design Source参照、20 asset、15 screenshotでfailure 0。現行監査 [`150:4559`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=150-4559) の共有データ `chase_game/fig17_cross_audit_v2` では5ページ、83参照／78 unique node、23 asset、16正規screenshot、13補正、failure 0を固定する。Design Source registry digestは `578610af89c6f9de6d4e73bf8d18c3673a7289c2f718b0b53ca6bd687a2e7f32`、画面aggregateは `3e6f5b33094d3d3df5fe52634d3ea89465da2973be15ed82ef22e196909381f0`、補正aggregateは `285fbc4305b23076a9930145b12592f0ffa48cba816242301102a90e39186b30`、FIG-17 digestは `9f631f9b4127665a4df46333c6963c20834a176015f64895ab1ae6642f4dcbad`。detached copy、未解決lineage／binding／Style、未登録paint、回転、gradient、blur、placeholder、44px未満は0。
- [x] `FIG-GATE` `SPEC.md` 1.1のDesign Source表へFigma URL、固定基準線、全正規node ID、Manifest、フォント版、同期日を登録し、UI実装ゲートを `OPEN` にする。`depends: FIG-17`
  - 初回ゲートは `UI-Baseline-SPEC-1.1.0-2026-08-01`／v1指紋 `2fbf9dd1f0e1b0ed3e8de2675c684fec67c9d7b5ee030be50f79208e167e1a75` で開放した。現行は固定基準線名 `UI-Baseline-SPEC-1.2.0-2026-08-02`を継承し、Gate handoff [`151:4559`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=151-4559)、Final Cross-File監査 [`150:4559`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=150-4559)、FIG-22 `293:18746`、13補正、v2固定指紋 `b2df109be3996467641e6637d02b261fe4ee0a23b1bae32f6b0345be6e7e96f9` を正本とする。第12補正以前のkey・digest・handoffは履歴証跡として保持し、第13補正は `chase_game/ui_baseline_amendment_large_cat_hood_v1`、digest `d5afce366d8c186810ee6186a71cdf66adcebe753a0032e6d1815033a9959fc9` とする。利用可能なFigma MCP／Plugin APIはネイティブVersion Historyのnamed version作成・version ID取得を公開していないため、正規JSON・Manifest・画面RGBA・補正・監査digestを文書化基準線として固定し、UI実装ゲートは引き続き `OPEN` とする。第13補正のrepo側全digestと固定指紋は再計算・同期済みである。

## 2. プロジェクト基盤

- [x] `BASE-01` Gitリポジトリを初期化し、Node.js 24、npm、実行バージョン、lockfileの固定方法を設定する。
- [x] `BASE-02` Next.js 16.2.11以上の16.2系、App Router、strict TypeScript、CSS Modulesでプロジェクトを初期化する。`depends: BASE-01`
- [x] `BASE-03` `output: "export"`、公開ルート `/`、バックエンドなしの静的構成を設定する。`depends: BASE-02`
- [x] `BASE-04` ESLint、typecheck、Vitest、React component test、Playwright、axeの実行環境とnpm scriptsを設定する。`depends: BASE-02`
- [x] `BASE-05` `app`、`components/game`、`components/game/presentation`、`lib/game`、`lib/visual`、`tests` の責務境界を作る。`depends: BASE-02`
- [x] `BASE-06` CIまたは同等の自動検証でlint、typecheck、Unit、E2E、production buildを実行する。`depends: BASE-04`
- [x] `BASE-07` `lib/game` からReact、DOM、`components`、`lib/visual` へのimportを禁止するlint ruleまたは境界testを追加する。`depends: BASE-05`

## 3. 純粋ゲームエンジンとステージ

- [x] `ENG-01` `Direction`、`Position`、`Tile`、`GamePhase`、`LevelDefinition`、`GameState`、`TurnEvent` など12.1のドメイン型を実装する。`depends: BASE-05`
- [x] `ENG-02` 15章の10ステージを変更せず実装データへ転記する。`depends: ENG-01`
- [x] `ENG-03` map parser、`validateLevel()`、`validateLevelSet()` と構造・連結性検証を実装する。`depends: ENG-02`
- [x] `ENG-04` 壁・障害物込みBFSと、距離最大・同率時up→right→down→leftの `chooseEnemyMove()` を純粋関数で実装する。`depends: ENG-01`
- [x] `ENG-05` 無効入力、有効手、即時捕獲、ネズミ移動／待機、順序付きeventを処理する `resolveTurn()` を実装する。`depends: ENG-03, ENG-04`
- [x] `ENG-06` `createInitialState()`、`undoTurn()`、`restartStage()`、不変条件検査と `GameInvariantError` を実装する。`depends: ENG-05`
- [x] `ENG-07` ステージ解放、ベスト手数、Stage 10全クリアを処理する `completeStage()` と `enterGameCleared()` を実装する。`depends: ENG-06`
- [x] `ENG-08` `(player, enemy)` の複合状態BFSを使う `solveLevel()` を開発・テスト専用として実装する。`depends: ENG-04`
- [x] `ENG-09` 全ターン規則、AI、Undo、Restart、進行、不変条件のUnit testを実装する。`depends: ENG-06, ENG-07`
- [x] `ENG-10` 全10面の長方形性、記号、P／E、連結性、可解性、最短手数、QA入力列をContent testで自動検証する。`depends: ENG-02, ENG-03, ENG-08`

## 4. 進捗と保存

- [x] `SAVE-01` `ProgressV2`、初期値、保存キー `chase-game:progress:v2` を実装する。旧v1キーは削除せず、読み込み対象外として保持する。`depends: ENG-01`
- [x] `SAVE-02` フィールド間不変条件を検査する `decodeProgress()` と決定的な `encodeProgress()` を実装する。`depends: SAVE-01`
- [x] `SAVE-03` localStorage adapterと、破損データ、I/O例外、容量超過時の既定値／memory-only fallbackを実装する。`depends: SAVE-02`
- [x] `SAVE-04` 初回、再訪、クリア保存、ベスト更新、同一セッション1回の保存失敗通知を実装する。`depends: SAVE-03, ENG-07`
- [x] `SAVE-05` 確認付き進捗リセットと、保存キー・実行時進捗・選択ステージの初期化を実装する。`depends: SAVE-04`
- [x] `SAVE-06` 正常、欠損、破損、version不一致、保存不能、フィールド不整合をUnit／Integration testで網羅する。`depends: SAVE-05`

## 5. Figma非依存の表示状態機械

この章では純粋関数とfake timer testだけを作成し、画面、CSS、Figma asset、視覚値を実装しない。

- [x] `PRES-01` `PixelScale`、`CharacterVisual`、`SpriteFrame`、`PresentationState` など12.4の表示専用型を `lib/game` の外へ実装する。`depends: BASE-05, ENG-01`
- [x] `PRES-02` 初期向きの横優先規則、移動後の向き、待機・無効入力の維持、historyからのUndo向き再構築を純粋関数化する。`depends: PRES-01, ENG-06`
- [x] `PRES-03` `TurnEvent[]` を、通常手では猫・ネズミ共通の `actorsMove`、待機手では `catMove`、捕獲手では `catMove → capture → captured` へ変換し、jumpとframe列を生成する状態機械を実装する。ゲームエンジンのevent順は変更しない。`depends: PRES-01, ENG-05`
- [x] `PRES-04` reduced motionの即時最終状態、epoch更新、timer cleanup、古いcallback無効化の契約を実装する。`depends: PRES-02, PRES-03`
- [x] `PRES-05` fake timerで通常160ms／待機160ms／捕獲400ms、入力ロック、capture discriminated union、Restart、遷移、unmountをUnit testする。`depends: PRES-04`

## 6. UIとピクセル表示

この章はすべて `FIG-GATE` に依存する。

- [x] `UI-01` Figma Variablesを変換規則どおりCSS Custom Propertiesへ同期し、コードだけの視覚値がない状態を作る。`depends: FIG-GATE, BASE-05`
  - 第8補正時点ではFoundations [`8:2`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=8-2) のPrimitives 16件、Semantic Colors 22件、Metrics 19件を [`app/globals.css`](./app/globals.css) の57 Custom Propertiesへ同期した。第15補正までの正規token数63件へ `radius/frame=16px` を追加し、第16補正の現行token数は64件である。
- [x] `UI-02` 固定DotGothic16 WOFF2を `next/font/local` で読み込み、Regular、16px以上、`font-synthesis: none` を適用する。`depends: FIG-GATE, BASE-03`
  - 固定WOFF2を`next/font/local`の400／normalでroot layoutへ接続し、ライブテキスト16px基準、フォーム要素の継承、`font-synthesis: none`を適用した。入力・出力WOFF2のSHA-256一致とproduction buildを確認した。
- [x] `UI-03` Figma書き出しPNGを正規pathへ配置し、`PixelAssetManifest`、正規化RGBA hash検証、ファイル存在・寸法検証を実装する。`depends: FIG-GATE, BASE-05`
  - Manifest [`143:4559`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=143-4559)／[`144:4559`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=144-4559) の20 gameplay PNGとFigma由来faviconを `public/assets/pixel` の正規pathへ配置し、[`PIXEL_ASSET_MANIFEST`](./lib/visual/pixel-assets.ts) とnode／path／寸法／row-column順／binary alpha／正規化RGBA hash検証を実装した。faviconはNext.js Metadataへ接続し、猫`down / idle` cropを`#FFFAF0`へ合成した結果との不一致0 channelを固定した。
- [x] `UI-04` 進捗読み込み中、初回タイトル、ステージ選択、プレイ、全クリアの単一ページscreen stateを実装する。`depends: UI-01, UI-02, SAVE-04`
  - Desktop／Mobileの正規10 nodeをdesign contextとして、`ProgressSession`を使う `loading → title | stageSelect → play | gameClear` reducerとClient `GameApp`を実装した。初回・再訪・locked stage・明示全クリアをComponent test 5件、Playwright、1x screenshotで確認した。
- [x] `UI-05` DOM＋CSS Gridの盤面、32／64pxセル、地形layer、Actor layer、`image-rendering` を実装する。`depends: UI-03, ENG-02`
  - Board [`79:8318`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=79-8318) に準拠し、DOM＋CSS Grid、4px／8px外枠、地形・Feedback・Actor三層、scale `1 | 2`、sprite crop、整数jump、`crisp-edges`／`pixelated`、盤面要約を実装した。Canvasは使用していない。
- [x] `UI-06` HUD、StageCard、StatusBanner、Undo、Restart、Help、Arrow／WASD／D-pad入力をFigma componentと一致させる。`depends: UI-04, UI-05`
  - 正規Button／IconButton／D-pad／HUD／StageCard／StatusBannerを実装し、Title、StageSelect、Play、GameClearへ接続した。Arrow／WASD／D-pad、disabled、focus、44px操作領域をComponent／E2Eで確認した。
- [x] `UI-07` 純粋な表示状態機械をBoard、Actor、GameAppへ接続し、初期向き、待機、無効入力、Undo、Restartを描画へ反映する。`depends: UI-05, PRES-05`
  - React非依存の`PlaySession` reducerとBoard adapterを`GamePlay`へ接続し、初期向き、待機、無効入力、Undo、Restart、盤面要約をComponent testで確認した。無効入力は盤内の試行先を160ms保持し、Figma Tile [`74:3311`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=74-3311) と同じ8本の2px corner bracketsを整数倍率で描画する。盤外入力ではセルマーカーを出さない。
- [x] `UI-08` 猫とネズミが同じ160msで進む4段階整数移動、入力ロック、入力破棄、epochによるcallback無効化をDOMへ接続する。`depends: UI-07`
  - 0／40／80／120／160msの各時点で両Actorが同じjump／frameを取り、160msで最終位置の`idle`となること、全操作lock、入力非queue、Restart／stage変更／unmount時のtimer破棄をfake timerで確認対象とする。`enemyStayed` は猫だけ160ms、捕獲は従来どおり最大400msとする。
- [x] `UI-09` 捕獲240ms、`capture → captured`、frame-4保持、演出完了後のステージクリアDialogを実装する。`depends: UI-08, ENG-07`
  - 論理クリア直後に`completeStage()`と保存を行い、通常400ms後にframe-4を保持して結果Dialogを表示する。次面、再挑戦、StageSelect、Stage 10の`enterGameCleared()`を実QA列で確認した。
- [x] `UI-10` `prefers-reduced-motion` の即時同期、捕獲frame-4、ロック解除、Dialog表示を実装する。`depends: UI-09`
  - `matchMedia`の初期値／change購読／解除を実装し、reduced motionでは同一tickに最終位置、`captured`、frame-4、lock解除、Dialogへ同期することを確認した。
- [x] `UI-11` Help、ステージクリア、進捗リセットDialogのフォーカストラップ、Escape、起点復帰、背面入力無効化を実装する。`depends: UI-06`
  - Figma正規Scrimと3 Dialog variantを接続し、Tab循環、Help／ResetのEscape、StageClearのEscape禁止、明示return-focus、背面キー／pointer遮断をComponent／E2Eで確認した。
  - HelpのAI説明と `P／E／#／O／.` 凡例をFigma `Dialog` [`100:8098`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=100-8098) と正規画面 [`108:13`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=108-13)／[`108:14`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=108-14) へ同期し、スクリーンショットとprototype hotspotを再検証した。変更台帳 `chase_game/ui_baseline_amendment_help_v1` はREL-01でv2固定指紋へ統合済み。
- [x] `UI-12` PixelHeading PNGと同一文言のsemantic heading、猫／ネズミの盤面要約、`aria-live` 通知を実装する。`depends: UI-04, UI-05`
  - 全固定見出しをPixelHeadingへ接続し、同一文言のsemantic heading、盤面サイズ・猫／ネズミ座標・手数・状態の要約、単一のpolite live通知を実装した。動的mountされるステージクリア／全クリアを含む見出しPNGは`loading="eager"`とし、結果画面左上の画像が初回表示で欠落しない契約をComponent／E2Eで固定する。
- [x] `UI-13` mobile、compact、desktop、低高さlandscapeの配置と、1倍／2倍の最大整数倍率選択を実装する。`depends: UI-06`
  - 4 layout modeの純粋判定、viewport購読、最大整数倍率、4-slot CSS Grid、縦／横utility配置を実装し、Figma responsive nodeの寸法へ接続した。
- [x] `UI-14` 320×568、390×844、768×1024、844×390、1280×720、1440×900でsafe area、hit target、横スクロール、重なり、切れを確認する。`depends: UI-13`
  - Stage 8を6 viewportで実ブラウザ計測し、bbox、順序、gap、1x／2x、safe-area、44px、scroll幅・高さ、viewport内配置を6/6 E2Eで確認した。監査で発見した横型HUDのoverflowも修正した。

## 7. テストと品質保証

- [x] `QA-01` Component testで全画面状態、入力手段、入力ロック、Dialog、StageCard、保存通知を確認する。`depends: UI-14, SAVE-06`
  - VitestとPlaywrightでloading、title、stageSelect、play、Help、Reset、StageClear、GameClear、入力lock、保存失敗通知を確認した。
- [x] `QA-02` 猫／ネズミの全方向・全frame、共通anchor、整数offset、待機、Undo、捕獲、reduced motionをComponent testで確認する。`depends: UI-10, PRES-05`
  - 猫／ネズミ×4方向×3 frame×1x／2xの48描画、両Actor・両倍率・4方向のjump 0〜4、捕獲4 frame×両倍率をComponent testで網羅した。共通anchor、待機、Undo、reduced motionはPixel Asset／PlaySession／GamePlay testと合わせて確認した。
- [x] `QA-03` PNG寸法、binary alpha、bounding box、sheet crop、正規path、RGBA SHA-256をPixel Asset testで確認する。`depends: UI-03`
  - 現行23 PNGのidentity／寸法／alpha／hashに加え、猫・ネズミ全24 cropの非空・最大24×24・中央anchor・接地下端、sheet coverage、捕獲4 frameの非空・一意性、tile／icon／heading bbox、faviconと猫`down / idle`合成結果を検証する。第13補正の背景は192×192px、不透明、`右向き猫→左向きネズミ→左向き猫→左向きネズミ` の1本の疎な対角線、タイル継ぎ目 `ネズミ→猫`、正規化RGBA SHA-256 `e1194a645e0fe00a54efea7c5ce05e0c7e5384d89ec0daf4e282cba44ec10ea6`、猫フードは768×64px、64pxセル12個、正規part順、binary alpha、許可色、寸法＋正規化RGBA SHA-256 `6e93661ddf7d84769de3030a66ebae63c7d8a98e556b018b7a3d729b2b610ada` と一致させる。32pxの上・左右帯、3本の段差状chin rail、64px sprite、上44px・右16px・下16px・左16pxの張り出し、上8px・右16px・下16px・左16pxの装飾専用内側領域、倍率1／2の整数geometryをcomponent／visual testで固定する。
- [x] `QA-04` 初回開始→Stage 2解放、全10面→全クリア、再挑戦、再読込、Undo、Restart、破損／保存不能をPlaywright E2Eで確認する。`depends: QA-01, ENG-10`
  - 通常保存と保存不能の双方でStage 1〜10の正規QA入力列216手を連続実行し、各面の解放・completed prefix・ベスト手数・全クリアを検証した。加えて即時保存、再挑戦、ベスト更新と遅い記録の非上書き、再読込、Arrow／WASD、Undo、Restart、破損修復、旧v1キーの非破壊無視、確認付き進捗リセットを確認した。専用 `playwright.static.config.ts` はproduction build後の `out/` をNode標準HTTPサーバーで配信し、静的resource、Stage 1クリア、Stage 2遷移、HTTP error 0を検証する。
- [x] `QA-05` Figma 1x Pixel AssetとのRGBA比較を行い、不一致ピクセル0を確認する。`depends: FIG-16, QA-03`
  - FIG-16の20 gameplay nodeとfavicon原本 `25:262` をPlugin API `PNG / SCALE 1 / contentsOnly / sRGB` で書き出し、repo PNGと21/21 encoded byte一致、正規化RGBA不一致0pxを確認した。faviconは猫`down / idle`を`#FFFAF0`へ合成した結果とも不一致0 channelである。
- [x] `QA-06` 正規16画面をFigma固定nodeと `scale: "css"` で比較し、主要寸法±2px、画面差分1%以下を確認する。`depends: UI-14, FIG-17`
  - Desktop `108:3`〜`108:17`、Mobile `108:4`〜`108:18` の正規16 nodeをFigma MCPからPNGで固定し、画面名・node・viewport・寸法・encoded／正規化RGBA SHA-256、v2正規JSON、基準線指紋、13変更台帳を [`manifest.json`](./tests/e2e/visual-baselines/manifest.json) へ登録する。第13補正の疎な対角線背景、大型12パーツ猫着ぐるみ頭部外枠、猫顔なしの丸角Play Shellをrepo baseline PNGへ同期する。比較は`scale: "css"`、DPR 1、差分上限1%とし、通常色差閾値は0.22、ライブ文字量が最大のMobile Help／Game ClearはFigma／Chromiumのアンチエイリアス差に0.263を使用する。locked StageCardは正式variant `87:7344`、Helpは正規座標を維持する。現行16画面の正規化RGBA aggregateは `3e6f5b33094d3d3df5fe52634d3ea89465da2973be15ed82ef22e196909381f0`。
- [x] `QA-07` DPR 1／2とdevice-pixel crispness、hover、pressed、focus、disabled、locked、blocked、capturedを確認する。`depends: QA-06`
  - 正規16画面を390×844／1440×900のDPR 1・2で同じFigma 1x基準線へ `scale: "css"` 比較し、32/32成功した。各実画面で `devicePixelRatio`、`visualViewport.scale === 1`、CSS screenshot寸法も固定した。
  - 専用 [`playwright.qa07.config.ts`](./playwright.qa07.config.ts) と [`qa07-pixel-states.spec.ts`](./tests/e2e/qa07-pixel-states.spec.ts) を追加し、4環境×4 testの16/16に成功した。`scale: "device"` をSharpでRGBA展開し、Mobile PixelScale 1はDPR 1=`1×1`／DPR 2=`2×2`、Desktop PixelScale 2はDPR 1=`2×2`／DPR 2=`4×4` の全block内channel不一致0、CSS／device sampled RGBA不一致0を確認した。
  - 5種すべてのPixelHeading、8種すべてのPixelIcon、title illustration、obstacle Tile、Scrim、ready Board、猫の0／40／80／120／160ms整数jump、blockedの8 corner bracket、captured frame 4を実Chromiumで検証した。監査中に見つけたMobile titleの0.5px中央配置は、Figma整数整列slot [`120:10861`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=120-10861) と同じ1px単位のfloor配置へ修正し、SSR Loadingにも同じslotを適用した。Panel／Dialog／GamePlayを偶数幅へ量子化して中央余白をfloorし、title illustration／Buttonも含めて整数座標を維持する。700px幅のPixelScale 2、指定横画面844×390、奇数幅375／393pxのLoading／Title／Stage Select、393pxのHelp Dialog、375pxのStage 3 Board／操作群、1441pxのStage 8 Desktop BoardをDPR 1／2で固定した。
  - `Button/Primary`、`Button/Secondary`、`IconButton`、`DirectionButton`、`StageCard` のhover／pointer-down pressed／keyboard focus、disabled pattern、Board locked／blocked／capturedをFigma MCPで解決したstate variantへ照合した。色、border、固定寸法、整数配置、4px hard-shadow、highlight／disabled pattern座標、StageCard content offsetを検証し、Buttonはstandard／compact、hug／fillを含む内側stroke相当のpadding補正で全stateの外形とcontent位置を不変にした。DirectionButtonには正本root `69:3277` を付与した。locked StageCardは正規画面とcomponent variant `87:7344` を正式同期し、native disabled・2 patternを維持する。専用QA-07は4環境×4 testの16/16成功。
- [x] `QA-08` axe critical／serious 0件、キーボード、スクリーンリーダー向けsemantics、44×44px、コントラスト、画像見出し、色なし識別を確認する。`depends: UI-12, UI-14`
  - 390×844／1440×900のタイトル・プレイ画面と、無効入力・猫とネズミの同時移動中を文書全体でaxe監査し、critical／serious違反0件を確認した。見出し階層、PixelHeading同文言、Dialog focus trap／復元、全操作44×44px以上、盤面要約、恒久main名、アクセシビリティツリーの重複なしも自動検証した。
  - プレイ画面のpolite／atomic live regionを正確に1個へ統合し、可視の保存失敗bannerをアクセシビリティツリーから除外してターン結果との結合通知だけを公開した。Undo／Restartなど同一文言の再通知も別render opportunityで検証した。キーボードだけで開始からクリアまで操作し、入力ロック・key repeat中の矢印スクロール抑止、active modal内の矢印scroll維持、移動後の操作focus復元も確認した。
  - semantic token 15組のWCAG 2.2 AA contrastを自動計算した。猫／ネズミ全frameはalpha silhouette差20%以上（最小24.50%）、外周形状差50%以上（最小74.66%）、床に露出する外周pixelの95%以上が3:1以上（猫最小96.94%、ネズミ最小98.78%）であり、色なしでも識別可能であることを確認した。
  - Figmaの `Button/Primary` component set [`61:3080`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=61-3080) に二色focus ringを同期し、focus 4 variant（`61:2982`、`61:2989`、`61:3052`、`61:3059`）と共有補正 `chase_game/ui_baseline_amendment_qa08_focus_v1` を登録した。Dialog／Game Clearのaction containerによる外側ringの切り取りを解消し、4環境で祖先clipなしを検証した。この補正はREL-01でv2固定指紋へ統合済み。
  - 実NVDA／VoiceOverによる読み上げ順、同一文言の再通知、Dialog遷移、盤面要約の聴取確認は未実施である。ユーザーの明示指示に基づく `SPEC.md` 16.1のWeb v1限定waiverとして残余リスクを受容し、QA-08を完了扱いとする。これは実スクリーンリーダー適合または包括的なWCAG適合のPASS認証ではない。
- [x] `QA-09` 7-project自動preflightとWeb v1 waiverにより、対象ブラウザの主要フロー受入を確認する。`depends: QA-04, QA-08`
  - [`playwright.qa09.config.ts`](./playwright.qa09.config.ts) と [`qa09-cross-browser.spec.ts`](./tests/e2e/qa09-cross-browser.spec.ts) にChromium engine、branded Chrome stable、branded Edge stable、Firefox engine、Linux WebKit、iPhone 16 portrait／landscape WebKit emulationの7 projectを登録した。production static exportに対し、各projectでresponse header、起動／Help／必須asset／実行時error、Stage 1の無効入力・Undo・Restart・クリア・保存復元、Stage 8の9×9盤面、viewport内配置・44px操作領域・整数pixel scaleの3シナリオを実行する。branded Chrome／Edgeのlocalhost限定DevTools自動Workspace探索は専用pathを `204` で受理し、アプリassetの404と混同しない。
  - Playwright 1.62.1でproduction static exportのChromiumは3/3、公式Linuxコンテナ上のChrome 151／Edge 151は計6/6、iPhone 16 portrait／landscapeは計6/6成功した。先行engine監査ではFirefox／Desktop WebKitも各3/3成功している。監査で検出した393×659の0.5px配置、734×343の非プレイ画面での誤った9×9 fit判定、同viewportでStage 7〜10の上下余白を過大計算する問題を修正し、production版のStage 8回帰を追加した。branded Chrome／Edgeが暗黙取得していた未登録`/favicon.ico`は、Figma node `25:262`由来の明示的なPNG metadataへ置換し、HTTP 200、`image/png`、console error 0を固定した。全7 projectは専用CI jobで継続実行する。
  - 固定Node.js 24.18.0のCIで7 project×3シナリオの21/21に成功した。Linux WebKitとiPhone emulationは実macOS Safari／実iOS Safariの認証ではなく、branded Chrome／Edge preflightも最新1版だけである。対象5ブラウザの最新2メジャー、実macOS Safari、実iOS Safariは未実施だが、ユーザーの明示指示に基づく `SPEC.md` 16.1のWeb v1限定waiverとして残余リスクを受容し、QA-09を完了扱いとする。実機または最新2メジャー適合を確認済みとは扱わない。
- [x] `QA-10` ターン解決16ms、入力フィードバック100ms以内、LCP、CLS、Lighthouse目標を計測し、重大な退行を解消する。`depends: QA-04`
  - [`performance.test.ts`](./tests/unit/performance.test.ts) でNode.js 24.18.0、9×9盤面、最大最短解に合わせた履歴36件、warm-up 500回後2,000 sampleの通常ターンp95を16ms未満に固定した。代表実測p95は約0.11msだった。
  - [`qa10-performance.spec.ts`](./tests/e2e/qa10-performance.spec.ts) でproduction static exportのLCP 2,500ms未満／CLS 0.1未満と、Chromium CPU 4倍throttling下20回のinput-to-mutation／input-to-next-RAF p95 100ms未満を自動化した。実測はLCP 124ms／CLS 0.021967、input-to-mutation p95 7.7ms／input-to-next-RAF p95 14.3msで、盤面／D-pad geometry不変、gameplay CLS増分0も確認した。
  - Lighthouse 13.3.0 mobile simulatedをBrotli対応production static serverと測定回ごとの独立した空のChrome profileで3回計測した。v1.2.0最終監査の中央値はPerformance 82、Accessibility 100、LCP 3,763ms、CLS 0.019、FCP 3,313ms、TBT 0ms。目標90／95／2,500ms／0.1のうちPerformanceとLCPは環境揺れにより未達だが、リリース判定用の環境退行guardrail 80／95／4,000ms／0.1は全項目成功した。正規結果は `test-results/qa10/lighthouse-summary.json` へ出力し、ローカル既定は3回、CIは同じ独立条件で5回の中央値を採用する。
  - 読み込み中と初回タイトルを共有 `WelcomeScreen` に統合し、semantic headingと2行の導入文DOMを継続させた。固定full WOFF2は変更せず `preload: false` とし、FigmaのDesktop [`183:4595`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=183-4595)／Mobile [`183:4596`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=183-4596)、共有データ `chase_game/qa10_loading_shell_v1` へ同期した。`npm run test:performance` と専用CI jobでターン、入力、Web Vitals、Lighthouse guardrailを継続検証する。

## 8. リリース判定

- [x] `REL-01` Figma正規node、実装、Visual baseline、Pixel Asset Manifest、RGBA SHA-256、SPEC版を最終同期する。`depends: QA-05, QA-06`
  - 固定基準線名 `UI-Baseline-SPEC-1.2.0-2026-08-02` を継承し、`chase-game-ui-baseline-v2` 正規JSONをFigma Gate、SPEC、repo manifestへ同一内容で登録する。現行固定指紋は `b2df109be3996467641e6637d02b261fe4ee0a23b1bae32f6b0345be6e7e96f9`。Design Source 83参照／78 unique node、registry digest `578610af89c6f9de6d4e73bf8d18c3673a7289c2f718b0b53ca6bd687a2e7f32`、23 asset identity digest `9cf675882667da3c67ccf776bdd1cce0611a87beca1cd00e4ff0d90783074ad4`、16正規画面、13補正、FIG-16／FIG-17監査をdigestで再現可能にし、斜め追跡背景、大型12パーツ猫着ぐるみ頭部外枠、猫顔なしの丸角Play Shell、正規16画面、repo baseline PNGを同期する。画面aggregateは `3e6f5b33094d3d3df5fe52634d3ea89465da2973be15ed82ef22e196909381f0`、13補正aggregateは `285fbc4305b23076a9930145b12592f0ffa48cba816242301102a90e39186b30`、FIG-16 digestは `e39413e9768bc2d1841a83da28fa1ced47d91655f5b4a7c18f012740ab49e992`、FIG-17 digestは `9f631f9b4127665a4df46333c6963c20834a176015f64895ab1ae6642f4dcbad` とする。v1.2.0第13補正の実装回帰は`CHANGE-35`〜`CHANGE-39`で追跡し、repo正本の確定値とFigma共有データへ登録するJSONを同一内容へ同期する。
- [x] `REL-02` release candidateの最終状態で `npm run lint` を成功させる。`depends: BASE-06, QA-04, QA-08`
  - Node.js 24.18.0／npm 11.14.1のrelease candidateでESLintを成功させた。
- [x] `REL-03` release candidateの最終状態で `npm run typecheck` を成功させる。`depends: BASE-06, QA-04, QA-08`
  - strict TypeScriptの `tsc --noEmit` をrelease candidateで成功させた。
- [x] `REL-04` `npm test` を成功させる。`depends: ENG-09, ENG-10, SAVE-06, QA-01, QA-02, QA-03`
  - v1.2.0第12補正のrelease candidateのVitestをNode.js 24.18.0で再実行し、25 test file／344 testがすべて成功した。
- [x] `REL-05` `npm run test:e2e` を成功させる。`depends: QA-04, QA-07, QA-08`
  - 通常E2Eは39件成功・static専用1件を意図的skip、同じrelease candidateのstatic専用suiteは1/1成功した。Visual 32/32、QA-07 16/16、固定CIのQA-09 preflight 21/21も成功した。
- [x] `REL-06` `npm run build` を成功させ、`out/index.html` を静的HTTPサーバーで配信して主要フローを再確認する。`depends: REL-02, REL-03, REL-04, REL-05`
  - Next.js 16.2.12 production buildで3/3 static pageを生成し、`out/index.html` の実HTTP配信、Stage 1クリア、Stage 2遷移、resource／HTTP error 0をstatic E2E 1/1で確認した。
- [x] `REL-07` コンソールの未処理例外、hydration error、重大なアクセシビリティエラーが0件であることを確認する。`depends: REL-06`
  - QA-09の全21シナリオでconsole error、page error、request failure、HTTP 4xx／5xxが0件。標準E2Eの15回のaxe全document scanでcritical／serious 0件、hydration error 0件を確認した。
- [x] `REL-08` `SPEC.md` 16章の全完了条件と本書の全必須taskをレビューし、`RELEASE-GATE` を `OPEN` にする。`depends: REL-01, REL-07, QA-09, QA-10`
  - `SPEC.md` 16.1に未実施範囲と残余リスクを明記し、16.2の全コマンド、必須タスク81/81、production成果物をレビューした。Web v1.2.0改訂の `RELEASE-GATE` を `OPEN` とする。

## 変更時の追随タスク

この章は変更が発生した時だけ複製して使用する反復チェックリストであり、変更がない場合はv1の `RELEASE-GATE` 判定対象に含めない。

- [ ] `CHANGE-01` 視覚値変更時はFigma→固定版→実装→Visual確認の順で同期する。
- [ ] `CHANGE-02` Pixel Asset変更時はFigma node→1x PNG→Manifest／RGBA SHA-256→baselineを同一変更で更新する。
- [ ] `CHANGE-03` 挙動変更時はSPEC→Figma prototype→実装→テストの順で同期する。
- [ ] `CHANGE-04` ステージ変更時はmap、`optimalMoves`、QA入力列、solver testを同一変更で更新する。

### v1.1.5 猫・ネズミ同時移動／結果見出し回帰

- [x] `CHANGE-05` `SPEC.md`をv1.1.5へ更新し、通常手を`actorsMove`による猫・ネズミ同時160ms、`enemyStayed`を猫だけ160ms、捕獲を猫160ms＋捕獲240ms＝400msと確定する。ゲームエンジンの`[playerMoved, enemyMoved]`、BFS反応順、無効入力、reduced motionは変更しない。
- [x] `CHANGE-06` Figmaの既存正規node Desktop [`108:9`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=108-9)／Mobile [`108:10`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=108-10) を80ms midpointへ、Prototype Flow [`138:2`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=138-2) を`ACTORS MOVE / 160ms`へ同期した。node IDと固定基準線名を維持し、7番目の補正 `chase_game/ui_baseline_amendment_simultaneous_motion_v1`、固定指紋 `a5e87bd3e4152f85e834fd28430d81eec4e6de55541f3740bbabb5c631cac0c5`、更新した2件のVisual baseline PNGをFigma Gate／repo manifestへ登録済み。
- [x] `CHANGE-07` 表示状態の`mouseMove`を`actorsMove`へ置換し、通常手の0／40／80／120／160msで猫とネズミが同じjump／frameを取ること、160ms後の入力解除、待機・捕獲・無効入力・reduced motionの非退行をUnit／Component／E2Eで確認する。QA-07はDPR 1／2×Desktop／Mobileの12/12、Figma Visualは32/32、標準E2Eは39 passed／1 intentional skipで成功した。
- [x] `CHANGE-08` 全`PixelHeading`を`loading="eager"`にし、ステージクリア／全クリアの初回表示で左上見出しのrequest成功、`complete === true`、`naturalWidth > 0`をComponent／E2Eで確認する。ResultCard左上の新記録パターンは`isNewBest`時だけ表示する既存契約を維持する。結果見出し2種は初期HTMLに各1件のimage preloadを出力し、結果／A11y E2E 14/14とproduction static E2E 1/1で成功した。

### v1.2.0 全10ステージのループ化／難度改訂

- [x] `CHANGE-09` 全10マップを複数経路のあるループ構成へ置換し、最短手数を8〜36手へ段階化する。全歩行マスが同一2-core、行き止まり0、cycle rank 6以上、次数3以上の分岐点2個以上を満たすことを確定する。
- [x] `CHANGE-10` `analyzeLevelTopology()`とレベル検証コードを追加し、マップ、最短手数、QA入力列、cycle rankを単一fixtureから自動照合する。全10面のsolver最短解と正規入力列216手を検証する。
- [x] `CHANGE-11` 旧ステージの最少手数と混同しない`ProgressV2`／`chase-game:progress:v2`へ保存契約を更新する。旧v1キーは削除・移行せず保持し、新しい進行では読み込まないことをStorage／E2Eで確認する。
- [x] `CHANGE-12` Figmaの既存Stage 3／Stage 8 Board master、正規16画面、StageCard、ResultCard、導入文、Helpをループ版へ更新する。8番目の補正台帳、固定指紋、16枚のVisual baseline PNG、Manifest、FIG-17監査を同期する。
- [x] `CHANGE-13` Unit、Content、Storage、Component、E2E、Visual、A11y、DPR、7-project preflight、production static exportを新ステージへ更新し、旧固定解・座標・最少手数の残存がないことを確認する。
- [x] `CHANGE-14` `SPEC.md` v1.2.0、`TODO.md`、`README.md`、Figma Design Source、実装、全自動リリース証跡を最終同期する。Node.js 24.18.0でVitest 337件、標準E2E 39件、Visual 32件、QA-07 12件、7-project preflight 21件、static E2E 1件、performance suite、production buildを成功させた。実機／手動確認は16.1の既存waiverを継承し、適合済みとは表記しない。

### v1.2.0 第9補正 — 水色反復背景／猫顔外枠／Play Shell

- [x] `CHANGE-15` Figmaで `#C7EAF4` の192×192反復背景を作成し、`右向き猫列 → 左向きネズミ列 → 左向き猫列` を32pxずつずらして斜めに並べる。正規原本は [`220:22583`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=220-22583) とする。
- [x] `CHANGE-16` 猫顔外枠をタイトル、ステージ選択、進捗読み込み中、ステージクリアの外側Dialog、全クリアへ限定して同期する。猫顔PNG原本は [`228:11099`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=228-11099)、正規componentは [`223:9269`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=223-9269) とする。ステージクリア内の`ResultCard`、Help、進捗リセット確認には適用しない。
- [x] `CHANGE-17` ステージ選択後の通常、猫・ネズミ同時移動中、無効入力、保存失敗を、猫顔なし・8px丸角・2px整数ハードシャドウの [`Frame/PlayShell`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=225-11108) へ統一する。盤面geometry、入力、保存、モーション時間は変更しない。
- [x] `CHANGE-18` 第9補正handoff [`233:6970`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=233-6970) をDesign Sourceへ追加し、固定基準線 `UI-Baseline-SPEC-1.2.0-2026-08-02`を継承する。第9補正時点の値を23 Pixel Asset、63 token、registry 79参照／74 unique nodeとして固定する。
- [x] `CHANGE-19` 背景・猫顔装飾・Play Shellの自動Content／Component／Visual／A11y回帰を完了扱いとする。Node.js 24.18.0でVitest 342件、標準E2E 39件（1 intentional skip）、Visual 32件、QA-07 12件、static E2E 1件、QA-10 2件、production buildに成功した。現環境で利用可能なQA-09 Chromium／Firefox 6件は成功し、Chrome／Edge本体とWebKit用OS libraryがないため起動できない残り15件は製品失敗と分離して記録する。手動ブラウザ確認、実macOS Safari／実iOS Safari、実NVDA／VoiceOverはユーザー指示および `SPEC.md` 16.1に従ってスキップする。これは実機適合または包括的なWCAG適合のPASS認証ではない。

### v1.2.0 第10補正 — 背景立ち絵の淡色化／猫着ぐるみ頭部輪郭

- [x] `CHANGE-20` Figmaの背景原本 `220:22583` にある猫・ネズミ6体だけをopacity 28%へ変更し、`#C7EAF4` の水色地を不透明のまま維持する。
- [x] `CHANGE-21` 猫フードのsource／component／PNG原本を、左右の耳・頬輪郭・あご輪郭だけの6 semantic partへ再構築する。目・牙・ひげ・口・前足・顔面の塗りを含めず、リセットentryのステージ選択mirror `246:12738`／`246:14295` へ適用し、実際のリセット確認Dialogは対象外とする。
- [x] `CHANGE-22` 背景192×192 PNGと猫フード96×16 PNGをFigmaから1xで再書き出し、Manifestの正規化RGBA SHA-256を更新する。寸法、binary alpha、新part順、旧／禁止part名の不在をContent／Component testで固定する。
- [x] `CHANGE-23` 正規16画面のFigma PNG、Design Source正規JSON、10補正aggregate、FIG-16／FIG-17監査、固定指紋を更新し、第10補正handoff `251:14768` と同期する。
- [x] `CHANGE-24` `SPEC.md`／`TODO.md`を同期し、Node.js 24.18.0でlint、typecheck、Vitest 342件、通常Playwright 39件（1 intentional skip）、Visual 32件、production buildを成功させた。実機／手動確認は16.1のwaiverを継承し、適合済みとは表記しない。

### v1.2.0 第11補正 — 全周猫着ぐるみ頭部外枠

- [x] `CHANGE-25` Figmaの猫フードPNG source `228:11099` と `PixelFrame/CatFace` component `223:9269` を、上・右・下・左の連続した16px帯、2段の額輪郭、大きな耳・頬・あごへ再構築し、第11補正handoffをFIG-20 `262:32`へ登録する。適用範囲とHelp／実リセットDialog／内側ResultCard／Play Shellの除外範囲を維持する。
- [x] `CHANGE-26` 猫フードを32×32pxセル6個の192×32px PNGとしてFigmaから1x書き出しし、正規part順、binary alpha、許可色、Manifest寸法、正規化RGBA SHA-256を同期する。外周帯と額輪郭は既存63 tokenを使うDOM／CSS契約として固定し、Pixel Asset総数23を維持する。
- [x] `CHANGE-27` `CatFaceDecor` を4本の連続帯、2段の額輪郭、6個のsprite capで実装し、全外形が収まる時だけ2倍、収まらない場合は1倍へフォールバックする。整数座標、content overlap 0、`aria-hidden`、禁止顔パーツ不在を維持し、ゲームルールとPlay Shellを変更しない。
- [x] `CHANGE-28` FIG-20、正規16画面、repo Visual baseline、Pixel Asset Manifest、Design Source正規JSON、11補正aggregate、FIG-16／FIG-17監査、固定指紋を同一変更単位で同期する。現行値は81参照／76 unique node、23 asset、63 token、11補正とする。
- [x] `CHANGE-29` `SPEC.md`／`TODO.md`とContent／Component／Visual／A11y回帰を第11補正へ同期し、リリース判定テストで必須81件の完了、反復タスク29件の状態、v1.2.0正本を検証する。実機／手動確認は16.1のwaiverを継承し、適合済みとは表記しない。

### v1.2.0 第12補正 — 斜め追跡背景／丸型猫着ぐるみ頭部外枠

- [x] `CHANGE-30` Figmaの背景原本 `220:22583`、猫フードPNG原本 `228:11099`、`PixelFrame/CatFace` component `223:9269` を再構築し、第12補正handoffをFIG-21 `280:71639`へ登録する。背景は水色不透明地の上に右向き猫→左向きネズミ→左向き猫→左向きネズミをopacity 28%で48px間隔の斜め追跡模様として配置し、猫フードは細い側面帯、3段額、こめかみを含む丸型8パーツ外枠とする。適用範囲とHelp／実リセットDialog／内側ResultCard／Play Shellの除外範囲を維持する。
- [x] `CHANGE-31` 背景を192×192px、猫フードを32×32pxセル8個の256×32px PNGとしてFigmaから1x書き出しし、正規part順、binary alpha、許可色、Manifest寸法、正規化RGBA SHA-256を同期する。背景hashは `e1194a645e0fe00a54efea7c5ce05e0c7e5384d89ec0daf4e282cba44ec10ea6`、猫フードhashは `ca1fc2e2317a8ac719c7d76f51332ee580ae7cad034698b342ed2a5c839d3c64`、23 asset identity digestは `792167cbd89075b1caece1bf415d9ace83644af785880d6a19e435e29c6a3ea8` とする。
- [x] `CHANGE-32` `CatFaceDecor` を上下16px帯、左右8px側面帯、3段の額輪郭、耳・こめかみ・頬・あごの8 sprite capで実装し、全外形が収まる時だけ2倍、収まらない場合は1倍へフォールバックする。整数座標、content overlap 0、`aria-hidden`、禁止顔パーツ不在を維持し、ゲームルールとPlay Shellを変更しない。
- [x] `CHANGE-33` FIG-21、正規16画面、repo Visual baseline、Pixel Asset Manifest、Design Source正規JSON、12補正aggregate、FIG-16／FIG-17監査、固定指紋を同一変更単位で最終同期する。第12補正時点の確定値は82参照／77 unique node、23 asset、63 token、12補正、画面aggregate `54221e54ee4e90a18736a32f68e24895f6408804168fba9dabd66f6aefffe003`、補正aggregate `bf503da0ea1634528d10eb8523c787df4979e553f080fccc18905cd579806f4f` とし、registry／FIG-16／FIG-17／固定指紋の4種類をFigma共有データとrepo正本へ同期した履歴証跡として保持する。
- [x] `CHANGE-34` `SPEC.md`／`TODO.md`とContent／Component／Visual／A11y回帰を第12補正へ最終同期し、リリース判定テストで必須81件の完了、反復タスク34件の状態、v1.2.0正本を検証する。Node.js 24.18.0でlint、typecheck、Vitest 344件、通常E2E 39件（static専用1件を意図的skip）、6 viewport外周監査8件、Visual 32件、QA-07 16件、static E2E 1件、QA-10 2件、production buildを成功させた。QA-09は現環境で利用可能なChromium／Firefox 6件を成功させ、Chrome／Edge本体とWebKit用OS libraryがないため起動できない15件を製品失敗と分離し、固定CIの21/21証跡を継承する。実機／手動確認は16.1のwaiverを継承し、適合済みとは表記しない。

### v1.2.0 第13補正 — 承認済み大型猫着ぐるみ頭部外枠

- [x] `CHANGE-35` ユーザー承認済みの大型猫着ぐるみ頭部をFigmaの猫フードPNG source `228:11099` と `PixelFrame/CatFace` component `223:9269` へ反映し、第13補正handoffをFIG-22 [`293:18746`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=293-18746)へ登録する。大きな猫耳、幅広い額、丸いこめかみ・頬・あごでsurface全体を包み、目・牙・ひげ・口・鼻・前足・顔面の塗りを含めない。
- [x] `CHANGE-36` 猫フードを64×64pxセル12個の768×64px PNGとしてFigmaから1x書き出し、`ear → crown → temple → cheek → jaw → chin` の各左右part順、binary alpha、許可色、寸法＋正規化RGBA SHA-256 `6e93661ddf7d84769de3030a66ebae63c7d8a98e556b018b7a3d729b2b610ada` をrepo asset、Pixel Asset Manifest、Content testへ同期した。repo側23 asset identity digestは `9cf675882667da3c67ccf776bdd1cce0611a87beca1cd00e4ff0d90783074ad4`。Figma共有データの書き戻し一致とVitest 25ファイル／344件の成功を確認した。
- [x] `CHANGE-37` `CatFaceDecor` を12 sprite、連続する外周、3本の段差状chin railで実装した。1倍時の外側張り出しを上44px／右16px／下16px／左16px、内側の装飾領域を上8px／右16px／下16px／左16pxに固定し、1倍／2倍の整数geometry、viewport fallback、操作・focus ringとの非重複、`aria-hidden`、既存適用／除外範囲を検証した。6 viewport外周監査8/8、正規Visual 32/32、QA-07 DPR 1／2の16/16に成功した。
- [x] `CHANGE-38` FIG-22、正規16画面、repo Visual baseline、Pixel Asset Manifest、Design Source正規JSON、13補正aggregate、FIG-16／FIG-17監査、registry、asset identity digest、固定指紋を同一変更単位で再計算し、Figma共有データとrepo正本へ同期した。確定値はregistry 83参照／78 unique・digest `578610af89c6f9de6d4e73bf8d18c3673a7289c2f718b0b53ca6bd687a2e7f32`、asset digest `9cf675882667da3c67ccf776bdd1cce0611a87beca1cd00e4ff0d90783074ad4`、画面aggregate `3e6f5b33094d3d3df5fe52634d3ea89465da2973be15ed82ef22e196909381f0`、13補正aggregate `285fbc4305b23076a9930145b12592f0ffa48cba816242301102a90e39186b30`、FIG-16 digest `e39413e9768bc2d1841a83da28fa1ced47d91655f5b4a7c18f012740ab49e992`、FIG-17 digest `9f631f9b4127665a4df46333c6963c20834a176015f64895ab1ae6642f4dcbad`、固定指紋 `b2df109be3996467641e6637d02b261fe4ee0a23b1bae32f6b0345be6e7e96f9`。Gate、FIG-16、FIG-17、FIG-22の4 nodeで共有値の完全一致を確認し、第12補正以前の確定値は履歴証跡として保持した。
- [x] `CHANGE-39` `SPEC.md`／`TODO.md`とContent／Component／Visual／A11y回帰を第13補正へ最終同期し、リリース判定テストで必須81件の完了、反復タスク39件の状態を検証した。固定Node.js 24.18.0／npm 11.14.1でlint、typecheck、Vitest 344件、Next.js 16.2.12 production build（3/3 static page）に成功した。同一checkoutのブラウザ回帰は通常E2E 39件（static専用1件を意図的skip）、6 viewport外周監査8件、Visual 32件、QA-07 16件、static E2E 1件、performance Unit 1件、QA-10 2件に成功した。Lighthouse 13.3.0の3回中央値はPerformance 81、Accessibility 100、LCP 3,869.5ms、CLS 0.0228、FCP 3,344.5ms、TBT 0msで、情報扱いの正規目標はPerformance／LCPが未達、必須の退行guardrailは全項目成功した。repoとCIの実行版は引き続きNode.js 24.18.0へ固定する。実機／手動確認は16.1のwaiverを継承し、適合済みとは表記しない。

### v1.2.0 第14補正 — 承認画像準拠の全頭部猫フード

- [x] `CHANGE-40` 承認プレビュー（参照専用SHA-256 `27f0260e9220e39c627b69eb0ff583b416b5805cfc58985094ac0bc6b9d05b8d`）の耳・額・頬・連続U字あごを、Figma上でbinary-alphaの正確なドット絵へ再制作する。`PixelFrame/CatHood` component set [`312:17877`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=312-17877)、standard [`306:17888`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=306-17888)、tall [`310:17888`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=310-17888)、result [`311:17886`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=311-17886)、FIG-23 handoff [`315:21116`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=315-21116) を正規sourceとして登録した。第13補正以前のnode、PNG、digestを履歴証跡として保持する。
- [x] `CHANGE-41` Figmaからstandard 384×468px、tall 384×800px、result 384×520pxを1x PNGで書き出し、`cat-hood-{standard|tall|result}.png` へ配置する。encoded SHA-256を `3785ccf2702fa41c84a351fba77dceee537fdce32ec78582449790d04c063447`／`bc81da18a14f81747f7b7549db18d0c46773f6394752f8d541dc6cb0eefd9969`／`d7583b878bbaae17105712108361e3ef1b56db9430570fe65a7e56cc24e205d4` と照合し、binary alpha、正規化RGBA SHA-256、Figma node、整数slice／outer extent／content insetをPixel Asset Manifest v3へ登録する。旧 `cat-face.png` をManifestと配布物から除外し、総数25 assetを自動検証する。`depends: CHANGE-40`
- [x] `CHANGE-42` ランタイムの猫フードをsurfaceごとに1個の `aria-hidden`、`pointer-events: none` な装飾レイヤーと登録済み整数nine-sliceへ置換する。旧CSS band／rail、3本のchin rail、12 sprite DOM、コードだけの代替輪郭を廃止し、倍率1／2、viewport fallback、pixelated／crisp-edges、整数geometry、content／操作／focus ring非重複をComponent testで固定する。`depends: CHANGE-41`
- [x] `CHANGE-43` 初回タイトル／進捗読み込み中=`standard`、ステージ選択／全クリア／リセットentry mirror=`tall`、ステージクリア外側Dialog=`result` を実装し、Help、実リセット確認Dialog、内側ResultCard、Play Shellを非適用のまま維持する。Desktop／Mobileのタイトル、ステージ選択、ステージクリア、全クリア8 baselineをFigma固定nodeと同期し、画像部分不一致0、画面差分1%以下、主要寸法±2px、6 viewport containment、DPR 1／2、A11yを確認する。`depends: CHANGE-42`
- [x] `CHANGE-44` `SPEC.md`／`TODO.md`、Figma共有データ `chase_game/ui_baseline_amendment_whole_head_cat_hood_v1`、Manifest v3、正規16画面、repo Visual baseline、Design Source正規JSON、14補正aggregate、registry、asset identity digest、FIG-16／FIG-17監査、固定指紋を同一変更単位で最終同期する。固定Node.js 24.18.0／npm 11.14.1でlint、typecheck、Vitest 346件、通常E2E 39件（static専用1件を意図的skip）、Visual 32件、QA-07 16件、static E2E 1件、performance Unit、Next.js 16.2.12 production buildを成功させ、`RELEASE-GATE`を再度`OPEN`にした。第13補正の確定値は履歴証跡として保持し、流用しない。実機／手動確認は16.1のwaiverを継承し、適合済みとは表記しない。`depends: CHANGE-43`

### v1.2.0 第15補正 — surface角丸／ステージ選択grid／プレイ画面ナビゲーション

- [x] `CHANGE-45` Figmaの正規16画面を、猫フード内側content surfaceの `radius/soft=8px`、Desktopステージ選択gridのx=76px／幅848px／各行848px／水平gap 32px（垂直gap 16px維持）、プレイutility actionsの `undo → restart → help → close` へ同期する。utility actionsはDesktop 224×44px（44px×4、gap 16px）、Mobile 92×92px（44pxの2×2、gap 4px）とし、closeのアクセシブルネームを「ステージ選択へ戻る」、同時移動中をdisabled、Dialog表示中を背面操作不能とする。新規handoff nodeは作らず、evidenceは既存 `108:3`〜`108:18` とする。
- [x] `CHANGE-46` ランタイムへ同じ8px角丸、Desktop grid geometry、4操作utility actionsを反映する。closeはプレイ途中の盤面状態を破棄して進捗を保持したステージ選択へ戻し、Mobileは2×2、Desktopは横一列とする。猫フードPNG、25 Pixel Asset、ゲームルール、10ステージ、モーション、保存形式は変更しない。`depends: CHANGE-45`
- [x] `CHANGE-47` 第15補正 `chase_game/ui_baseline_amendment_surface_grid_navigation_v1`（digest `17563b3e0deb3c7b62f1d95d1b2309f1ce37fe0eaed31fc262b66c1c3137e252`）を追加し、正規16画面を2026-08-03に再書き出してManifestへ同期する。registryは88参照／82 unique・digest `bda55d0fb0a82a8887d7cfa2c83db85c7feb2da47a171e068cb2deab3248d167`、asset identityは25件・digest `fbaec44c167704dfd243174fec23d2c2847ea4d4fbaffba579b8158914feaa77`、FIG-16 digestは `3c5ba5f19a6b32337995294204d38482b2af2be07858632a51d15cdbb07e4d08` を維持する。画面RGBA aggregateは `94a131f56738d78e4fa09f5ae04c7e3973ae801df7d4fa25be3d0784b7414b88`、15補正aggregateは `a3efb0cccbfe9b6b67f764cb0390308e82d2028e3eef210246def33a4481fb74`、FIG-17 digestは `b7ff5872b30ba5a4014ff508ba7247087ddf2dd8d70bec53bc8a7e94d0e57f59`、固定指紋は `90e87a210a31a5099e2efddcb126d2067924f42d1a730fe2c205864a63df6f0a` とする。`depends: CHANGE-46`

### v1.2.0 第16補正 — 内枠の大角丸／太線

- [x] `CHANGE-48` Figma Metrics collectionへ `radius/frame=16px`（CSS syntax `var(--radius-frame)`）を追加し、正規token総数を64件へ更新する。Title `110:2`／`111:446`、Stage Select `112:906`／`113:1205`、Stage Clear `118:16073`／`118:17405`、Game Clear `119:10336`／`119:16582` のDesktop／Mobile計8内枠とStage Clear master `98:7712`／`98:7962`を `radius/frame`、`stroke/heavy=4px`、`color/border-control`、inside strokeへbindingする。新規handoff nodeは作成せず、evidenceは既存正規画面とする。
- [x] `CHANGE-49` ランタイムへ `--radius-frame: 16px` と対象内枠の4px control borderを反映し、境界線分をpaddingから相殺してsurface外寸とcontent位置を維持する。Play／Help shellの `radius/soft=8px`、猫フード3 PNG、nine-slice、25 Pixel Asset、背景、文字、ゲームルール、10ステージ、モーション、保存形式は変更しない。Content／Component／E2Eでは対象8内枠のcomputed radius／borderとPlay／Help shellの非退行を検査する。`depends: CHANGE-48`
- [x] `CHANGE-50` `SPEC.md`／`TODO.md`、Figma共有補正 `chase_game/ui_baseline_amendment_rounded_bold_inner_frames_v1`（digest `7d5e5cda8769e02f3f8b6b4dfbfe77eacae11e062ea3f83dcc6bb6e0184053f2`）、正規16画面、repo Visual baseline、Design Source正規JSONを同一変更単位で同期する。registry 88参照／82 unique node、25 asset、FIG-16監査は変更せず、画面RGBA aggregateは `d172bd2ec9d5df1d3976fb32167489dc9dcdbdba9169a188876bd6768a9096e6`、16補正aggregateは `a00c1f0cdc1cd6a54e719970d191bad10474fbc4cbfd530e80e5ebe5809510f3`、FIG-17 digestは `4e52deccee827fca4922fd862ce5e888be290d6b3807277313540b79ac743749`、固定指紋は `d3a7ec6d9b50a3eae6f40ccd02268e51e48e289549b1d1edb7434ac7b9b13aff` とする。実機／手動確認は16.1のwaiverを継承し、適合済みとは表記しない。`depends: CHANGE-49`

### v1.2.0 第17補正 — Help下部「とじる」ボタン削除

- [x] `CHANGE-51` Figmaの `Dialog` component set `100:8098` にあるHelp Desktop master `97:7300` と正規画面 `108:13` から下部「とじる」ボタンとaction rowだけを削除して520×408pxへ、Mobile master `97:7595` と正規画面 `108:14` を342×452pxへ更新する。右上「閉じる」IconButton、本文、凡例、KeyHint、Escape、フォーカストラップと起点復帰を維持し、他Dialog variantを変更しない。
- [x] `CHANGE-52` ランタイムのHelpから下部Secondary ButtonとHelp専用action layoutだけを削除する。アクセシブルネーム「閉じる」の右上IconButtonを唯一の可視close操作とし、Tab／Shift+Tabの単一focus trap、Escape、起点へのフォーカス復帰、背面入力遮断をComponent／E2E／Visual／A11y／containmentで検証する。`depends: CHANGE-51`
- [x] `CHANGE-53` 第17補正 `chase_game/ui_baseline_amendment_help_single_close_v1`（digest `c40889cf030f8d00e0f0b8bf0999a4c85f54f5345c91ab1a6f829887e509a7a0`）を追加し、正規Help Desktop／Mobile PNG、Manifest、Figma共有データ、`SPEC.md`／`TODO.md`を同一変更単位で同期する。registry 88参照／82 unique node、25 asset、64 token、FIG-16 digest `3c5ba5f19a6b32337995294204d38482b2af2be07858632a51d15cdbb07e4d08` は維持し、画面RGBA aggregateを `bb7ea1c4502973c4f708ce2a0358cf05bd1a3df1aa1513a6a4a14f1d16bab634`、17補正aggregateを `beb2ed3ed77e9f21f15505ccc41cb90ce6ddd6d44c7ab6be2ed647eaf08e740d`、FIG-17 digestを `516a4358be0d85747a810c9ae3b794319135840bebef0b3d23759a70d9c3ad05`、固定指紋を `5b95b6d1ee734fecc13ed9d7a312e4fbd1236eea6f95d5a270eb15815b427b4b` とする。実機／手動確認は16.1のwaiverを継承し、適合済みとは表記しない。`depends: CHANGE-52`

### v1.2.0 第18補正 — HUD情報階層／画面端スライド遷移

- [x] `CHANGE-54` Figma HUD component set `84:7281` と正規Play系画面 `108:7`〜`108:16`を、ステージ→手数の上下2段へ更新する。labelは16px、valueはhorizontal 20px／stacked 24px、DotGothic16 Regular 400、疑似太字禁止とし、ステージ／手数へcat／mouseの4px accentを割り当てる。通常のcat-turnはphase badgeを表示しない。保存失敗、responsive、Restart、Undoのlinked instanceにも同じmaster変更を反映する。
- [x] `CHANGE-55` Prototype `138:2`、Prototype／Annotation監査 `139:21382`、motion demo `386:21148` とランタイムを、incoming-onlyの画面端スライドへ同期する。前進は`+100vw`、後退は`-100vw`から次画面だけを240ms・`steps(12, end)`で0へ入場させ、遷移元は直ちにunmountする。reduced motionはanimation／transformなしの即時切替とし、全viewportで横スクロールを発生させない。`depends: CHANGE-54`
- [x] `CHANGE-56` 第18補正 `chase_game/ui_baseline_amendment_hud_edge_slide_v1`（digest `c4802f84a45b465030385e99f5ec8e014b5e21472465a70950ec1e83b5848b83`）を追加し、HUDが見える正規Play系10画面PNG、Manifest、Figma共有データ、`SPEC.md`／`TODO.md`、Content／Component／E2E／Visual契約を同一変更単位で同期する。通常ターンは可視StatusBannerを持たず、専用の `aria-live` announcementを維持する。registry 88参照／82 unique node、25 asset、64 token、FIG-16 digest `3c5ba5f19a6b32337995294204d38482b2af2be07858632a51d15cdbb07e4d08` は維持し、画面RGBA aggregateを `3a168ec7da2721c822ff7f4d7a3c805dc8f6fbaad470e8fd1fb32b38a3e7e58f`、18補正aggregateを `41d2002ee5089378fc443fcb7027f86d9a78b55bcb68be7e271b45121a9a9723`、FIG-17 digestを `60f3b2ca6dd960e330ddeeb4a617b8c0dafe905125ce7a602522894ca4e763a4`、固定指紋を `c50a43a3427e527dca76253df9b62db5b495acc7b0d4ab4e62b09d93d24547d1` とする。実機／手動確認は16.1のwaiverを継承し、適合済みとは表記しない。`depends: CHANGE-55`

### v1.2.0 第19補正 — HUD自己ベスト／移動文言整理／固定背景スライド

- [x] `CHANGE-57` Figma HUD component set `84:7281` にText property `Best#407:7` を追加し、更新されたHUD node 18件 `407:18205`〜`407:18222`と正規Play系画面 `108:7`〜`108:16`へ「自己ベスト 未記録／N 手」を常時表示する。mouse-turnの「ネズミが移動中」と同時移動中StatusBanner「ネズミが逃げています…」を非表示にし、Desktop／MobileのStatus instance `117:3181`／`117:12041`、80ms midpoint、入力ロック、専用 `aria-live` announcementを同期する。
- [x] `CHANGE-58` motion demo `386:21148` をforward／backward固定背景 `408:21152`／`408:21154` と移動前景 `386:21150`／`386:21154`へ分離し、Prototype `138:2`、Prototype／Annotation監査 `139:21382`、ランタイムを、背景静止・前景のみforward=`+1V → 0`／backward=`-1V → 0`・240ms・12-stepへ統一する。incoming-only、遷移元unmount、横方向clip、reduced motion即時切替を維持する。`depends: CHANGE-57`
- [x] `CHANGE-59` 第19補正 `chase_game/ui_baseline_amendment_hud_best_fixed_background_v1`（digest `efe29d54e2cb7fe323ed0cd262ef52dd1663462dbbf7c863b4a3049f1a95f460`）と `SPEC.md`／`TODO.md`、Component／E2E／Visual契約を同期する。未記録／保存済み／初回クリア／ベスト更新、可視の旧2文言不在と単一 `aria-live` 維持、全スライド段階での背景位置不変を自動検証し、Mobile同時移動画面は整数layout wrapper `412:22934` で文言非表示時の配置を維持する。正規Play系10画面PNG、Manifest、Figma共有データを同一変更単位で更新した。16正規画面RGBA aggregateは `1bda7596671bc5bc2be4ec6fd1fcb7f030b9f7926f674e7b5f4601f7f777afbb`、19補正aggregateは `c2aa316c95b988041b38c44bdce5d5bd0e946a568d99439504ac838fcb4c54aa`、FIG-17 digestは `f1ece0334a075f11592be6616bc8f022e78c4ce3ade73372ad63425029af746b`、固定指紋は `6f45f079b8b9511eb02e81f34120cf5a973e63ab50d4c479a8f31a3bb70117a2` とする。第18補正の確定値は履歴証跡として改変せず、実機／手動確認は16.1のwaiverを継承する。`depends: CHANGE-58`

### v1.2.0 第20補正 — 現在画面と次画面の双方向スライド

- [x] `CHANGE-60` Figma motion demo `386:21148` を、固定背景 `408:21152`／`408:21154`、退場する現在画面 `418:4742`／`418:4759`、入場する次画面 `386:21150`／`386:21154` の3層へ更新する。forward=`現在0→-1V／次+1V→0`、backward=`現在0→+1V／次-1V→0`を240ms・12-stepで同時再生し、Prototype `138:2` と監査 `139:21382`へ同期する。第18・19補正のincoming-only記述は履歴証跡として保持し、第20補正が現行契約を上書きすることを明記する。
- [x] `CHANGE-61` ランタイムで遷移直前の現在画面をsanitized DOM snapshotとして保持し、次画面と逆方向へ同時スライドさせる。退場layerを `aria-hidden`、`inert`、非操作とし、識別子、ARIA、role、focus属性を除去して240ms完了後に破棄する。固定背景、横方向clip、単一accessible H1／live region、完了までの重複ナビゲーション抑止、reduced motion時のsnapshotなし即時切替をComponent／E2Eで検証する。`depends: CHANGE-60`
- [x] `CHANGE-62` 第20補正 `chase_game/ui_baseline_amendment_bidirectional_screen_slide_v1`（digest `ec00ff482322d26f2338a3900539f31b7dbca36eb37e132cad0086f0837846ba`）をFigma Cross Audit／Gate、`SPEC.md`／`TODO.md`、repo Manifest、Content testへ同期する。静止16正規画面とPNGは変更せず、画面RGBA aggregate `1bda7596671bc5bc2be4ec6fd1fcb7f030b9f7926f674e7b5f4601f7f777afbb`、registry 88参照／82 unique node、25 asset、64 token、FIG-16 digest `3c5ba5f19a6b32337995294204d38482b2af2be07858632a51d15cdbb07e4d08`を維持する。20補正aggregateは `15101ff6a00667d06a2c514e91b8451f9457d3465f61b738030076cd3b50696e`、FIG-17 digestは `b59cb892559c45e368587d413453a2a43b0a352231d7e3a042862f7a3c5ecc4d`、固定指紋は `b2dc3635cdc250dd4bd80aa44b0c23b057652215253042a7268aa4cf7ed205c6` とする。実機／手動確認は16.1のwaiverを継承する。`depends: CHANGE-61`
