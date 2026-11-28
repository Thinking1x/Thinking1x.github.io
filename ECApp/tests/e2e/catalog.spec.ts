import { expect, test, type Page } from "@playwright/test";

const cards = (page: Page) => page.locator("main article");
const cardNames = (page: Page) => page.locator("main article h3").allTextContents();

/** Selling prices shown on cards, as numbers (first price in each card). Prices come
 *  from `npm run catalog:sync`, so tests assert behaviour, not specific amounts. */
async function cardPrices(page: Page): Promise<number[]> {
  return page.locator("main article").evaluateAll((articles) =>
    articles.map((a) => Number(a.querySelector("[data-price]")?.getAttribute("data-price"))),
  );
}

test.describe("category listing", () => {
  test("lists products and filters by brand via the URL", async ({ page, isMobile }) => {
    await page.goto("/vi/c/gpu");
    await page.waitForLoadState("networkidle");
    await expect(page.getByRole("heading", { level: 1, name: "Card đồ họa" })).toBeVisible();
    await expect(cards(page)).toHaveCount(5);

    if (isMobile) {
      await page.getByRole("button", { name: "Lọc sản phẩm" }).click();
      await page.getByRole("dialog").getByLabel(/MSI/).check();
    } else {
      await page.locator("aside").getByLabel(/MSI/).check();
    }
    await expect(page).toHaveURL(/brand=msi/);
    await expect(cards(page)).toHaveCount(2);
    for (const name of await cardNames(page)) expect(name).toContain("MSI");
  });

  test("applies price presets, sorting and removable filter chips", async ({ page }) => {
    // Pick a threshold from the live prices so the test survives price syncs.
    await page.goto("/en/c/gpu");
    const all = (await cardPrices(page)).sort((a, b) => a - b);
    const min = all[Math.floor(all.length / 2)];
    const expected = all.filter((p) => p >= min).length;
    expect(expected).toBeLessThan(all.length);

    await page.goto(`/en/c/gpu?min=${min}`);
    const chip = page.getByRole("link", { name: /^Remove filter: / });
    await expect(chip).toBeVisible();
    await expect(cards(page)).toHaveCount(expected);
    for (const price of await cardPrices(page)) expect(price).toBeGreaterThanOrEqual(min);

    await page.getByLabel("Sort by").selectOption("priceAsc");
    await expect(page).toHaveURL(/sort=priceAsc/);
    await expect(async () => {
      const sorted = await cardPrices(page);
      expect(sorted).toEqual([...sorted].sort((a, b) => a - b));
    }).toPass();

    await chip.click();
    await expect(page).not.toHaveURL(/min=/);
    await expect(cards(page)).toHaveCount(5);
  });

  test("shows an empty state with a reset link", async ({ page }) => {
    await page.goto("/en/c/gpu?max=1000");
    await expect(page.getByText("No matching products")).toBeVisible();
    await page.getByRole("link", { name: "Clear filters" }).click();
    await expect(cards(page)).toHaveCount(5);
  });
});

test.describe("product page", () => {
  test("renders details, specs and structured data", async ({ page }) => {
    await page.goto("/vi/p/amd-ryzen-7-9800x3d");
    await expect(page.getByRole("heading", { level: 1, name: "AMD Ryzen 7 9800X3D" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Thông số kỹ thuật" })).toBeVisible();
    await expect(page.locator("dl")).toContainText("AM5");

    const jsonLd = JSON.parse((await page.locator('script[type="application/ld+json"]').textContent()) ?? "[]");
    expect(jsonLd[0]).toMatchObject({ "@type": "Product", sku: "CPU-AMD-9800X3D", offers: { priceCurrency: "VND" } });
    expect(jsonLd[0].aggregateRating).toBeUndefined();

    // The price shown equals the structured-data price, formatted the Vietnamese way.
    const shown = (await page.locator("main [data-price]").first().textContent()) ?? "";
    expect(shown).toMatch(/^\d{1,3}(\.\d{3})+\s₫$/);
    expect(Number(shown.replace(/\D/g, ""))).toBe(jsonLd[0].offers.price);
  });

  test("formats prices per locale", async ({ page }) => {
    await page.goto("/en/p/amd-ryzen-7-9800x3d");
    await expect(page.locator("main [data-price]").first()).toHaveText(/^₫\d{1,3}(,\d{3})+$/);
  });

  test("unknown products show the localized not-found page", async ({ page }) => {
    await page.goto("/vi/p/khong-ton-tai");
    await expect(page.getByRole("heading", { name: "Không tìm thấy trang" })).toBeVisible();
  });
});

test.describe("search", () => {
  test("autocomplete suggests products and supports the keyboard", async ({ page, isMobile }) => {
    test.skip(isMobile, "the header search box is desktop-only; mobile uses the search page");
    await page.goto("/vi");
    await page.waitForLoadState("networkidle");
    const box = page.getByRole("combobox", { name: "Tìm kiếm sản phẩm" });
    await box.fill("9800x3d");
    await expect(page.getByRole("option").first()).toContainText("AMD Ryzen 7 9800X3D");

    await box.press("ArrowDown");
    await expect(box).toHaveAttribute("aria-activedescendant", /.+/);
    await box.press("Enter");
    await expect(page).toHaveURL(/\/vi\/p\/amd-ryzen-7-9800x3d$/);
  });

  test("accent-free Vietnamese queries find the right products", async ({ page }) => {
    await page.goto("/vi/search?q=dien%20thoai%20samsung");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("dien thoai samsung");
    const names = await cardNames(page);
    expect(names.length).toBeGreaterThan(0);
    for (const name of names) expect(name).toContain("Samsung Galaxy");
  });

  test("paginates long result lists", async ({ page }) => {
    await page.goto("/en/search?q=a");
    const pagination = page.getByRole("navigation", { name: "Pagination" });
    await expect(pagination).toBeVisible();
    await pagination.getByRole("link", { name: "Next page" }).click();
    await expect(page).toHaveURL(/page=2/);
    await expect(pagination.getByRole("link", { name: "Page 2" })).toHaveAttribute("aria-current", "page");
  });

  test("shows a helpful message when nothing matches", async ({ page }) => {
    await page.goto("/en/search?q=zzzzqqq");
    await expect(page.getByText("No results for “zzzzqqq”")).toBeVisible();
    await expect(page.getByRole("heading", { name: "Browse by category" })).toBeVisible();
  });

  test("suggest API returns JSON", async ({ request }) => {
    const res = await request.get("/api/search/suggest?q=tai%20nghe");
    expect(res.ok()).toBe(true);
    const body = await res.json();
    expect(body.categories.map((c: { key: string }) => c.key)).toContain("headsets");
  });
});
