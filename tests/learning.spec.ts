import { test, expect } from "@playwright/test";
import { missions } from "../src/content/course";
test("complete the course without writing code, resume mid-step and retry a mistake", async ({
  page,
}) => {
  test.setTimeout(60000);
  await page.goto("/learn/lessons/weekend");
  await page.getByRole("button", { name: /Skip tutorial/ }).click();
  await expect(page).toHaveURL(/meet-git$/);
  const input = page.getByRole("textbox", { name: "Command", exact: true });
  async function command(line: string) {
    await input.fill(line);
    await input.press("Enter");
  }
  await command("wrong");
  await expect(page.getByText(/Type pwd by itself/)).toBeVisible();
  await command("hint");
  await expect(page.getByText(/initials/)).toBeVisible();
  await command("mission");
  for (const [i, m] of missions.entries()) {
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(m.title);
    for (const [n, s] of m.steps.entries()) {
      await expect(
        page.getByRole("heading", { name: s.title, exact: true }),
      ).toBeVisible();
      if (i === 4 && n === 1) {
        await command("git add .");
        await expect(page.getByText(/other files too/)).toBeVisible();
        await command("hint");
        await command("hint");
        await expect(page.getByText(/Type this command/)).toBeVisible();
      }
      if (i > 0 && n === 0) await expect(input).toBeFocused();
      await command(s.example);
      if (i === 0) {
        const files = page.locator(".lanes");
        await expect(files.getByText("menu.txt")).toHaveCount(n >= 1 ? 1 : 0);
        await expect(files.getByText("Tea 2")).toHaveCount(n === 2 ? 1 : 0);
      }
      if (i === 0 && n === 1) {
        await command("clear");
        await expect(page.getByRole("log")).not.toContainText("$ ls");
      }
      if (i === 3 && n === 3) await page.reload();
      await expect(page.getByText(s.takeaway, { exact: true })).toBeVisible();
      if (n !== m.steps.length - 1 || i < missions.length - 1)
        await command("next");
    }
  }
  await page.reload();
  await expect(page.getByText("Lesson complete!")).toBeVisible();
  await expect(page.getByRole("progressbar")).toHaveAttribute(
    "aria-valuenow",
    "8",
  );
  await command("next");
  await expect(page).toHaveURL(/lessons\/practice$/);
});

test("final exercise checks the result and resumes after reload", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/learn/lessons/practice");
  await page.getByRole("button", { name: /Skip tutorial/ }).click();
  const command = async (line: string) => {
    const input = page.getByLabel("Command", { exact: true });
    await input.fill(line);
    await input.press("Enter");
  };
  const check = () =>
    page.getByRole("button", { name: "Check my work" }).click();
  await command("help");
  await expect(page.getByRole("status")).toContainText("undo or redo");
  await command("hint");
  await expect(page.getByRole("status")).toContainText("A new branch");
  await command("mission");
  await expect(page.getByRole("status")).toContainText("Mia wants");
  await command("git checkout -b festival");
  await command("git add .");
  await check();
  await expect(page.getByRole("status")).toContainText(
    "private guest list is selected",
  );
  await command("undo");
  await command("redo");
  await command("undo");
  await command("git add flyer.txt");
  await command('git commit -m "Plan event"');
  await command("git switch main");
  await command("check");
  await expect(page.getByRole("status")).toContainText("Practice complete");
  await page.reload();
  await check();
  await expect(page.getByRole("status")).toContainText("Practice complete");
});
