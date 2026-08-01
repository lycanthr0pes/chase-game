import { expect, test } from "@playwright/test";

test("serves the initialized application shell", async ({ page }) => {
  await page.goto("/");

  await expect(page).toHaveTitle("猫とネズミの おいかけっこ");
  await expect(page.getByRole("main", { name: "猫とネズミのゲーム" })).toHaveCount(
    1,
  );
});

test("explains that JavaScript is required when it is disabled", async ({
  browser,
}) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();

  try {
    await page.goto("/");
    const notice = page.locator("noscript");
    await expect(notice).toBeVisible();
    expect(await page.locator("body").innerText()).toContain(
      "このゲームを遊ぶにはJavaScriptが必要です。ブラウザの設定でJavaScriptを有効にしてください。",
    );
  } finally {
    await context.close();
  }
});
