# 猫とネズミのターン制追跡パズル 仕様書

| 項目 | 内容 |
| --- | --- |
| 文書名 | `SPEC.md` |
| 仕様バージョン | 1.1.4 |
| 最終更新日 | 2026-08-01 |
| 対象リリース | Web版 v1 |
| 文書の状態 | Web v1リリース受入確定／Figma Design Source固定基準線登録済み／完成 |
| 対象読者 | 企画、Figma担当、Next.js実装者、QA |

本書は、2D見下ろし型のターン制追跡パズル（以下「本ゲーム」）の挙動、コンテンツ、UI設計、実装、および受入試験に関する正規仕様である。

本書における「必須」「しなければならない」は実装・受入の必須条件を、「推奨」は合理的な理由がない限り採用する条件を表す。

---

## 1. Design Source

### 1.1 UI実装ゲート

本ゲームのUIは、Figma MCPを用いて作成した単一のFigma Designファイルを視覚上の正本とする。次の表がすべて登録済みになるまで、Next.js上のUI実装を開始してはならない。本表は2026-08-01時点ですべて登録済みであり、記載した固定基準線に対するUI実装を開始できる。

| 項目 | 必須値 | 現在値 |
| --- | --- | --- |
| FigmaファイルURL | `https://www.figma.com/design/...` 形式 | [猫とネズミの おいかけっこ — Web v1](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz) |
| Figma固定基準線名 | 実装対象を一意に識別できる名前 | `UI-Baseline-SPEC-1.1.3-2026-08-01`。Gate handoff=[`151:4559`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=151-4559)、Final Cross-File監査=[`150:4559`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=150-4559)。`Button/Primary` component set [`61:3080`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=61-3080) のQA-08 focus補正、Welcome shellのDesktop [`183:4595`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=183-4595)／Mobile [`183:4596`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=183-4596) に加え、Help、Stage 3 Board、favicon、`StageCard` locked／disabled（set `87:7568`、variant `87:7344`）の計6補正を統合した。補正契約は `chase_game/ui_baseline_amendment_help_v1`、`chase_game/ui_baseline_amendment_stage3_board_v1`、`chase_game/ui_baseline_amendment_qa08_focus_v1`、`chase_game/qa10_loading_shell_v1`、`chase_game/favicon_asset_v1`、`chase_game/ui_baseline_amendment_stagecard_locked_v1` に記録する。利用可能なFigma MCP／Plugin APIはネイティブVersion Historyのnamed version作成とversion ID取得を公開していないため、本値はネイティブ版履歴ではなく、正規node集合・Manifest・監査結果・画面RGBAを固定する文書化基準線とする。 |
| Design Source固定指紋 | 基準線の構成要素を一意に検証できるSHA-256 | `d1a094f067c0ee2a252648b449266743acaa764fdb3fc24210cecf1daa3f4277`。算出対象は [`manifest.json`](./tests/e2e/visual-baselines/manifest.json) の `sourceRevision.canonical` に保持する `chase-game-ui-baseline-v2` 正規JSON。Design Source registryは74参照／69 unique node、digest=`dac47b9126bd17a74669360d34730e5825d36a4a3f0511390caf74d71a235dfe`、21 asset identity digest=`4e5eae2143130389038a993838708a9c61453dc98fad1b14fc4c070efa903d2a`、16正規画面RGBA aggregate=`44cb62e7a249a9b379a457e0d1c71957e9daa48be05e4cd98bb47674e4f44ffe`、6補正aggregate=`7d33641b96f4020e318528f6ae620d8e45526d3e69730bd479c439d5880306d9`、FIG-16監査digest=`fd670029f5f7b394d0e3574ffef1cf412561b27c0ad9c516afd25690707bdf1b`、FIG-17監査digest=`8547582443c4b0d6803552bc9d9b7aa3dc92ff91e8880316678813ef2f4fbf4b`。正規JSONと指紋はnode `151:4559` の共有データ `chase_game/fig_gate_v2` と `chase_game/ui_baseline_fingerprint_v2` に登録する。旧v1指紋 `2fbf9dd1f0e1b0ed3e8de2675c684fec67c9d7b5ee030be50f79208e167e1a75` は履歴証跡としてのみ保持し、現行実装基準には使用しない。本書1.1.4は16.1のWeb v1リリースwaiverだけを追加する受入条件更新であり、UI、ゲーム挙動、アセットに変更はない。そのため視覚上の正本は `UI-Baseline-SPEC-1.1.3-2026-08-01` と本指紋を変更せず継承する。 |
| Desktop正規フレームnode ID | 8状態分 | 初回タイトル=[`108:3`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=108-3)、ステージ選択=[`108:5`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=108-5)、プレイ待機=[`108:7`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=108-7)、ネズミ移動中=[`108:9`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=108-9)、無効入力=[`108:11`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=108-11)、遊び方=[`108:13`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=108-13)、ステージクリア=[`108:15`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=108-15)、全クリア=[`108:17`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=108-17) |
| Mobile正規フレームnode ID | 8状態分 | 初回タイトル=[`108:4`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=108-4)、ステージ選択=[`108:6`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=108-6)、プレイ待機=[`108:8`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=108-8)、ネズミ移動中=[`108:10`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=108-10)、無効入力=[`108:12`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=108-12)、遊び方=[`108:14`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=108-14)、ステージクリア=[`108:16`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=108-16)、全クリア=[`108:18`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=108-18) |
| 補助状態フレームnode ID | 読み込み中、進捗リセット確認、保存失敗をDesktop／Mobile各1件 | Desktop: 読み込み中=[`123:2`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=123-2)、リセット確認=[`123:4`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=123-4)、保存失敗=[`123:6`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=123-6)。Mobile: 読み込み中=[`123:3`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=123-3)、リセット確認=[`123:5`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=123-5)、保存失敗=[`123:7`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=123-7)。読み込み中の共有導入文はDesktop [`183:4595`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=183-4595)／Mobile [`183:4596`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=183-4596) |
| Pixel Foundations node ID | Pixel Grid、パレット、輪郭、影、書き出し規約 | [`8:2`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=8-2) |
| Pixel Asset component node ID | `Actor/Cat`、`Actor/Mouse`、`Actor/Capture`、`Tile`、`PixelIcon`、`PixelHeading`、`Scrim`、favicon | `PixelIcon`=[`15:2`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=15-2)、`Tile`=[`19:79`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=19-79)、`Actor/Cat`=[`25:466`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=25-466)、favicon原本（`down / idle`）=[`25:262`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=25-262)、`Actor/Mouse`=[`30:1255`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=30-1255)、`Actor/Capture`=[`34:1828`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=34-1828)、`Scrim`=[`40:2000`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=40-2000)、`PixelHeading`=[`45:2964`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=45-2964) |
| Pixel Asset監査node ID | FIG-10の構造、binary alpha、1x／2x一致結果 | [`52:2947`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=52-2947)（v1時点の正規20 gameplay asset、差分channel byte 0）。faviconを含むv2全21 assetの統合監査はPixel Asset Export Manifest行の監査node `144:26624` を正本とする。 |
| Reusable UI component node ID | FIG-11の操作・構成コンポーネント | `Button/Primary`=[`61:3080`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=61-3080)、`Button/Secondary`=[`61:3214`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=61-3214)、`IconButton`=[`66:3300`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=66-3300)、`DirectionButton`=[`69:3277`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=69-3277)、`DPad`=[`70:3358`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=70-3358)、`KeyHint`=[`73:3446`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=73-3446)、`Board`=[`79:8318`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=79-8318)、`HUD`=[`84:7281`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=84-7281)、`StageCard`=[`87:7568`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=87-7568)、`locked/disabled`=[`87:7344`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=87-7344)、`StatusBanner`=[`88:7306`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=88-7306)、`ResultCard`=[`89:7368`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=89-7368)、`Dialog`=[`100:8098`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=100-8098)。lockedカードはsurface／control border／primary text／disabled pattern token、native disabled、4px hard shadowを正規契約とし、補正台帳 `chase_game/ui_baseline_amendment_stagecard_locked_v1` へ登録する。 |
| Component Library監査node ID | FIG-11の構造、lineage、token binding、geometry、contrast結果 | [`106:8098`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=106-8098)（19 public component、193 variant、未登録視覚値・小数座標・回転・detached copy・未解決binding・重なり0） |
| Canonical Screens監査node ID | FIG-12の16正規画面、lineage、token、font、geometry、target、倍率結果 | [`121:2`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=121-2)（8 Desktop＋8 Mobile、8,562 node、815 linked instance、132操作対象、全監査failure 0） |
| Auxiliary Screens監査node ID | FIG-13の6補助画面、挙動、lineage、token、font、geometry、target結果 | [`124:3027`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=124-3027)（3 Desktop＋3 Mobile、2,379 node、178 linked instance、44操作対象、全監査failure 0） |
| Responsive検証フレームnode ID | `320×568`、`768×1024`、`844×390`、`1280×720` の最大9×9盤面検証 | `320×568`=[`125:10861`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=125-10861)、`768×1024`=[`125:10862`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=125-10862)、`844×390`=[`125:10863`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=125-10863)、`1280×720`=[`125:10864`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=125-10864) |
| Responsive検証監査node ID | FIG-14のviewport、整数倍率、safe area、layout、lineage、token、font、geometry、target結果 | [`130:3055`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=130-3055)（4 viewport、3,408 node、403 linked instance、28操作対象、20監査分類のfailure 0） |
| Prototype Flow node ID | FIG-15のhappy path、Help、Undo、Restart、進捗リセット、ステージ選択、全クリア終端 | Cover Flow=[`138:2`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=138-2)。Restart target: Desktop=[`134:19107`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=134-19107)、Mobile=[`134:19709`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=134-19709)。Undo target: Desktop=[`136:16190`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=136-16190)、Mobile=[`136:16792`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=136-16792)。進捗リセットentry: Desktop=[`134:3027`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=134-3027)、Mobile=[`134:3808`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=134-3808) |
| Prototype／Annotation監査node ID | Native reaction、flow start、timeout、hotspot、component／screen／responsive Dev Mode annotation結果 | [`139:21382`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=139-21382)（8 flow start、80 reaction source、16透明hotspot、53 node上の98 annotation、全監査failure 0） |
| Pixel Asset Export Manifest | 各PNGのnode ID、1x寸法、ファイル名、SHA-256 | Handoff台帳: assets 01–10=[`143:4559`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=143-4559)、assets 11–20=[`144:4559`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=144-4559)、favicon原本=[`25:262`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=25-262)。監査=[`144:26624`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=144-26624)。20 gameplay PNGとfaviconの全21 PNGについてkey、Figma node ID、正規path、用途、1x寸法、row／column順、正規化RGBA SHA-256を共有データ `chase_game/pixel_asset_manifest_v1` へ登録した。v2統合監査 `chase_game/fig16_manifest_audit_v2` は21 key／node／path一意、正規化RGBA一致21/21、binary alpha 21/21、failure 0を記録する。faviconは猫の`down / idle`を`#FFFAF0`へ合成した32×32 PNGで、原本と監査nodeの `chase_game/favicon_asset_v1` から追跡できる。従来20 gameplay assetの1x／2x・font・binding・整数geometry監査結果も履歴証跡として維持する。 |
| Final Cross-File監査node ID | FIG-17の全ページ、Design Source参照、lineage、Variables／Styles、binding、font、geometry、1x screenshot結果 | [`150:4559`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=150-4559)（v2統合監査 `chase_game/fig17_cross_audit_v2`：5ページ、74正規参照／69 unique node、21 asset、16正規screenshot、6補正、failure 0。detached copy、未解決lineage／binding／Style、未登録paint、font、整数geometry、回転、gradient、blur、placeholder、44px未満を含む監査を完了）。v1の66参照／20 asset／15 screenshot監査は履歴証跡としてのみ保持する。 |
| DotGothic16固定版 | Figmaとコードで同一の版、配布元、WOFF2 SHA-256 | 登録済み: Google Fonts `Version 1.100`、commit `9a6cc6b8ce992aff77b69c857c46af0b42cdff76`、[`/fonts/DotGothic16-Regular.woff2`](./public/fonts/DotGothic16-Regular.woff2)（500,340 bytes、SHA-256 `ba8513004fcb6c03c831d7eefd7fffe457426346820054a2481c278076796b32`）、[`OFL 1.1`](./public/fonts/DotGothic16-OFL.txt)、Figma handoff [`56:2`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=56-2) |
| SPECとの最終同期日 | `YYYY-MM-DD` | `2026-08-01` |
| UI実装ゲート | 全項目登録後に `OPEN` | `OPEN` |

未登録値を推測したり、仮のデザインでUI実装を進めたりしてはならない。

### 1.2 正本の責任範囲

- 本書は、ゲームルール、ネズミAI、ターン順、入力の意味、進行、保存形式、必須のsemantic token／component名、指定viewport、書体、ピクセルグリッド、画像寸法、フレーム順、整数倍率、固定モーション時間、アクセシビリティの下限、性能要件の正本とする。
- Figmaは、本書のピクセルアート制約内で、レイアウト、余白、各tokenのresolved value、色値、各PNGのピクセル配置、component variantの見た目、視覚状態、画面遷移表現の正本とする。
- 挙動の競合は本書、見た目の競合はFigmaを優先する。
- 挙動と見た目の両方に関係する変更は、本書とFigmaを同じ変更単位で更新する。
- Figmaに存在しない視覚値やvariantをコードだけに追加してはならない。
- 本書に存在しないゲーム挙動をFigmaプロトタイプだけに追加してはならない。

---

## 2. プロダクト概要

### 2.1 コンセプト

ユーザーが猫を有効な1手だけ進めるたびに、未捕獲で合法な移動先があるネズミは猫から逃げるように1マス移動する。ユーザーは決定論的なネズミの行動を予測し、壁、障害物、分岐、行き止まりを利用してネズミを追い詰め、捕まえる。

### 2.2 目標

- 短い入力と明確なルールだけで、先読みと地形利用を楽しめること。
- 同じ状態と入力からは必ず同じ結果になり、試行錯誤が学習につながること。
- PCとスマートフォンの双方で、追加インストールなしに遊べること。
- 10ステージを通して、基本移動から長い迂回経路の読みまで段階的に学べること。
- キーボード、ポインター、タッチ、支援技術から同じゲーム進行へアクセスできること。

### 2.3 対象ユーザー

短時間で論理パズルを遊びたいWebユーザーを主対象とする。ゲーム経験やキーボード操作への習熟を前提としない。

### 2.4 v1の非目標

次の機能はv1に含めない。

- 複数のネズミ
- ランダムなネズミAIまたは複数AIタイプ
- 可動ブロック、スイッチ、罠、戦闘
- 手数制限、ライフ、ゲームオーバー
- オンラインランキング、共有、マルチプレイ
- アカウント、認証、サーバー保存、API、データベース
- 音声、BGM、振動
- ダークモード
- 日本語以外へのローカライズ
- PWAインストール、オフラインキャッシュ
- マップエディタ
- ヒント、自動解答、最短手の表示
- リアルタイム移動、キー長押しによる連続ターン

---

## 3. 用語と座標

| 用語 | 定義 |
| --- | --- |
| 猫 | ユーザーが操作する1体のキャラクター。ゲームエンジン内の `player` に対応する |
| ネズミ | 猫から逃げる1体のキャラクター。ゲームエンジン内の `enemy` に対応する |
| 有効手 | 猫が歩行可能な隣接マスへ移動する入力 |
| 無効入力 | 壁、障害物、盤外へ進もうとする入力 |
| ターン | 有効な猫の移動と、それに続く捕獲判定・ネズミ行動の一組 |
| 捕獲 | 猫がネズミの現在マスへ入ること |
| 歩行可能 | `.`、`P`、`E` で表されるマス |
| 通行不可 | `#` または `O` で表されるマス |

- 座標原点は左上を `(row: 0, col: 0)` とする。
- `row` は下方向、`col` は右方向へ増加する。
- 移動は4近傍のみとし、斜め移動とその場待機の入力は存在しない。
- 方向の内部表現は `up`、`right`、`down`、`left` とする。
- ステージ記号 `P` は猫の初期位置、`E` はネズミの初期位置を表す。
- TypeScriptの `player`、`enemy`、`playerMoved`、`enemyMoved`、`enemyStayed` と、ステージ記号 `P`、`E` はゲームロジック上の固定識別子として維持する。ユーザー向けコピー、代替テキスト、読み上げ通知では「猫」「ネズミ」を使用し、「プレイヤー」「敵」と表示しない。

---

## 4. ゲームルール

### 4.1 初期状態

- ステージ定義から猫（`player`）とネズミ（`enemy`）の初期位置を読み込む。
- 手数は0、Undo履歴は空、フェーズは `playing` で開始する。
- プレイ途中の盤面と選択中ステージは永続化しない。再読み込み時は、進捗がなければ初回タイトル、進捗があればステージ選択へ戻る。

### 4.2 ターン解決順

1. フェーズが `playing` で、入力ロック中でない場合だけ移動入力を受理する。
2. 猫の移動先を計算する。
3. 移動先が盤外、壁、障害物の場合は無効入力とする。
   - 状態と手数を変更しない。
   - Undo履歴を追加しない。
   - ネズミを動かさない。
   - 短い視覚フィードバックとステータス通知だけを行う。
4. 有効手の場合、ターン開始前の論理状態をUndo履歴へ1件追加する。
5. 猫を移動し、手数を1増やす。
6. 猫の移動先がネズミの現在位置なら、即座に捕獲する。
   - ネズミはそのターンに移動しない。
   - フェーズを `stageCleared` にする。
7. 未捕獲の場合だけ、5章の規則でネズミの移動先を1つ決定して移動する。
8. 論理状態を1回の `resolveTurn` 呼び出しで原子的に確定する。
9. UIは確定済みの結果を「猫の移動→ネズミの移動」の順に演出する。演出中は入力をロックする。

ネズミの候補から猫の移動後位置を除外するため、ネズミが猫へ移動して捕獲する、または両者が同一マスでターンを終える状態は発生しない。ネズミは猫の移動前位置へ移動してよい。

### 4.3 捕獲とステージクリア

- 捕獲手を手数に含める。
- 捕獲後はUndoを無効にする。
- 捕獲直後にクリア済み状態とベスト手数を実行時進捗へ反映し、永続化を試みる。
- 論理状態、進捗、保存試行は捕獲ターン解決直後に確定する。通常モーションでは9.8の捕獲演出完了後、reduced motionでは最終捕獲フレームへの即時同期後にステージクリアダイアログを表示し、自動で次面へ遷移しない。
- ダイアログには今回の手数、保存済みベスト手数、次のステージ、もう一度、ステージ選択の操作を表示する。
- Stage 1から9の「次のステージ」は次面を初期状態で開始する。
- Stage 10では「次のステージ」の代わりに「ゲームクリアへ」を表示する。この操作を選んだ時、全ステージが完了済みならフェーズを `gameCleared` にして全クリア画面へ進む。

### 4.4 Undo

- 現在のステージ内で、ステージクリア前の有効ターンを履歴数の上限なく戻せる。本書の「無制限Undo」は履歴の深さを制限しないことを意味し、クリア確定後の巻き戻しは含まない。
- 1回のUndoで、猫の位置、ネズミの位置、手数、フェーズをターン開始前へ戻す。
- 無効入力は履歴に入らない。
- 履歴が空、入力ロック中、またはフェーズが `playing` 以外の場合はUndoを無効にする。
- Undo後に新しい手を入力した場合、戻す前の未来履歴は保持しない。

### 4.5 Restart

- 現在のステージを初期配置、手数0、履歴なし、`playing` へ戻す。
- 進捗、クリア済み状態、保存済みベスト手数は変更しない。
- プレイ中は確認なしで実行してよい。
- 入力ロック中はRestartをdisabledとし、操作をキューしない。ステージ遷移、Restart、unmount時は表示層の保留中timer／callbackを破棄し、古い演出が新しい盤面へ反映されないようにする。

### 4.6 敗北条件

敗北条件、手数上限、時間制限は設けない。ユーザーはUndoまたはRestartを使用して継続できる。

---

## 5. ネズミAI

### 5.1 必須特性

- 完全に決定論的であり、乱数、時刻、端末、アニメーション状態に依存しない。
- 同一のステージ、猫の位置、ネズミの位置からは常に同一の移動先を返す。
- 猫やネズミの過去の移動履歴を評価に使用しない。

### 5.2 移動候補

ネズミの現在位置から `up`、`right`、`down`、`left` の各隣接マスを調べ、次の条件をすべて満たすマスを候補とする。

- 盤面内である。
- `#` または `O` ではない。
- 猫の移動後位置ではない。

候補が0件の場合、ネズミは現在位置に留まる。候補が1件以上ある場合、ネズミは必ずいずれかへ移動し、その場には留まらない。

### 5.3 距離評価

- 候補ごとに、候補位置から猫の移動後位置までの最短経路距離をBFSで計算する。
- BFSは盤面の4近傍を使用し、`#` と `O` を通行不可とする。
- 他方の駒の占有は距離計算用グリッドの障害物にはしない。
- 最短距離が最大になる候補を選ぶ。
- 距離が同じ候補は、`up → right → down → left` の固定優先順位で選ぶ。
- 正規ステージは歩行可能領域が連結しているため、距離は必ず有限になる。有限でない距離が検出されたステージは不正データとして扱う。

### 5.4 擬似コード

```text
chooseEnemyMove(level, playerAfterMove, enemy):
  candidates = legal adjacent cells in [up, right, down, left]
               excluding playerAfterMove

  if candidates is empty:
    return enemy

  scored = candidates.map(candidate => {
    distance = shortestPathLength(level, candidate, playerAfterMove)
    priority = index in [up, right, down, left]
    return { candidate, distance, priority }
  })

  return scored
    sorted by distance descending, priority ascending
    first candidate
```

---

## 6. 進行と保存

### 6.1 ステージ進行

- 全10ステージ固定とする。
- 初回起動時はStage 1だけを解放する。
- ステージを初めてクリアした時、次のステージを解放する。
- 過去面の再クリアで、解放済みの後続ステージやクリア済み状態を取り消してはならない。
- 解放済みステージは任意に再挑戦できる。
- Stage 10はStage 9のクリア後にのみ解放される。
- 全10ステージのクリア済み状態が揃った時にゲームクリアとする。
- 最短解の値とQA入力列はユーザーUIへ表示しない。ユーザーへ表示するのは自己ベストだけとする。
- 進捗があり未クリア面が残る場合、「続きから」は `highestUnlocked` が示す未クリアステージを開始する。
- 全10面がクリア済みの場合、「続きから」は表示せず、「全クリア結果」と任意のStageCardを表示する。

### 6.2 保存キー

```text
chase-game:progress:v1
```

### 6.3 保存データ

```ts
interface ProgressV1 {
  version: 1;
  highestUnlocked: number; // 1..10
  completed: LevelId[];
  bestMovesByStage: Partial<Record<LevelId, number>>;
}
```

- 既定値は `{ version: 1, highestUnlocked: 1, completed: [], bestMovesByStage: {} }` とする。
- `completed` は重複のないステージID配列とする。
- `bestMovesByStage` は、クリア時の手数が保存値より小さい場合だけ更新する。
- `highestUnlocked` は1から10の範囲とする。
- Stage Nが `completed` に存在する場合、Stage 1からN-1もすべて `completed` に存在しなければならない。
- `bestMovesByStage` のキーは `completed` に含まれるステージだけに許可し、値は1以上の整数とする。すべてのクリア済みステージに対応する値が必要である。
- 保存されたベスト手数は、対応ステージの `optimalMoves` 以上でなければならない。
- `highestUnlocked` は、未クリア時は1、それ以外は連続してクリア済みの最終ステージの次（最大10）と一致しなければならない。
- プレイ途中の位置、手数、Undo履歴、入力ロック状態は保存しない。
- 保存は初期進捗作成、ステージクリア、進捗リセット時に行う。

### 6.4 読み込みと障害時

- `localStorage` はClient Componentのマウント後にのみ読む。
- SSRと初回Client描画では `progressStatus: "loading"` とし、初回／再訪のどちらとも断定しない中立的な画面シェルを表示する。
- 中立シェルと初回タイトルは同じ `WelcomeScreen` を使用し、同一のsemantic heading「猫とネズミの おいかけっこ」と、1行目「猫を動かすと、ネズミも1マス逃げる。」／2行目「壁と行き止まりを使って、つかまえよう！」の導入文を同じDOMとして継続させる。導入文のFigma正本はDesktop [`183:4595`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=183-4595)／Mobile [`183:4596`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=183-4596) とする。
- 中立シェルは本画面と同じ外枠寸法を確保し、「進捗を読み込み中」と支援技術へ通知する。操作可能な開始CTAは表示せず、初回タイトルでのみ開始操作と遊び方を表示する。
- 読み込み完了後に `progressStatus: "ready"` とし、初回タイトルまたはステージ選択を表示する。これによりhydration mismatch、画面のちらつき、主要なレイアウトシフトを防ぐ。
- 保存不能へ移行した場合は `progressStatus: "memoryOnly"` とするが、ゲーム操作は `ready` と同様に継続する。
- JSON解析失敗、version不一致、型不正、範囲外値、フィールド間の不変条件違反がある場合は全体を既定値へ戻す。
- 不正データを部分的に信用してはならない。
- 書き込みが可能なら、不正データを既定値で上書きする。
- 保存APIの例外、容量超過、プライベートモード制約などで保存できない場合もゲームはメモリ内で継続する。
- 読み込み時のI/O例外では既定進捗と `memoryOnly` を使用する。書き込み時のI/O例外では、すでに更新した実行時進捗を保持したまま `memoryOnly` へ移行する。
- 不正JSONを正常に既定値で上書きできた場合は `ready`、上書きにも失敗した場合は `memoryOnly` とする。
- 保存できないことを、同一セッションで1回だけ非モーダルなステータス通知として表示する。

### 6.5 進捗リセット

- タイトルまたはステージ選択から実行できる。
- 実行前に確認ダイアログを表示する。
- 確定時は保存キー、実行時進捗、選択中ステージを既定値へ戻し、初回タイトルを表示する。
- キャンセル時は何も変更しない。

---

## 7. 画面とユーザーフロー

### 7.1 画面状態

| 状態 | 必須内容 |
| --- | --- |
| 進捗読み込み中 | 中立シェル、読み込み状態。初回／再訪のCTAは表示しない |
| 初回タイトル | ゲーム概要、「ゲームを始める」、「遊び方」 |
| 再訪時ステージ選択 | 10面のlocked／unlocked／completed状態、ベスト手数、「続きから」、「進捗をリセット」 |
| プレイ待機 | 盤面、Stage番号、手数、状態、Undo、Restart、Help、方向操作 |
| ネズミ移動中 | 入力ロック状態、移動中のネズミ、操作のdisabled表現 |
| 無効入力 | 盤面を変えず、短いblocked表現とステータス通知 |
| 遊び方 | ターン順、ネズミAI、`P=猫`／`E=ネズミ`を含む記号凡例、操作説明 |
| ステージクリア | 捕獲後盤面、今回手数、自己ベスト、遷移操作 |
| 全クリア | 全面クリア結果、各面再挑戦、Stage 1から遊ぶ、ステージ選択へ戻る |
| 進捗リセット確認 | 削除対象の説明、確定、キャンセル |
| 保存失敗 | ゲームを継続できる非モーダル通知 |

### 7.2 基本フロー

```text
初回タイトル
  → Stage 1
  → ステージクリア
  → 次ステージ
  → …
  → Stage 10クリア
  → 全クリア

再訪時
  → ステージ選択
  → 解放済みステージ
  → ステージクリア／ステージ選択へ戻る
```

### 7.3 ダイアログ

- ダイアログ表示中は背面のゲーム入力を無効にする。
- フォーカスをダイアログ内へ移し、閉じた時は起点へ戻す。
- `Escape` は遊び方と確認ダイアログを閉じる。
- ステージクリアおよび全クリアは誤って閉じないよう、明示したボタンでのみ遷移する。
- フォーカストラップを実装し、閉じる操作には可視ラベルまたはアクセシブルネームを付ける。

---

## 8. 入力

### 8.1 移動

| 操作 | 入力 |
| --- | --- |
| 上 | `ArrowUp` または `W`、D-pad上 |
| 右 | `ArrowRight` または `D`、D-pad右 |
| 下 | `ArrowDown` または `S`、D-pad下 |
| 左 | `ArrowLeft` または `A`、D-pad左 |

- キーは大文字・小文字を区別しない。
- D-padはマウスクリックとタップの双方を受理する。
- 盤面セルのクリックによる経路移動、スワイプ、長押し連続入力は実装しない。
- ゲーム操作領域がアクティブで、モーダルやテキスト入力がない場合だけ矢印キーのページスクロールを抑制する。

### 8.2 多重入力

- 論理状態は1入力につき最大1ターンだけ更新する。
- 移動演出開始から終了まで追加入力を無視し、キューしない。
- キーリピートも入力ロックに従う。
- ロック解除後に押下中のキーから自動で次ターンを発生させない。新しいkeydownを必要とする。

---

## 9. Figma MCP UI仕様

### 9.1 作成原則

- Figmaファイルの作成、Variables、Styles、コンポーネント、画面、プロトタイプ、および以後の視覚変更はFigma MCP経由で行う。
- 手動操作はレビュー、コメント、承認に限り、正規ノードの変更には使用しない。
- 作業前に対象ファイル、既存ページ、利用可能なライブラリ、既存コンポーネント、Variables、Stylesを調査する。
- 利用可能なデザインシステム資産がある場合は再利用し、同等資産を重複作成しない。
- 色、間隔、角丸、文字、影、モーションに説明のない生値を残さない。
- 画面は外枠から作り、Auto Layoutとconstraintsを使用して上位から下位へ段階的に構築する。
- 再利用要素は初回からコンポーネント化し、detached copyを正規画面へ配置しない。
- 猫、ネズミ、地形、アイコン、固定見出し、パネル、ボタン、バナー、背景模様を含むすべてのグラフィックは、Figma MCPで作成した正規ノードを起点とする。コードだけで図形、装飾、色、スプライトvariantを追加してはならない。
- ピクセルアートはFigmaの1pxグリッド上で、整数座標とハードエッジのピクセル形状だけを使用して作成する。
- 各主要工程後にFigma MCPで構造とスクリーンショットを検証する。

### 9.2 ファイル構成

| Page | 内容 |
| --- | --- |
| `00 Cover & Flow` | タイトル、SPEC版、Figma版、同期日、正規node ID、happy path |
| `01 Foundations` | Pixel Grid、色、文字、spacing、size、stroke、ハードシャドウ、motion、focus、PNG書き出し規約 |
| `02 Components` | 再利用コンポーネント、全variant、Pixel Assetカタログ |
| `03 Screens` | Desktop／Mobileの正規画面とレスポンシブ検証 |
| `04 Prototype & Handoff` | 遷移、モーション注釈、アクセシビリティ注釈、実装対応 |

### 9.3 Foundations

v1は単一ライトテーマとする。暖色系オフホワイトのcanvas、明るいsurface、チャコールの壁、暖色のオレンジ系トラ猫、青みのあるグレー系ネズミを基本方向とし、正確な色値、spacing、stroke、ハードシャドウはFigma Variables／Stylesで確定する。角丸、滑らかな曲線、gradient、blur、アンチエイリアスを前提とする表現は使用しない。

本書が固定するsemantic token名は次のとおりとする。

- Color: `color/canvas`、`color/surface`、`color/board`、`color/floor`、`color/wall`、`color/obstacle`、`color/cat`、`color/mouse`、`color/success`、`color/invalid`、`color/text-primary`、`color/text-muted`、`color/border-subtle`、`color/border-control`、`color/grid`、`color/focus`、`color/scrim`
- Spacing: `space/xs`、`space/sm`、`space/md`、`space/lg`、`space/xl`、`space/2xl`
- Size: `size/pixel-base`、`size/tile`、`size/actor`、`size/icon`、`size/control-min`
- Radius: `radius/none`
- Stroke: `stroke/thin`、`stroke/focus`、`stroke/heavy`
- Shadow: `shadow/pixel`
- Motion: `motion/button`、`motion/actor`、`motion/dialog`、`motion/capture`

固定値は `size/pixel-base=1px`、`size/tile=32px`、`size/actor=24px`、`size/icon=16px`、`size/control-min=44px`、`radius/none=0`、`motion/button=0ms`、`motion/actor=160ms`、`motion/dialog=0ms`、`motion/capture=240ms` とする。

Figma名からCSS Custom Property名への変換は、先頭へ `--` を付け、`/` を `-` に置換する。例: `color/canvas` は `--color-canvas`、`motion/actor` は `--motion-actor` とする。Figma variableとCSS variableはこの変換規則で1対1対応させる。

- 本文、ボタン、数値、可変ラベルは選択可能なライブテキストとし、固定版の `DotGothic16 Regular` を使用する。Figmaとコードは同一フォントファイルを使用し、配布元、版、WOFF2のSHA-256をDesign Source表へ記録する。参考: [Figmaフォントカタログ](https://www.figma.com/fonts/dotgothic16/)、[Google Fonts登録情報](https://github.com/google/fonts/issues/7056)
- v1の正規フォントソースはGoogle Fonts commit `9a6cc6b8ce992aff77b69c857c46af0b42cdff76` の `ofl/dotgothic16/DotGothic16-Regular.ttf`（`Version 1.100`、2,069,236 bytes、SHA-256 `3ad9af88726d42b40f7f365f0dcac785af73cf20ea6f1d5b44e57cc21150b8f1`）とする。CPython 3.12.11、FontTools 4.63.0、Brotli 1.2.0で単一WOFF2へ変換し、500,340 bytes、SHA-256 `ba8513004fcb6c03c831d7eefd7fffe457426346820054a2481c278076796b32` のファイルだけを正規実装へ登録する。固定成果物は `public/fonts/DotGothic16-Regular.woff2`、著作権表示とOFL 1.1原文は `public/fonts/DotGothic16-OFL.txt` とし、OFL原文は4,492 bytes、SHA-256 `b6630c61ea078cacd7fabe37d14ffe557a0b45b06683374a9aa9e24262993e33` とする。Figmaの実装引き継ぎ正本は `01 Foundations` の [`Font / Implementation Handoff`（node `56:2`）](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=56-2) とする。
- ライブテキストは16px以上、ウェイト400のみとし、`font-synthesis: none` で疑似太字・疑似斜体を禁止する。OS／ブラウザによる文字ラスタライズ差はアクセシビリティ上の明示的な例外として許容する。
- 数値表示はtabular numeralsを使用する。
- ゲームロゴと固定の主要見出しだけを、Figmaでピクセル単位に作成した1x PNGとする。対象はゲームタイトル、ステージ選択、遊び方、ステージクリア、ゲームクリアとし、ボタン、本文、状態通知、手数、ステージ番号などの可変文字は画像化しない。
- `PixelHeading` の正規文字列は、`title="猫とネズミの おいかけっこ"`、`stage-select="ステージをえらぶ"`、`help="あそびかた"`、`stage-clear="ステージクリア"`、`game-clear="ゲームクリア"` とする。画像、Figma component名のdescription、HTML見出し、テストfixtureで表記を一致させる。
- グラフィックの影はオフセットが整数pxの不透明なハードシャドウだけを使用し、blur、半透明の縁、滑らかなelevation shadowを使用しない。
- `color/cat` と `color/mouse` はFigma内のキャラクターパレット、凡例、フォーカス補助色の意味を持つ。コードで多色PNGを単色へtintまたはrecolorする用途には使用しない。
- `border-subtle` は装飾専用とし、操作要素やセルを識別する唯一の境界に使用してはならない。
- `border-control`、`grid`、フォーカス、およびActorの識別に必要な輪郭は隣接背景に対して3:1以上のコントラストを持つ。Actor内の縞、耳、目、ハイライトなど、輪郭識別に不要な個別の装飾pixelへ一律3:1を要求しない。
- `Button/Primary` のfocusは、`color/action-highlight` の内側2px borderと `color/focus` の外側2px ringを同時に表示する。外側ringは `stroke/focus` を使用し、ボタン寸法、label位置、4px hard shadowを変えてはならない。
- 通常テキストと大きなテキストは10章のコントラスト要件を満たす。
- 上記固定値と本書が定めるピクセル／モーション制約は本書を正本とし、Figmaへ同じ値を設定する。それ以外のresolved valueはFigmaだけで変更してコードへ同期し、本書はtoken名または制約が変わる場合に限り更新する。

### 9.4 コンポーネント

最低限、次をFigmaコンポーネントとして作成する。画面レイアウト用コンポーネントはAuto Layoutを使用し、固定ピクセルアセットは整数寸法のフレームとvariant setを使用する。

- `Button`: hierarchy、size、state、leadingIcon、width。hierarchyは正規component set identityの `Button/Primary`／`Button/Secondary` で表し、残りの軸を各setのvariant propertyとする
- `IconButton`: undo、restart、help、closeと各state。内部に `PixelIcon` を使用する
- `DirectionButton`／`DPad`: 4方向と各state
- `KeyHint`: Arrow／WASD、default／active
- `Tile`: floor／wall／obstacle、default／blocked-feedback
- `Actor/Cat`: up／right／down／left × idle／stepA／stepB
- `Actor/Mouse`: up／right／down／left × idle／stepA／stepB
- `Actor/Capture`: frame-1／frame-2／frame-3／frame-4
- `PixelIcon`: undo／restart／help／close／up／right／down／left
- `PixelHeading`: title／stage-select／help／stage-clear／game-clear
- `Board`: 可変行列、ready／locked／captured
- `HUD`: horizontal／stacked、cat-turn／mouse-turn／cleared
- `StageCard`: locked／unlocked／current／completed
- `StatusBanner`: neutral／invalid／success
- `Dialog`: help／stage-clear／confirm-reset
- `ResultCard`
- `Scrim`

操作コンポーネントは `default`、`hover`、`pressed`、`focus`、`disabled` を持つ。状態切り替えはピクセル配置、輪郭、ハードシャドウの整数変化で表し、滑らかな補間を使用しない。盤面の地形とActorは別レイヤーにし、セルとActorの組み合わせごとのvariantは作らない。

### 9.5 ピクセルアートと視覚識別

- 基準解像度は1マス32×32 logical pxとし、Figmaの1pxを1 logical pxとして制作する。
- 猫とネズミの各フレームは透明な32×32pxキャンバスとし、非透明部分を中央の最大24×24px、すなわち各辺4px以上の内側へ収める。全フレームの共通anchorをキャンバス内の `(x: 16, y: 28)` とし、接地する最下端を `y: 27` に揃える。耳、縞、尻尾を持つオレンジ系トラ猫と、丸い耳、細い尻尾、小さい体格を持つ青みのあるグレー系ネズミとして、色なしでも輪郭で識別できるようにする。
- 猫とネズミはそれぞれ4方向×3フレームを持つ。スプライトシートは96×128px、列順は `idle → stepA → stepB`、行順は `up → right → down → left` とする。
- 捕獲演出は32×32px×4フレームの128×32pxストリップとし、列順を `frame-1 → frame-2 → frame-3 → frame-4` とする。猫が飛びつき、星と煙が現れる遊びとして表現し、傷、苦痛、流血などの暴力表現を含めない。
- floor、wall、obstacleは各32×32pxの個別PNG、UIアイコンは透明余白を含むキャンバス全体が各16×16pxの個別PNGとする。PixelIconは操作コンポーネント内で整数座標の中央揃えとし、操作時のhit targetは10章に従い44×44 CSS px以上とする。
- `Scrim` は4×4pxのbinary-alpha PNGをnative sizeで反復する不透明dither patternとし、要素全体の半透明opacity、gradient、blurで代用しない。
- 固定見出しPNGは内容に必要な整数寸法で書き出し、2倍表示も1x原本の各ピクセルを2×2へ複製する整数拡大だけで生成する。
- `01 Foundations` とPixel Assetカタログには1x正規アセットと、同じ原本を整数拡大した2x検証instanceを並べる。2x版を独立編集したり、再描画したりしてはならない。
- 画像はFigmaの整数座標に置いた1×1px矩形または同等のハードエッジ形状だけで構成し、1x PNGとして書き出す。小数座標、回転、skew、曲線、gradient、blur、補間、アンチエイリアスされた輪郭を禁止する。
- PNGのアルファ値は完全透明の0または完全不透明の255だけを許可し、半透明ピクセルを禁止する。透明余白は許可する。
- 壁は濃いチャコールの不透明なピクセル面、障害物は中間色と反復ピクセルパターンを併用する。状態、Actor、地形を色だけで区別してはならない。
- SVG、滑らかなvector、文字グリフをアイコンやActorの代替として使用してはならない。

### 9.6 正規フレーム

Desktop `1440×900` とMobile `390×844` で、次の8状態をそれぞれ作成する。合計16フレームを正規デザインとする。

全正規フレームは猫、ネズミ、ピクセル地形、PixelIcon、PixelHeadingへ更新し、旧来の抽象Actorや滑らかなベクター装飾を残さない。

1. 初回タイトル
2. 再訪時ステージ選択
3. プレイ待機
4. ネズミ移動中／入力ロック
5. 無効入力フィードバック
6. 遊び方ダイアログ
7. ステージクリア
8. 全クリア

進捗読み込み中、進捗リセット確認、保存失敗bannerは、Desktop `1440×900` とMobile `390×844` の補助状態フレームとして `04 Prototype & Handoff` に作成する。読み込み中には6.4の共有導入文を配置し、その正規nodeをDesktop [`183:4595`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=183-4595)／Mobile [`183:4596`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=183-4596)、補正契約を共有データ `chase_game/qa10_loading_shell_v1` とする。

さらに `320×568`、`768×1024`、`844×390`、`1280×720` で制約を検証する。全フレームは本番の日本語コピーを使用し、Lorem ipsumや未確定プレースホルダーを残さない。

### 9.7 レスポンシブ

- `<768px`: mobile、盤面と操作を縦積み。
- `768px–1023px`: compact、縦積み。
- `>=1024px`: 盤面と最大280pxのサイドレールを横並び。
- `orientation: landscape` かつviewport高さ600px以下では幅breakpointを上書きし、盤面と最大280pxのサイドレールを横並びにする。`844×390` はこの配置を使用し、サイドレール内にHUD、D-pad、Undo、Restart、Helpを収める。
- ピクセル表示倍率 `PixelScale` は `1 | 2` だけを許可し、1マスを1倍では32×32 CSS px、2倍では64×64 CSS pxで表示する。3倍以上、端数倍率、viewportへ合わせた連続拡縮を禁止する。
- 実行時はsafe area、HUD、主要操作を差し引いた盤面領域へ収まる最大の `PixelScale` を選ぶ。2倍が収まれば2、収まらなければ1とし、1倍も収まらないレイアウトをリリースしてはならない。
- 正規・検証viewportで期待する倍率は、`1440×900`、`768×1024`、`1280×720` が2、`390×844`、`320×568`、`844×390` が1とする。
- 盤面セルは正方形を維持し、セル寸法を32pxまたは64pxから変えない。盤面全体の縦横比はステージの行列数に従い、余剰領域は盤面外の余白へ割り当てる。
- PNGは `image-rendering: pixelated` を使用し、対応ブラウザ向けに `image-rendering: crisp-edges` をフォールバックとして指定する。CSS `transform: scale()`、画像補間、小数のbackground position／translateを使用しない。
- 最大9×9盤面、HUD、主要操作をviewportへ収め、横スクロールを発生させない。
- 320px幅では外側余白を12pxまで縮小してよい。
- モバイルの方向ボタンは48×48pxを標準とし、すべての操作対象を44×44 CSS px以上にする。
- `env(safe-area-inset-top)`、`env(safe-area-inset-right)`、`env(safe-area-inset-bottom)`、`env(safe-area-inset-left)` を対応する各辺の外側余白へ加算し、notch、Dynamic Island、home indicatorに盤面や主要操作が隠れないようにする。

### 9.8 モーション

- 論理状態とアニメーション状態を分離する。
- 猫の移動後にネズミの移動を見せるが、論理更新は先に完了していること。
- 1マス移動は160msとし、0、40、80、120、160ms時点で移動元から0、8、16、24、32 logical pxの位置を表示する。2倍表示では各値を2倍する。4回の位置変化はすべて整数で、easingやサブピクセル補間を使用しない。
- 移動中の表示フレームは0、40、80、120、160ms時点で順に `idle → stepA → stepB → stepA → idle` とし、猫とネズミで共通とする。実装は明示的な段階keyframeまたは同値な `steps(4, end)` を使用する。
- 初期向きは猫からネズミへの差分を `dr = enemy.row - player.row`、`dc = enemy.col - player.col` とし、`abs(dc) >= abs(dr)` かつ `dc !== 0` なら猫を左右方向、それ以外は上下方向へ向ける。同値は横方向を優先し、ネズミは猫と反対方向を向く。
- 移動後は各Actorをその移動方向へ向ける。`enemyStayed` と無効入力は向きを変更せず、捕獲時は猫を捕獲手の方向へ向けてネズミの直前向きを維持する。Restartは初期向きへ戻す。
- Undoは巻き戻しアニメーションを行わず即時にsnapする。`history` の最古→最新と現在stateを順に走査し、各Actorの位置が変化した最後の方向を採用する。変化が一度もなければ初期向きを使用するため、表示上の向きをゲーム状態へ保存しない。
- 通常ターンは猫160ms→ネズミ160msの順で最大320msとする。`enemyStayed` は猫の160msだけを再生し、ネズミの位置、向き、`idle` を維持する。
- 捕獲ターンは猫の移動160ms→方向非依存の捕獲4フレーム240msの順で最大400msとする。捕獲フレームを各60ms表示し、終了後は表示phaseを `captured`、`captureFrame: 4` として保持してからステージクリアダイアログを表示する。論理上のクリア、進捗更新、保存試行は従来どおりターン解決直後に行う。
- `motion/actor` は160ms、`motion/capture` は240ms、`motion/button` と `motion/dialog` は0msを固定値とする。これらの値と段階遷移は本書を正本とし、Figmaは同じ値へ同期する。
- 入力後100ms以内に最初の視覚フィードバックを開始する。
- `prefers-reduced-motion: reduce` では中間位置と中間フレームを再生せず、通常手は猫とネズミを最終位置の `idle` へ即時同期する。捕獲時は同一tickで表示phaseを `captured`、`captureFrame: 4`、`inputLocked: false` へ遷移し、ステージクリアダイアログを直ちに表示する。
- 点滅、画面全体の揺れ、大きな視差は使用しない。

### 9.9 プロトタイプとハンドオフ

- タイトル→プレイ→クリア→次面→全クリアのhappy pathを接続する。
- Help、Undo、Restart、進捗リセット、ステージ選択への遷移を接続する。
- プロトタイプはゲームAIを再実装せず、遷移とモーションだけを表す。
- CoverにSPEC版、Figma版、同期日、実装対象node ID一覧を記載する。
- コンポーネントproperty名、default variant、フォーカス順、disabled条件、status copy、breakpoint挙動をDev Mode annotationへ記載する。
- Pixel Asset Export Manifestには、全PNGのFigma node ID、1xファイル名、用途、幅、高さ、行列／フレーム順、SHA-256を記録する。Figma node→1x PNG→実装manifestを一意に追跡できないアセットは使用しない。
- 実装完了後、正規nodeのスクリーンショットと実装をoverlay比較する。

---

## 10. アクセシビリティ

- WCAG 2.2 AAを必須基準とする。
- 通常テキストは4.5:1以上、大きな文字は3:1以上、UI境界とフォーカスは3:1以上のコントラストを持つ。
- ページには論理的な見出し階層、ランドマーク、スキップ可能な構造を設ける。
- 盤面セルを81個の個別フォーカス対象にはしない。
- 盤面は読み上げ可能な名前を持ち、盤面サイズ、猫の座標、ネズミの座標、手数、現在状態を簡潔なテキストでも提供する。
- ターン結果、無効入力、ネズミの待機、捕獲、ステージ遷移、保存失敗を「猫」「ネズミ」の語を使って専用の `aria-live="polite"`、`role="status"`、`aria-atomic="true"` 領域で通知する。プレイ画面に同時に存在するlive regionは正確に1個とし、保存失敗とターン結果が同時に起きた場合は1個の通知文へ結合する。このとき可視の保存失敗bannerは `aria-hidden="true"` とし、同じ文言をアクセシビリティツリーへ重複公開しない。
- Undo、Restart、同じ無効入力など同一文言の通知が連続した場合も、イベントごとにlive regionのDOMを更新して再通知する。
- Actorの移動演出そのものを毎フレーム読み上げてはならない。
- 猫、ネズミ、捕獲スプライトは盤面要約と通知に同じ情報があるため `aria-hidden="true"` とし、画像ごとに重複して読み上げない。
- `PixelHeading` はピクセル表現が作品の視覚的アイデンティティに必須な固定画像化文字として扱う。意味のある `<h1>`〜`<h3>` に画像と完全に同じ日本語を視覚的非表示テキストで保持し、見出しPNG自体は `aria-hidden="true"` とする。画像が欠落しても文書構造と名前を失ってはならない。
- 全操作をキーボードとD-padの双方で完了できるようにする。ゲーム操作中の矢印キーは入力ロック中とkey repeat中も既定のページスクロールを抑止するが、編集可能要素、修飾キー付きshortcut、activeなmodal dialog内の矢印スクロールを妨げてはならない。
- D-padまたはutility buttonをキーボードで作動させた結果、一時的なnative `disabled` によりfocusが失われる場合は、アニメーション終了後に同じ操作へfocusを復元する。捕獲やDialog遷移時はDialogのfocus規則を優先する。
- フォーカスリングを消さず、背景に対して常に視認可能にする。Dialogやaction containerのoverflowで外側ringを切り取ってはならない。
- アイコンだけのボタンには日本語のアクセシブルネームを付ける。
- disabled状態は色だけでなく、disabled属性と輪郭、ピクセルパターン、ハードシャドウ位置の組み合わせで示す。要素全体のopacity低下だけに依存しない。
- 猫とネズミは通行可能な床の上だけに配置する。各対応frameのalpha silhouette差を20%以上、外周形状差を50%以上とし、色を除いても猫とネズミを識別できること。
- 各Actor frameは、床に露出する外周pixelの95%以上が同位置の床pixelに対して3:1以上であり、`color/cat`／`color/mouse` と `color/floor` のsemantic contrastも3:1以上であること。3:1未満の装飾pixelをActorの唯一の輪郭情報または状態情報にしてはならない。
- reduced motionでもすべての状態変化と結果が理解できること。

---

## 11. 技術アーキテクチャ

### 11.1 技術基準

- Next.js 16.2系の最新セキュリティパッチを使用する。最低基準は16.2.11とする。
- Node.js 24 LTSを使用し、最低基準は24.18.0、majorは24に固定する。
- npmをパッケージマネージャーとし、lockfileをコミットする。
- Next.js App Routerとstrict TypeScriptを使用する。
- React Server Componentの静的なページシェルと、Client Componentのゲーム本体を分離する。
- 盤面はCanvasではなくDOMとCSS Gridで描画する。
- スタイルはCSS Modulesとsemantic CSS Custom Propertiesを使用する。
- DotGothic16 Regularの固定WOFF2をリポジトリへ保持し、`next/font/local` でself-hostする。実行時の外部フォント通信、フォントの自動更新、疑似ウェイト生成を行わない。
- ピクセルアセットは `public/assets/pixel/` にFigmaの1x PNGを格納し、CSS background image／background positionでフレームを切り替える。画像最適化やCanvasへ通さず、ブラウザによる補間を無効にする。
- API Route、Server Action、データベース、外部ゲームAPIを使用しない。
- `next.config.ts` に `output: "export"` を設定し、`next build` の `out/` を静的ホスティングできる構成とする。
- 公開ルートは `/` のみとし、URLに選択ステージや進捗を保持しない。
- 既存コードや既存データを持たないgreenfield実装とし、互換レイヤーや移行処理は設けない。

参考:

- [Next.js公式ブログ](https://nextjs.org/blog)
- [Node.jsリリース一覧](https://nodejs.org/en/about/previous-releases)

### 11.2 論理構成

```text
app/page.tsx
  └─ Client GameApp
      ├─ Screen / Dialog / Controls
      ├─ Board / pixel sprite renderer
      ├─ presentation state / animation controller
      ├─ pixel asset manifest
      ├─ localStorage adapter
      └─ useReducer
          ├─ pure game engine
          │   ├─ turn resolver
          │   ├─ enemy AI / pathfinding
          │   └─ level validation / solver
          └─ pure progress reducer
```

推奨配置:

```text
app/
components/game/
components/game/presentation/
lib/visual/pixel-assets.ts
lib/game/types.ts
lib/game/levels.ts
lib/game/engine.ts
lib/game/enemy-ai.ts
lib/game/solver.ts
lib/game/storage.ts
tests/
```

ゲームエンジン、ネズミAI、ステージ検証、solverはReact、DOM、表示専用型、Pixel Asset Manifestへ依存してはならない。

### 11.3 データフロー

1. mount後に保存データをdecodeし、`progressStatus` を `loading` から `ready` または `memoryOnly` へ遷移する。
2. UI入力を `Direction` へ正規化する。
3. 入力ロック中でなければreducerが純粋関数 `resolveTurn` を呼ぶ。
4. `resolveTurn` が次状態と順序付き `TurnEvent[]` を返す。
5. Reactの表示層が次状態とevent列を、猫→ネズミ→捕獲の順序付きピクセル演出と読み上げ通知へ変換する。表示層はepochを持ち、Restart、面遷移、unmount後の古いcallbackを無効化する。
6. `captured` を受けた進捗reducerが `completeStage` を呼び、実行時進捗を先に更新してから永続化を試みる。
7. Stage 10の「ゲームクリアへ」で `enterGameCleared` を呼ぶ。

---

## 12. 型と純粋関数契約

### 12.1 型

```ts
type Direction = "up" | "right" | "down" | "left";

interface Position {
  row: number;
  col: number;
}

type Tile = "#" | "O" | "." | "P" | "E";
type GamePhase = "playing" | "stageCleared" | "gameCleared";
type ProgressStatus = "loading" | "ready" | "memoryOnly";
type LevelId =
  | "stage-01"
  | "stage-02"
  | "stage-03"
  | "stage-04"
  | "stage-05"
  | "stage-06"
  | "stage-07"
  | "stage-08"
  | "stage-09"
  | "stage-10";

interface LevelDefinition {
  id: LevelId;
  map: readonly string[];
  optimalMoves: number;
}

interface TurnSnapshot {
  player: Position;
  enemy: Position;
  turnCount: number;
  phase: "playing";
}

interface GameState {
  stageIndex: number; // 0..9
  player: Position;
  enemy: Position;
  turnCount: number;
  phase: GamePhase;
  history: readonly TurnSnapshot[];
}

type TurnEvent =
  | { type: "invalidMove"; direction: Direction }
  | { type: "playerMoved"; from: Position; to: Position }
  | { type: "enemyMoved"; from: Position; to: Position }
  | { type: "enemyStayed"; at: Position }
  | { type: "captured"; at: Position };

interface TurnResult {
  state: GameState;
  consumedTurn: boolean;
  events: readonly TurnEvent[];
}

interface ProgressV1 {
  version: 1;
  highestUnlocked: number;
  completed: LevelId[];
  bestMovesByStage: Partial<Record<LevelId, number>>;
}

type LevelValidationCode =
  | "EMPTY_MAP"
  | "NON_RECTANGULAR"
  | "MAP_TOO_LARGE"
  | "UNKNOWN_TILE"
  | "PLAYER_COUNT"
  | "ENEMY_COUNT"
  | "DISCONNECTED_WALKABLE"
  | "INVALID_OPTIMAL_MOVES"
  | "UNSOLVABLE"
  | "OPTIMAL_MISMATCH"
  | "LEVEL_COUNT"
  | "DUPLICATE_LEVEL_ID"
  | "MISSING_LEVEL_ID"
  | "LEVEL_ORDER";

interface ValidationIssue {
  code: LevelValidationCode;
  levelId?: string;
  position?: Position;
  message: string;
}

interface ValidationResult {
  valid: boolean;
  issues: readonly ValidationIssue[];
}

interface SolveResult {
  moves: number;
  directions: readonly Direction[];
}

interface ProgressDecodeResult {
  progress: ProgressV1;
  recoveredFromInvalid: boolean;
}

type GameInvariantCode =
  | "INVALID_STAGE_INDEX"
  | "INVALID_ACTOR_POSITION"
  | "INVALID_PHASE_STATE"
  | "INCOMPLETE_PROGRESS";

interface GameInvariantError extends Error {
  readonly name: "GameInvariantError";
  readonly code: GameInvariantCode;
}
```

### 12.2 関数

```ts
function createInitialState(
  levels: readonly LevelDefinition[],
  stageIndex: number,
): GameState;

function resolveTurn(
  levels: readonly LevelDefinition[],
  state: GameState,
  direction: Direction,
): TurnResult;

function chooseEnemyMove(
  level: LevelDefinition,
  playerAfterMove: Position,
  enemy: Position,
): Position;

function undoTurn(state: GameState): GameState;

function restartStage(
  levels: readonly LevelDefinition[],
  state: GameState,
): GameState;

function completeStage(
  levels: readonly LevelDefinition[],
  progress: ProgressV1,
  clearedState: GameState,
): ProgressV1;

function enterGameCleared(
  state: GameState,
  progress: ProgressV1,
): GameState;

function decodeProgress(
  raw: string | null,
  levels: readonly LevelDefinition[],
): ProgressDecodeResult;

function encodeProgress(progress: ProgressV1): string;

function validateLevel(level: LevelDefinition): ValidationResult;

function validateLevelSet(
  levels: readonly LevelDefinition[],
): ValidationResult;

function solveLevel(level: LevelDefinition): SolveResult | null;
```

- すべて入力を変更しない純粋関数とする。
- ゲーム開始前に `validateLevelSet(levels).valid === true` を確認する。エンジン関数は検証済みregistryと、そのregistryから生成したstateだけを入力として受ける。
- `GameState.stageIndex` をステージ識別の唯一の実行時情報とし、対応IDは `levels[state.stageIndex].id` から導出する。範囲外index、盤外Actor、通行不可マス上のActorなどのprogrammer errorは `GameInvariantError` を送出する。
- `playing` ではプレイヤーと敵の位置が異なり、`stageCleared` では捕獲位置として一致することを許可する。
- `createInitialState` はmapから `P`／`E` を抽出し、手数0、`playing`、空履歴のstateを返す。
- 入力ロックはReactの表示状態であり `GameState` へ含めない。UIはロック中に `resolveTurn` を呼ばない。
- `resolveTurn` は `phase !== "playing"` の場合、同値な状態、`consumedTurn: false`、空のeventsを返す。
- `resolveTurn` は無効入力で同値な論理状態、`consumedTurn: false`、`[invalidMove]` を返す。
- 通常移動のeventsは `[playerMoved, enemyMoved]`、敵待機時は `[playerMoved, enemyStayed]`、捕獲時は `[playerMoved, captured]` の順とし、余分なeventを含めない。
- `history` は最古のターン開始前stateから最新のターン開始前stateの順で保持する。
- `chooseEnemyMove` は合法な敵位置を必ず返す。
- `undoTurn` は履歴が空、またはphaseが `playing` 以外の場合に状態を変更しない。
- `restartStage` は現在の `stageIndex` を維持し、`createInitialState` と同じ初期状態へ戻す。
- `completeStage` は `stageCleared` のstateから進捗、ベスト、次面解放を更新する。stateのphaseは変更せず、同じ入力への重複呼び出しは同じ結果を返す。
- `enterGameCleared` は、Stage 10の `stageCleared` かつ全LevelIdが完了済みの場合だけ `gameCleared` を返す。前提を満たさない呼び出しは `GameInvariantError` とする。
- `decodeProgress` は不正な外部データで例外を送出せず、既定値と `recoveredFromInvalid: true` を返す。
- `decodeProgress(null, levels)` は初回利用として、既定値と `recoveredFromInvalid: false` を返す。
- `encodeProgress` はJSON文字列を返し、ストレージI/O自体はUI側のadapterが担当する。
- `validateLevel` はエラーコードと位置を返し、例外メッセージだけに依存させない。
- `validateLevelSet` は全ステージ横断の件数、ID、一意性を検査したうえで各 `validateLevel` のissueを集約する。
- `solveLevel` は `(player, enemy)` の複合状態をBFSし、最短の方向列と手数を返す。
- solverは開発・テスト用であり、ゲーム中のヒントとして使用しない。

### 12.3 ステージ検証条件

`validateLevel` は最低限、次を検証する。

- 1行以上で全行が同じ長さ。
- 行数と列数がそれぞれ1以上9以下。
- 許可記号 `# O . P E` 以外を含まない。
- `P` と `E` がそれぞれ1個。
- `optimalMoves` が1以上の整数。
- すべての歩行可能マスが単一の連結成分。
- 初期状態から指定ルールで捕獲可能。
- solverの最短手数が `optimalMoves` と一致。

`validateLevelSet` は次を追加検証する。

- ステージ数が正確に10。
- IDが重複しない。
- `stage-01` から `stage-10` が各1件ずつ存在し、配列順が番号順。

### 12.4 表示専用型とアセット契約

次の型はReact表示層または `lib/visual` だけで使用する。`lib/game`、solver、保存形式、`GameState`、`TurnSnapshot`、`TurnEvent` へ追加またはimportしてはならない。

```ts
type PixelScale = 1 | 2;
type CharacterVisual = "cat" | "mouse";
type SpriteFrame = "idle" | "stepA" | "stepB";
type PixelHeading =
  | "title"
  | "stage-select"
  | "help"
  | "stage-clear"
  | "game-clear";
type MovementJump = 0 | 1 | 2 | 3 | 4;
type CaptureFrame = 1 | 2 | 3 | 4;

interface PixelAssetFile {
  path: `/assets/pixel/${string}.png`;
  width: number;
  height: number;
  figmaNodeId: string;
  sha256: string;
}

interface PixelAssetManifest {
  version: 1;
  tileSize: 32;
  actorSize: 24;
  directions: readonly ["up", "right", "down", "left"];
  frames: readonly ["idle", "stepA", "stepB"];
  actors: Readonly<Record<CharacterVisual, PixelAssetFile>>;
  favicon: PixelAssetFile;
  capture: PixelAssetFile;
  tiles: Readonly<Record<"floor" | "wall" | "obstacle", PixelAssetFile>>;
  effects: Readonly<Record<"scrim", PixelAssetFile>>;
  icons: Readonly<
    Record<
      "undo" | "restart" | "help" | "close" | Direction,
      PixelAssetFile
    >
  >;
  headings: Readonly<Record<PixelHeading, PixelAssetFile>>;
}

interface CharacterPresentationState {
  character: CharacterVisual;
  from: Position;
  to: Position;
  facing: Direction;
  frame: SpriteFrame;
  jump: MovementJump;
}

type PresentationPhase =
  | "idle"
  | "catMove"
  | "mouseMove"
  | "capture"
  | "captured"
  | "blocked";

interface PresentationStateBase {
  cat: CharacterPresentationState;
  mouse: CharacterPresentationState;
  epoch: number;
}

type PresentationState =
  | (PresentationStateBase & {
      phase: "idle" | "blocked";
      captureFrame: null;
      inputLocked: false;
    })
  | (PresentationStateBase & {
      phase: "catMove" | "mouseMove";
      captureFrame: null;
      inputLocked: true;
    })
  | (PresentationStateBase & {
      phase: "capture";
      captureFrame: CaptureFrame;
      inputLocked: true;
    })
  | (PresentationStateBase & {
      phase: "captured";
      captureFrame: 4;
      inputLocked: false;
    });
```

- `actors.cat` は内部role `player`、`actors.mouse` は内部role `enemy` に対応する。
- `actors.cat` と `actors.mouse` は各96×128px、`favicon` は32×32px、`capture` は128×32px、各tileは32×32px、操作用の各iconは透明余白を含むcanvas全体が16×16px、`effects.scrim` は4×4pxでなければならない。見出しは登録した整数寸法と一致させる。
- 正規パスは猫 `/assets/pixel/actors/cat.png`、ネズミ `/assets/pixel/actors/mouse.png`、favicon `/assets/pixel/icons/favicon.png`、捕獲 `/assets/pixel/actors/capture.png`、地形 `/assets/pixel/tiles/{floor|wall|obstacle}.png`、操作用アイコン `/assets/pixel/icons/{name}.png`、scrim `/assets/pixel/effects/scrim.png`、見出し `/assets/pixel/headings/{PixelHeading}.png` とする。フォントは `/fonts/DotGothic16-Regular.woff2` とする。
- `favicon` はFigma node `25:262` の猫`down / idle`を不透明な`#FFFAF0`へ合成した1x PNGとし、alphaは255だけを持つ。ブラウザにはNext.js Metadataの`icons`から`image/png; sizes=32x32`として登録し、未登録の代替画像や`/favicon.ico`へ依存してはならない。
- `directions` のindexがスプライトシートのrow、`frames` のindexがcolumnであり、別の並び順を許可しない。捕獲は横方向のframe 1〜4とし、方向差分を持たない。
- Actor表示要素は一辺 `32 * PixelScale` CSS px、スプライトシートの `background-size` は `96 * PixelScale` × `128 * PixelScale` CSS pxとする。切り出し位置は `x = -frameColumn * 32 * PixelScale`、`y = -directionRow * 32 * PixelScale` とし、移動offsetは移動方向へ `jump * 8 * PixelScale` CSS pxとする。
- 捕獲表示要素は一辺 `32 * PixelScale` CSS px、stripの `background-size` は `128 * PixelScale` × `32 * PixelScale` CSS px、切り出し位置は `x = -(captureFrame - 1) * 32 * PixelScale`、`y = 0` とする。
- `PixelAssetFile.sha256` は、デコード結果をunpremultiplied RGBA8 sRGBへ正規化し、alphaが0のpixelはRGBも0へ正規化したうえで、`uint32BE(width) || uint32BE(height) || RGBA pixels` をpreimageとして算出した小文字64桁hexのSHA-256とする。pixel列は左上を起点に各rowを左→右、rowを上→下の順で連結する。PNG metadataや圧縮方式の差ではなく、描画ピクセルの一致を検証する。
- idle時は `from` と `to` を現在の論理位置へ一致させ、`jump: 0`、`frame: "idle"` とする。演出中だけ中間offsetを表示し、論理 `Position` を変更しない。
- `capture` と `captured` では猫とネズミの `from`／`to` を `captured.at` へ一致させ、通常の猫・ネズミspriteを非表示にし、その位置へ捕獲stripだけを表示する。猫の向きは捕獲手、ネズミの向きは直前値を維持する。`capture` はframe 1〜4の再生中、`captured` はframe 4を保持してダイアログを表示している状態とする。
- `inputLocked` と `captureFrame` は上記discriminated unionの組み合わせ以外を許可しない。通常モーションは `catMove → capture → captured`、reduced motionは `catMove` と `capture` を省略して同一tickで `captured` へ遷移する。`captured` は論理phaseが `stageCleared` の時だけ使用するため、`inputLocked: false` でもゲーム入力は受理されない。
- `epoch` をRestart、ステージ遷移、unmountごとに増加させ、古いepochの非同期callbackを無視する。次面開始とRestartは `idle`、`captureFrame: null` へ初期化する。
- 向きは9.8の決定規則で導出する。表示状態とmanifestはlocalStorageへ保存しない。

---

## 13. 性能と対応環境

### 13.1 ブラウザ

リリース時点の次のブラウザ最新2メジャーを対象とする。

- Chrome
- Edge
- Firefox
- Safari
- iOS Safari

JavaScript無効環境は対象外とし、JavaScriptが必要である旨を表示する。

リリース前の自動preflightはproduction static exportを配信し、`playwright.qa09.config.ts` と `tests/e2e/qa09-cross-browser.spec.ts` を使用して次のprojectを実行する。

- Playwright Chromium engine、branded Chrome stable、branded Edge stable、Playwright Firefox engine、Linux WebKit preflight。
- iPhone 16のportrait／landscape WebKit emulation preflight。
- 各projectで、production response header、起動・Help・必須asset・実行時error、Stage 1の無効入力・Undo・Restart・クリア・保存復元、Stage 8の9×9盤面、viewport内配置・44px操作領域・整数pixel scaleの3シナリオを確認する。
- branded Chrome／EdgeがlocalhostのDevTools自動Workspace探索で要求する `/.well-known/appspecific/com.chrome.devtools.json` は、テスト用static serverがworkspaceを公開せず `204` で受理する。このブラウザ内部要求だけをアプリassetの404監査対象外とし、それ以外のconsole error、page error、request failure、HTTP 4xx／5xxは0件を必須とする。

PlaywrightのFirefox／WebKitとiPhone emulationは互換性の早期検出用であり、branded macOS Safariまたは実iOS Safariを認証するものではない。branded Chrome／Edge stableも最新1版だけのpreflightである。対象ブラウザ最新2メジャーと実機のmacOS Safari／iOS Safariによる手動確認を原則として推奨するが、Web v1では16.1のリリースwaiverを適用し、上記7 projectのproduction preflight成功をリリース受入証跡とする。実機・最新2メジャーの適合を確認済みまたは認証済みとは扱わない。

### 13.2 性能

- ゲーム開始後のターン解決にネットワーク通信を必要としない。
- 最大9×9盤面で、論理状態更新を通常端末上16ms以内に完了することを目標とする。
- 入力後100ms以内に視覚フィードバックを開始する。
- レイアウトシフトで盤面や方向操作が移動しないよう、初期サイズを確保する。
- Lighthouse mobileの目標値はPerformance 90以上、Accessibility 95以上とする。環境差のあるLighthouse値は必須CIゲートにせず、重大な退行の検出に用いる。
- LCP 2.5秒未満、CLS 0.1未満を目標とする。

QA-10の再現可能な計測契約を次のとおり固定する。

- ターン解決はNode.js 24.18.0で、9×9の最大盤面、履歴30件を持つ通常の有効ターンを対象に500回warm-up後2,000回計測し、nearest-rank p95を16ms未満とする。履歴深さを制限しないUndo契約は維持し、この性能予算の通常状態を30手までと定義する。
- 入力フィードバックはproduction static exportをChromiumの`1440×900`、CPU 4倍throttlingで開き、有効なキーボード入力20回のDOM phase変化と次の`requestAnimationFrame`までを計測する。両方のnearest-rank p95を100ms未満とし、盤面／D-padのgeometry不変とgameplay中のCLS増分0を必須とする。
- LCP／CLSは空の保存領域からproduction static exportを開き、fontと画像の読み込み後に安定値を取得する。LCP 2,500ms未満、CLS 0.1未満を自動テストの必須予算とする。
- Lighthouse 13.3.0はBrotli対応のproduction static server、mobile simulated設定で3〜9回実行し、各回ごとに独立した空のChrome profileを起動して、既定は3回の中央値を採用する。正規目標はPerformance 90以上、Accessibility 95以上、LCP 2,500ms未満、CLS 0.1未満とする。
- Lighthouse正規目標は環境差を考慮して情報扱いとする一方、明確な退行をCIで停止するguardrailはPerformance 80以上、Accessibility 95以上、LCP 4,000ms未満、CLS 0.1未満とする。ターン、入力、直接計測したLCP／CLSの予算は必須CIゲートとする。

2026-08-01の基準計測では、ターン解決p95は約0.11msだった。production static exportの直接計測はLCP 124ms／CLS 0.021967、CPU 4倍throttling下20回の入力はphase mutation p95 7.7ms／次frame p95 14.3ms、gameplay CLS増分0で、すべて必須予算内だった。独立した空のChrome profileを各回に使用したLighthouse 13.3.0の3回中央値はPerformance 100、Accessibility 100、LCP 1,222ms、CLS 0.019、FCP 924ms、TBT 36msで、正規目標と退行guardrailの双方を満たした。正規機械可読結果は `test-results/qa10/lighthouse-summary.json` に出力する。既定のローカル計測は3回、CIはhosted runnerの揺れを平準化するため同じ独立条件で5回の中央値を採用する。

---

## 14. テスト

### 14.1 Unit

- 4方向の有効移動
- 盤外、壁、障害物への無効入力
- 無効入力で手数、履歴、敵位置が変わらないこと
- 有効手1回につき敵が最大1回だけ反応すること
- プレイヤー移動直後の即時捕獲
- 捕獲ターンに敵が動かないこと
- 敵候補の壁込みBFS距離
- 距離同率時の `up → right → down → left`
- 合法候補がない場合の `enemyStayed`
- 敵がプレイヤー位置を候補にしないこと
- 敵がプレイヤーの移動前位置へ移動できること
- `phase !== "playing"` の `resolveTurn` が状態を変更しないこと
- 各ターン種別で `TurnEvent[]` の順序と件数が契約どおりであること
- Undoでターン全体が復元されること
- `stageCleared`／`gameCleared` のUndoが状態を変更しないこと
- Restartで初期状態へ戻ること
- Stage 10捕獲→進捗更新→明示操作→全クリアの順序
- ステージ解放、ベスト手数更新、全クリア判定
- 正常、欠損、破損、version不一致の保存データ
- `completed`、`highestUnlocked`、`bestMovesByStage` のフィールド間不整合
- 保存例外時のメモリ内フォールバック
- 初期向きの横優先規則と猫／ネズミの反対向き
- `TurnEvent[]` から猫→ネズミ→捕獲の表示phaseを生成すること
- 0〜4の移動jumpが0、8、16、24、32 logical pxとなり、フレームが `idle → stepA → stepB → stepA → idle` となること
- `enemyStayed`、無効入力、Restart、複数ターン後のUndo、履歴が空になるまでのUndoで向きが契約どおり維持または再構築されること
- epoch更新後に古いanimation callbackが状態を変更しないこと
- `PixelAssetManifest` の版、必須key、寸法、row／column順、正規path、node ID、SHA-256形式
- 9×9盤面・履歴30件の通常ターンをwarm-up 500回後に2,000回計測し、解決時間のp95が16ms未満であること

### 14.2 Content

全10ステージについて次を自動検証する。

- 長方形性
- 許可記号
- `P`／`E` 各1
- 1〜9行、1〜9列のサイズ制約
- 正確に10面、完全なLevelId集合、番号順、一意性
- 歩行可能領域の連結性
- solverで捕獲可能
- 15章記載の最短手数
- 15章記載のQA入力列で同じ手数の捕獲が成立

### 14.3 Component／Integration

- 初回タイトルと保存済みステージ選択
- 進捗読み込み中の中立シェル
- HUD、盤面、Undo、Restart、Help
- Arrow／WASD／D-padが同一の結果になること
- アニメーション中の入力ロック
- 無効入力フィードバック
- ダイアログのフォーカス移動と復元
- `aria-live` の通知内容
- reduced motion
- locked／unlocked／completedのStageCard
- 進捗リセット確認と保存失敗banner
- safe area inset適用時の主要操作
- 猫とネズミの4方向×3フレーム、共通anchor、捕獲4フレーム
- 通常ターン320ms、待機ターン160ms、捕獲ターン400msの順序と入力ロック
- 捕獲演出終了前にステージクリアダイアログを表示しないこと
- Restart、面遷移、unmountで保留中演出を破棄すること
- reduced motionで中間frameを省略し、最終位置、最終向き、捕獲 `frame-4`、ダイアログへ即時同期して入力ロックを残さないこと
- `PixelScale` が1または2だけとなり、全Actor座標、background position、移動offsetが整数となること
- DotGothic16 Regular、16px以上、`font-synthesis: none`、見出しPNGと同一文言のsemantic heading

### 14.4 E2E

- 初回開始→Stage 1クリア→Stage 2解放
- 10面を順にクリア→全クリア
- 過去面の再挑戦とベスト更新
- 再読み込み後の進捗復元と盤面初期化
- UndoとRestart
- 通常モーションとreduced motionの双方で捕獲→演出完了→ダイアログの順序が保たれること
- 進捗リセットの確定とキャンセル
- 破損ストレージからの復旧
- 保存不可でもゲームを完了できること
- `next build` の `out/` を静的HTTPサーバーで配信した状態で全シナリオが動作すること
- QA-09の各自動preflight projectでproduction static exportを開き、response header、起動／Help／asset、Stage 1主要フローと保存復元、Stage 8の9×9盤面、viewport／44px操作領域／整数pixel scaleが成立し、console error、page error、request failure、HTTP 4xx／5xxが0件であること
- 対象ブラウザ最新2メジャー、実macOS Safari、実iOS Safariの主要フロー確認は原則として推奨する。Web v1では16.1のリリースwaiver対象とし、未実施のままPASSとは記録しない
- production static exportで直接計測したLCP／CLS、CPU 4倍throttling下20回の入力フィードバックp95、geometry、gameplay CLS増分が13.2の必須予算を満たすこと
- Lighthouse 13.3.0を3回以上実行し、中央値、正規目標の成否、退行guardrailの成否を機械可読JSONへ保存すること

### 14.5 Visual／Responsive／A11y

- Figmaの固定node IDから基準画像を取得する。
- `1440×900` と `390×844` の16正規状態をoverlay比較する。
- 主要geometryとspacingはFigmaから±2px以内、font family、weight、line-height、semantic colorはトークンと一致させる。
- 比較環境はlockfileで固定したPlaywright Chromium、ブラウザズーム100%、`deviceScaleFactor: 1` と `2`、`locale: "ja-JP"`、`timezoneId: "Asia/Tokyo"` とする。Figma 1x基準との画面比較はPlaywright screenshotの `scale: "css"` を使用し、両DPRで同じCSS pixel寸法へ正規化する。
- スクリーンショット前に `document.fonts.ready` を待ち、テスト用stylesheetでanimation、transition、caretを停止し、同一の固定fixtureを使用する。
- 全Pixel Assetについて、PNG実寸、ファイル存在、binary alpha、非透明bounding box、共通anchor、sheet crop、manifestのRGBA SHA-256を自動検査する。猫・ネズミの非透明bounding boxは各cropで24×24px以下とし、捕獲は32×32px全域を使用してよい。
- Figmaの各正規Pixel Asset nodeを1x PNGで書き出し、デコードしたRGBAを実装アセットと比較して不一致ピクセル0を必須とする。画面全体の許容差をアセット単体へ適用してはならない。
- 画面全体のFigma基準画像は正規nodeを1x PNGで書き出す。50% opacityのoverlayで形状寸法±2pxを確認し、ライブテキストのレンダリング差を含む承認済みPlaywright baselineに対する `maxDiffPixelRatio` は1%以下とする。
- `320×568`、`768×1024`、`844×390`、`1280×720` で横スクロール、重なり、切れ、盤面セルの歪みを発生させず、9.7の期待倍率と一致させる。
- computed styleで `image-rendering`、セル寸法32／64px、整数background position、整数translate、補間のない段階移動を確認する。
- DPR 2では追加で `scale: "device"` の画像を取得し、元画像1pixelが表示倍率に応じた均一なdevice-pixel blockへ複製され、block内部へ補間色が発生しないことを検査する。このcrispness検査にはFigma baselineとの全画面diffを使用しない。
- hover、pressed、focus、disabled、locked、blocked、capturedを再現できること。
- axeの `critical` と `serious` を0件とする。キーボード完結操作、アクセシビリティツリー、focus、単一live region、reduced motion、猫／ネズミの読み上げ名、画像見出しの同一文言、contrast、色なしでのActor識別を自動検査する。実NVDA／VoiceOverによる聴取確認は原則として推奨するが、Web v1では16.1のリリースwaiver対象とし、自動検査だけで包括的な実機適合を認証したとは扱わない。

---

## 15. 正規ステージデータ

この章は実装データとコンテンツテストの正本である。`P` は猫、`E` はネズミの初期位置を表す。QA入力列は最短解の検証専用であり、ユーザーへ表示してはならない。略号は `U=up`、`R=right`、`D=down`、`L=left` とし、左から順に1ターンずつ適用する。

### Stage 1

- ID: `stage-01`
- 最短手数: 3
- QA入力列: `RRU`

```text
#####
#.#.#
#.#E#
#P..#
#####
```

### Stage 2

- ID: `stage-02`
- 最短手数: 6
- QA入力列: `RRDDLL`

```text
#####
#P.E#
###.#
#...#
#####
```

### Stage 3

- ID: `stage-03`
- 最短手数: 7
- QA入力列: `DDLLDDR`

```text
#######
#....P#
#OOOO.#
#.O.E.#
#.O.OO#
#.....#
#######
```

### Stage 4

- ID: `stage-04`
- 最短手数: 10
- QA入力列: `RDDLLDDLLU`

```text
#######
#...P.#
#OOOO.#
#.O...#
#.O.OO#
#E....#
#######
```

### Stage 5

- ID: `stage-05`
- 最短手数: 13
- QA入力列: `RDDRRDDLLLLUU`

```text
#######
#.P.O.#
#OO.O.#
#.O...#
#EOOO.#
#.....#
#######
```

### Stage 6

- ID: `stage-06`
- 最短手数: 16
- QA入力列: `DDDDRRRRUULLUURR`

```text
#######
#POE..#
#.O.OO#
#.O...#
#.OOO.#
#.....#
#######
```

### Stage 7

- ID: `stage-07`
- 最短手数: 19
- QA入力列: `DLLLLDDRRDDRRUURRDD`

```text
#########
#.....O.#
#OOOOPO.#
#.....O.#
#.OOOOO.#
#...O...#
#OO.O.OE#
#.....O.#
#########
```

### Stage 8

- ID: `stage-08`
- 最短手数: 23
- QA入力列: `RRUURRDDRRDDDDLLLLUULLD`

```text
#########
#.O...O.#
#.O.O.O.#
#P..O...#
#OOOOOO.#
#.....O.#
#EO.OOO.#
#.O.....#
#########
```

### Stage 9

- ID: `stage-09`
- 最短手数: 27
- QA入力列: `DDDDDRRUURRDDRRUUUULLUULLDD`

```text
#########
#.O.E...#
#PO.O.OO#
#.O.O...#
#.OOOOO.#
#.O...O.#
#.O.O.O.#
#...O...#
#########
```

### Stage 10

- ID: `stage-10`
- 最短手数: 30
- QA入力列: `RRDDLLDDDDRRUURRDDRRUUUULLUURR`

```text
#########
#P..O...#
#OO.O.OO#
#E..O...#
#.OOOOO.#
#.O...O.#
#.O.O.O.#
#...O...#
#########
```

---

## 16. 完了条件

### 16.1 Web v1リリースwaiver

2026-08-01、リリース責任者であるユーザーの明示指示により、次の手動確認をWeb v1の完了を阻害しないwaiver対象とする。

- 実NVDA／VoiceOverによる読み上げ順、同一文言の再通知、Dialog遷移、盤面要約の聴取確認
- Chrome、Edge、Firefox、Safari、iOS Safariの最新2メジャーを用いる手動確認
- 実macOS Safariおよび実iOS Safariによる主要フロー確認

これらは未実施であり、PASS、実機適合、最新2メジャー適合、または包括的なWCAG適合の認証とは記録しない。残余リスクを受容したWeb v1限定のリリース判断であり、次版では改めて実施要否を判断する。代替するリリース証跡として、14章の自動アクセシビリティ検査、7 projectのproduction browser preflight、Visual／DPR検査、production static export E2Eをすべて成功させなければならない。

本waiverは受入条件だけを変更し、UI、ゲーム挙動、アセット、Figma nodeに変更を加えない。そのためFigmaの `UI-Baseline-SPEC-1.1.3-2026-08-01` とDesign Source固定指紋を本書1.1.4でもそのまま継承する。

### 16.2 判定条件

v1は上記waiverと次の条件をすべて満たした時だけ完了とする。

- Design Source表がすべて登録済みで、UI実装ゲートが `OPEN`。
- 本書のターン処理、ネズミAI、保存、進行を実装している。
- Figmaの正規画面、Variables、Styles、Pixel Foundations、コンポーネント、prototype、annotationが完成している。
- 猫、ネズミ、捕獲、地形、アイコン、scrim、固定見出しの全正規node ID、1x PNG、manifest、RGBA SHA-256が対応し、アセット単体の不一致ピクセルが0。
- 全Pixel Asset PNGが整数座標、binary alpha、1倍または2倍の表示、補間なしの条件を満たし、コードだけの視覚値や代替グラフィックを含まない。ライブテキストのブラウザ描画は9.3の例外に従う。
- DotGothic16の固定版とWOFF2 SHA-256がFigmaと実装で一致し、ライブテキストと画像見出しのアクセシブルな同一文言が揃っている。
- コード内の視覚値が9.3の変換規則でFigma semantic tokenへ対応している。
- 全10ステージが本書のマップ、最短手数、QA入力列と一致する。
- 自動検証可能なWCAG 2.2 AAの必須条件を満たす。実スクリーンリーダー聴取は16.1のwaiverに従い、包括的な実機適合は認証しない。
- 対象viewportと自動preflight対象ブラウザで重大な表示・操作不具合がない。実macOS／iOS Safariと最新2メジャーの適合は16.1のwaiverに従い未認証とする。
- コンソールに未処理例外、hydration error、アクセシビリティ上の重大エラーがない。
- `next build` が静的成果物 `out/index.html` を生成し、バックエンドなしで配信できる。
- 次のコマンドがすべて成功する。

```text
npm run lint
npm run typecheck
npm test
npm run test:e2e
npm run test:e2e:visual
npm run test:e2e:qa07
npm run test:e2e:qa09
npm run test:e2e:static
npm run test:performance
npm run build
```

## 17. 変更管理

- 視覚のみのresolved value変更は、Figma更新→Figma版更新→実装→Visual確認の順で行い、本書のsemantic token名または制約が変わらない限り本書を更新しない。
- 挙動変更は、本書更新→Figmaプロトタイプ更新→実装→テスト更新の順で行う。
- 変更記録にはSPEC版、Figma版、対象node ID、1x書き出し名、RGBA SHA-256を記載する。
- 本書とFigmaが同期していない状態ではリリースしない。
- Pixel Assetの変更は、Figma正規node→1x PNG export→manifestとRGBA SHA-256→Visual baselineの順に同じ変更単位で更新する。書き出し後のPNGだけを手作業で修正してはならない。
- 正規ステージを変更する場合は、マップ、`optimalMoves`、QA入力列、solverテストを同じ変更で更新する。
- UI、ゲーム挙動、アセットを変えない受入条件だけの変更は、変更内容と継承するFigma基準線を本書へ明記すれば、Figma基準線と固定指紋を変更せず継承できる。
