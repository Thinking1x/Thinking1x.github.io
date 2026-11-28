import { expect, test } from "@playwright/test";

test.describe("locale routing", () => {
  test("redirects / to Vietnamese by default", async ({ browser }) => {
    const context = await browser.newContext({ locale: "vi-VN" });
    const page = await context.newPage();
    await page.goto("/");
    await expect(page).toHaveURL(/\/vi$/);
    await expect(page.locator("html")).toHaveAttribute("lang", "vi");
    await context.close();
  });

  test("redirects / to English for English browsers", async ({ browser }) => {
    const context = await browser.newContext({ locale: "en-US" });
    const page = await context.newPage();
    await page.goto("/");
    await expect(page).toHaveURL(/\/en$/);
    await context.close();
  });

  test("renders localized not-found pages", async ({ page }) => {
    const vi = await page.goto("/vi/khong-ton-tai");
    expect(vi?.status()).toBe(404);
    await expect(page.getByRole("heading", { name: "Không tìm thấy trang" })).toBeVisible();

    const en = await page.goto("/en/does-not-exist");
    expect(en?.status()).toBe(404);
    await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();
  });
});

test.describe("header controls", () => {
  test("language switcher changes locale and remembers it", async ({ page, context }) => {
    await page.goto("/vi");
    await page.getByRole("button", { name: "Ngôn ngữ" }).click();
    await page.getByRole("menuitemradio", { name: "English" }).click();
    await expect(page).toHaveURL(/\/en$/);
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Serious performance");

    const cookie = (await context.cookies()).find((c) => c.name === "NEXT_LOCALE");
    expect(cookie?.value).toBe("en");

    await page.goto("/");
    await expect(page).toHaveURL(/\/en$/);
  });

  test("theme toggle switches to dark mode", async ({ page }) => {
    await page.goto("/en");
    await page.getByRole("button", { name: "Theme" }).click();
    await page.getByRole("menuitemradio", { name: "Dark" }).click();
    await expect(page.locator("html")).toHaveClass(/dark/);
  });

  test("first Tab focuses the skip link", async ({ page, isMobile }) => {
    test.skip(isMobile, "keyboard navigation is a desktop concern");
    await page.goto("/vi");
    await page.keyboard.press("Tab");
    const skip = page.getByRole("link", { name: "Chuyển đến nội dung chính" });
    await expect(skip).toBeFocused();
    await expect(skip).toBeVisible();
  });
});
