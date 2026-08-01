import { GameApp } from "./game-app";

export default function Home() {
  return (
    <>
      <noscript>
        このゲームを遊ぶにはJavaScriptが必要です。ブラウザの設定でJavaScriptを有効にしてください。
      </noscript>
      <GameApp />
    </>
  );
}
