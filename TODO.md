# 猫とネズミのターン制追跡パズル TODO

| 項目 | 内容 |
| --- | --- |
| 正本 | [`SPEC.md`](./SPEC.md) v1.1.4 |
| 最終更新日 | 2026-08-01 |
| 対象リリース | Web版 v1 |
| 現在フェーズ | Release Complete／Web v1.0.0完成（実機項目は明示的waiver） |
| UI実装ゲート | `OPEN` |
| 必須タスク進捗 | 81 / 81（変更時だけ使う反復タスク4件を除外） |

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
| `SPEC-GATE` | `OPEN` | `SPEC.md` v1.1.4確定、全10面の再検証済み |
| `FIG-GATE` | `OPEN` | 固定基準線、全node ID、Export Manifest、フォント版、同期日を登録済み |
| `UI-GATE` | `OPEN` | `FIG-GATE` 完了、`UI-01`〜`UI-03` 開始可能 |
| `RELEASE-GATE` | `OPEN` | 81/81完了、`SPEC.md` 16章のwaiverと完了条件を達成 |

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
  - v1時点の監査記録は [`52:2947`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=52-2947)。正規20 gameplay nodeを横断し、整数座標、回転0、opacity 1、SOLID矩形のみ、禁止effectなしを確認した。Plugin APIの透明PNG 1x／2xを40件書き出し、全寸法、binary alpha、既知RGBA SHA-256 12件を再検証し、1xの最近傍2倍との不一致channel byteは全20件で0。faviconを加えた現行21 assetの統合監査はFIG-16に記録済み。
  - PixelIcon 8種の正規化RGBA SHA-256は `undo=832a208dd6e532a9fa564167d3267bd7c603df53005f6768d0c9689e94e16e78`、`restart=1c7b407094c22ebf4325d3793de4039b0f0b426c39a7e802de908777ecf27002`、`help=117dd0dd7b658218929aa108da75624ffc25a1ba5f91964914116d18ec19792f`、`close=af2edf7494102ab28dd9c7fb88b82afb501c2b772c62a44aa55432b4a2e9d660`、`up=4159608ff3f235c28fe9f8117ca0067bab12fe5b07cdb97b9d8e7797163a8b95`、`right=3e649899f6fba5e122a7a3e12017db0053fa2f58aae470cfb0cbb853b57f2a51`、`down=05b00c1dc386df69e2b163918e6a1607d5e7aef6295aa5364028e07a3703518f`、`left=013bfee08e5c66a21b66e2050019df5ab6559f9c0bdba53d9aea815e3ef0056d`。
  - 監査でMouse 12件とCapture 4件の2x previewが単純resizeになっていることを検出し、正規Component instanceの `rescale(2)` へ置換した。1x正規nodeと既知hashは変更していない。
- [x] `FIG-11` Button、IconButton、DPad、KeyHint、Tile、Actor、Board、HUD、StageCard、StatusBanner、Dialog、ResultCard、Scrimを再利用component／variant setとして作成する。`depends: FIG-03, FIG-10`
  - 正規component setは`Button/Primary` [`61:3080`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=61-3080)、`Button/Secondary` [`61:3214`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=61-3214)、`IconButton` [`66:3300`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=66-3300)、`DirectionButton` [`69:3277`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=69-3277)、`KeyHint` [`73:3446`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=73-3446)、`Board` [`79:8318`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=79-8318)、`HUD` [`84:7281`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=84-7281)、`StageCard` [`87:7568`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=87-7568)、`StageCard locked/disabled` [`87:7344`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=87-7344)、`StatusBanner` [`88:7306`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=88-7306)、`ResultCard` [`89:7368`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=89-7368)、`Dialog` [`100:8098`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=100-8098)。単体componentは`DPad` [`70:3358`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=70-3358) と既登録の`Scrim` [`40:2000`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=40-2000)。Tile、Actor、PixelIcon、PixelHeadingはFIG-05〜09の正規componentを再利用した。lockedカードのnative disabled、surface／border／text／pattern tokenと正規画面へのlineageは補正台帳 `chase_game/ui_baseline_amendment_stagecard_locked_v1` へ正式同期済み。
  - 横断監査は [`106:8098`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=106-8098)。19 public component（17 set＋2 standalone）、193 variant、622 nested canonical instanceを確認し、未登録視覚値、小数座標、回転、detached copy、未解決binding、重なりは0。操作領域は44×44px以上、有効テキストの最小contrastは5.398:1で合格した。
- [x] `FIG-12` Desktop 1440×900とMobile 390×844の8状態ずつ、合計16正規フレームを本番コピーで作成する。`depends: FIG-11`
  - Desktop正規nodeは初回タイトル [`108:3`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=108-3)、ステージ選択 [`108:5`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=108-5)、プレイ待機 [`108:7`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=108-7)、ネズミ移動中 [`108:9`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=108-9)、無効入力 [`108:11`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=108-11)、遊び方 [`108:13`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=108-13)、ステージクリア [`108:15`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=108-15)、全クリア [`108:17`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=108-17)。
  - Mobile正規nodeは初回タイトル [`108:4`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=108-4)、ステージ選択 [`108:6`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=108-6)、プレイ待機 [`108:8`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=108-8)、ネズミ移動中 [`108:10`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=108-10)、無効入力 [`108:12`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=108-12)、遊び方 [`108:14`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=108-14)、ステージクリア [`108:16`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=108-16)、全クリア [`108:18`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=108-18)。
  - 横断監査は [`121:2`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=121-2)。8,562 node、815 linked instance、132操作対象を確認し、detached instance、未登録paint、小数座標、回転、opacity逸脱、blur、font／text style欠落、16px未満、44×44px未満、placeholder、viewport外、倍率不一致はすべて0。全16画面を1xスクリーンショットで目視確認した。
- [x] `FIG-13` 進捗読み込み中、進捗リセット確認、保存失敗の補助状態をDesktop／Mobileで作成する。`depends: FIG-11`
  - Desktopは進捗読み込み中 [`123:2`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=123-2)、進捗リセット確認 [`123:4`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=123-4)、保存失敗 [`123:6`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=123-6)。Mobileは進捗読み込み中 [`123:3`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=123-3)、進捗リセット確認 [`123:5`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=123-5)、保存失敗 [`123:7`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=123-7)。
  - 読み込み画面は操作CTAを0件にし、リセット確認はstage select→native 4px Scrim→Dialogのlayer順、保存失敗は非モーダルでD-pad／utilityをdefaultのまま維持した。横断監査 [`124:3027`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=124-3027) で2,379 node、178 linked instance、44操作対象を確認し、detached instance、未登録paint、小数座標、回転、opacity逸脱、blur、font／text style欠落、16px未満、44×44px未満、placeholder、viewport外、状態契約違反はすべて0。
  - QA-10補正として、読み込み中と初回タイトルで同じWelcome shellと導入文DOMを継続する契約をFigmaへ同期した。導入文nodeはDesktop [`183:4595`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=183-4595)／Mobile [`183:4596`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=183-4596)、共有データは `chase_game/qa10_loading_shell_v1`。固定DotGothic16原本とhashは変更せず、REL-01でv2統合監査と固定指紋へ収録した。
- [x] `FIG-14` 320×568、768×1024、844×390、1280×720で整数倍率、横向きサイドレール、safe area、重なり・切れなしを検証する。`depends: FIG-12, FIG-13`
  - 検証フレームは `320×568` [`125:10861`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=125-10861)、`768×1024` [`125:10862`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=125-10862)、`844×390` [`125:10863`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=125-10863)、`1280×720` [`125:10864`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=125-10864)。最大9×9盤面を順に `296px@1x`、`592px@2x`、`296px@1x`、`592px@2x` で配置し、縦積み2件と最大280pxサイドレール2件を本番コピーで確認した。
  - 横断監査は [`130:3055`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=130-3055)。3,408 node、403 linked instance、28操作対象を確認し、viewport、倍率、safe area、重なり、切れ、小数座標、回転、opacity逸脱、blur、font／text style、placeholder、未登録paint／spacing、44×44px未満を含む20分類のfailureはすべて0。共有component正本の余白30プロパティも同値の `space/xs`〜`space/lg` へ接続し、見た目を変えずにtoken bindingを解消した。
- [x] `FIG-15` happy path、Help、Restart、Undo、進捗リセット、ステージ選択のprototypeとDev Mode annotationを作成する。`depends: FIG-12, FIG-13`
  - Cover Flow [`138:2`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=138-2) にDesktop／MobileのTitle→Play→Mouse Move→Stage Clear→次面loop／Game Clear終端と、Help、Undo、Restart、Stage Select、Progress Reset、Invalid Moveを実node IDで登録した。`03 Screens` に6件、`04 Prototype & Handoff` に2件のflow startを持ち、80 reaction source、16透明hotspotをnative prototypeへ接続した。遷移はinstant、Mouse Moveは320ms、Invalid Moveは160msで、AIは再実装していない。
  - Figmaのprototypeが単一ページ単位であるため、進捗リセットはlineageを保ったentry mirror Desktop [`134:3027`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=134-3027)／Mobile [`134:3808`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=134-3808) を使用する。Undoは手数4→3のDesktop [`136:16190`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=136-16190)／Mobile [`136:16792`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=136-16792)、Restartは手数0・Undo disabledのDesktop [`134:19107`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=134-19107)／Mobile [`134:19709`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=134-19709) で意味を明示した。
  - 19 public component、16 canonical screen、6 auxiliary screen、4 responsive frame、8 prototype-only targetの計53 nodeへ98件のDev Mode annotationを付与し、property名、component-set default、product-use default、focus順、disabled条件、status copy、breakpoint、motion／a11yを登録した。横断監査 [`139:21382`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=139-21382) でsame-page destination、self navigation、timeout、44px hotspot、annotation coverage、token、font、整数geometryを含む全分類のfailureは0。
- [x] `FIG-16` 全PNGについてnode ID、正規path、寸法、row／column順、正規化RGBA SHA-256を持つPixel Asset Export Manifestのhandoff台帳を作成する。`depends: FIG-10`
  - Handoff台帳はassets 01–10 [`143:4559`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=143-4559) とassets 11–20 [`144:4559`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=144-4559)。20 gameplay PNGに、`Actor/Cat`の`down / idle`原本 [`25:262`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=25-262) から書き出した32×32 faviconを加え、全21 PNGのkey、Figma node ID、正規path、用途、1x寸法、row／column順、正規化RGBA SHA-256を共有データ `chase_game/pixel_asset_manifest_v1` へ登録した。favicon固有契約は原本と監査 [`144:26624`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=144-26624) の `chase_game/favicon_asset_v1` にも登録した。
  - 従来20 gameplay PNGをPlugin APIの`1x`・`contentsOnly`・sRGBで再書き出し、正規化RGBA hash一致20/20、alpha値は全件 `{0,255}` のみ、source node解決・寸法・export設定一致20/20を確認した。favicon追加後は監査 [`144:26624`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=144-26624) の共有データ `chase_game/fig16_manifest_audit_v2` で21 key／node／path一意、正規化RGBA一致21/21、binary alpha 21/21、failure 0を固定した。21 asset identity digestは `4e5eae2143130389038a993838708a9c61453dc98fad1b14fc4c070efa903d2a`。
- [x] `FIG-17` Figma内の構造、component instance、Variables binding、1x screenshotをMCPで検査し、detached copyや未登録値を解消する。`depends: FIG-14, FIG-15, FIG-16`
  - 文書専用Text Style 6種を追加し、Cover 5件、Foundations 157件、Components 12件の計174 textを値一致のStyleへ接続した。ランタイム用 `Live Text/*` 5種は変更せず、文字列・寸法・geometry変化は0。
  - 正規19 public component rootの3,420 source node／622 nested instanceを再監査し、未接続だったspacing 119プロパティとstroke 36プロパティを既存 `space/*`／`stroke/*` へ同値接続した。paint、spacing、stroke、radius、lineage、font、geometryのfailureは0。
  - v1時点の最終横断監査は5ページ、66 Design Source参照、20 asset、15 screenshotでfailure 0。現行監査 [`150:4559`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=150-4559) の共有データ `chase_game/fig17_cross_audit_v2` では5ページ、74参照／69 unique node、21 asset、16正規screenshot、6補正、failure 0を固定した。detached copy、未解決lineage／binding／Style、未登録paint、回転、gradient、blur、placeholder、44px未満は0。
- [x] `FIG-GATE` `SPEC.md` 1.1のDesign Source表へFigma URL、固定基準線、全正規node ID、Manifest、フォント版、同期日を登録し、UI実装ゲートを `OPEN` にする。`depends: FIG-17`
  - 初回ゲートは `UI-Baseline-SPEC-1.1.0-2026-08-01`／v1指紋 `2fbf9dd1f0e1b0ed3e8de2675c684fec67c9d7b5ee030be50f79208e167e1a75` で開放した。現行は固定基準線 `UI-Baseline-SPEC-1.1.3-2026-08-01`、Gate handoff [`151:4559`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=151-4559)、Final Cross-File監査 [`150:4559`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=150-4559)、v2固定指紋 `d1a094f067c0ee2a252648b449266743acaa764fdb3fc24210cecf1daa3f4277` を正本とする。利用可能なFigma MCP／Plugin APIはネイティブVersion Historyのnamed version作成・version ID取得を公開していないため、正規JSON・Manifest・画面RGBA・補正・監査digestを文書化基準線として固定し、UI実装ゲートは引き続き `OPEN` とする。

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

- [x] `SAVE-01` `ProgressV1`、初期値、保存キー `chase-game:progress:v1` を実装する。`depends: ENG-01`
- [x] `SAVE-02` フィールド間不変条件を検査する `decodeProgress()` と決定的な `encodeProgress()` を実装する。`depends: SAVE-01`
- [x] `SAVE-03` localStorage adapterと、破損データ、I/O例外、容量超過時の既定値／memory-only fallbackを実装する。`depends: SAVE-02`
- [x] `SAVE-04` 初回、再訪、クリア保存、ベスト更新、同一セッション1回の保存失敗通知を実装する。`depends: SAVE-03, ENG-07`
- [x] `SAVE-05` 確認付き進捗リセットと、保存キー・実行時進捗・選択ステージの初期化を実装する。`depends: SAVE-04`
- [x] `SAVE-06` 正常、欠損、破損、version不一致、保存不能、フィールド不整合をUnit／Integration testで網羅する。`depends: SAVE-05`

## 5. Figma非依存の表示状態機械

この章では純粋関数とfake timer testだけを作成し、画面、CSS、Figma asset、視覚値を実装しない。

- [x] `PRES-01` `PixelScale`、`CharacterVisual`、`SpriteFrame`、`PresentationState` など12.4の表示専用型を `lib/game` の外へ実装する。`depends: BASE-05, ENG-01`
- [x] `PRES-02` 初期向きの横優先規則、移動後の向き、待機・無効入力の維持、historyからのUndo向き再構築を純粋関数化する。`depends: PRES-01, ENG-06`
- [x] `PRES-03` `TurnEvent[]` を `catMove → mouseMove` または `catMove → capture → captured` へ変換し、jumpとframe列を生成する状態機械を実装する。`depends: PRES-01, ENG-05`
- [x] `PRES-04` reduced motionの即時最終状態、epoch更新、timer cleanup、古いcallback無効化の契約を実装する。`depends: PRES-02, PRES-03`
- [x] `PRES-05` fake timerで160／320／400ms、入力ロック、capture discriminated union、Restart、遷移、unmountをUnit testする。`depends: PRES-04`

## 6. UIとピクセル表示

この章はすべて `FIG-GATE` に依存する。

- [x] `UI-01` Figma Variablesを変換規則どおりCSS Custom Propertiesへ同期し、コードだけの視覚値がない状態を作る。`depends: FIG-GATE, BASE-05`
  - Foundations [`8:2`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=8-2) のPrimitives 16件、Semantic Colors 22件、Metrics 19件を [`app/globals.css`](./app/globals.css) の57 Custom Propertiesへ同期した。semantic alias、resolved値、単位、未登録token 0をContent test 3件で固定した。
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
- [x] `UI-08` 猫160ms→ネズミ160msの4段階整数移動、入力ロック、入力破棄、epochによるcallback無効化をDOMへ接続する。`depends: UI-07`
  - 0／40／80／120／160msの整数jump、猫→ネズミの順序、全操作lock、入力非queue、Restart／stage変更／unmount時のtimer破棄をfake timerで確認した。
- [x] `UI-09` 捕獲240ms、`capture → captured`、frame-4保持、演出完了後のステージクリアDialogを実装する。`depends: UI-08, ENG-07`
  - 論理クリア直後に`completeStage()`と保存を行い、通常400ms後にframe-4を保持して結果Dialogを表示する。次面、再挑戦、StageSelect、Stage 10の`enterGameCleared()`を実QA列で確認した。
- [x] `UI-10` `prefers-reduced-motion` の即時同期、捕獲frame-4、ロック解除、Dialog表示を実装する。`depends: UI-09`
  - `matchMedia`の初期値／change購読／解除を実装し、reduced motionでは同一tickに最終位置、`captured`、frame-4、lock解除、Dialogへ同期することを確認した。
- [x] `UI-11` Help、ステージクリア、進捗リセットDialogのフォーカストラップ、Escape、起点復帰、背面入力無効化を実装する。`depends: UI-06`
  - Figma正規Scrimと3 Dialog variantを接続し、Tab循環、Help／ResetのEscape、StageClearのEscape禁止、明示return-focus、背面キー／pointer遮断をComponent／E2Eで確認した。
  - HelpのAI説明と `P／E／#／O／.` 凡例をFigma `Dialog` [`100:8098`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=100-8098) と正規画面 [`108:13`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=108-13)／[`108:14`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=108-14) へ同期し、スクリーンショットとprototype hotspotを再検証した。変更台帳 `chase_game/ui_baseline_amendment_help_v1` はREL-01でv2固定指紋へ統合済み。
- [x] `UI-12` PixelHeading PNGと同一文言のsemantic heading、猫／ネズミの盤面要約、`aria-live` 通知を実装する。`depends: UI-04, UI-05`
  - 全固定見出しをPixelHeadingへ接続し、同一文言のsemantic heading、盤面サイズ・猫／ネズミ座標・手数・状態の要約、単一のpolite live通知を実装した。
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
  - 21 PNGのidentity／寸法／alpha／hashに加え、猫・ネズミ全24 cropの非空・最大24×24・中央anchor・接地下端、sheet coverage、捕獲4 frameの非空・一意性、tile／icon／heading bbox、faviconと猫`down / idle`合成結果の完全一致を検証した。
- [x] `QA-04` 初回開始→Stage 2解放、全10面→全クリア、再挑戦、再読込、Undo、Restart、破損／保存不能をPlaywright E2Eで確認する。`depends: QA-01, ENG-10`
  - 通常保存と保存不能の双方でStage 1〜10の正規QA入力列154手を連続実行し、各面の解放・completed prefix・ベスト手数・全クリアを検証した。加えて即時保存、再挑戦、ベスト更新と遅い記録の非上書き、再読込、Arrow／WASD、Undo、Restart、破損修復、確認付き進捗リセットを確認した。専用 `playwright.static.config.ts` はproduction build後の `out/` をNode標準HTTPサーバーで配信し、静的resource、Stage 1クリア、Stage 2遷移、HTTP error 0を検証する。
- [x] `QA-05` Figma 1x Pixel AssetとのRGBA比較を行い、不一致ピクセル0を確認する。`depends: FIG-16, QA-03`
  - FIG-16の20 gameplay nodeとfavicon原本 `25:262` をPlugin API `PNG / SCALE 1 / contentsOnly / sRGB` で書き出し、repo PNGと21/21 encoded byte一致、正規化RGBA不一致0pxを確認した。faviconは猫`down / idle`を`#FFFAF0`へ合成した結果とも不一致0 channelである。
- [x] `QA-06` 正規16画面をFigma固定nodeと `scale: "css"` で比較し、主要寸法±2px、画面差分1%以下を確認する。`depends: UI-14, FIG-17`
  - Desktop `108:3`〜`108:17`、Mobile `108:4`〜`108:18` の正規16 nodeをFigma MCPからPNGで固定し、画面名・node・viewport・寸法・encoded／正規化RGBA SHA-256、v2正規JSON、基準線指紋、6変更台帳を [`manifest.json`](./tests/e2e/visual-baselines/manifest.json) へ登録した。PlaywrightはTitle、Stage Select、Play待機、ネズミ移動中、無効入力、Help、Stage Clear、Game Clearを決定的に再現し、`scale: "css"`、DPR 1、差分上限1%で16/16成功した。通常色差閾値は0.22、ライブ文字量が最大のMobile HelpのみFigma／Chromiumのアンチエイリアス差に0.263を使用し、同画面は主要5領域のgeometry±2pxとsemantic colorも個別検証する。locked StageCardは正式variant `87:7344` へ正規画面を同期し、native disabled・輪郭・ピクセルパターン・ハードシャドウを保持する。Helpは正規座標のままライブテキストと操作領域のbox重なり0。16画面の正規化RGBA aggregateは `44cb62e7a249a9b379a457e0d1c71957e9daa48be05e4cd98bb47674e4f44ffe`。
- [x] `QA-07` DPR 1／2とdevice-pixel crispness、hover、pressed、focus、disabled、locked、blocked、capturedを確認する。`depends: QA-06`
  - 正規16画面を390×844／1440×900のDPR 1・2で同じFigma 1x基準線へ `scale: "css"` 比較し、32/32成功した。各実画面で `devicePixelRatio`、`visualViewport.scale === 1`、CSS screenshot寸法も固定した。
  - 専用 [`playwright.qa07.config.ts`](./playwright.qa07.config.ts) と [`qa07-pixel-states.spec.ts`](./tests/e2e/qa07-pixel-states.spec.ts) を追加し、4環境×3 testの12/12に成功した。`scale: "device"` をSharpでRGBA展開し、Mobile PixelScale 1はDPR 1=`1×1`／DPR 2=`2×2`、Desktop PixelScale 2はDPR 1=`2×2`／DPR 2=`4×4` の全block内channel不一致0、CSS／device sampled RGBA不一致0を確認した。
  - 5種すべてのPixelHeading、8種すべてのPixelIcon、title illustration、obstacle Tile、Scrim、ready Board、猫の0／40／80／120／160ms整数jump、blockedの8 corner bracket、captured frame 4を実Chromiumで検証した。監査中に見つけたMobile titleの0.5px中央配置は、Figma整数整列slot [`120:10861`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=120-10861) と同じ1px単位のfloor配置へ修正し、SSR Loadingにも同じslotを適用した。Panel／Dialog／GamePlayを偶数幅へ量子化して中央余白をfloorし、title illustration／Buttonも含めて整数座標を維持する。700px幅のPixelScale 2、指定横画面844×390、奇数幅375／393pxのLoading／Title／Stage Select、393pxのHelp Dialog、375pxのStage 3 Board／操作群、1441pxのStage 8 Desktop BoardをDPR 1／2で固定した。
  - `Button/Primary`、`Button/Secondary`、`IconButton`、`DirectionButton`、`StageCard` のhover／pointer-down pressed／keyboard focus、disabled pattern、Board locked／blocked／capturedをFigma MCPで解決したstate variantへ照合した。色、border、固定寸法、整数配置、4px hard-shadow、highlight／disabled pattern座標、StageCard content offsetを検証し、Buttonはstandard／compact、hug／fillを含む内側stroke相当のpadding補正で全stateの外形とcontent位置を不変にした。DirectionButtonには正本root `69:3277` を付与した。locked StageCardは正規画面とcomponent variant `87:7344` を正式同期し、native disabled・2 patternを維持する。専用QA-07は4環境×3 testの12/12成功。
- [x] `QA-08` axe critical／serious 0件、キーボード、スクリーンリーダー向けsemantics、44×44px、コントラスト、画像見出し、色なし識別を確認する。`depends: UI-12, UI-14`
  - 390×844／1440×900のタイトル・プレイ画面と、無効入力・ネズミ移動中を文書全体でaxe監査し、critical／serious違反0件を確認した。見出し階層、PixelHeading同文言、Dialog focus trap／復元、全操作44×44px以上、盤面要約、恒久main名、アクセシビリティツリーの重複なしも自動検証した。
  - プレイ画面のpolite／atomic live regionを正確に1個へ統合し、可視の保存失敗bannerをアクセシビリティツリーから除外してターン結果との結合通知だけを公開した。Undo／Restartなど同一文言の再通知も別render opportunityで検証した。キーボードだけで開始からクリアまで操作し、入力ロック・key repeat中の矢印スクロール抑止、active modal内の矢印scroll維持、移動後の操作focus復元も確認した。
  - semantic token 15組のWCAG 2.2 AA contrastを自動計算した。猫／ネズミ全frameはalpha silhouette差20%以上（最小24.50%）、外周形状差50%以上（最小74.66%）、床に露出する外周pixelの95%以上が3:1以上（猫最小96.94%、ネズミ最小98.78%）であり、色なしでも識別可能であることを確認した。
  - Figmaの `Button/Primary` component set [`61:3080`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=61-3080) に二色focus ringを同期し、focus 4 variant（`61:2982`、`61:2989`、`61:3052`、`61:3059`）と共有補正 `chase_game/ui_baseline_amendment_qa08_focus_v1` を登録した。Dialog／Game Clearのaction containerによる外側ringの切り取りを解消し、4環境で祖先clipなしを検証した。この補正はREL-01でv2固定指紋へ統合済み。
  - 実NVDA／VoiceOverによる読み上げ順、同一文言の再通知、Dialog遷移、盤面要約の聴取確認は未実施である。ユーザーの明示指示に基づく `SPEC.md` 16.1のWeb v1限定waiverとして残余リスクを受容し、QA-08を完了扱いとする。これは実スクリーンリーダー適合または包括的なWCAG適合のPASS認証ではない。
- [x] `QA-09` 7-project自動preflightとWeb v1 waiverにより、対象ブラウザの主要フロー受入を確認する。`depends: QA-04, QA-08`
  - [`playwright.qa09.config.ts`](./playwright.qa09.config.ts) と [`qa09-cross-browser.spec.ts`](./tests/e2e/qa09-cross-browser.spec.ts) にChromium engine、branded Chrome stable、branded Edge stable、Firefox engine、Linux WebKit、iPhone 16 portrait／landscape WebKit emulationの7 projectを登録した。production static exportに対し、各projectでresponse header、起動／Help／必須asset／実行時error、Stage 1の無効入力・Undo・Restart・クリア・保存復元、Stage 8の9×9盤面、viewport内配置・44px操作領域・整数pixel scaleの3シナリオを実行する。branded Chrome／Edgeのlocalhost限定DevTools自動Workspace探索は専用pathを `204` で受理し、アプリassetの404と混同しない。
  - Playwright 1.62.1でproduction static exportのChromiumは3/3、公式Linuxコンテナ上のChrome 151／Edge 151は計6/6、iPhone 16 portrait／landscapeは計6/6成功した。先行engine監査ではFirefox／Desktop WebKitも各3/3成功している。監査で検出した393×659の0.5px配置、734×343の非プレイ画面での誤った9×9 fit判定、同viewportでStage 7〜10の上下余白を過大計算する問題を修正し、production版のStage 8回帰を追加した。branded Chrome／Edgeが暗黙取得していた未登録`/favicon.ico`は、Figma node `25:262`由来の明示的なPNG metadataへ置換し、HTTP 200、`image/png`、console error 0を固定した。全7 projectは専用CI jobで継続実行する。
  - 固定Node.js 24.18.0のCIで7 project×3シナリオの21/21に成功した。Linux WebKitとiPhone emulationは実macOS Safari／実iOS Safariの認証ではなく、branded Chrome／Edge preflightも最新1版だけである。対象5ブラウザの最新2メジャー、実macOS Safari、実iOS Safariは未実施だが、ユーザーの明示指示に基づく `SPEC.md` 16.1のWeb v1限定waiverとして残余リスクを受容し、QA-09を完了扱いとする。実機または最新2メジャー適合を確認済みとは扱わない。
- [x] `QA-10` ターン解決16ms、入力フィードバック100ms以内、LCP、CLS、Lighthouse目標を計測し、重大な退行を解消する。`depends: QA-04`
  - [`performance.test.ts`](./tests/unit/performance.test.ts) でNode.js 24.18.0、9×9盤面、履歴30件、warm-up 500回後2,000 sampleの通常ターンp95を16ms未満に固定した。代表実測p95は約0.11msだった。
  - [`qa10-performance.spec.ts`](./tests/e2e/qa10-performance.spec.ts) でproduction static exportのLCP 2,500ms未満／CLS 0.1未満と、Chromium CPU 4倍throttling下20回のinput-to-mutation／input-to-next-RAF p95 100ms未満を自動化した。実測はLCP 124ms／CLS 0.021967、input-to-mutation p95 7.7ms／input-to-next-RAF p95 14.3msで、盤面／D-pad geometry不変、gameplay CLS増分0も確認した。
  - Lighthouse 13.3.0 mobile simulatedをBrotli対応production static serverと測定回ごとの独立した空のChrome profileで3回計測し、中央値はPerformance 100、Accessibility 100、LCP 1,222ms、CLS 0.019、FCP 924ms、TBT 36msだった。目標は90／95／2,500ms／0.1、環境退行guardrailは80／95／4,000ms／0.1とし、正規結果を `test-results/qa10/lighthouse-summary.json` へ出力する。ローカル既定は3回、CIは同じ独立条件で5回の中央値を採用する。
  - 読み込み中と初回タイトルを共有 `WelcomeScreen` に統合し、semantic headingと2行の導入文DOMを継続させた。固定full WOFF2は変更せず `preload: false` とし、FigmaのDesktop [`183:4595`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=183-4595)／Mobile [`183:4596`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=183-4596)、共有データ `chase_game/qa10_loading_shell_v1` へ同期した。`npm run test:performance` と専用CI jobでターン、入力、Web Vitals、Lighthouse guardrailを継続検証する。

## 8. リリース判定

- [x] `REL-01` Figma正規node、実装、Visual baseline、Pixel Asset Manifest、RGBA SHA-256、SPEC版を最終同期する。`depends: QA-05, QA-06`
  - 固定基準線 `UI-Baseline-SPEC-1.1.3-2026-08-01` と `chase-game-ui-baseline-v2` 正規JSONをFigma Gate、SPEC、repo manifestへ同一内容で登録した。固定指紋は `d1a094f067c0ee2a252648b449266743acaa764fdb3fc24210cecf1daa3f4277`。Design Source 74参照／69 unique node、21 asset、16正規画面、6補正、FIG-16／FIG-17監査をdigestで再現検証し、Stage Selectのlockedカードを正式variant `87:7344` と新しいDesktop／Mobile PNGへ同期した。Visualは4環境×8画面の32/32、QA-07は12/12、基準線content testは6/6成功した。
- [x] `REL-02` release candidateの最終状態で `npm run lint` を成功させる。`depends: BASE-06, QA-04, QA-08`
  - Node.js 24.18.0／npm 11.14.1のrelease candidateでESLintを成功させた。
- [x] `REL-03` release candidateの最終状態で `npm run typecheck` を成功させる。`depends: BASE-06, QA-04, QA-08`
  - strict TypeScriptの `tsc --noEmit` をrelease candidateで成功させた。
- [x] `REL-04` `npm test` を成功させる。`depends: ENG-09, ENG-10, SAVE-06, QA-01, QA-02, QA-03`
  - Web v1.0.0 release candidateのVitestをNode.js 24.18.0で再実行し、25 test file／318 testがすべて成功した。
- [x] `REL-05` `npm run test:e2e` を成功させる。`depends: QA-04, QA-07, QA-08`
  - 通常E2Eは39件成功・static専用1件を意図的skip、同じrelease candidateのstatic専用suiteは1/1成功した。Visual 32/32、QA-07 12/12、QA-09 preflight 21/21も成功した。
- [x] `REL-06` `npm run build` を成功させ、`out/index.html` を静的HTTPサーバーで配信して主要フローを再確認する。`depends: REL-02, REL-03, REL-04, REL-05`
  - Next.js 16.2.12 production buildで3/3 static pageを生成し、`out/index.html` の実HTTP配信、Stage 1クリア、Stage 2遷移、resource／HTTP error 0をstatic E2E 1/1で確認した。
- [x] `REL-07` コンソールの未処理例外、hydration error、重大なアクセシビリティエラーが0件であることを確認する。`depends: REL-06`
  - QA-09の全21シナリオでconsole error、page error、request failure、HTTP 4xx／5xxが0件。標準E2Eの15回のaxe全document scanでcritical／serious 0件、hydration error 0件を確認した。
- [x] `REL-08` `SPEC.md` 16章の全完了条件と本書の全必須taskをレビューし、`RELEASE-GATE` を `OPEN` にする。`depends: REL-01, REL-07, QA-09, QA-10`
  - `SPEC.md` 16.1に未実施範囲と残余リスクを明記し、16.2の全コマンド、必須タスク81/81、production成果物をレビューした。Web v1.0.0の `RELEASE-GATE` を `OPEN` とする。

## 変更時の追随タスク

この章は変更が発生した時だけ複製して使用する反復チェックリストであり、変更がない場合はv1の `RELEASE-GATE` 判定対象に含めない。

- [ ] `CHANGE-01` 視覚値変更時はFigma→固定版→実装→Visual確認の順で同期する。
- [ ] `CHANGE-02` Pixel Asset変更時はFigma node→1x PNG→Manifest／RGBA SHA-256→baselineを同一変更で更新する。
- [ ] `CHANGE-03` 挙動変更時はSPEC→Figma prototype→実装→テストの順で同期する。
- [ ] `CHANGE-04` ステージ変更時はmap、`optimalMoves`、QA入力列、solver testを同一変更で更新する。
