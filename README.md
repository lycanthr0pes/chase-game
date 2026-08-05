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

## 大学の個人課題ページへ公開

以下は、GitHubから大学サーバーへソースをcloneし、Next.jsの静的成果物を `~/public_html/pcr8/chase-game/` で公開し、課題一覧の `index.html` を手動作成する手順です。`ユーザ名`は大学サーバーの実際のユーザ名に置き換えてください。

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

### 2. 依存関係を導入して大学用にbuild

このリポジトリはNode.js 24.18.0以上25未満とnpm 11を使用します。最初に大学サーバーの実行版を確認します。

```bash
node -v
npm -v
npm ci
```

次の専用コマンドは、Next.jsと全画像の参照先を `/~ユーザ名/pcr8/chase-game` に固定して `out/index.html` を生成します。

```bash
npm run build:university -- --user ユーザ名
test -f out/index.html && echo "build OK"
```

公開フォルダ名を変える場合だけ、`--site`も指定します。この場合、後述するコピー先とリンク先も同じ名前にします。

```bash
npm run build:university -- --user ユーザ名 --site neko-game
```

大学サーバーのNode.jsが要件を満たさない場合は、要件を満たすローカルPCで同じbuildコマンドを実行し、生成した`out/`を`scp`で転送してください。`npm run dev`や`npm run preview`を提出用として常駐させる必要はありません。

### 3. `out/`だけを公開領域へ配置

```bash
mkdir -p "$HOME/public_html/pcr8/chase-game"
cp -a out/. "$HOME/public_html/pcr8/chase-game/"
test -f "$HOME/public_html/pcr8/chase-game/index.html" && echo "publish OK"
```

リポジトリ本体や`node_modules/`ではなく、`out/`の中身だけを配置します。`~/public_html/pcr8/index.html`は課題一覧なので、ゲームの`out/index.html`で上書きしないでください。

### 4. 課題一覧の`index.html`を手動作成

授業の初期設定がまだなら、資料指定の`pcr チーム名`を一度だけ実行します。`index.html`がない場合、または自分で作成する場合は次を実行します。

```bash
mkdir -p "$HOME/public_html/pcr8"
nano "$HOME/public_html/pcr8/index.html"
```

最低限、次のHTMLを記述します。学籍番号、氏名、班は自分の情報に置き換えます。

```html
<!doctype html>
<html lang="ja">
  <head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>個人課題ページ</title>
  </head>
  <body>
    <h1>個人課題</h1>
    <p>学籍番号：ここに学籍番号</p>
    <p>氏名：ここに氏名</p>
    <p>班：ここに班名</p>

    <h2>演習課題2</h2>
    <p>
      <a href="./chase-game/">猫とネズミの おいかけっこ</a>
    </p>
  </body>
</html>
```

`nano`では`Ctrl+O`、`Enter`で保存し、`Ctrl+X`で終了します。既存の課題一覧がある場合はファイル全体を置き換えず、`<a href="./chase-game/">...</a>`だけを適切な場所へ追加します。

### 5. 公開確認

課題一覧とゲーム本体をブラウザで開きます。学外から確認する場合は授業資料に従ってVPNへ接続します。

```text
http://165.242.90.60/~ユーザ名/pcr8/
http://165.242.90.60/~ユーザ名/pcr8/chase-game/
```

課題一覧のリンクからゲームを開き、タイトル画像、背景、猫、ネズミ、盤面が表示され、「ゲームを始める」からStage 1を操作できることまで確認してください。最後に、いちぽるの「演習課題2報告」も送信します。リンクの追加やGitHubへのpushだけでは提出完了になりません。

### 6. 後日更新

```bash
cd ~/chase-game-src
git pull --ff-only origin main
npm ci
npm run build:university -- --user ユーザ名
cp -a out/. "$HOME/public_html/pcr8/chase-game/"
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
