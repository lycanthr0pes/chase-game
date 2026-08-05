# 猫とネズミの おいかけっこ

猫を1マスずつ動かし、決定論的に逃げるネズミの進路をループと分岐で読み切る、2D見下ろし型ターン制パズルです。

## 現在の状態

- 完成版: [`v1.0.0`](https://github.com/lycanthr0pes/chase-game/releases/tag/v1.0.0)
- ゲーム仕様: [`SPEC.md`](./SPEC.md) v1.2.0
- タスク管理: [`TODO.md`](./TODO.md)
- UI実装ゲート: `OPEN`
- リリースゲート: `OPEN`（必須タスク81/81）
- ゲーム本編: 全10ステージをループ構成へ再設計済み（最短8〜36手）
- Figma Design Source: [猫とネズミの おいかけっこ — Web v1](https://www.figma.com/design/pFQr7kaDlATR3MP9YDf1Xz)

Figmaを見た目の正本、`SPEC.md`を挙動の正本として、ドット絵の盤面、決定論的なネズミAI、Undo／Restart、進捗保存、ステージ選択、全クリアまでを実装しています。全ステージは歩行可能な行き止まりがないループ盤面で、分岐とネズミの反応を数手先まで読む構成です。

操作は矢印キー、WASD、画面上のD-padに対応しています。進捗と各ステージの最少手数はブラウザの`localStorage`へv2形式で保存されます。旧ステージ用のv1記録は削除せず保持しますが、新しい進行には読み込みません。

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

## ローカルで完成版を確認

次のコマンドはproduction静的成果物を再生成し、ローカルサーバーを起動します。

```bash
npm run preview
```

起動後、ブラウザで <http://127.0.0.1:4173/> を開いてください。終了はターミナルで `Ctrl+C` です。別のポートを使う場合は、例えば次のように指定できます。

```bash
npm run preview -- --port 5000
```

## R8の班共有ページへpush

授業用の個人作業リポジトリ `~/public_html/pcr8/チーム名` から、班共有リポジトリ `~apc/public_html/r8/チーム名` へ `git push` して公開します。ゲーム本体の `index.html` は共有ページ内の `chase-game/index.html` に配置します。

以下の例ではチーム名を `A` とします。実際の英字1文字のチーム名へ置き換えてください。

### 1. GitHubからclone

ソースは公開領域へ直接cloneせず、ホームディレクトリの作業用フォルダへ置きます。

```bash
cd ~
git clone https://github.com/lycanthr0pes/chase-game.git chase-game-src
cd ~/chase-game-src
```

既にclone済みなら、代わりに最新版を取得します。

```bash
cd ~/chase-game-src
git pull --ff-only origin main
```

cloneで取得できるのはGitHubへcommit・push済みの内容だけです。提出前に、開発したPC側で未コミットの変更が残っていないことを確認してください。

### 2. 依存関係を導入してR8用にbuild

このリポジトリはNode.js 24.18.0以上25未満とnpm 11を使用します。最初に大学サーバーの実行版を確認します。

```bash
node -v
npm -v
npm ci
```

次の専用コマンドは、Next.jsと全画像の参照先を `/~apc/r8/A/chase-game` に固定して `out/index.html` を生成します。

```bash
npm run build:university -- --team A
test -f out/index.html && echo "build OK"
```

大学サーバーのNode.jsが要件を満たさない場合は、要件を満たすローカルPCで同じbuildコマンドを実行し、生成した`out/`を`scp`で転送してください。`npm run dev`や`npm run preview`を提出用として常駐させる必要はありません。

### 3. 個人側の授業用リポジトリへ配置

授業用コマンドで課題フォルダへ移動し、チームの個人作業リポジトリを最新にします。

```bash
. pcd
cd A
git pull
git remote -v
```

`git remote -v`の接続先が、授業資料で指定された `~apc/public_html/r8/A` のリモートリポジトリであることを確認します。次に、GitHub側のソースや`node_modules/`ではなく、build済みの`out/`の中身だけをコピーします。

```bash
mkdir -p chase-game
cp -a "$HOME/chase-game-src/out/." chase-game/
test -f chase-game/index.html && echo "copy OK"
```

個人側の作業リポジトリは次の構成になります。

```text
~/public_html/pcr8/A/
├── index.html
└── chase-game/
    ├── index.html
    ├── _next/
    ├── assets/
    └── ...
```

`chase-game/index.html`は`app/page.tsx`からNext.jsが生成したゲーム本体です。手書きのHTMLへ置き換えないでください。班共有ページの既存`index.html`もゲームのファイルで上書きせず、必要なら次のリンクだけを追加します。

```html
<a href="./chase-game/">猫とネズミの おいかけっこ</a>
```

### 4. commitしてR8へpush

コピーした静的成果物と、変更した場合は班共有ページの`index.html`を記録してpushします。

```bash
git status --short
git add chase-game index.html
git commit -m "Add chase game"
git push
```

`[rejected]`と表示された場合は、別のメンバーが先にpushしています。授業資料どおり`git pull`して変更を取り込み、衝突を解決してからcommitとpushをやり直します。既存の班共有ページや他メンバーの変更を消さないでください。

pushが受理されたら、R8の班共有ページを確認します。

```text
http://165.242.90.60/~apc/r8/A/chase-game/
```

### 5. 個人の課題用ページからリンク

演習課題2は、各自の課題用ページからゲームへリンクする必要があります。個人ページを開きます。

```bash
nano "$HOME/public_html/pcr8/index.html"
```

既存内容を消さず、次のリンクを追加します。チーム名は実際の値に置き換えます。

```html
<a href="/~apc/r8/A/chase-game/">猫とネズミの おいかけっこ</a>
```

`nano`では`Ctrl+O`、`Enter`で保存し、`Ctrl+X`で終了します。この個人ページはR8への`git push`対象ではありません。

### 6. 提出確認

個人の課題用ページとR8上のゲームをブラウザで開きます。学外から確認する場合は授業資料に従ってVPNへ接続します。

```text
http://165.242.90.60/~ユーザ名/pcr8/
http://165.242.90.60/~apc/r8/A/chase-game/
```

最初のURLにゲームへのリンクが表示され、そのリンクからR8上のゲームを開けることを確認します。ゲームではタイトル画像、背景、猫、ネズミ、盤面が表示され、「ゲームを始める」からStage 1を操作できることまで確認してください。最後に、いちぽるの「演習課題2報告」も送信します。R8へのpushやリンク追加だけでは提出完了になりません。

### 7. 後日更新

```bash
cd ~/chase-game-src
git pull --ff-only origin main
npm ci
npm run build:university -- --team A
. pcd
cd A
git pull
cp -a "$HOME/chase-game-src/out/." chase-game/
git add chase-game
git commit -m "Update chase game"
git push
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
npm run test:e2e:university
npm run test:performance
npm run build
npm run audit
```

`npm run test:e2e:visual` はFigmaの正規16フレームとDesktop／Mobileの実装画面をDPR 1／2で比較し、画面差分1%以下を検証します。正規PNGはPlaywrightから更新できません。

`npm run test:e2e:qa07` はDPR 1／2のdevice-pixel block、整数配置、hover／pressed／focus／disabled／locked／blocked／capturedを実Chromiumで検証します。

`npm run test:e2e:qa09` はproduction static exportをChrome、Edge、Firefox、Linux WebKit、iPhone WebKit emulationで開き、起動、主要フロー、保存復元、Stage 8の9×9盤面、44px操作領域、整数pixel配置を自動確認するLinux preflightです。Web v1ではこの7 projectをリリース受入証跡とし、実macOS／iOS Safariと最新2メジャーの手動確認は明示的waiverにより未実施です。実機適合を認証したものではありません。

`npm run test:e2e` は主要ゲームフローに加え、axe、アクセシビリティツリー、単一live region、キーボード完結操作、focus復元、矢印キーのスクロール抑止を実Chromiumで検証します。実NVDA／VoiceOverの聴取確認はWeb v1の明示的waiverにより未実施であり、包括的な実機アクセシビリティ適合を認証したものではありません。

`npm run test:e2e:static` はproduction build後の `out/` を実HTTP配信して主要フローを検証します。`npm run build` は静的成果物を `out/` へ生成します。

`npm run test:e2e:university` はテスト用の `/~test-user/pcr8/chase-game/` へproduction静的成果物をマウントし、HTML、JavaScript、CSS、フォント、全ピクセル画像がサブパス内から取得され、origin直下の`/_next/`や`/assets/`へ漏れないことを実Chromiumで検証します。

`npm run test:performance` はproduction buildに対し、通常ターンp95、CPU 4倍時の入力フィードバックp95、Web Vitals、Lighthouse 3回中央値と退行guardrailを検証します。
