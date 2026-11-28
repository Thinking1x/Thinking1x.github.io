import { expect, test, type Page } from "@playwright/test";

async function pick(page: Page, slot: string, part: RegExp) {
  await page.getByRole("button", { name: `Choose ${slot}`, exact: true }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: part }).click();
  await expect(dialog).toBeHidden();
}

const status = (page: Page) => page.locator("[data-status]");

test.describe("PC Builder", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/en/pc-builder");
    await page.evaluate(() => localStorage.clear());
    await page.goto("/en/pc-builder");
    await page.waitForLoadState("networkidle");
  });

  test("builds a compatible system and greys out incompatible parts", async ({ page }) => {
    await expect(status(page)).toHaveText("No parts selected");
    await pick(page, "CPU", /Ryzen 7 9800X3D/);
    await expect(status(page)).toHaveAttribute("data-status", "incomplete");

    await page.getByRole("button", { name: "Choose Motherboard", exact: true }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog.getByRole("button", { name: /Z890-E/ })).toBeDisabled();
    await expect(dialog.getByText(/doesn't match the LGA1851 motherboard/)).toBeVisible();
    await dialog.getByRole("button", { name: /B650-Plus/ }).click();

    await pick(page, "Memory", /Kingston FURY Beast/);
    await pick(page, "Graphics card", /RTX 5070 Ti/);
    await pick(page, "Storage", /990 Pro/);
    await pick(page, "Power supply", /RM850x/);
    await pick(page, "Case", /H5 Flow/);
    await expect(status(page)).toHaveAttribute("data-status", "warn"); // no cooler yet
    await pick(page, "CPU cooler", /AK620/);

    await expect(status(page)).toHaveAttribute("data-status", "ok");
    await expect(page.locator('[data-check="socket"]')).toHaveAttribute("data-check-status", "ok");
    await expect(page.locator('[data-check="power"]')).toHaveAttribute("data-check-status", "ok");
    const total = Number(await page.locator("[data-total]").getAttribute("data-total"));
    expect(total).toBeGreaterThan(0);
  });

  test("requires a graphics card for CPUs without integrated graphics", async ({ page }) => {
    await pick(page, "CPU", /Ryzen 5 7500F/);
    await expect(page.locator('[data-check="needsGpu"]')).toHaveAttribute("data-check-status", "error");
    await expect(status(page)).toHaveAttribute("data-status", "error");
  });

  test("shares builds through the URL and remembers them locally", async ({ page }) => {
    await pick(page, "CPU", /Core Ultra 5 245K/);
    await pick(page, "Motherboard", /Z890-E/);
    await expect(page).toHaveURL(/cpu=intel-core-ultra-5-245k/);
    await expect(page).toHaveURL(/motherboard=asus-rog-strix-z890-e-gaming-wifi/);
    const shared = page.url();

    // Shared link in a fresh browser context restores the build.
    const other = await page.context().browser()!.newPage();
    await other.goto(shared);
    await expect(other.getByRole("link", { name: /Core Ultra 5 245K/ })).toBeVisible();
    await other.close();

    // Visiting without parameters restores the build saved in this browser.
    await page.goto("/en/pc-builder");
    await expect(page.getByRole("link", { name: /Z890-E/ })).toBeVisible();

    await page.getByRole("button", { name: "Clear build" }).click();
    await expect(status(page)).toHaveText("No parts selected");
    await expect(page).toHaveURL(/\/en\/pc-builder$/);
  });

  test("ignores unknown or misplaced parts in the URL", async ({ page }) => {
    await page.goto("/en/pc-builder?cpu=not-a-cpu&gpu=amd-ryzen-7-9800x3d&ram=kingston-fury-beast-ddr5-32gb-6000");
    await expect(page.getByRole("link", { name: /Kingston FURY Beast/ })).toBeVisible();
    await expect(page.getByRole("button", { name: "Choose CPU", exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Choose Graphics card" })).toBeVisible();
  });
});
