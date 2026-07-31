# 猫とネズミの おいかけっこ

猫を1マスずつ動かし、決定論的に逃げるネズミを壁や行き止まりへ追い詰める、2D見下ろし型ターン制パズルです。

## 現在の状態

- ゲーム仕様: [`SPEC.md`](./SPEC.md) v1.1.0
- タスク管理: [`TODO.md`](./TODO.md)
- UI実装ゲート: `CLOSED`

Figma Design Sourceが登録されるまで、画面、CSS、Pixel Assetの実装は開始しません。現在のNext.jsページは視覚値を持たない初期化用ルートだけです。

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
npm run build
npm run audit
```

`npm run build` は静的成果物を `out/` へ生成します。
