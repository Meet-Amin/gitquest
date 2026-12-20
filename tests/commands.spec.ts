import { test, expect } from "@playwright/test";

test("command search filters by command and description", async ({ page }) => {
  await page.goto("/learn", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: /Skip tutorial/ }).click();
  await page.getByRole("button", { name: "Command guide" }).click();
  const dialog = page.getByRole("dialog", { name: "Command guide" });
  await expect(dialog).toBeVisible();
  await expect(dialog.locator("ul > li")).toHaveCount(16);

  const search = dialog.getByLabel("Search commands");
  await search.fill("branch");
  await expect(dialog.locator("ul > li")).toHaveCount(2);
  await expect(dialog).toContainText("git branch");
  await expect(dialog).toContainText("git switch <branch>");

  await search.fill("INSPECT");
  await expect(dialog.locator("ul > li")).toHaveCount(1);
  await expect(dialog).toContainText("git diff");

  await search.fill("zzz");
  await expect(dialog.locator("ul > li")).toHaveCount(0);
  await expect(dialog).toContainText("No matching commands");

  await search.fill("");
  await expect(dialog.locator("ul > li")).toHaveCount(16);
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
});

test("copying a command writes to the clipboard", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/learn", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: /Skip tutorial/ }).click();
  await page.getByRole("button", { name: "Command guide" }).click();
  const aside = page.getByRole("dialog");

  await aside.getByRole("button", { name: "Copy git init" }).click();
  await expect(aside.getByRole("status")).toHaveText("git init copied");
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
    "git init",
  );

  await aside.getByRole("button", { name: "Copy git status" }).click();
  await expect(aside.getByRole("status")).toHaveText("git status copied");
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
    "git status",
  );
});

test("copy falls back to a manual hint when clipboard access fails", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText: () => Promise.reject(new Error("Clipboard denied")) },
    });
  });
  await page.goto("/learn", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: /Skip tutorial/ }).click();
  await page.getByRole("button", { name: "Command guide" }).click();
  const aside = page.getByRole("dialog");
  await aside.getByRole("button", { name: "Copy git init" }).click();
  const status = aside.getByRole("status");
  await expect(status).toHaveText("Select the command to copy it manually.");
  await expect(status).not.toHaveClass(/sr-only/);
});
