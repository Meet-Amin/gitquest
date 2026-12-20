import { test, expect } from "@playwright/test";
test("retired routes and locked lessons take learners back to their work", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: /Skip tutorial/ }).click();
  const input = page.getByRole("textbox", { name: "Command" });
  await input.fill("pwd");
  await input.press("Enter");
  await page.getByRole("button", { name: "Next step" }).click();
  for (const path of [
    "/learn",
    "/learn/lessons/weekend",
    "/playground",
    "/terminal",
    "/challenges",
    "/lab",
    "/learn/worlds",
    "/design",
  ]) {
    await page.goto(path);
    await expect(page).toHaveURL(/meet-git$/);
    await expect(page.getByText("Look inside the folder")).toBeVisible();
  }
});
