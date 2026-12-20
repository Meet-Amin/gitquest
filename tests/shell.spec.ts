import { test, expect } from "@playwright/test";
for (const width of [375, 820, 1440]) {
  test("Byte walkthrough " + width, async ({ page }, info) => {
    await page.setViewportSize({ width, height: width === 375 ? 812 : 900 });
    await page.goto("/", { waitUntil: "networkidle" });
    await page.screenshot({
      path: info.outputPath("intro.png"),
      animations: "disabled",
    });
    const click = async (name: string) =>
      page.getByRole("button", { name, exact: true }).click();
    await click("Let’s start learning");
    const dialog = page.getByRole("dialog");
    await expect(dialog).toContainText("I’m Byte");
    await click("Let’s go");
    for (const area of [
      "world",
      "mission",
      "terminal",
      "visual",
      "progress",
      "hint",
    ]) {
      const target = page.locator("#tour-" + area);
      await expect(target).toBeInViewport();
      await page.waitForTimeout(390);
      const a = await target.boundingBox(),
        b = await page.locator(".spot").boundingBox();
      expect(Math.abs(a!.y - b!.y - 5)).toBeLessThan(4);
      if (area === "mission" || area === "hint")
        await page.screenshot({ path: info.outputPath(area + ".png") });
      await click("Next");
    }
    const field = page.getByLabel("Your name");
    await field.fill("   ");
    await field.press("Enter");
    await expect(dialog.getByRole("alert")).toBeVisible();
    await field.fill("  Zoë Chen  ");
    await field.press("Enter");
    await expect(dialog).toContainText("Nice to meet you, Zoë Chen!");
    await click("Begin adventure");
    await expect(dialog).toHaveCount(0);
    await expect(page.getByRole("log")).toContainText("Hi, Zoë Chen!");
    await expect(page.getByRole("heading", { name: "Meet Git" })).toBeVisible();
    await page.screenshot({
      path: info.outputPath("lesson.png"),
      animations: "disabled",
      fullPage: true,
    });
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(width);
    if (width < 971) {
      await click("Course outline");
      await page.getByRole("link", { name: "Meet Git" }).click();
    }
    await page.reload();
    await expect(page.getByRole("heading", { name: "Meet Git" })).toBeVisible();
    await expect(page.getByRole("log")).toContainText("Hi, Zoë Chen!");
    await click("Replay tutorial");
    await click("Skip tutorial");
    await expect(page.getByLabel("Command", { exact: true })).toBeVisible();
    await expect(page.getByRole("log")).toContainText("Hi, Zoë Chen!");
    if (width === 375) {
      await click("Replay tutorial");
      await click("Let’s go");
      for (let i = 0; i < 6; i++) await click("Next");
      await expect(field).toHaveValue("Zoë Chen");
      await field.fill("Sam");
      await click("Save name");
      await click("Begin adventure");
      await page.reload();
      await expect(page.getByRole("log")).toContainText("Hi, Sam!");
      await page.goto("/learn/lessons/practice");
      await expect(page.getByRole("status")).toContainText(
        "One last mission, Sam!",
      );
    }
  });
}
