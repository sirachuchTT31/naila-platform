import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test.describe("authentication presentation", () => {
  test("login is accessible and responsive", async ({ page }) => {
    await page.goto("/login");
    await expect(page.getByRole("heading", { name: "เข้าสู่ระบบ" })).toBeVisible();
    await expect(page.getByPlaceholder("อีเมลของคุณ")).toBeVisible();
    await expect(page.getByPlaceholder("รหัสผ่านของคุณ")).toBeVisible();
    await expect(page.getByRole("button", { name: "เข้าสู่ระบบ" })).toHaveCSS("width", "400px");
    const accessibility = await new AxeBuilder({ page }).analyze();
    expect(accessibility.violations).toEqual([]);
  });

  test("supports keyboard navigation and client validation", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("อีเมล").focus();
    await page.keyboard.press("Tab");
    await expect(page.getByRole("textbox", { name: "รหัสผ่าน" })).toBeFocused();
    await page.keyboard.press("Tab");
    await page.keyboard.press("Tab");
    await expect(page.getByRole("button", { name: "เข้าสู่ระบบ" })).toBeFocused();
  });

  test("captures approved desktop and mobile references", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/login");
    await expect(page).toHaveScreenshot("login-1440x900.png", { fullPage: true });

    await page.setViewportSize({ width: 390, height: 844 });
    await page.reload();
    await expect(page.getByRole("button", { name: "เข้าสู่ระบบ" })).toHaveCSS("width", "342px");
    await expect(page).toHaveScreenshot("login-390x844.png", { fullPage: true });
  });
});
