import { expect, test } from "@playwright/test";

test("serves the initialized application shell", async ({ page }) => {
  await page.goto("/");

  await expect(page).toHaveTitle("猫とネズミの おいかけっこ");
  await expect(page.getByRole("main", { name: "ゲーム初期化領域" })).toHaveCount(
    1,
  );
});
