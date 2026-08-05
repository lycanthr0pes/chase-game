# 猫とネズミのターン制追跡パズル 仕様書

| 項目 | 内容 |
| --- | --- |
| 文書名 | `SPEC.md` |
| 仕様バージョン | 1.2.0 |
| 最終更新日 | 2026-08-03 |
| 対象リリース | Web版 v1 |
| 文書の状態 | Figma Design Source第20補正（現在画面と次画面の双方向スライド）を登録済み／repo実装・正規16画面不変・監査を同期済み |
| 対象読者 | 企画、Figma担当、Next.js実装者、QA |

本書は、2D見下ろし型のターン制追跡パズル（以下「本ゲーム」）の挙動、コンテンツ、UI設計、実装、および受入試験に関する正規仕様である。

本書における「必須」「しなければならない」は実装・受入の必須条件を、「推奨」は合理的な理由がない限り採用する条件を表す。

---

## 1. Design Source

### 1.1 UI実装ゲート

本ゲームのUIは、Figma MCPを用いて作成した単一のFigma Designファイルを視覚上の正本とする。対象component、variant、handoff、アセット情報が登録済みになるまで、Next.js上のUI実装を開始してはならない。第20補正では反復背景を固定したまま、前進時は現在画面を左へ退場させながら次画面を右から入場させ、後退時は現在画面を右へ退場させながら次画面を左から入場させる。Prototype、motion demo、監査digest、固定指紋は [`manifest.json`](./tests/e2e/visual-baselines/manifest.json) の再算出値を正本とし、第19補正以前のincoming-only契約を現行実装へ流用してはならない。静止状態のDesktop／Mobile正規16画面とPixel Assetは変更しない。

| 項目 | 必須値 | 現在値 |
| --- | --- | --- |
| FigmaファイルURL | `https://www.figma.com/design/...` 形式 | [猫とネズミの おいかけっこ — Web v1](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz) |
| Figma固定基準線名 | 実装対象を一意に識別できる名前 | `UI-Baseline-SPEC-1.2.0-2026-08-02`。Gate handoff=[`151:4559`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=151-4559)、Final Cross-File監査=[`150:4559`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=150-4559)。初期固定基準線の補正証跡はButton/Primary=[`61:3080`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=61-3080)、Welcome shell Desktop=[`183:4595`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=183-4595)／Mobile=[`183:4596`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=183-4596)。既存のHelp、Stage 3 Board、QA-08 focus、Welcome shell、favicon、`StageCard` locked／disabledに、同時移動補正 `chase_game/ui_baseline_amendment_simultaneous_motion_v1` を7番目として統合した。同補正のdigestは `b4a3036501ab8bce161f2ca81dbc58c8d3b51e181c87d01b95babe939531ca05`。Board locked master `79:4834` の80ms midpointを猫=`down / stepB`・`x=32, y=80`、ネズミ=`down / stepB`・`x=160, y=48`へ更新した。Stage 3の7×7 master `79:4288`／`79:4834`／`79:5334` とStage 8の9×9 master `79:5880`／`79:6708`／`79:7490`をループ盤面へ同期した。各nodeの正規リンクは本表の各担当行と8番目の補正台帳 `chase_game/ui_baseline_amendment_loop_levels_v1`（digest `7de069fe421a7ff19aa52a583a654059cc4a5fe0e1202e66bb73d5313e8132f8`）で固定する。利用可能なFigma MCP／Plugin APIはネイティブVersion Historyのnamed version作成とversion ID取得を公開していないため、固定基準線名を継承し、第13補正時点の正規node集合・Manifest・13補正・監査結果・画面RGBAを固定した履歴値を次行に保持する。現行値は第20補正行を正本とする。 |
| Design Source固定指紋 | 基準線の構成要素を一意に検証できるSHA-256 | 本行は第13補正時点の履歴値である。`b2df109be3996467641e6637d02b261fe4ee0a23b1bae32f6b0345be6e7e96f9`。算出対象は [`manifest.json`](./tests/e2e/visual-baselines/manifest.json) の `sourceRevision.canonical` に保持する `chase-game-ui-baseline-v2` 正規JSON。Design Source registryは83参照／78 unique node、digest=`578610af89c6f9de6d4e73bf8d18c3673a7289c2f718b0b53ca6bd687a2e7f32`、23 asset identity digest=`9cf675882667da3c67ccf776bdd1cce0611a87beca1cd00e4ff0d90783074ad4`、16正規画面RGBA aggregate=`3e6f5b33094d3d3df5fe52634d3ea89465da2973be15ed82ef22e196909381f0`、13補正aggregate=`285fbc4305b23076a9930145b12592f0ffa48cba816242301102a90e39186b30`、FIG-16監査digest=`e39413e9768bc2d1841a83da28fa1ced47d91655f5b4a7c18f012740ab49e992`、FIG-17監査digest=`9f631f9b4127665a4df46333c6963c20834a176015f64895ab1ae6642f4dcbad`。正規JSONと指紋はnode `151:4559` の共有データ `chase_game/fig_gate_v2` と `chase_game/ui_baseline_fingerprint_v2` に登録する。第12補正までの指紋・registry・asset・画面・補正・監査digestは17.4および変更履歴に履歴証跡として保持し、現行実装基準には使用しない。本書1.2.0は全10ステージのループ化に加え、斜め追跡背景、大型12パーツ猫着ぐるみ頭部外枠、猫顔なしの丸角Play Shell、正規16画面、repo Visual baselineを13番目の補正として同期する。上記の第13補正digestと固定指紋は正規JSONから再計算し、同一変更単位で確定済みである。 |
| 第14補正Design Source固定指紋 | Manifest v3、25 asset、14補正、正規16画面を含むSHA-256 | `9774f956d12518fb477f806522b9fb00325fc199dd25066471fd0f6437057c02`。Design Source registryは88参照／82 unique node、digest=`bda55d0fb0a82a8887d7cfa2c83db85c7feb2da47a171e068cb2deab3248d167`、25 asset identity digest=`fbaec44c167704dfd243174fec23d2c2847ea4d4fbaffba579b8158914feaa77`、16正規画面RGBA aggregate=`55f89eb3b9ec844eaa8fcf82314d6c34fb2dd7515dd013e171d9f7a95cd2774b`、14補正aggregate=`ca9dc10f6e4568d77b1c809a32c3ec1b5418e9e15ff93f4a771356c046649a6f`、FIG-16監査digest=`3c5ba5f19a6b32337995294204d38482b2af2be07858632a51d15cdbb07e4d08`、FIG-17監査digest=`413db014644f81d90cab30a0bd408f02a4a428da29338bd789e49b35581a651c`。第14補正digestは `94a68c5b78c8d5599e3341bae4b159cf1e69e4c4f216138cb58c3edd8714c24a` とし、直前行の第13補正値は履歴証跡として保持する。 |
| 第15補正Design Source固定指紋 | surface角丸、ステージ選択grid、プレイ画面ナビゲーション、正規16画面を含むSHA-256 | `90e87a210a31a5099e2efddcb126d2067924f42d1a730fe2c205864a63df6f0a`。補正keyは `chase_game/ui_baseline_amendment_surface_grid_navigation_v1`、補正digestは `17563b3e0deb3c7b62f1d95d1b2309f1ce37fe0eaed31fc262b66c1c3137e252`。新規handoff nodeは作らず、evidenceは既存の正規16画面 `108:3`〜`108:18` とするため、Design Source registryは88参照／82 unique node、digest=`bda55d0fb0a82a8887d7cfa2c83db85c7feb2da47a171e068cb2deab3248d167`を維持する。25 asset identity digest=`fbaec44c167704dfd243174fec23d2c2847ea4d4fbaffba579b8158914feaa77`、16正規画面RGBA aggregate=`94a131f56738d78e4fa09f5ae04c7e3973ae801df7d4fa25be3d0784b7414b88`、15補正aggregate=`a3efb0cccbfe9b6b67f764cb0390308e82d2028e3eef210246def33a4481fb74`、FIG-16監査digest=`3c5ba5f19a6b32337995294204d38482b2af2be07858632a51d15cdbb07e4d08`、FIG-17監査digest=`b7ff5872b30ba5a4014ff508ba7247087ddf2dd8d70bec53bc8a7e94d0e57f59` とする。 |
| 第16補正Design Source固定指紋 | 対象8内枠の大角丸、太線、64 token、正規16画面を含むSHA-256 | `d3a7ec6d9b50a3eae6f40ccd02268e51e48e289549b1d1edb7434ac7b9b13aff`。補正keyは `chase_game/ui_baseline_amendment_rounded_bold_inner_frames_v1`、補正digestは `7d5e5cda8769e02f3f8b6b4dfbfe77eacae11e062ea3f83dcc6bb6e0184053f2`。Title=`110:2`／`111:446`、Stage Select=`112:906`／`113:1205`、Stage Clear=`118:16073`／`118:17405`、Game Clear=`119:10336`／`119:16582` のDesktop／Mobile計8内枠を `radius/frame=16px`、`stroke/heavy=4px`、`color/border-control`、inside strokeへ更新する。Stage Clearの正規component masterは `98:7712`／`98:7962` とする。新規handoff nodeとPixel Assetは追加しないため、registryは88参照／82 unique node、25 asset、FIG-16監査digest=`3c5ba5f19a6b32337995294204d38482b2af2be07858632a51d15cdbb07e4d08`を維持し、正規token総数を64件へ更新する。16正規画面RGBA aggregate=`d172bd2ec9d5df1d3976fb32167489dc9dcdbdba9169a188876bd6768a9096e6`、16補正aggregate=`a00c1f0cdc1cd6a54e719970d191bad10474fbc4cbfd530e80e5ebe5809510f3`、FIG-17監査digest=`4e52deccee827fca4922fd862ce5e888be290d6b3807277313540b79ac743749` とする。 |
| 第17補正Design Source固定指紋 | Helpを右上の単一close操作へ統一した正規16画面を含むSHA-256 | `5b95b6d1ee734fecc13ed9d7a312e4fbd1236eea6f95d5a270eb15815b427b4b`。補正keyは `chase_game/ui_baseline_amendment_help_single_close_v1`、補正digestは `c40889cf030f8d00e0f0b8bf0999a4c85f54f5345c91ab1a6f829887e509a7a0`。`Dialog` component set `100:8098` のHelp Desktop master `97:7300` と正規画面 `108:13` は520×408px、Mobile master `97:7595` と正規画面 `108:14` は342×452pxとし、下部「とじる」ボタンを持たず右上の「閉じる」IconButtonだけを表示する。新規handoff node、Pixel Asset、tokenを追加しないため、registryは88参照／82 unique node、25 asset、64 token、FIG-16監査digest=`3c5ba5f19a6b32337995294204d38482b2af2be07858632a51d15cdbb07e4d08`を維持する。16正規画面RGBA aggregate=`bb7ea1c4502973c4f708ce2a0358cf05bd1a3df1aa1513a6a4a14f1d16bab634`、17補正aggregate=`beb2ed3ed77e9f21f15505ccc41cb90ce6ddd6d44c7ab6be2ed647eaf08e740d`、FIG-17監査digest=`516a4358be0d85747a810c9ae3b794319135840bebef0b3d23759a70d9c3ad05` とする。 |
| 第18補正Design Source固定指紋 | HUD情報階層と画面端からのincoming-onlyスライドを含むSHA-256 | `c50a43a3427e527dca76253df9b62db5b495acc7b0d4ab4e62b09d93d24547d1`。補正keyは `chase_game/ui_baseline_amendment_hud_edge_slide_v1`、補正digestは `c4802f84a45b465030385e99f5ec8e014b5e21472465a70950ec1e83b5848b83`。HUD set `84:7281`、正規Play系画面 `108:7`〜`108:16`、Prototype `138:2`、Prototype／Annotation監査 `139:21382`、motion demo `386:21148` をevidenceとする。ステージ→手数を上下2段に並べ、labelは16px、valueはhorizontal 20px／stacked 24px、DotGothic16 Regular 400とする。通常ターンはbadgeを表示しない。前進は`+100vw`、後退は`-100vw`から次画面だけを240ms・`steps(12, end)`で入場させ、reduced motionでは即時切替とする。新規Markdown node link、Pixel Asset、tokenを追加しないためregistryは88参照／82 unique node、25 asset、64 token、FIG-16監査digest=`3c5ba5f19a6b32337995294204d38482b2af2be07858632a51d15cdbb07e4d08`を維持する。16正規画面RGBA aggregate=`3a168ec7da2721c822ff7f4d7a3c805dc8f6fbaad470e8fd1fb32b38a3e7e58f`、18補正aggregate=`41d2002ee5089378fc443fcb7027f86d9a78b55bcb68be7e271b45121a9a9723`、FIG-17監査digest=`60f3b2ca6dd960e330ddeeb4a617b8c0dafe905125ce7a602522894ca4e763a4` とする。 |
| 第19補正Design Source固定指紋 | HUD自己ベスト、移動文言整理、固定背景上の前景スライドを含むSHA-256 | `6f45f079b8b9511eb02e81f34120cf5a973e63ab50d4c479a8f31a3bb70117a2`。補正keyは `chase_game/ui_baseline_amendment_hud_best_fixed_background_v1`、補正digestは `efe29d54e2cb7fe323ed0cd262ef52dd1663462dbbf7c863b4a3049f1a95f460`。HUD set `84:7281`、Text property `Best#407:7`、正規Play系画面 `108:7`〜`108:16`、非表示Status instance `117:3181`／`117:12041`、Mobile整数layout wrapper `412:22934`、Prototype `138:2`、監査 `139:21382`、motion demo `386:21148`、固定背景layer `408:21152`／`408:21154`をevidenceとする。registryは88参照／82 unique node、registry digest=`bda55d0fb0a82a8887d7cfa2c83db85c7feb2da47a171e068cb2deab3248d167`、25 asset identity digest=`fbaec44c167704dfd243174fec23d2c2847ea4d4fbaffba579b8158914feaa77`、64 token、FIG-16監査digest=`3c5ba5f19a6b32337995294204d38482b2af2be07858632a51d15cdbb07e4d08`を維持する。16正規画面RGBA aggregate=`1bda7596671bc5bc2be4ec6fd1fcb7f030b9f7926f674e7b5f4601f7f777afbb`、19補正aggregate=`c2aa316c95b988041b38c44bdce5d5bd0e946a568d99439504ac838fcb4c54aa`、FIG-17監査digest=`f1ece0334a075f11592be6616bc8f022e78c4ce3ade73372ad63425029af746b` とする。 |
| 第20補正Design Source固定指紋 | 現在画面の退場と次画面の入場を同期した双方向スライドを含むSHA-256 | `b2dc3635cdc250dd4bd80aa44b0c23b057652215253042a7268aa4cf7ed205c6`。補正keyは `chase_game/ui_baseline_amendment_bidirectional_screen_slide_v1`、補正digestは `ec00ff482322d26f2338a3900539f31b7dbca36eb37e132cad0086f0837846ba`。Prototype `138:2`、監査 `139:21382`、motion demo `386:21148`、固定背景layer `408:21152`／`408:21154`、退場layer `418:4742`／`418:4759`、入場layer `386:21150`／`386:21154`をevidenceとする。レイヤー順は固定背景→現在画面→次画面、240ms・12-stepとする。registryは88参照／82 unique node、25 asset、64 token、16正規画面RGBA aggregate=`1bda7596671bc5bc2be4ec6fd1fcb7f030b9f7926f674e7b5f4601f7f777afbb`、FIG-16監査digest=`3c5ba5f19a6b32337995294204d38482b2af2be07858632a51d15cdbb07e4d08`を維持する。20補正aggregate=`15101ff6a00667d06a2c514e91b8451f9457d3465f61b738030076cd3b50696e`、FIG-17監査digest=`b59cb892559c45e368587d413453a2a43b0a352231d7e3a042862f7a3c5ecc4d` とする。 |
| Desktop正規フレームnode ID | 8状態分 | 初回タイトル=[`108:3`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=108-3)、ステージ選択=[`108:5`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=108-5)、プレイ待機=[`108:7`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=108-7)、猫・ネズミ同時移動中=[`108:9`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=108-9)、無効入力=[`108:11`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=108-11)、遊び方=[`108:13`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=108-13)、ステージクリア=[`108:15`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=108-15)、全クリア=[`108:17`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=108-17) |
| Mobile正規フレームnode ID | 8状態分 | 初回タイトル=[`108:4`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=108-4)、ステージ選択=[`108:6`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=108-6)、プレイ待機=[`108:8`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=108-8)、猫・ネズミ同時移動中=[`108:10`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=108-10)、無効入力=[`108:12`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=108-12)、遊び方=[`108:14`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=108-14)、ステージクリア=[`108:16`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=108-16)、全クリア=[`108:18`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=108-18) |
| 補助状態フレームnode ID | 読み込み中、進捗リセット確認、保存失敗をDesktop／Mobile各1件 | Desktop: 読み込み中=[`123:2`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=123-2)、リセット確認=[`123:4`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=123-4)、保存失敗=[`123:6`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=123-6)。Mobile: 読み込み中=[`123:3`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=123-3)、リセット確認=[`123:5`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=123-5)、保存失敗=[`123:7`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=123-7)。読み込み中の共有導入文はDesktop [`183:4595`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=183-4595)／Mobile [`183:4596`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=183-4596) |
| Pixel Foundations node ID | Pixel Grid、パレット、輪郭、影、書き出し規約 | [`8:2`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=8-2) |
| 背景・猫顔外枠・Play Shell第9補正node ID | 水色192×192反復背景、猫顔装飾、8px丸角Play Shell、実装handoff | 背景原本=[`220:22583`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=220-22583)、猫顔PNG書き出し原本=[`228:11099`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=228-11099)、`PixelFrame/CatFace`=[`223:9269`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=223-9269)、`Frame/PlayShell` component set=[`225:11108`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=225-11108)、第9補正handoff=[`233:6970`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=233-6970)。第9補正時点の値は23 Pixel Asset、63 tokenとする。第8補正までのregistry 74参照／69 unique nodeへこの5 unique nodeを加え、第9補正registryを79参照／74 unique nodeで固定する。 |
| 背景淡色化・猫着ぐるみ頭部第10補正node ID | 背景立ち絵28%、耳・頬輪郭・あご輪郭だけの猫フード、実装handoff | 第10補正handoff=[`251:14768`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=251-14768)。背景原本 `220:22583`、猫フードPNG原本 `228:11099`、`PixelFrame/CatFace` `223:9269` を同じnode IDのまま更新し、リセットentryのステージ選択mirrorへinstance `246:12738`／`246:14295` を配置した。現行値は23 Pixel Asset、63 token、10補正、registry 80参照／75 unique nodeとする。 |
| 全周猫着ぐるみ頭部第11補正node ID | 4辺で画面枠全体を包む猫フード、大きな耳・頬・あご輪郭、実装handoff | 第11補正handoff=[`262:32`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=262-32)。猫フードPNG原本 `228:11099` と `PixelFrame/CatFace` `223:9269` のnode IDを維持しつつ、PNGを32×32pxセル6個の192×32pxへ大型化し、上・右・下・左の連続した16px帯と2段の額輪郭をコンポーネントに統合した。現行値は23 Pixel Asset、63 token、11補正、registry 81参照／76 unique nodeとする。 |
| 斜め追跡背景・丸型猫着ぐるみ頭部第12補正node ID | 疎な対角線背景、細い側面帯、3段額、こめかみを加えた8パーツ猫フード、実装handoff | 第12補正handoff=[`280:71639`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=280-71639)。背景原本 `220:22583`、猫フードPNG原本 `228:11099`、`PixelFrame/CatFace` `223:9269` のnode IDを維持し、背景を交互の猫・ネズミ4体による斜め追跡模様へ再描画し、猫フードを32×32pxセル8個の256×32pxへ拡張した。第12補正時点の確定値は23 Pixel Asset、63 token、12補正、registry 82参照／77 unique nodeとする。 |
| 大型猫着ぐるみ頭部第13補正node ID | 承認済みの大きく丸い猫頭部外枠、12パーツの64px sprite、実装handoff | 第13補正handoff=[`293:18746`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=293-18746)。猫フードPNG原本 `228:11099` と `PixelFrame/CatFace` `223:9269` のnode IDを維持し、PNGを64×64pxセル12個の768×64pxへ拡張した。repo PNG、Pixel Asset Manifest、正規16画面、Design Source registry、各監査digest、13補正aggregate、固定指紋を同一変更単位で確定済みとする。第13補正時点の確定値は23 Pixel Asset、63 token、13補正、registry 83参照／78 unique nodeである。 |
| 全頭部猫フード第14補正node ID | 承認画像と同じ、耳・額・頬・連続したU字あごでsurface全体を包む単一レイヤーの猫フード。standard／tall／resultの3 variantと実装handoff | `PixelFrame/CatHood` component set=[`312:17877`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=312-17877)、standard=[`306:17888`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=306-17888)（384×468px、1x PNG SHA-256 `3785ccf2702fa41c84a351fba77dceee537fdce32ec78582449790d04c063447`）、tall=[`310:17888`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=310-17888)（384×800px、`bc81da18a14f81747f7b7549db18d0c46773f6394752f8d541dc6cb0eefd9969`）、result=[`311:17886`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=311-17886)（384×520px、`d7583b878bbaae17105712108361e3ef1b56db9430570fe65a7e56cc24e205d4`）、FIG-23 handoff=[`315:21116`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=315-21116)。共有データkeyは `chase_game/ui_baseline_amendment_whole_head_cat_hood_v1` とし、旧 `223:9269`／`228:11099`／`293:18746` は第13補正までの履歴証跡として保持する。現行のPixel Asset契約は旧猫顔strip 1件を廃止して3 variantを追加するManifest v3・全25件とする。 |
| Pixel Asset component node ID | `Actor/Cat`、`Actor/Mouse`、`Actor/Capture`、`Tile`、`PixelIcon`、`PixelHeading`、`Scrim`、favicon | `PixelIcon`=[`15:2`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=15-2)、`Tile`=[`19:79`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=19-79)、`Actor/Cat`=[`25:466`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=25-466)、favicon原本（`down / idle`）=[`25:262`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=25-262)、`Actor/Mouse`=[`30:1255`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=30-1255)、`Actor/Capture`=[`34:1828`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=34-1828)、`Scrim`=[`40:2000`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=40-2000)、`PixelHeading`=[`45:2964`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=45-2964) |
| Pixel Asset監査node ID | FIG-10の構造、binary alpha、1x／2x一致結果 | [`52:2947`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=52-2947)（v1時点の正規20 gameplay asset、差分channel byte 0）。第13補正の23 asset、handoff `293:18746`、asset identity digest `9cf675882667da3c67ccf776bdd1cce0611a87beca1cd00e4ff0d90783074ad4` は履歴証跡とする。第14補正では旧 `cat-face.png` を除外し、FIG-23 `315:21116` の猫フード3 variantを加えた全25 assetをManifest v3で監査する。 |
| Reusable UI component node ID | FIG-11の操作・構成コンポーネント | `Button/Primary`=[`61:3080`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=61-3080)、`Button/Secondary`=[`61:3214`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=61-3214)、`IconButton`=[`66:3300`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=66-3300)、`DirectionButton`=[`69:3277`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=69-3277)、`DPad`=[`70:3358`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=70-3358)、`KeyHint`=[`73:3446`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=73-3446)、`Board`=[`79:8318`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=79-8318)、`HUD`=[`84:7281`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=84-7281)、`StageCard`=[`87:7568`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=87-7568)、`locked/disabled`=[`87:7344`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=87-7344)、`StatusBanner`=[`88:7306`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=88-7306)、`ResultCard`=[`89:7368`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=89-7368)、`Dialog`=[`100:8098`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=100-8098)。lockedカードはsurface／control border／primary text／disabled pattern token、native disabled、4px hard shadowを正規契約とし、補正台帳 `chase_game/ui_baseline_amendment_stagecard_locked_v1` へ登録する。 |
| Component Library監査node ID | FIG-11の構造、lineage、token binding、geometry、contrast結果 | [`106:8098`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=106-8098)（19 public component、193 variant、未登録視覚値・小数座標・回転・detached copy・未解決binding・重なり0） |
| Canonical Screens監査node ID | FIG-12の16正規画面、lineage、token、font、geometry、target、倍率結果 | [`121:2`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=121-2)（8 Desktop＋8 Mobile、8,562 node、815 linked instance、132操作対象、全監査failure 0） |
| Auxiliary Screens監査node ID | FIG-13の6補助画面、挙動、lineage、token、font、geometry、target結果 | [`124:3027`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=124-3027)（3 Desktop＋3 Mobile、2,379 node、178 linked instance、44操作対象、全監査failure 0） |
| Responsive検証フレームnode ID | `320×568`、`768×1024`、`844×390`、`1280×720` の最大9×9盤面検証 | `320×568`=[`125:10861`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=125-10861)、`768×1024`=[`125:10862`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=125-10862)、`844×390`=[`125:10863`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=125-10863)、`1280×720`=[`125:10864`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=125-10864) |
| Responsive検証監査node ID | FIG-14のviewport、整数倍率、safe area、layout、lineage、token、font、geometry、target結果 | [`130:3055`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=130-3055)（4 viewport、3,408 node、403 linked instance、28操作対象、20監査分類のfailure 0） |
| Prototype Flow node ID | FIG-15のhappy path、Help、Undo、Restart、進捗リセット、ステージ選択、全クリア終端 | Cover Flow=[`138:2`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=138-2)（`ACTORS MOVE / 160ms`、timeout 160ms）。Restart target: Desktop=[`134:19107`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=134-19107)、Mobile=[`134:19709`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=134-19709)。Undo target: Desktop=[`136:16190`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=136-16190)、Mobile=[`136:16792`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=136-16792)。進捗リセットentry: Desktop=[`134:3027`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=134-3027)、Mobile=[`134:3808`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=134-3808) |
| Prototype／Annotation監査node ID | Native reaction、flow start、timeout、hotspot、component／screen／responsive Dev Mode annotation結果 | [`139:21382`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=139-21382)（8 flow start、80 reaction source、16透明hotspot、53 node上の98 annotation、全監査failure 0） |
| Pixel Asset Export Manifest | 各PNGのnode ID、1x寸法、ファイル名、SHA-256 | Handoff台帳: assets 01–10=[`143:4559`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=143-4559)、assets 11–20=[`144:4559`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=144-4559)、favicon原本=[`25:262`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=25-262)、第14補正猫フード=[`315:21116`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=315-21116)。Manifest v3は全25 PNGのkey、Figma node ID、正規path、用途、1x寸法、row／column順、正規化RGBA SHA-256を登録する。猫フード3 variantにはencoded SHA-256と整数 `slice`／`outset`／`contentInset` も登録する。第13補正のv2統合監査、23 asset、各digestは履歴証跡として保持し、現行実装には使用しない。faviconは猫の`down / idle`を`#FFFAF0`へ合成した32×32 PNGとする。 |
| Final Cross-File監査node ID | FIG-17の全ページ、Design Source参照、lineage、Variables／Styles、binding、font、geometry、1x screenshot結果 | [`150:4559`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=150-4559) の第13補正監査値は履歴証跡として保持する。第14補正ではFIG-23 `315:21116`、component set `312:17877`、3 variant、25 asset、正規16画面、14補正を対象にregistry／asset identity／画面RGBA／補正aggregate／FIG-16／FIG-17／固定指紋を再計算し、Figma共有データとrepo正本へ同一内容で登録する。再計算前に第13補正のdigestを第14補正の現行値として流用してはならない。 |
| DotGothic16固定版 | Figmaとコードで同一の版、配布元、WOFF2 SHA-256 | 登録済み: Google Fonts `Version 1.100`、commit `9a6cc6b8ce992aff77b69c857c46af0b42cdff76`、[`/fonts/DotGothic16-Regular.woff2`](./public/fonts/DotGothic16-Regular.woff2)（500,340 bytes、SHA-256 `ba8513004fcb6c03c831d7eefd7fffe457426346820054a2481c278076796b32`）、[`OFL 1.1`](./public/fonts/DotGothic16-OFL.txt)、Figma handoff [`56:2`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=56-2) |
| SPECとの最終同期日 | `YYYY-MM-DD` | `2026-08-02` |
| UI実装ゲート | 全項目登録後に `OPEN` | `OPEN` |

第10補正の `chase_game/ui_baseline_amendment_mascot_hood_v1`、第11補正の `chase_game/ui_baseline_amendment_full_frame_mascot_hood_v1`（digest `40e9d4eada9d20a5fac611d1c0b6d7c534c4848e7f820c29670e41bd94ce6609`）、第12補正の `chase_game/ui_baseline_amendment_diagonal_round_hood_v1`（digest `43a0901c789f6be82901a5ce761ea6ce91ca9706675bf484735c77379ce93b15`）、第13補正の `chase_game/ui_baseline_amendment_large_cat_hood_v1`（digest `d5afce366d8c186810ee6186a71cdf66adcebe753a0032e6d1815033a9959fc9`）と各handoffは履歴証跡として不変のまま保持する。第14補正は `chase_game/ui_baseline_amendment_whole_head_cat_hood_v1`（digest `94a68c5b78c8d5599e3341bae4b159cf1e69e4c4f216138cb58c3edd8714c24a`）を追加台帳として重ね、25 asset、63 token、14補正、88 registry参照／82 unique nodeの現行値を固定する。第13補正で確定した23 asset、13補正、registry／aggregate／監査digest／固定指紋は履歴値として保持し、第14補正の現行値には流用しない。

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

ユーザーが猫を有効な1手だけ進めるたびに、未捕獲で合法な移動先があるネズミは猫から逃げるように1マス移動する。全ステージは複数経路を持つループ構成であり、ユーザーは決定論的なネズミの行動を数手先まで予測し、壁、障害物、ループ、分岐を利用してネズミを追い詰め、捕まえる。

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
chase-game:progress:v2
```

旧キー `chase-game:progress:v1` は旧ステージ内容の記録として削除せず保持するが、読み込み・移行・新しい進行への合成は行わない。ステージ全面改訂後の初回起動はv2の既定進捗から開始する。

### 6.3 保存データ

```ts
interface ProgressV2 {
  version: 2;
  highestUnlocked: number; // 1..10
  completed: LevelId[];
  bestMovesByStage: Partial<Record<LevelId, number>>;
}
```

- 既定値は `{ version: 2, highestUnlocked: 1, completed: [], bestMovesByStage: {} }` とする。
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
- 中立シェルと初回タイトルは同じ `WelcomeScreen` を使用し、同一のsemantic heading「猫とネズミの おいかけっこ」と、1行目「猫を動かすと、ネズミも1マス逃げる。」／2行目「ループと分岐を読んで、つかまえよう！」の導入文を同じDOMとして継続させる。導入文のFigma正本はDesktop [`183:4595`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=183-4595)／Mobile [`183:4596`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=183-4596) とする。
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
| プレイ待機 | 盤面、Stage番号、手数、状態、Undo、Restart、Help、ステージ選択へ戻る、方向操作 |
| 猫・ネズミ同時移動中 | 入力ロック状態、同じ160ms区間を移動中の猫とネズミ、操作のdisabled表現 |
| 無効入力 | 盤面を変えず、短いblocked表現とステータス通知 |
| 遊び方 | 猫の移動後位置に反応してネズミAIを決定する論理順、通常手では両者を同時表示すること、`P=猫`／`E=ネズミ`を含む記号凡例、操作説明 |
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
- 遊び方ダイアログの閉じる操作は右上のアクセシブルネーム「閉じる」を持つ `IconButton` 1個だけとし、下部に「とじる」テキストボタンまたは空のaction rowを配置しない。`Escape` と起点へのフォーカス復帰は同じ契約で維持する。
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

v1は単一ライトテーマとする。page backgroundは水色 `#C7EAF4`、canvas／surfaceは明るい暖色系オフホワイト、壁はチャコール、猫は暖色のオレンジ系トラ猫、ネズミは青みのあるグレー系を基本方向とし、正確な色値、spacing、stroke、ハードシャドウはFigma Variables／Stylesで確定する。原則として角丸、滑らかな曲線、gradient、blur、アンチエイリアスを前提とする表現は使用しない。ただし、ステージ選択後のPlay／Help shellには `radius/soft=8px`、猫フード内側のタイトル、ステージ選択、ステージクリア外側Dialog、全クリアのcontent surfaceには `radius/frame=16px` を明示的な例外として使用する。後者8内枠は `stroke/heavy=4px` と `color/border-control` によるinside strokeを必須とする。

本書が固定するsemantic token名は次のとおりとする。

- Color: `color/page-background`、`color/canvas`、`color/surface`、`color/board`、`color/floor`、`color/wall`、`color/obstacle`、`color/cat`、`color/mouse`、`color/cat-accent`、`color/shadow-soft`、`color/success`、`color/invalid`、`color/text-primary`、`color/text-muted`、`color/border-subtle`、`color/border-control`、`color/grid`、`color/focus`、`color/scrim`
- Spacing: `space/xs`、`space/sm`、`space/md`、`space/lg`、`space/xl`、`space/2xl`
- Size: `size/pixel-base`、`size/tile`、`size/actor`、`size/icon`、`size/control-min`
- Radius: `radius/none`、`radius/soft`、`radius/frame`
- Stroke: `stroke/thin`、`stroke/focus`、`stroke/heavy`
- Shadow: `shadow/pixel`、`shadow/pixel-soft`
- Motion: `motion/button`、`motion/actor`、`motion/dialog`、`motion/capture`

固定値は `color/canvas=#F8EED8`、`color/page-background=#C7EAF4`、`size/pixel-base=1px`、`size/tile=32px`、`size/actor=24px`、`size/icon=16px`、`size/control-min=44px`、`radius/none=0`、`radius/soft=8px`、`radius/frame=16px`、`stroke/heavy=4px`、`motion/button=0ms`、`motion/actor=160ms`、`motion/dialog=0ms`、`motion/capture=240ms` とする。`shadow/pixel-soft` はx=2px、y=2px、blur=0、spread=0の整数ハードシャドウとする。第15補正までの63件へ `radius/frame` を1件追加し、第16補正のFigma Variables／Stylesと実装CSSを合わせた正規token数は64件とする。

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
- `HUD`: horizontal／stacked、cat-turn／mouse-turn／cleared。どちらのlayoutでもステージを上、手数を下に置く上下2段のmetric構造を維持し、保存済みの自己ベストを常時表示する。cat-turn／mouse-turnではphase badgeを表示しない
- `StageCard`: locked／unlocked／current／completed
- `StatusBanner`: neutral／invalid／success
- `Dialog`: help／stage-clear／confirm-reset
- `ResultCard`
- `Scrim`
- `Background/ChasePattern`: 192×192pxの反復背景原本
- `PixelFrame/CatHood`: `standard`／`tall`／`result`。大きな猫耳、幅広い額、左右の頬、連続したU字あごで対象surface全体を包む、単一PNGレイヤーの猫着ぐるみ頭部外枠
- `Frame/PlayShell`: 通常／猫・ネズミ同時移動中／無効入力／保存失敗に共通する猫顔なしのプレイ外枠

操作コンポーネントは `default`、`hover`、`pressed`、`focus`、`disabled` を持つ。状態切り替えはピクセル配置、輪郭、ハードシャドウの整数変化で表し、滑らかな補間を使用しない。盤面の地形とActorは別レイヤーにし、セルとActorの組み合わせごとのvariantは作らない。

HUDのステージmetricと手数metricは、それぞれ独立した行として上下に分離する。各行は左に16pxのlabel、右にtabular numeralsのvalueを置き、valueはhorizontal variantで20px、stacked variantで24pxとする。上下のmetricは4pxのアクセントで区別し、ステージ行は `color/cat`、手数行は `color/mouse` を使用する。書体は固定済みのDotGothic16 Regular、ウェイト400だけを使用し、疑似太字、text stroke、重複文字による太字化を行わない。情報階層は文字サイズ、色、余白、境界で表す。

第18補正の通常ターンでは可視のStatusBannerを表示しないが、ターン結果を通知する専用の `aria-live` announcementは従来どおり維持する。

第19補正ではFigma HUD component set `84:7281` のText property `Best#407:7` を正本とし、未クリア面では「自己ベスト 未記録」、保存済み記録がある面では「自己ベスト N 手」（`N` は1以上の整数）を表示する。自己ベストは待機、猫・ネズミ同時移動中、無効入力、Help、捕獲、ステージクリアの全Play状態で表示し、最少手数やQA入力列を代用してはならない。初回クリアまたは記録更新後は保存結果を反映した値へ更新する。

同補正では猫・ネズミ同時移動中の可視文言「ネズミが移動中」と「ネズミが逃げています…」を廃止する。mouse-turnのphase badgeと同時移動中のStatusBannerは描画せず、空の代替文言も置かない。一方、盤面要約、`aria-busy`、入力ロック、および単一の専用 `aria-live` announcement「猫とネズミが同時に移動しています。」は維持する。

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
- 画面背景は不透明な192×192px PNGを反復し、base colorを `#C7EAF4` とする。右向き猫 `right / idle` を `(0, 0)`、左向きネズミ `left / idle` を `(48, 48)`、左向き猫 `left / idle` を `(96, 96)`、左向きネズミ `left / idle` を `(144, 144)` の32×32px slotへ置き、`猫→ネズミ→猫→ネズミ` が48px間隔で交互に続く1本の右下がり対角線として反復する。タイル継ぎ目は `ネズミ→猫` とし、猫が2体連続する並びや水平な複数列を禁止する。4体の立ち絵だけをFigma上でopacity 28%としてから1x PNGへ書き出し、水色地はopacity 100%を維持する。画面または背景要素全体へCSS opacityを適用して水色まで薄めてはならない。原本はFigma node `220:22583`、寸法は192×192px、正規化RGBA SHA-256は `e1194a645e0fe00a54efea7c5ce05e0c7e5384d89ec0daf4e282cba44ec10ea6`、alpha値は255だけとし、端数倍率、補間、CSSだけで再描画した代替模様を禁止する。
- 猫着ぐるみ頭部の現行正本はFigma component set `312:17877` とし、`standard` node `306:17888`（384×468px）、`tall` node `310:17888`（384×800px）、`result` node `311:17886`（384×520px）の3 variantを使用する。大きな左右の猫耳、幅広い額、丸く張り出すこめかみ・頬、途切れないU字のあご輪郭を1枚のPNG内で連続させ、対象surface全体を猫着ぐるみの頭部として包む。四角い細枠へ小さな耳だけを付ける表現を許容しない。
- 正規パスは順に `/assets/pixel/decorations/cat-hood-standard.png`、`/assets/pixel/decorations/cat-hood-tall.png`、`/assets/pixel/decorations/cat-hood-result.png` とする。1x PNGファイルのSHA-256は順に `3785ccf2702fa41c84a351fba77dceee537fdce32ec78582449790d04c063447`、`bc81da18a14f81747f7b7549db18d0c46773f6394752f8d541dc6cb0eefd9969`、`d7583b878bbaae17105712108361e3ef1b56db9430570fe65a7e56cc24e205d4` とし、alpha値は0または255だけとする。Pixel Asset Manifest v3には、これらのファイルハッシュに加えて12.4の規則で算出する正規化RGBA SHA-256を別フィールドとして登録する。
- 目、牙、ひげ、口、鼻、前足、顔面の塗りを含めてはならず、色は既存の `color/cat`、`color/cat-accent`、`color/border-control` だけを再利用する。添付 `/home/Docs/neko.png` は着ぐるみ頭部が画面枠全体を包むシルエットの参考に限り、Figmaまたは配布物へ画像として取り込まない。
- 実装はsurfaceごとに1個だけの `aria-hidden` な装飾要素を置き、Manifest v3にvariantごとに登録した整数nine-sliceで伸縮する。旧来の上・右・左のCSS band、3本のchin rail、12個のsprite DOM、コードだけで再構成した耳・頬・あごを使用してはならない。nine-sliceのslice、outer extent、content inset、描画座標、表示寸法はすべて整数とし、元画像の角と輪郭を補間せず、中央および辺の伸縮領域だけを整数単位で反復または拡張する。
- 表示倍率は `1 | 2` のみとする。2倍時は画像、nine-slice、outer extent、content insetをすべて整数で2倍し、全外形がviewport内へ収まらない場合は1倍へフォールバックする。各viewportのcontainment検査で耳・頬・U字あごの切れと本文・操作・focus ringへの重なりがないことを保証し、端数倍率、サブピクセル移動、滑らかな補間は使用しない。
- 適用は、初回タイトルと進捗読み込み中に `standard`、ステージ選択と全クリアに `tall`、ステージクリアの外側Dialogに `result` とする。リセットentry `134:3027`／`134:3808` はステージ選択mirrorなので `tall` の対象に含める。実際の進捗リセット確認Dialog `123:4`／`123:5`、ステージクリア内の`ResultCard`自体、Help、ステージ選択後のプレイ画面は対象に含めない。
- ステージ選択後のプレイ画面は猫顔外枠を使用しない。通常、猫・ネズミ同時移動中、無効入力、保存失敗の全状態で、Figma component set `225:11108` に一致する8px丸角、`color/border-subtle`、2px整数ハードシャドウだけを使用する。Helpと進捗リセット確認のDialogにも猫顔装飾を付けない。

### 9.6 正規フレーム

Desktop `1440×900` とMobile `390×844` で、次の8状態をそれぞれ作成する。合計16フレームを正規デザインとする。

全正規フレームは猫、ネズミ、ピクセル地形、PixelIcon、PixelHeadingへ更新し、旧来の抽象Actorや滑らかなベクター装飾を残さない。

1. 初回タイトル
2. 再訪時ステージ選択
3. プレイ待機
4. 猫・ネズミ同時移動中／入力ロック
5. 無効入力フィードバック
6. 遊び方ダイアログ
7. ステージクリア
8. 全クリア

第16補正では、猫フード内側のタイトル、ステージ選択、ステージクリア外側Dialog、全クリアのcontent surfaceをDesktop／Mobileとも `radius/frame=16px`、`stroke/heavy=4px`、`color/border-control`、inside strokeに統一する。境界線の追加分は内側paddingから相殺し、既存contentの配置とsurface外寸を維持する。Play／Help shellの `radius/soft=8px`、猫フードPNG、nine-slice、画像アセットは変更しない。

第17補正では、`Dialog` component set `100:8098` のHelp Desktop master `97:7300`／正規画面 `108:13` を520×408px、Mobile master `97:7595`／正規画面 `108:14` を342×452pxとする。両方とも下部の「とじる」ボタンとaction rowを削除し、右上の「閉じる」IconButtonだけを可視のclose操作として残す。本文、凡例、KeyHint、`Escape`、フォーカストラップ、起点へのフォーカス復帰は変更しない。

第18補正では、HUD component set `84:7281` のhorizontal／stacked全variantと、それを使用する正規Play系画面 `108:7`〜`108:16`を上下2段metricへ統一する。ステージ行を上、手数行を下に置き、labelは16px、valueはhorizontal 20px／stacked 24px、ウェイトはすべてDotGothic16 Regular 400とする。各行は4pxのcat／mouse accentを持つ。cat-turnは通常状態を表すためphase badgeを表示せず、mouse-turnとclearedだけが状態badgeを表示する。

第19補正では、HUDのText property `Best#407:7` と更新済みHUD node 18件 `407:18205`〜`407:18222`を正本とし、正規Play系10画面 `108:7`〜`108:16`へ自己ベストの「未記録／N 手」を常時表示する。mouse-turnの可視phase badgeは非表示とし、猫・ネズミ同時移動中のStatusBanner `117:3181`／`117:12041`も非表示にする。正規状態4の名称とActorの80ms midpoint、入力ロック、専用 `aria-live` announcementは維持する。

Desktopステージ選択の5×2 gridはcontent surface左端からx=76px、幅848pxとし、2行とも幅848px、StageCard間の水平gapを32px、行間の垂直gapを16pxとする。Mobileの1列gridは変更しない。

プレイ画面のutility actionsは `undo → restart → help → close` の順とし、closeは「ステージ選択へ戻る」を実行する。Desktopは44×44pxを4個、gap 16pxで横一列に並べた224×44px、Mobileは44×44pxをgap 4pxで2×2に並べた92×92pxとする。猫・ネズミ同時移動中は4操作すべてdisabledとし、Dialog表示中は背面操作を受理しない。

進捗読み込み中、進捗リセット確認、保存失敗bannerは、Desktop `1440×900` とMobile `390×844` の補助状態フレームとして `04 Prototype & Handoff` に作成する。読み込み中には6.4の共有導入文を配置し、その正規nodeをDesktop [`183:4595`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=183-4595)／Mobile [`183:4596`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=183-4596)、補正契約を共有データ `chase_game/qa10_loading_shell_v1` とする。

さらに `320×568`、`768×1024`、`844×390`、`1280×720` で制約を検証する。全フレームは本番の日本語コピーを使用し、Lorem ipsumや未確定プレースホルダーを残さない。

### 9.7 レスポンシブ

- `<768px`: mobile、盤面と操作を縦積み。
- `768px–1023px`: compact、縦積み。
- `>=1024px`: 盤面と最大280pxのサイドレールを横並び。
- `orientation: landscape` かつviewport高さ600px以下では幅breakpointを上書きし、盤面と最大280pxのサイドレールを横並びにする。`844×390` はこの配置を使用し、サイドレール内にHUD、D-pad、Undo、Restart、Help、ステージ選択へ戻る操作を収める。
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
- 画面遷移は現在画面の退場と次画面の入場を同時に再生する。前進時は現在画面を `translate3d(0, 0, 0) → translate3d(-100vw, 0, 0)`、次画面を `translate3d(100vw, 0, 0) → translate3d(0, 0, 0)` とする。後退時は現在画面を `translate3d(0, 0, 0) → translate3d(100vw, 0, 0)`、次画面を `translate3d(-100vw, 0, 0) → translate3d(0, 0, 0)` とする。4軌道はいずれも240ms、`steps(12, end)`とし、同じtickに開始する。
- 退場画面は遷移直前に描画済みの現在画面から作る視覚専用DOM snapshotとし、Reactの画面ロジック、Dialog effect、ゲームeffectを複製しない。snapshotから `id`、`role`、`tabindex`、`autofocus`、`data-testid`、`data-screen`、遷移用data属性、全ARIA属性を除去し、外側layerを `aria-hidden="true"`、`inert`、`pointer-events: none` とする。退場アニメーション完了時にDOMから除去し、完了eventを受け取れない場合だけ320msの安全用fallbackで除去する。
- 240msの画面遷移中は入場layerへのpointer操作と重複する画面ナビゲーションを受け付けず、連続遷移による位置の跳ねやsnapshotの重複を発生させない。完了時は遷移方向を `none` へ戻し、後から `prefers-reduced-motion` の設定が変わっても完了済み画面でアニメーションを再発火させない。
- 画面端はpanelやcontent shellの端ではなくviewport端を基準とする。遷移中もrootで横方向をclipし、横スクロール、余分なscroll width、最終位置のずれを発生させない。
- 反復背景はviewport固定のroot layer、現在画面snapshotと次画面はその上の前景layerとして分離し、transformとanimationは2枚の前景だけへ適用する。背景の `background-position` とviewport上の描画位置は遷移開始、12段階の各中間時点、完了時のすべてで変化させない。レイヤー順は固定背景→現在画面→次画面とし、ここで `1V` は現在のviewport幅とする。
- ゲームエンジンは猫の移動を確定してからその移動後位置へ反応するネズミの行動を決定し、通常手のevent順を `[playerMoved, enemyMoved]` のまま維持する。表示層はこの2 eventを同一の `actorsMove` phaseへ合成し、猫とネズミの移動を同時に見せる。表示の同時化によってBFS評価、捕獲判定、event順を変更してはならない。
- 1マス移動は160msとし、0、40、80、120、160ms時点で移動元から0、8、16、24、32 logical pxの位置を表示する。2倍表示では各値を2倍する。4回の位置変化はすべて整数で、easingやサブピクセル補間を使用しない。
- 移動中の表示フレームは0、40、80、120、160ms時点で順に `idle → stepA → stepB → stepA → idle` とし、猫とネズミで共通とする。実装は明示的な段階keyframeまたは同値な `steps(4, end)` を使用する。
- 初期向きは猫からネズミへの差分を `dr = enemy.row - player.row`、`dc = enemy.col - player.col` とし、`abs(dc) >= abs(dr)` かつ `dc !== 0` なら猫を左右方向、それ以外は上下方向へ向ける。同値は横方向を優先し、ネズミは猫と反対方向を向く。
- 移動後は各Actorをその移動方向へ向ける。`enemyStayed` と無効入力は向きを変更せず、捕獲時は猫を捕獲手の方向へ向けてネズミの直前向きを維持する。Restartは初期向きへ戻す。
- Undoは巻き戻しアニメーションを行わず即時にsnapする。`history` の最古→最新と現在stateを順に走査し、各Actorの位置が変化した最後の方向を採用する。変化が一度もなければ初期向きを使用するため、表示上の向きをゲーム状態へ保存しない。
- `enemyMoved` を含む通常ターンは、0、40、80、120msで猫とネズミを同じjump／frameへ進める1個の合成 `actorsMove` stateを各時点に置き、160msで両者を最終位置の `idle` にする。同じ時刻へ猫用・ネズミ用の別stateを重複して置いてはならない。`enemyStayed` は `catMove` で猫の160msだけを再生し、ネズミの位置、向き、`idle` を維持する。
- 捕獲ターンは猫の移動160ms→方向非依存の捕獲4フレーム240msの順で最大400msとする。捕獲フレームを各60ms表示し、終了後は表示phaseを `captured`、`captureFrame: 4` として保持してからステージクリアダイアログを表示する。論理上のクリア、進捗更新、保存試行は従来どおりターン解決直後に行う。
- `motion/actor` は160ms、`motion/capture` は240ms、`motion/button` と `motion/dialog` は0msを固定値とする。これらの値と段階遷移は本書を正本とし、Figmaは同じ値へ同期する。
- 入力後100ms以内に最初の視覚フィードバックを開始する。
- 無効入力のblocked表現は従来どおり160msとし、論理状態、Actor位置、向きを変更しない。
- `prefers-reduced-motion: reduce` では退場snapshotを作成せず、画面スライド、transform、animationなしで次画面へ即時切り替える。Actorの中間位置と中間フレームも再生せず、通常手は猫とネズミを最終位置の `idle` へ即時同期する。捕獲時は同一tickで表示phaseを `captured`、`captureFrame: 4`、`inputLocked: false` へ遷移し、ステージクリアダイアログを直ちに表示する。この契約は同時移動への変更前後で変わらない。
- 点滅、画面全体の揺れ、大きな視差は使用しない。

### 9.9 プロトタイプとハンドオフ

- タイトル→プレイ→クリア→次面→全クリアのhappy pathを接続する。
- Help、Undo、Restart、進捗リセット、ステージ選択への遷移を接続する。
- プロトタイプはゲームAIを再実装せず、遷移とモーションだけを表す。
- 第18補正の画面遷移はPrototype `138:2` とmotion demo `386:21148` で、前進=`+100vw → 0`、後退=`-100vw → 0`、240ms、`steps(12, end)`、incoming-only、reduced motion即時切替として同じ値を示す。
- 第19補正のmotion demo `386:21148` はforward／backward固定背景レイヤー `408:21152`／`408:21154` と移動前景レイヤー `386:21150`／`386:21154` を分離し、Prototype `138:2` とPrototype／Annotation監査 `139:21382` に、背景は静止、前景だけが `±1V → 0` を240ms・12-stepで移動することを明記する。
- 第20補正は第18・19補正のincoming-only部分だけを上書きする。motion demo `386:21148` では固定背景 `408:21152`／`408:21154`、退場する現在画面 `418:4742`／`418:4759`、入場する次画面 `386:21150`／`386:21154` の3層を持ち、前進=`現在0 → -1V／次+1V → 0`、後退=`現在0 → +1V／次-1V → 0`を同時に240ms・12-stepで示す。
- CoverにSPEC版、Figma版、同期日、実装対象node ID一覧を記載する。
- コンポーネントproperty名、default variant、フォーカス順、disabled条件、status copy、breakpoint挙動をDev Mode annotationへ記載する。
- Pixel Asset Export Manifestには、全PNGのFigma node ID、1xファイル名、用途、幅、高さ、行列／フレーム順、正規化RGBA SHA-256を記録する。猫フード3 variantはencoded SHA-256、整数slice、outer extent、content insetも記録する。Figma node→1x PNG→実装manifestを一意に追跡できないアセットは使用しない。
- 実装完了後、正規nodeのスクリーンショットと実装をoverlay比較する。

---

## 10. アクセシビリティ

- WCAG 2.2 AAを必須基準とする。
- 通常テキストは4.5:1以上、大きな文字は3:1以上、UI境界とフォーカスは3:1以上のコントラストを持つ。
- ページには論理的な見出し階層、ランドマーク、スキップ可能な構造を設ける。
- 盤面セルを81個の個別フォーカス対象にはしない。
- 盤面は読み上げ可能な名前を持ち、盤面サイズ、猫の座標、ネズミの座標、手数、現在状態を簡潔なテキストでも提供する。
- ターン結果、無効入力、ネズミの待機、捕獲、ステージ遷移、保存失敗を「猫」「ネズミ」の語を使って専用の `aria-live="polite"`、`role="status"`、`aria-atomic="true"` 領域で通知する。プレイ画面に同時に存在するlive regionは正確に1個とし、保存失敗とターン結果が同時に起きた場合は1個の通知文へ結合する。このとき可視の保存失敗bannerは `aria-hidden="true"` とし、同じ文言をアクセシビリティツリーへ重複公開しない。
- `actorsMove` 中の盤面要約とlive通知は「猫とネズミが同時に移動中」であることを伝える。毎フレームを個別通知せず、完了後は両者の移動完了を1回だけ通知する。
- Undo、Restart、同じ無効入力など同一文言の通知が連続した場合も、イベントごとにlive regionのDOMを更新して再通知する。
- Actorの移動演出そのものを毎フレーム読み上げてはならない。
- 猫、ネズミ、捕獲スプライトは盤面要約と通知に同じ情報があるため `aria-hidden="true"` とし、画像ごとに重複して読み上げない。
- `PixelHeading` はピクセル表現が作品の視覚的アイデンティティに必須な固定画像化文字として扱う。意味のある `<h1>`〜`<h3>` に画像と完全に同じ日本語を視覚的非表示テキストで保持し、見出しPNG自体は `aria-hidden="true"` とする。画像が欠落しても文書構造と名前を失ってはならない。初回描画後に動的mountされるステージクリア／全クリアを含め、固定見出しPNGはlazy-loadのviewport判定へ依存せず `loading="eager"` で取得し、ダイアログを開いた最初の描画から左上の見出しを表示する。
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
5. Reactの表示層が次状態とevent列をピクセル演出と読み上げ通知へ変換する。`[playerMoved, enemyMoved]` は順序を保持して1個の `actorsMove` へ合成し、猫とネズミを160msで同時に表示移動する。`[playerMoved, enemyStayed]` は猫だけの `catMove`、`[playerMoved, captured]` は `catMove → capture → captured` とする。表示層はepochを持ち、Restart、面遷移、unmount後の古いcallbackを無効化する。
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

interface LevelTopology {
  walkableTiles: number;
  edges: number;
  cycleRank: number;
  deadEnds: number;
  junctions: number;
  loopCoreTiles: number;
  playerInLoopCore: boolean;
  enemyInLoopCore: boolean;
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

interface ProgressV2 {
  version: 2;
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
  | "NO_WALKABLE_LOOP"
  | "ACTOR_OUTSIDE_LOOP"
  | "WALKABLE_DEAD_END"
  | "INSUFFICIENT_DECISION_POINTS"
  | "INVALID_OPTIMAL_MOVES"
  | "UNSOLVABLE"
  | "OPTIMAL_MISMATCH"
  | "LEVEL_COUNT"
  | "DUPLICATE_LEVEL_ID"
  | "MISSING_LEVEL_ID"
  | "LEVEL_ORDER"
  | "NON_INCREASING_DIFFICULTY";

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
  progress: ProgressV2;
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
  progress: ProgressV2,
  clearedState: GameState,
): ProgressV2;

function enterGameCleared(
  state: GameState,
  progress: ProgressV2,
): GameState;

function decodeProgress(
  raw: string | null,
  levels: readonly LevelDefinition[],
): ProgressDecodeResult;

function encodeProgress(progress: ProgressV2): string;

function validateLevel(level: LevelDefinition): ValidationResult;

function validateLevelSet(
  levels: readonly LevelDefinition[],
): ValidationResult;

function analyzeLevelTopology(level: LevelDefinition): LevelTopology;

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
- `analyzeLevelTopology` は歩行グラフの頂点数、辺数、cycle rank、行き止まり、分岐点、2-coreとActor所属を決定論的に返す。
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
- 歩行グラフのcycle rank `E - V + 1` が1以上で、少なくとも1個のループを持つ。
- 猫とネズミの初期位置が、次数1未満の頂点を反復除去した同一の2-core内にある。
- 歩行可能な行き止まりが0で、次数3以上の分岐点を2個以上持つ。
- 初期状態から指定ルールで捕獲可能。
- solverの最短手数が `optimalMoves` と一致。

`validateLevelSet` は次を追加検証する。

- ステージ数が正確に10。
- IDが重複しない。
- `stage-01` から `stage-10` が各1件ずつ存在し、配列順が番号順。
- `optimalMoves` がStage 1から10まで厳密に増加する。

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
type CatHoodVariant = "standard" | "tall" | "result";

interface IntegerInsets {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

interface PixelAssetFile {
  path: `/assets/pixel/${string}.png`;
  width: number;
  height: number;
  figmaNodeId: string;
  sha256: string;
}

interface CatHoodAssetFile extends PixelAssetFile {
  encodedSha256: string;
  kind: "nine-slice";
  slice: Readonly<IntegerInsets>;
  outset: Readonly<IntegerInsets>;
  contentInset: Readonly<IntegerInsets>;
  logicalScales: readonly [1, 2];
}

interface PixelAssetManifest {
  version: 3;
  tileSize: 32;
  actorSize: 24;
  directions: readonly ["up", "right", "down", "left"];
  frames: readonly ["idle", "stepA", "stepB"];
  actors: Readonly<Record<CharacterVisual, PixelAssetFile>>;
  favicon: PixelAssetFile;
  capture: PixelAssetFile;
  tiles: Readonly<Record<"floor" | "wall" | "obstacle", PixelAssetFile>>;
  effects: Readonly<Record<"scrim", PixelAssetFile>>;
  backgrounds: Readonly<Record<"chase", PixelAssetFile>>;
  decorations: Readonly<{
    catHood: Readonly<Record<CatHoodVariant, CatHoodAssetFile>>;
  }>;
  icons: Readonly<
    Record<
      "undo" | "restart" | "help" | "close" | Direction,
      PixelAssetFile
    >
  >;
  headings: Readonly<Record<PixelHeading, PixelAssetFile>>;
}

interface CatHoodFrameContract {
  figmaComponentSetNodeId: "312:17877";
  sourceWidth: 384;
  variantNodeIds: Readonly<{
    standard: "306:17888";
    tall: "310:17888";
    result: "311:17886";
  }>;
  application: Readonly<{
    title: "standard";
    loading: "standard";
    stageSelect: "tall";
    gameClear: "tall";
    stageClear: "result";
  }>;
  renderMode: "single-layer-nine-slice";
  variants: readonly ["standard", "tall", "result"];
  scales: readonly [1, 2];
  assets: Readonly<Record<CatHoodVariant, CatHoodAssetFile>>;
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
  | "actorsMove"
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
      phase: "catMove" | "actorsMove";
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
- `actors.cat` と `actors.mouse` は各96×128px、`favicon` は32×32px、`capture` は128×32px、各tileは32×32px、操作用の各iconは透明余白を含むcanvas全体が16×16px、`effects.scrim` は4×4px、`backgrounds.chase` は192×192pxでなければならない。`decorations.catHood.standard` は384×468px、`tall` は384×800px、`result` は384×520pxとする。見出しは登録した整数寸法と一致させる。
- `CAT_HOOD_FRAME_CONTRACT` は上記 `CatHoodFrameContract` を満たし、Figma component set `312:17877`、3 variantの正規node、画面へのvariant対応、単一レイヤーnine-slice、倍率 `1 | 2` を固定する。各 `CatHoodAssetFile` の `slice`、`outset`、`contentInset` はFigma handoff `315:21116` とManifest v3へ同じ整数値で登録し、ランタイムで未登録値を補完または推測してはならない。1xの確定値はstandard=`slice/outset { top: 124, right: 72, bottom: 48, left: 76 }`・`contentInset { top: 32, right: 0, bottom: 0, left: 0 }`、tall=`slice/outset { top: 124, right: 72, bottom: 52, left: 80 }`・`contentInset 0`、result=`slice/outset { top: 124, right: 72, bottom: 48, left: 80 }`・`contentInset 0` とする。2倍時は描画する`outset`とborder widthだけを整数で2倍し、1x原本を区切る`slice`値は変更しない。倍率選択は全外形がviewport内へ収まる場合だけ2倍とし、6 viewportのcomputed geometryで切れと本文・操作・focus ringへの重なりがないことを検証する。端数倍率、サブピクセル座標、補間を禁止する。
- 正規パスは猫 `/assets/pixel/actors/cat.png`、ネズミ `/assets/pixel/actors/mouse.png`、favicon `/assets/pixel/icons/favicon.png`、捕獲 `/assets/pixel/actors/capture.png`、地形 `/assets/pixel/tiles/{floor|wall|obstacle}.png`、操作用アイコン `/assets/pixel/icons/{name}.png`、scrim `/assets/pixel/effects/scrim.png`、背景 `/assets/pixel/backgrounds/chase-pattern.png`、猫フード `/assets/pixel/decorations/cat-hood-{standard|tall|result}.png`、見出し `/assets/pixel/headings/{PixelHeading}.png` とする。旧 `/assets/pixel/decorations/cat-face.png` はManifest v3と配布物から除外する。フォントは `/fonts/DotGothic16-Regular.woff2` とする。
- `PixelAssetFile.sha256` は正規化RGBAハッシュ、`CatHoodAssetFile.encodedSha256` はFigmaから書き出した1x PNGファイルのbyte列ハッシュとする。猫フード3 variantの正規化RGBA SHA-256はstandard=`b415680f9febadb6afa0769147e81755d4bc146a9243a266bfe696103de8b659`、tall=`ab09260aefeb6bb6a2cd61c3dc1fe6254b8a2d5f98ffd24541c22b931819e168`、result=`060ef8629ed9e2b0a80754586aa6e9e2251739e03afb9614e793047838fd0208` とする。
- `favicon` はFigma node `25:262` の猫`down / idle`を不透明な`#FFFAF0`へ合成した1x PNGとし、alphaは255だけを持つ。ブラウザにはNext.js Metadataの`icons`から`image/png; sizes=32x32`として登録し、未登録の代替画像や`/favicon.ico`へ依存してはならない。
- `directions` のindexがスプライトシートのrow、`frames` のindexがcolumnであり、別の並び順を許可しない。捕獲は横方向のframe 1〜4とし、方向差分を持たない。
- Actor表示要素は一辺 `32 * PixelScale` CSS px、スプライトシートの `background-size` は `96 * PixelScale` × `128 * PixelScale` CSS pxとする。切り出し位置は `x = -frameColumn * 32 * PixelScale`、`y = -directionRow * 32 * PixelScale` とし、移動offsetは移動方向へ `jump * 8 * PixelScale` CSS pxとする。
- 捕獲表示要素は一辺 `32 * PixelScale` CSS px、stripの `background-size` は `128 * PixelScale` × `32 * PixelScale` CSS px、切り出し位置は `x = -(captureFrame - 1) * 32 * PixelScale`、`y = 0` とする。
- `PixelAssetFile.sha256` は、デコード結果をunpremultiplied RGBA8 sRGBへ正規化し、alphaが0のpixelはRGBも0へ正規化したうえで、`uint32BE(width) || uint32BE(height) || RGBA pixels` をpreimageとして算出した小文字64桁hexのSHA-256とする。pixel列は左上を起点に各rowを左→右、rowを上→下の順で連結する。PNG metadataや圧縮方式の差ではなく、描画ピクセルの一致を検証する。
- idle時は `from` と `to` を現在の論理位置へ一致させ、`jump: 0`、`frame: "idle"` とする。演出中だけ中間offsetを表示し、論理 `Position` を変更しない。
- `capture` と `captured` では猫とネズミの `from`／`to` を `captured.at` へ一致させ、通常の猫・ネズミspriteを非表示にし、その位置へ捕獲stripだけを表示する。猫の向きは捕獲手、ネズミの向きは直前値を維持する。`capture` はframe 1〜4の再生中、`captured` はframe 4を保持してダイアログを表示している状態とする。
- `inputLocked` と `captureFrame` は上記discriminated unionの組み合わせ以外を許可しない。`enemyMoved` の通常モーションは `actorsMove → idle`、`enemyStayed` は `catMove → idle`、捕獲モーションは `catMove → capture → captured` とする。reduced motionは中間phaseを省略して同一tickで通常手を `idle`、捕獲手を `captured` へ遷移する。`captured` は論理phaseが `stageCleared` の時だけ使用するため、`inputLocked: false` でもゲーム入力は受理されない。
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

- ターン解決はNode.js 24.18.0で、9×9の最大盤面、履歴36件を持つ通常の有効ターンを対象に500回warm-up後2,000回計測し、nearest-rank p95を16ms未満とする。履歴深さを制限しないUndo契約は維持し、この性能予算の通常状態を36手までと定義する。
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
- `[playerMoved, enemyMoved]` から猫とネズミを同じ時点で進める `actorsMove` を生成し、event順とネズミの反応ロジックは維持すること
- 0〜4の移動jumpが0、8、16、24、32 logical pxとなり、フレームが `idle → stepA → stepB → stepA → idle` となること
- `enemyStayed`、無効入力、Restart、複数ターン後のUndo、履歴が空になるまでのUndoで向きが契約どおり維持または再構築されること
- epoch更新後に古いanimation callbackが状態を変更しないこと
- `PixelAssetManifest` v3の全25 asset、必須key、寸法、row／column順、正規path、node ID、正規化RGBA SHA-256形式、および猫フード3 variantのencoded SHA-256と整数nine-slice登録値
- 9×9盤面・履歴36件の通常ターンをwarm-up 500回後に2,000回計測し、解決時間のp95が16ms未満であること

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
- HUDのhorizontal／stacked両variantでステージ行が手数行より上にあり、各行が独立した4px accentを持つこと。labelは16px、valueはhorizontal 20px／stacked 24px、DotGothic16 Regular 400で、疑似太字を使用しないこと。cat-turn／mouse-turnはphase badgeを持たず、clearedだけがbadgeを持つこと
- HUDが未クリア面で「自己ベスト 未記録」、保存済み記録がある面で「自己ベスト N 手」を待機からステージクリアまで常時表示し、初回クリア／記録更新後に保存済みの最新値へ更新されること
- 猫・ネズミ同時移動中に可視文言「ネズミが移動中」と「ネズミが逃げています…」が存在せず、`aria-busy`、入力ロック、盤面要約、単一の `aria-live` announcement「猫とネズミが同時に移動しています。」は維持されること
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
- 通常ターンは猫・ネズミ同時160ms、待機ターンは猫だけ160ms、捕獲ターンは猫160ms＋捕獲240ms＝400msとなること、および各区間の入力ロック
- 捕獲演出終了前にステージクリアダイアログを表示しないこと
- Restart、面遷移、unmountで保留中演出を破棄すること
- reduced motionで中間frameを省略し、最終位置、最終向き、捕獲 `frame-4`、ダイアログへ即時同期して入力ロックを残さないこと
- `PixelScale` が1または2だけとなり、全Actor座標、background position、移動offsetが整数となること
- 猫フード装飾がsurfaceごとに1個だけの装飾DOMと1枚のvariant PNGで構成され、旧CSS band、chin rail、12 sprite DOMが存在しないこと。装飾全体を `aria-hidden` としてアクセシビリティツリーへ猫の顔や見出しを重複公開しないこと
- 初回タイトル／進捗読み込み中は `standard`、ステージ選択／全クリア／リセットentry用stage-select mirrorは `tall`、ステージクリア外側Dialogは `result` を使用し、Help、実際の進捗リセット確認Dialog、内側ResultCard、ステージ選択後のプレイ画面へ猫フードを適用しないこと
- 猫フードの登録済み整数nine-sliceがvariantごとの角、耳、頬、U字あごを変形させず、中央と辺だけを伸縮すること。2倍外形がviewport内へ収まる時だけ `PixelScale: 2` を選び、収まらない場合は1倍へフォールバックすること。どちらの倍率でもpanel内容、focus ring、主要操作を覆わないこと
- DotGothic16 Regular、16px以上、`font-synthesis: none`、見出しPNGと同一文言のsemantic heading
- ステージクリア／全クリアを含む全 `PixelHeading` が `loading="eager"` であり、結果ダイアログ初回表示時に画像requestが成功し、`complete === true` かつ `naturalWidth > 0` となること
- Title／Stage Select／Stage Clear／Game ClearのDesktop／Mobile計8内枠が `radius/frame=16px`、`stroke/heavy=4px`、`color/border-control`、inside strokeであり、Play／Help shellが `radius/soft=8px` のままであること。Desktopステージ選択gridがx=76px／幅848px／水平gap 32px／垂直gap 16px、utility actionsがDesktop 224×44px／Mobile 92×92pxの正規geometryと一致すること
- HelpはDesktop／Mobileともアクセシブルネーム「閉じる」の右上IconButtonを正確に1個持ち、「とじる」テキストボタンと空のaction rowを持たないこと。単一focus対象でもTab／Shift+Tabがダイアログ外へ移らず、`Escape`で閉じて起点へフォーカスを戻すこと
- close `IconButton` のアクセシブルネームが「ステージ選択へ戻る」で、待機時はステージ選択へ遷移し、猫・ネズミ同時移動中はdisabled、Dialog表示中は背面操作不能となること

### 14.4 E2E

- 初回開始→Stage 1クリア→Stage 2解放
- 10面を順にクリア→全クリア
- 過去面の再挑戦とベスト更新
- 再読み込み後の進捗復元と盤面初期化
- UndoとRestart
- 通常モーションとreduced motionの双方で捕獲→演出完了→ダイアログの順序が保たれること
- 前進遷移では現在画面が `0 → -100vw`、次画面が `+100vw → 0`、後退遷移では現在画面が `0 → +100vw`、次画面が `-100vw → 0`を、240ms・`steps(12, end)`で同時に移動すること。120ms時点では2画面の同一基準点間の距離がviewport幅と一致し、遷移中と完了後のscroll widthがviewport幅を超えないこと
- 画面スライドの開始、12段階の各中間時点、完了で反復背景のviewport上の位置が不変であり、transform／animationが現在画面snapshotと次画面の前景だけに適用されること
- 退場snapshotが `aria-hidden`、`inert`、非操作で、重複した見出し、live region、control、test IDを持たず、240msの完了後にDOMから除去されること
- reduced motionでは前進／後退とも退場snapshotを作成せず、画面transformとanimationを持たず、次画面が即時表示されること
- 通常手の0、40、80、120、160msで猫とネズミが同じjump／frameを取り、160ms後に入力ロックが解除されること
- ステージクリア／全クリアの結果ダイアログを初めて開いた時点で、左上の `PixelHeading` が欠落せず表示されること
- タイトル、ステージ選択、ステージクリア、全クリアをDesktop／Mobileで開き、正しい猫フードvariantが単一レイヤーで表示されること。Help、リセット確認、プレイ画面では猫フード要素が存在しないこと
- HelpをDesktop／Mobileで開き、下部「とじる」ボタンが存在せず、右上「閉じる」IconButtonと`Escape`の双方で閉じられ、どちらも起点へフォーカスを復帰すること
- プレイ待機からclose `IconButton`でステージ選択へ戻り、進捗を保持したまま盤面途中状態だけを破棄すること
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
- 全25 Pixel Assetについて、PNG実寸、ファイル存在、binary alpha、非透明bounding box、共通anchor、sheet crop、manifestの正規化RGBA SHA-256を自動検査する。猫フード3 variantはencoded SHA-256、Figma node ID、寸法、登録済み整数nine-slice、pathも照合する。猫・ネズミの非透明bounding boxは各cropで24×24px以下とし、捕獲は32×32px全域を使用してよい。
- Figmaの各正規Pixel Asset nodeを1x PNGで書き出し、デコードしたRGBAを実装アセットと比較して不一致ピクセル0を必須とする。画面全体の許容差をアセット単体へ適用してはならない。
- 画面全体のFigma基準画像は正規nodeを1x PNGで書き出す。50% opacityのoverlayで形状寸法±2pxを確認し、ライブテキストのレンダリング差を含む承認済みPlaywright baselineに対する `maxDiffPixelRatio` は1%以下とする。
- `320×568`、`768×1024`、`844×390`、`1280×720` で横スクロール、重なり、切れ、盤面セルの歪みを発生させず、9.7の期待倍率と一致させる。
- computed styleで `image-rendering`、セル寸法32／64px、整数background position、整数translate、補間のない段階移動を確認する。
- 背景PNGが192×192px、不透明、`右向き猫→左向きネズミ→左向き猫→左向きネズミ` の1本の疎な対角線、タイル継ぎ目 `ネズミ→猫`、正規化RGBA SHA-256 `e1194a645e0fe00a54efea7c5ce05e0c7e5384d89ec0daf4e282cba44ec10ea6` と一致し、猫2体の連続と水平な複数列がないことを確認する。猫フードはstandard 384×468px、tall 384×800px、result 384×520pxの3 PNGとし、binary alpha、許可色、encoded SHA-256、正規化RGBA SHA-256をManifest v3と一致させる。1倍／2倍の双方で単一レイヤーnine-sliceがpanel全体を包み、耳・額・頬・U字あごがviewportで切れず、本文・操作・focus ringが登録済みcontent insetへ退避することをスクリーンショットとcomputed geometryで検査する。旧CSS band、chin rail、12 sprite DOMおよび旧 `cat-face.png` が生成物に存在しないことも確認する
- DPR 2では追加で `scale: "device"` の画像を取得し、元画像1pixelが表示倍率に応じた均一なdevice-pixel blockへ複製され、block内部へ補間色が発生しないことを検査する。このcrispness検査にはFigma baselineとの全画面diffを使用しない。
- hover、pressed、focus、disabled、locked、blocked、capturedを再現できること。
- Desktop／Mobileの正規16画面で対象8内枠の16px角丸、4px inside stroke、border color、Desktopステージ選択848px grid、4操作utility actionsの寸法・順序・gapがFigma第16補正と±2px以内で一致すること。Play／Help shellの8px角丸に退行がないこと。
- Help Desktopが520×408px、Mobileが342×452pxでFigma第17補正と±2px以内に一致し、最終本文の下に旧48px action領域が残らず、本文の切れ・重なり・横スクロールがないこと。正規Help 2画面のPNGとManifest hashを同じ変更単位で更新すること。
- HUDを含む正規Play系10画面 `108:7`〜`108:16` がFigma第18補正と±2px以内で一致し、ステージ／手数の上下順、label／valueの文字サイズ、4px accent、通常turn badgeなしを維持すること。10画面のPNG、各encoded／正規化RGBA SHA-256、16画面aggregateを同じ変更単位で更新すること。
- 画面スライドの開始位置がforward=`現在0／次+100vw`、backward=`現在0／次-100vw`であり、終了位置がforward=`現在-100vw／次0`、backward=`現在+100vw／次0`となること。48pxなどcontent内の固定offsetへ退行せず、reduced motionでは開始時からtransformと退場snapshotなし、全viewportで横スクロールなしとすること。
- 正規Play系10画面 `108:7`〜`108:16` のHUDがFigma第19補正の「自己ベスト 未記録／N 手」と一致し、同時移動中の2画面 `108:9`／`108:10`に「ネズミが移動中」および「ネズミが逃げています…」が描画されないこと。更新した正規PNGと各hashは他の第19補正監査値と同じ変更単位で確定すること。
- 画面スライド中は固定背景、退場する現在画面、入場する次画面を別レイヤーとして計測し、motion demo `386:21148` の固定背景 `408:21152`／`408:21154`、退場layer `418:4742`／`418:4759`、入場layer `386:21150`／`386:21154` と同じく、2枚の前景が逆方向へ同期し、背景は全時点で同一位置となること。
- axeの `critical` と `serious` を0件とする。キーボード完結操作、アクセシビリティツリー、focus、単一live region、reduced motion、猫／ネズミの読み上げ名、画像見出しの同一文言、contrast、色なしでのActor識別を自動検査する。実NVDA／VoiceOverによる聴取確認は原則として推奨するが、Web v1では16.1のリリースwaiver対象とし、自動検査だけで包括的な実機適合を認証したとは扱わない。

---

## 15. 正規ステージデータ

この章は実装データとコンテンツテストの正本である。`P` は猫、`E` はネズミの初期位置を表す。QA入力列は最短解の検証専用であり、ユーザーへ表示してはならない。略号は `U=up`、`R=right`、`D=down`、`L=left` とし、左から順に1ターンずつ適用する。全10面は全歩行マスが同一2-coreに属し、歩行可能な行き止まり0、cycle rank 6以上、分岐点2個以上を満たす。最短手数は `8, 11, 14, 17, 20, 23, 26, 29, 32, 36` と厳密に増加し、正規入力列の合計は216手である。

### Stage 1

- ID: `stage-01`
- 最短手数: 8
- cycle rank: 6
- QA入力列: `RRDDUULU`

```text
#######
#.....#
#P..O.#
#...O.#
#.O.O.#
#E....#
#######
```

### Stage 2

- ID: `stage-02`
- 最短手数: 11
- cycle rank: 6
- QA入力列: `RRDULLLRURR`

```text
#######
#.....#
#.O...#
#..P..#
#EOOO.#
#.....#
#######
```

### Stage 3

- ID: `stage-03`
- 最短手数: 14
- cycle rank: 6
- QA入力列: `LLLUURLDDRRRDR`

```text
#######
#..E..#
#.OOO.#
#...P.#
#.O...#
#.....#
#######
```

### Stage 4

- ID: `stage-04`
- 最短手数: 17
- cycle rank: 8
- QA入力列: `ULLLUULLRRDDRRRDR`

```text
#########
#.......#
#.O.O.O.#
#.......#
#EO.OOO.#
#.O.....#
#.O.OOP.#
#.......#
#########
```

### Stage 5

- ID: `stage-05`
- 最短手数: 20
- cycle rank: 9
- QA入力列: `DRRRRUUUDDDLLLLUUULU`

```text
#########
#..E....#
#...O.O.#
#.....O.#
#.OPOOO.#
#.......#
#.O.O.O.#
#...O...#
#########
```

### Stage 6

- ID: `stage-06`
- 最短手数: 23
- cycle rank: 8
- QA入力列: `RRUULRRRUURRDUDDLLDDRDR`

```text
#########
#.E.....#
#.OOO.O.#
#.......#
#OO.O.OO#
#P......#
#.O.O...#
#...O...#
#########
```

### Stage 7

- ID: `stage-07`
- 最短手数: 26
- cycle rank: 9
- QA入力列: `URRDULLDDLLDDDUUUUULLRRRDR`

```text
#########
#.......#
#.O..PO.#
#.....O.#
#.O.OOO.#
#...OE..#
#.O.O.O.#
#.......#
#########
```

### Stage 8

- ID: `stage-08`
- 最短手数: 29
- cycle rank: 8
- QA入力列: `UULLUURRUDUUDULLDDDDLLDUUULUU`

```text
#########
#.......#
#..OO.O.#
#.......#
#.O.OEOO#
#.......#
#.O.OOO.#
#......P#
#########
```

### Stage 9

- ID: `stage-09`
- 最短手数: 32
- cycle rank: 9
- QA入力列: `RDDDDRRDUDULLUURRUDUULLDDDDLLDLU`

```text
#########
#...P...#
#.O.O.O.#
#.......#
#OO.O.OO#
#.......#
#...O.O.#
#...OE..#
#########
```

### Stage 10

- ID: `stage-10`
- 最短手数: 36
- cycle rank: 9
- QA入力列: `LLLUURRUURRDUDDLLLLUULRDDDDLLRRRRRDR`

```text
#########
#...O...#
#.O.O.O.#
#......E#
#.O.OOOO#
#.....P.#
#.O.O...#
#.......#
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

本waiverは受入条件だけを変更し、UI、ゲーム挙動、アセット、Figma nodeに変更を加えない。waiver制定時のFigma基準線は後続改訂へ継承され、本書1.2.0では全面ループ化に伴う `UI-Baseline-SPEC-1.2.0-2026-08-02` とDesign Source固定指紋へ更新済みである。

### 16.2 判定条件

v1は上記waiverと次の条件をすべて満たした時だけ完了とする。

- Design Source表がすべて登録済みで、UI実装ゲートが `OPEN`。
- 本書のターン処理、ネズミAI、保存、進行を実装している。
- Figmaの正規画面、Variables、Styles、Pixel Foundations、コンポーネント、prototype、annotationが完成している。
- 猫、ネズミ、捕獲、地形、アイコン、scrim、背景、猫フード3 variant、固定見出しからなるManifest v3の全25 assetについて、正規node ID、1x PNG、正規path、寸法、正規化RGBA SHA-256が対応し、アセット単体の不一致ピクセルが0。猫フードはencoded SHA-256と整数nine-sliceも一致する。
- 全Pixel Asset PNGが整数座標、binary alpha、1倍または2倍の表示、補間なしの条件を満たし、コードだけの視覚値や代替グラフィックを含まない。ライブテキストのブラウザ描画は9.3の例外に従う。
- DotGothic16の固定版とWOFF2 SHA-256がFigmaと実装で一致し、ライブテキストと画像見出しのアクセシブルな同一文言が揃っている。
- コード内の視覚値が9.3の変換規則でFigma semantic tokenへ対応している。
- 全10ステージが本書のマップ、最短手数、QA入力列と一致し、全歩行マスが同一2-core、行き止まり0、cycle rank 6以上、分岐点2個以上を満たす。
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

### 17.1 第9補正 — 水色反復背景／猫顔外枠／Play Shell

- 固定基準線名と仕様バージョンは `UI-Baseline-SPEC-1.2.0-2026-08-02`／1.2.0を継承し、本変更を9番目の追加補正 `chase_game/ui_baseline_amendment_cute_frames_v1` として扱う。
- 背景原本 `220:22583`、猫顔PNG原本 `228:11099`、`PixelFrame/CatFace` `223:9269`、`Frame/PlayShell` `225:11108`、handoff／amendment `233:6970` をDesign Sourceへ追加する。
- 猫顔の適用範囲はタイトル、ステージ選択、進捗読み込み中、ステージクリアの外側Dialog、全クリアに限定する。ステージクリア内の`ResultCard`、プレイ画面、Help、進捗リセット確認には適用しない。
- プレイ画面は通常、猫・ネズミ同時移動中、無効入力、保存失敗を含めて8px丸角・2px整数ハードシャドウへ統一する。ゲームルール、盤面geometry、入力、保存、進行、モーション時間は変更しない。
- 第9補正時点の正規値は23 Pixel Asset、63 tokenとする。第8補正までの監査に記録した21 asset、57 CSS Custom Properties、74 registry参照／69 unique nodeは履歴証跡として保持し、第9補正registryは79参照／74 unique nodeで固定する。
- ユーザー指示により手動・実機確認は16.1のwaiverを継承してスキップする。自動検証結果だけで実機適合または包括的なWCAG適合を認証してはならない。

### 17.2 第10補正 — 背景立ち絵の淡色化／猫着ぐるみ頭部輪郭

- 固定基準線名と仕様バージョンは `UI-Baseline-SPEC-1.2.0-2026-08-02`／1.2.0を継承し、本変更を10番目の追加補正 `chase_game/ui_baseline_amendment_mascot_hood_v1` として扱う。digestは `fe80dc50d0a6e275bd97a18c51fc44ed36496d72e54886e5867e41c6d69ae650` とする。
- 添付 `/home/Docs/neko.png` は猫着ぐるみ頭部のシルエット参考に限り、Figma、リポジトリ、配布物へ画像として取り込まない。
- 背景原本 `220:22583` の6体の立ち絵だけをopacity 28%へ変更し、`#C7EAF4` の水色地は不透明のまま維持する。
- 猫フードは `left-ear → right-ear → left-cheek-outline → right-cheek-outline → left-chin-outline → right-chin-outline` の6セルだけで構成し、目、牙、ひげ、口、前足、顔面の塗りを禁止する。配色はゲーム内の猫と同じ `color/cat`、`color/cat-accent`、`color/border-control` を使用する。
- 正規sourceは背景 `220:22583`、猫フードPNG `228:11099`、component `223:9269`、第10補正handoff `251:14768` とする。リセットentry用stage-select mirrorのinstanceは `246:12738`／`246:14295` とし、実際のリセット確認Dialogには適用しない。
- 背景の正規化RGBA SHA-256は `ff5b5d5b4e5b82d9676c93b9c7457ca89fcdc3639625ad6bc75c5e384b75a478`、猫フードstripは `ff556ad020c40f88925b9be47e78ff82cf421727dfd32e644714ce103f7d2437` とする。既存2アセットの置換なので総数23 asset、63 tokenは変更しない。
- Desktop／Mobileの正規16画面をFigma nodeから1x PNGで再書き出し、repo Visual baseline、Design Source正規JSON、FIG-16／FIG-17監査を同じ変更単位で更新する。
- ゲームルール、10ステージ、盤面geometry、入力、保存、進行、モーション時間、Play Shellは変更しない。ユーザー指示による16.1の実機確認waiverも継承する。

### 17.3 第11補正 — 全周猫着ぐるみ頭部外枠

- 固定基準線名と仕様バージョンは `UI-Baseline-SPEC-1.2.0-2026-08-02`／1.2.0を継承し、本変更を11番目の追加補正 `chase_game/ui_baseline_amendment_full_frame_mascot_hood_v1` として扱う。digestは `40e9d4eada9d20a5fac611d1c0b6d7c534c4848e7f820c29670e41bd94ce6609` とする。
- 第10補正 `chase_game/ui_baseline_amendment_mascot_hood_v1`、handoff `251:14768`、そのdigestと当時の96×16px猫フードは履歴証跡として改変しない。第11補正は既存履歴を上書きせず、現行正本だけを差し替える追加補正とする。
- 正規sourceは猫フードPNG `228:11099`、component `223:9269`、第11補正handoff `262:32` とする。PNGは32×32pxセル6個の192×32px strip、componentは上・右・下・左の連続した16px帯、`lower → upper` の2段額輪郭、大きな左右の耳・頬・あごでpanel外形全体を包む構成とし、隅へ小さな耳だけを付ける表現を禁止する。
- 目、牙、ひげ、口、鼻、前足、顔面の塗りを禁止し、配色は `color/cat`、`color/cat-accent`、`color/border-control` だけを使用する。添付 `/home/Docs/neko.png` は頭部シルエットの参考に限り、Figma、リポジトリ、配布物へ取り込まない。
- 表示倍率は1または2だけとし、2倍時は32pxセルを64px、16px帯と外側16pxを32pxへ整数倍する。耳・頬・あごを含む全外形がviewport内へ収まらない場合は1倍へフォールバックし、端数倍率、サブピクセル座標、補間、装飾によるcontent overlapを許可しない。
- 適用範囲はタイトル、ステージ選択、進捗読み込み中、ステージクリアの外側Dialog、全クリア、リセットentry用stage-select mirrorに限定する。Help、実際の進捗リセット確認Dialog、ステージクリア内側の`ResultCard`、ステージ選択後の通常／同時移動中／無効入力／保存失敗を含むPlay Shellには適用しない。
- 第11補正の現行値は23 Pixel Asset、63 token、11補正、Design Source registry 81参照／76 unique nodeとする。正規16画面、repo Visual baseline、Pixel Asset Manifest、Design Source正規JSON、補正aggregate、FIG-16／FIG-17監査、固定指紋は同じ変更単位で再計算・同期し、ゲームルール、10ステージ、盤面geometry、入力、保存、進行、モーション時間、16.1の実機確認waiverは変更しない。

### 17.4 第12補正 — 斜め追跡背景／丸型猫着ぐるみ頭部外枠

- 固定基準線名と仕様バージョンは `UI-Baseline-SPEC-1.2.0-2026-08-02`／1.2.0を継承し、本変更を12番目の追加補正 `chase_game/ui_baseline_amendment_diagonal_round_hood_v1` として扱う。digestは `43a0901c789f6be82901a5ce761ea6ce91ca9706675bf484735c77379ce93b15` とする。
- 第11補正 `chase_game/ui_baseline_amendment_full_frame_mascot_hood_v1`、digest `40e9d4eada9d20a5fac611d1c0b6d7c534c4848e7f820c29670e41bd94ce6609`、handoff `262:32`、当時の背景・192×32px猫フードは履歴証跡として改変しない。第12補正は既存履歴を上書きせず、現行正本だけを差し替える追加補正とする。
- 正規sourceは背景 `220:22583`、猫フードPNG `228:11099`、component `223:9269`、第12補正handoff `280:71639` とする。Design Source表ではFIG-21 handoffだけをMarkdownリンクにし、既存source node IDは平文で記載してregistryを82参照／77 unique nodeへ正確に1件ずつ増加させる。
- 背景は192×192pxの不透明な `#C7EAF4` 地へ、`右向き猫→左向きネズミ→左向き猫→左向きネズミ` を48px間隔で交互に置く1本の疎な対角線とする。タイル継ぎ目は `ネズミ→猫` とし、猫2体の連続と水平な複数列を禁止する。正規化RGBA SHA-256は `e1194a645e0fe00a54efea7c5ce05e0c7e5384d89ec0daf4e282cba44ec10ea6` とする。
- 猫フードは `left-ear → right-ear → left-temple-outline → right-temple-outline → left-cheek-outline → right-cheek-outline → left-chin-outline → right-chin-outline` の32×32pxセル8個を持つ256×32px stripとする。上下16px帯、左右8px側面帯、`lower → middle → upper` の3段額輪郭、大きな耳・こめかみ・頬・あごでpanel全体を包み、目、牙、ひげ、口、鼻、前足、顔面の塗りを禁止する。正規化RGBA SHA-256は `ca1fc2e2317a8ac719c7d76f51332ee580ae7cad034698b342ed2a5c839d3c64` とする。
- 適用範囲、1倍／2倍の整数倍率、全外形が収まらない場合の1倍fallback、content overlap 0px、`aria-hidden`、Play Shellの除外契約は第11補正から変更しない。
- 第12補正時点の確定値は23 Pixel Asset、63 token、12補正、Design Source registry 82参照／77 unique node、asset identity digest `792167cbd89075b1caece1bf415d9ace83644af785880d6a19e435e29c6a3ea8`、16正規画面RGBA aggregate `54221e54ee4e90a18736a32f68e24895f6408804168fba9dabd66f6aefffe003`、12補正aggregate `bf503da0ea1634528d10eb8523c787df4979e553f080fccc18905cd579806f4f` とする。registry、FIG-16／FIG-17監査、固定指紋も当時の変更単位で再計算し、Figma共有データとrepo正本へ同期した履歴証跡として保持する。
- ゲームルール、10ステージ、盤面geometry、入力、保存、進行、モーション時間、16.1の実機確認waiverは変更しない。

### 17.5 第13補正 — 承認済み大型猫着ぐるみ頭部外枠

- 固定基準線名と仕様バージョンは `UI-Baseline-SPEC-1.2.0-2026-08-02`／1.2.0を継承し、本変更を13番目の追加補正 `chase_game/ui_baseline_amendment_large_cat_hood_v1` として扱う。補正digestは `d5afce366d8c186810ee6186a71cdf66adcebe753a0032e6d1815033a9959fc9` とする。第12補正 `chase_game/ui_baseline_amendment_diagonal_round_hood_v1`、digest `43a0901c789f6be82901a5ce761ea6ce91ca9706675bf484735c77379ce93b15`、handoff `280:71639`、当時の256×32px猫フードは履歴証跡として改変しない。
- ユーザーが画像プレビューで承認した、大きな左右の猫耳、幅広い額、丸く張り出すこめかみ・頬・あごが対象surface全体を包み込む猫着ぐるみ頭部を正規意匠とする。四角い細枠へ小さな耳だけを付ける表現、目、牙、ひげ、口、鼻、前足、顔面の塗りを禁止し、既存の `color/cat`、`color/cat-accent`、`color/border-control` だけを使用する。
- 正規sourceは猫フードPNG `228:11099`、component `223:9269`、第13補正handoff [`293:18746`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=293-18746) とする。PNGは64×64pxセル12個を `left-ear → right-ear → left-crown → right-crown → left-temple → right-temple → left-cheek → right-cheek → left-jaw → right-jaw → left-chin → right-chin` の順に並べた768×64px stripとし、alpha値は0または255だけとする。寸法と正規化RGBAを連結したSHA-256は `6e93661ddf7d84769de3030a66ebae63c7d8a98e556b018b7a3d729b2b610ada` とする。
- 1倍時のpanel外側への張り出しは上44px、右16px、下16px、左16pxとし、panel内側へ重なる装飾領域は上8px、右16px、下16px、左16pxとする。内側領域は装飾専用paddingとして確保し、見出し、本文、操作、focus ringへ重ねない。2倍時は全寸法を整数で2倍し、全外形がviewport内へ収まらない場合は1倍へフォールバックする。端数倍率、サブピクセル座標、補間を許可しない。
- 下辺は左右のjaw／chin spriteと接続する3本の段差状chin railで丸い下あごを構成する。上辺、左右辺、下辺、3本のchin railと12 spriteは整数座標で連続させ、切れ、重複継ぎ目、意図しない透明隙間を許可しない。
- 適用範囲、`aria-hidden`、Help／実リセットDialog／内側ResultCard／Play Shellの除外、背景、ゲームルール、10ステージ、盤面geometry、入力、保存、進行、モーション時間、16.1の実機確認waiverは第12補正から変更しない。
- 第13補正の現行完成基準線は23 Pixel Asset、63 token、Design Source registry 83参照／78 unique node、registry digest `578610af89c6f9de6d4e73bf8d18c3673a7289c2f718b0b53ca6bd687a2e7f32`、asset identity digest `9cf675882667da3c67ccf776bdd1cce0611a87beca1cd00e4ff0d90783074ad4`、16正規画面RGBA aggregate `3e6f5b33094d3d3df5fe52634d3ea89465da2973be15ed82ef22e196909381f0`、13補正aggregate `285fbc4305b23076a9930145b12592f0ffa48cba816242301102a90e39186b30`、FIG-16 digest `e39413e9768bc2d1841a83da28fa1ced47d91655f5b4a7c18f012740ab49e992`、FIG-17 digest `9f631f9b4127665a4df46333c6963c20834a176015f64895ab1ae6642f4dcbad`、固定指紋 `b2df109be3996467641e6637d02b261fe4ee0a23b1bae32f6b0345be6e7e96f9` とする。Design Source表、9.5、12.4、14.3／14.4、`TODO.md`、および [`manifest.json`](./tests/e2e/visual-baselines/manifest.json) は同一変更単位でこの値へ同期し、第12補正以前の確定値を履歴証跡として保持する。

### 17.6 第14補正 — 承認画像準拠の全頭部猫フード

- 固定基準線名と仕様バージョンは `UI-Baseline-SPEC-1.2.0-2026-08-02`／1.2.0を継承し、本変更を14番目の追加補正 `chase_game/ui_baseline_amendment_whole_head_cat_hood_v1` として扱う。第13補正 `chase_game/ui_baseline_amendment_large_cat_hood_v1`、digest `d5afce366d8c186810ee6186a71cdf66adcebe753a0032e6d1815033a9959fc9`、FIG-22 `293:18746`、旧component `223:9269`、旧PNG原本 `228:11099`、当時の23 assetと各監査digestは履歴証跡として改変しない。
- ユーザーが承認した合成プレビュー（ファイルSHA-256 `27f0260e9220e39c627b69eb0ff583b416b5805cfc58985094ac0bc6b9d05b8d`）は意匠承認の参照証拠に限る。AA、gradient、半透明を含む同画像をFigma原本、repo asset、配布物へ直接取り込まず、Figmaの1px grid、binary alpha、整数座標で再制作した3 variantだけを実装する。
- 正規sourceは `PixelFrame/CatHood` component set `312:17877`、standard `306:17888`（384×468px）、tall `310:17888`（384×800px）、result `311:17886`（384×520px）、FIG-23 handoff [`315:21116`](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz?node-id=315-21116) とする。大きな左右の耳、幅広い額、丸く張り出す左右の頬、下部で途切れずつながるU字あごがsurface全体を包む形を正規意匠とし、目、牙、ひげ、口、鼻、前足、顔面の塗りを禁止する。
- 正規1x PNGはstandard `/assets/pixel/decorations/cat-hood-standard.png`（encoded SHA-256 `3785ccf2702fa41c84a351fba77dceee537fdce32ec78582449790d04c063447`）、tall `/assets/pixel/decorations/cat-hood-tall.png`（`bc81da18a14f81747f7b7549db18d0c46773f6394752f8d541dc6cb0eefd9969`）、result `/assets/pixel/decorations/cat-hood-result.png`（`d7583b878bbaae17105712108361e3ef1b56db9430570fe65a7e56cc24e205d4`）とする。旧 `/assets/pixel/decorations/cat-face.png` を廃止するため、Pixel Asset Manifestはv3、総数は25 assetとし、Figma共有データkey `chase_game/pixel_asset_manifest_v3` とrepoへ同一内容を登録する。
- Manifest v3の1x geometryはstandard=`slice/outset 124 72 48 76`、`contentInset 32 0 0 0`、tall=`slice/outset 124 72 52 80`、`contentInset 0 0 0 0`、result=`slice/outset 124 72 48 80`、`contentInset 0 0 0 0` とする。値の順序は `top right bottom left` である。これらは中央から連結した透明開口の実測境界であり、内容surfaceを開口内へ置き、耳・頬・あごの上へ本文や操作を重ねないための正規値とする。
- ランタイムは対象surfaceごとに1個の `aria-hidden`、`pointer-events: none` な装飾レイヤーだけを持ち、variantごとにManifest v3へ登録した整数nine-sliceで描画する。旧来のCSS band／rail、3本のchin rail、12 sprite DOM、コードだけで描く代替輪郭を廃止する。slice、outer extent、content inset、座標、寸法は整数だけとし、`image-rendering: pixelated`／`crisp-edges`、倍率 `1 | 2`、viewport内へ収まらない時の1倍fallbackを維持する。
- variant対応は初回タイトル／進捗読み込み中=`standard`、ステージ選択／全クリア／リセットentry用stage-select mirror=`tall`、ステージクリア外側Dialog=`result` とする。Help、実際の進捗リセット確認Dialog、ステージクリア内側の`ResultCard`、通常／猫・ネズミ同時移動中／無効入力／保存失敗を含むPlay Shellは猫フードを使用しない。
- Desktop／Mobileの対象8 baseline（タイトル、ステージ選択、ステージクリア、全クリア）をFigmaの固定nodeと再比較し、画像部分の不一致0、全画面差分1%以下、主要寸法±2px、横スクロール・切れ・本文／操作／focus ringとの重なり0を確認する。Content／Component testでは全25 asset、3 variantの寸法・node・encoded／正規化RGBA hash・binary alpha・nine-slice、単一装飾DOM、旧part DOM／旧path不在、正しい適用／除外範囲を固定する。
- 第14補正の確定値はregistry 88参照／82 unique node、registry digest `bda55d0fb0a82a8887d7cfa2c83db85c7feb2da47a171e068cb2deab3248d167`、25 asset identity digest `fbaec44c167704dfd243174fec23d2c2847ea4d4fbaffba579b8158914feaa77`、正規16画面RGBA aggregate `55f89eb3b9ec844eaa8fcf82314d6c34fb2dd7515dd013e171d9f7a95cd2774b`、14補正aggregate `ca9dc10f6e4568d77b1c809a32c3ec1b5418e9e15ff93f4a771356c046649a6f`、FIG-16 digest `3c5ba5f19a6b32337995294204d38482b2af2be07858632a51d15cdbb07e4d08`、FIG-17 digest `413db014644f81d90cab30a0bd408f02a4a428da29338bd789e49b35581a651c`、固定指紋 `9774f956d12518fb477f806522b9fb00325fc199dd25066471fd0f6437057c02` とする。Figma正規画面、repo baseline、共有データとrepo正本へ同一内容を登録し、第13補正の値を流用しない。ゲームルール、10ステージ、盤面geometry、入力、保存、進行、モーション時間、背景、Play Shell、16.1の実機確認waiverは変更しない。

### 17.7 第15補正 — surface角丸／ステージ選択grid／プレイ画面ナビゲーション

- 固定基準線名と仕様バージョンは `UI-Baseline-SPEC-1.2.0-2026-08-02`／1.2.0を継承し、本変更を15番目の追加補正 `chase_game/ui_baseline_amendment_surface_grid_navigation_v1` として扱う。補正digestは `17563b3e0deb3c7b62f1d95d1b2309f1ce37fe0eaed31fc262b66c1c3137e252` とする。
- 猫フード内側content surfaceは対象4種のDesktop／Mobileで `radius/soft=8px`、Desktopステージ選択gridはx=76px／幅848px、各行幅848px、水平gap 32px、垂直gap 16pxとする。Mobileの1列grid、猫フードPNG、Pixel Asset Manifest v3は変更しない。
- プレイ画面のutility actionsは `undo → restart → help → close` の4操作とし、closeでステージ選択へ戻る。Desktopは224×44pxの横一列、Mobileは92×92pxの2×2とし、各ボタン44×44px、gapはDesktop 16px／Mobile 4pxとする。猫・ネズミ同時移動中は4操作すべてdisabled、Dialog表示中は背面操作不能とする。
- 新規handoff nodeは作成せず、evidenceは既存の正規16画面 `108:3`〜`108:18` のみとする。このためregistry 88参照／82 unique node、registry digest `bda55d0fb0a82a8887d7cfa2c83db85c7feb2da47a171e068cb2deab3248d167`、25 asset identity digest `fbaec44c167704dfd243174fec23d2c2847ea4d4fbaffba579b8158914feaa77`、FIG-16 digest `3c5ba5f19a6b32337995294204d38482b2af2be07858632a51d15cdbb07e4d08` は変更しない。
- 正規16画面を2026-08-03に再書き出し、画面RGBA aggregateを `94a131f56738d78e4fa09f5ae04c7e3973ae801df7d4fa25be3d0784b7414b88`、15補正aggregateを `a3efb0cccbfe9b6b67f764cb0390308e82d2028e3eef210246def33a4481fb74`、FIG-17 digestを `b7ff5872b30ba5a4014ff508ba7247087ddf2dd8d70bec53bc8a7e94d0e57f59`、固定指紋を `90e87a210a31a5099e2efddcb126d2067924f42d1a730fe2c205864a63df6f0a` とする。ゲームルール、10ステージ、Pixel Asset、モーション、保存、16.1の実機確認waiverは変更しない。

### 17.8 第16補正 — 内枠の大角丸／太線

- 固定基準線名と仕様バージョンは `UI-Baseline-SPEC-1.2.0-2026-08-02`／1.2.0を継承し、本変更を16番目の追加補正 `chase_game/ui_baseline_amendment_rounded_bold_inner_frames_v1` として扱う。補正digestは `7d5e5cda8769e02f3f8b6b4dfbfe77eacae11e062ea3f83dcc6bb6e0184053f2` とする。第15補正 `chase_game/ui_baseline_amendment_surface_grid_navigation_v1`、補正digest `17563b3e0deb3c7b62f1d95d1b2309f1ce37fe0eaed31fc262b66c1c3137e252` と当時の8px content surfaceは履歴証跡として改変しない。
- Title `110:2`／`111:446`、Stage Select `112:906`／`113:1205`、Stage Clear `118:16073`／`118:17405`、Game Clear `119:10336`／`119:16582` のDesktop／Mobile計8内枠を `radius/frame=16px`、`stroke/heavy=4px`、`color/border-control`、inside strokeへ更新する。Stage Clearは正規component master `98:7712`／`98:7962`にも同じtoken bindingを持たせる。
- Figma Metrics collectionへ `radius/frame=16px`（CSS syntax `var(--radius-frame)`）を追加し、正規token総数を63件から64件へ更新する。`stroke/heavy=4px` と `color/border-control` は既存tokenを再利用する。ランタイムは境界線分を既存paddingから相殺し、surface外寸、content位置、猫フードの開口との重なり0を維持する。
- Play／Help shellの `radius/soft=8px`、猫フード3 PNG、nine-slice、25 Pixel Asset、背景、文字、ゲームルール、10ステージ、盤面geometry、入力、保存、進行、モーション、16.1の実機確認waiverは変更しない。
- 新規handoff nodeを作成せず、evidenceは対象8画面 `108:3`、`108:4`、`108:5`、`108:6`、`108:15`、`108:16`、`108:17`、`108:18` とする。このためDesign Source registryは88参照／82 unique node、25 asset identity、FIG-16監査を維持する。正規16画面を2026-08-03に再書き出し、画面RGBA aggregateを `d172bd2ec9d5df1d3976fb32167489dc9dcdbdba9169a188876bd6768a9096e6`、16補正aggregateを `a00c1f0cdc1cd6a54e719970d191bad10474fbc4cbfd530e80e5ebe5809510f3`、FIG-17 digestを `4e52deccee827fca4922fd862ce5e888be290d6b3807277313540b79ac743749`、固定指紋を `d3a7ec6d9b50a3eae6f40ccd02268e51e48e289549b1d1edb7434ac7b9b13aff` とする。

### 17.9 第17補正 — Help下部「とじる」ボタン削除

- 固定基準線名と仕様バージョンは `UI-Baseline-SPEC-1.2.0-2026-08-02`／1.2.0を継承し、本変更を17番目の追加補正 `chase_game/ui_baseline_amendment_help_single_close_v1` として扱う。補正digestは `c40889cf030f8d00e0f0b8bf0999a4c85f54f5345c91ab1a6f829887e509a7a0` とする。第16補正までのkey、digest、正規画面、監査値は履歴証跡として改変しない。
- `Dialog` component set `100:8098` のHelp Desktop master `97:7300` と正規画面 `108:13` から下部「とじる」ボタンとaction rowを削除し、外寸を520×408pxとする。Help Mobile master `97:7595` と正規画面 `108:14`にも同じ変更を適用し、外寸を342×452pxとする。他のDialog variantは変更しない。
- Helpの可視close操作は右上のアクセシブルネーム「閉じる」を持つIconButton 1個だけとする。`Escape`、フォーカストラップ、初期フォーカス、閉じた後の起点へのフォーカス復帰、本文、凡例、KeyHint、背面入力遮断を維持する。
- 新規handoff node、Pixel Asset、token、Design SourceのMarkdown node linkは追加しない。このためregistry 88参照／82 unique node、25 asset、64 token、FIG-16 digest `3c5ba5f19a6b32337995294204d38482b2af2be07858632a51d15cdbb07e4d08` は変更しない。ゲームルール、10ステージ、盤面geometry、入力、保存、進行、モーション、猫フード、背景、16.1の実機確認waiverも変更しない。
- 正規Help 2画面を2026-08-03に再書き出し、16正規画面RGBA aggregateを `bb7ea1c4502973c4f708ce2a0358cf05bd1a3df1aa1513a6a4a14f1d16bab634`、17補正aggregateを `beb2ed3ed77e9f21f15505ccc41cb90ce6ddd6d44c7ab6be2ed647eaf08e740d`、FIG-17 digestを `516a4358be0d85747a810c9ae3b794319135840bebef0b3d23759a70d9c3ad05`、固定指紋を `5b95b6d1ee734fecc13ed9d7a312e4fbd1236eea6f95d5a270eb15815b427b4b` とする。Figma共有データ、repo Visual baseline、Manifest、SPEC、TODOへ同一内容を登録する。

### 17.10 第18補正 — HUD情報階層／画面端スライド遷移

- 固定基準線名と仕様バージョンは `UI-Baseline-SPEC-1.2.0-2026-08-02`／1.2.0を継承し、本変更を18番目の追加補正 `chase_game/ui_baseline_amendment_hud_edge_slide_v1` として扱う。補正digestは `c4802f84a45b465030385e99f5ec8e014b5e21472465a70950ec1e83b5848b83` とする。第17補正までのkey、digest、正規画面、監査値は履歴証跡として改変しない。
- Figma HUD component set `84:7281` と正規Play系画面 `108:7`〜`108:16`を、上からステージ、手数の2行へ更新する。labelは16px、valueはhorizontal 20px／stacked 24px、書体はDotGothic16 Regular、ウェイト400とし、疑似太字を禁止する。ステージ行は4pxのcat accent、手数行は4pxのmouse accentを持ち、通常のcat-turnではphase badgeを表示しない。
- 画面遷移は次画面だけを動かすincoming-onlyとする。前進は `translate3d(100vw, 0, 0)`、後退は `translate3d(-100vw, 0, 0)`から開始し、240ms・`steps(12, end)`で0へ移動する。遷移元は直ちにunmountし、reduced motionではanimationとtransformを無効にして即時切替する。この契約をPrototype `138:2`、Prototype／Annotation監査 `139:21382`、motion demo `386:21148`へ同期する。
- 新規handoff node、Design SourceのMarkdown node link、Pixel Asset、tokenを追加しない。このためregistry 88参照／82 unique node、registry digest `bda55d0fb0a82a8887d7cfa2c83db85c7feb2da47a171e068cb2deab3248d167`、25 asset identity digest `fbaec44c167704dfd243174fec23d2c2847ea4d4fbaffba579b8158914feaa77`、64 token、FIG-16 digest `3c5ba5f19a6b32337995294204d38482b2af2be07858632a51d15cdbb07e4d08` は変更しない。ゲームルール、10ステージ、盤面geometry、入力、保存、進行、Actor／capture motion、猫フード、背景、16.1の実機確認waiverも変更しない。
- HUDが見えるHelp／Stage Clear背面を含む正規Play系10画面を2026-08-03に再書き出し、16正規画面RGBA aggregateを `3a168ec7da2721c822ff7f4d7a3c805dc8f6fbaad470e8fd1fb32b38a3e7e58f`、18補正aggregateを `41d2002ee5089378fc443fcb7027f86d9a78b55bcb68be7e271b45121a9a9723`、FIG-17 digestを `60f3b2ca6dd960e330ddeeb4a617b8c0dafe905125ce7a602522894ca4e763a4`、固定指紋を `c50a43a3427e527dca76253df9b62db5b495acc7b0d4ab4e62b09d93d24547d1` とする。Figma共有データ、repo Visual baseline、Manifest、SPEC、TODOへ同一内容を登録する。

### 17.11 第19補正 — HUD自己ベスト／移動文言整理／固定背景スライド

- 固定基準線名と仕様バージョンは `UI-Baseline-SPEC-1.2.0-2026-08-02`／1.2.0を継承し、本変更を19番目の追加補正 `chase_game/ui_baseline_amendment_hud_best_fixed_background_v1` として扱う。第18補正までのkey、digest、正規画面、監査値は履歴証跡として改変しない。
- Figma HUD component set `84:7281` にText property `Best#407:7` を追加し、更新されたHUD node 18件 `407:18205`〜`407:18222`を正本とする。正規Play系10画面 `108:7`〜`108:16`では、未クリア面を「自己ベスト 未記録」、保存済み記録を「自己ベスト N 手」として常時表示する。`N` は `bestMovesByStage` の現在面の値だけを使用し、最少手数を未記録時の代替値にしない。
- 猫・ネズミ同時移動中の可視phase badge「ネズミが移動中」と可視StatusBanner「ネズミが逃げています…」を廃止する。Desktop／Mobileの非表示Status instanceは `117:3181`／`117:12041` とする。正規画面 `108:9`／`108:10` は同時移動の80ms midpointとして維持し、Actor、入力ロック、`aria-busy`、盤面要約、単一の `aria-live` announcement「猫とネズミが同時に移動しています。」を変更しない。
- 画面遷移では反復背景を固定し、前景だけを前進=`+1V → 0`、後退=`-1V → 0`で240ms・12-step移動する。`1V` は現在のviewport幅である。motion demo `386:21148` の固定背景はforward=`408:21152`／backward=`408:21154`、移動前景はforward=`386:21150`／backward=`386:21154`とし、Prototype Flow `138:2`、Prototype／Annotation監査 `139:21382`を正規証拠とする。背景の描画位置は全中間時点で不変とし、reduced motionでは背景・前景ともanimation／transformなしで即時切替する。
- 本補正はHUDとレイヤー構成だけを変更し、背景PNG原本、Pixel Asset、token、ゲームルール、10ステージ、盤面geometry、入力、保存形式、Actor／capture motion、猫フード、16.1の実機確認waiverを変更しない。
- HUDが見えるHelp／Stage Clear背面を含む正規Play系10画面を2026-08-03にFigmaから再書き出し、第19補正digestを `efe29d54e2cb7fe323ed0cd262ef52dd1663462dbbf7c863b4a3049f1a95f460`、16正規画面RGBA aggregateを `1bda7596671bc5bc2be4ec6fd1fcb7f030b9f7926f674e7b5f4601f7f777afbb`、19補正aggregateを `c2aa316c95b988041b38c44bdce5d5bd0e946a568d99439504ac838fcb4c54aa`、FIG-17 digestを `f1ece0334a075f11592be6616bc8f022e78c4ce3ade73372ad63425029af746b`、固定指紋を `6f45f079b8b9511eb02e81f34120cf5a973e63ab50d4c479a8f31a3bb70117a2` とする。各encoded／正規化RGBA SHA-256は [`manifest.json`](./tests/e2e/visual-baselines/manifest.json) とFigma共有データへ同一変更単位で登録し、第18補正の値を流用しない。

### 17.12 第20補正 — 現在画面と次画面の双方向スライド

- 固定基準線名と仕様バージョンは `UI-Baseline-SPEC-1.2.0-2026-08-02`／1.2.0を継承し、本変更を20番目の追加補正 `chase_game/ui_baseline_amendment_bidirectional_screen_slide_v1` として扱う。補正digestは `ec00ff482322d26f2338a3900539f31b7dbca36eb37e132cad0086f0837846ba` とする。第19補正までのkey、digest、正規画面、監査値は履歴証跡として改変しない。
- 第18・19補正のincoming-only契約を本補正で上書きする。前進は現在画面=`0 → -1V`／次画面=`+1V → 0`、後退は現在画面=`0 → +1V`／次画面=`-1V → 0`とし、両layerを同時に240ms・`steps(12, end)`で移動する。反復背景は固定し、root、背景位置、viewport位置へtransformを適用しない。
- Figmaの正規証拠はPrototype Flow `138:2`、Prototype／Annotation監査 `139:21382`、motion demo `386:21148`、固定背景 `408:21152`／`408:21154`、退場する現在画面 `418:4742`／`418:4759`、入場する次画面 `386:21150`／`386:21154` とする。layer順は固定背景→現在画面→次画面とし、forward／backwardの全13 keyframeが0.02秒間隔のHOLDで同じ時刻を持つ。
- ランタイムの現在画面は遷移直前の描画済みDOMから作る視覚専用snapshotとする。React subtreeを二重mountせず、snapshotを `aria-hidden`、`inert`、非操作にして識別子、ARIA、role、focus属性を除去し、アニメーション完了後に破棄する。`prefers-reduced-motion: reduce` ではsnapshotを作らず即時切替する。Web Animations API非対応環境では退場snapshotを作らず、安全な次画面表示へフォールバックする。
- 本補正はmotion contractだけを変更する。静止状態の正規16画面、正規PNG、画面RGBA aggregate、Pixel Asset、token、registry、ゲームルール、10ステージ、盤面geometry、入力、保存形式、Actor／capture motion、HUD、猫フード、背景PNG、16.1の実機確認waiverを変更しない。
- 正規16画面RGBA aggregateは `1bda7596671bc5bc2be4ec6fd1fcb7f030b9f7926f674e7b5f4601f7f777afbb`、registryは88参照／82 unique node、registry digestは `bda55d0fb0a82a8887d7cfa2c83db85c7feb2da47a171e068cb2deab3248d167`、25 asset identity digestは `fbaec44c167704dfd243174fec23d2c2847ea4d4fbaffba579b8158914feaa77`、64 token、FIG-16 digestは `3c5ba5f19a6b32337995294204d38482b2af2be07858632a51d15cdbb07e4d08`を維持する。20補正aggregateを `15101ff6a00667d06a2c514e91b8451f9457d3465f61b738030076cd3b50696e`、FIG-17 digestを `b59cb892559c45e368587d413453a2a43b0a352231d7e3a042862f7a3c5ecc4d`、固定指紋を `b2dc3635cdc250dd4bd80aa44b0c23b057652215253042a7268aa4cf7ed205c6` とし、Figma共有データ、repo Manifest、SPEC、TODOへ同一変更単位で登録する。
