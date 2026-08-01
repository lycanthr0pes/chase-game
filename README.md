# 猫とネズミの おいかけっこ

猫を1マスずつ動かし、決定論的に逃げるネズミを壁や行き止まりへ追い詰める、2D見下ろし型ターン制パズルです。

## 現在の状態

- 完成版: [`v1.0.0`](https://github.com/lycanthr0pes/chase-game/releases/tag/v1.0.0)
- ゲーム仕様: [`SPEC.md`](./SPEC.md) v1.1.4
- タスク管理: [`TODO.md`](./TODO.md)
- UI実装ゲート: `OPEN`
- リリースゲート: `OPEN`（必須タスク81/81）
- ゲーム本編: 全10ステージを実装済み
- Figma Design Source: [猫とネズミの おいかけっこ — Web v1](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz)

Figmaを見た目の正本、`SPEC.md`を挙動の正本として、ドット絵の盤面、決定論的なネズミAI、Undo／Restart、進捗保存、ステージ選択、全クリアまでを実装しています。

操作は矢印キー、WASD、画面上のD-padに対応しています。進捗と各ステージの最少手数はブラウザの`localStorage`へ保存されます。

GitHub Releaseには、そのまま静的HTTPサーバーへ配置できる完成版アーカイブを添付しています。展開したディレクトリをドキュメントルートとして配信してください。

## 開発環境

- Node.js 24.18.0
- npm 11
- Next.js 16.2系
- React 19
- strict TypeScript
- Vitest / Testing Library / Playwright

```bash
npm install
npm run dev
```

## 品質コマンド

```bash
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
npm run audit
```

`npm run test:e2e:visual` はFigmaの正規16フレームとDesktop／Mobileの実装画面をDPR 1／2で比較し、画面差分1%以下を検証します。正規PNGはPlaywrightから更新できません。

`npm run test:e2e:qa07` はDPR 1／2のdevice-pixel block、整数配置、hover／pressed／focus／disabled／locked／blocked／capturedを実Chromiumで検証します。

`npm run test:e2e:qa09` はproduction static exportをChrome、Edge、Firefox、Linux WebKit、iPhone WebKit emulationで開き、起動、主要フロー、保存復元、Stage 8の9×9盤面、44px操作領域、整数pixel配置を自動確認するLinux preflightです。Web v1ではこの7 projectをリリース受入証跡とし、実macOS／iOS Safariと最新2メジャーの手動確認は明示的waiverにより未実施です。実機適合を認証したものではありません。

`npm run test:e2e` は主要ゲームフローに加え、axe、アクセシビリティツリー、単一live region、キーボード完結操作、focus復元、矢印キーのスクロール抑止を実Chromiumで検証します。実NVDA／VoiceOverの聴取確認はWeb v1の明示的waiverにより未実施であり、包括的な実機アクセシビリティ適合を認証したものではありません。

`npm run test:e2e:static` はproduction build後の `out/` を実HTTP配信して主要フローを検証します。`npm run build` は静的成果物を `out/` へ生成します。

`npm run test:performance` はproduction buildに対し、通常ターンp95、CPU 4倍時の入力フィードバックp95、Web Vitals、Lighthouse 3回中央値と退行guardrailを検証します。
