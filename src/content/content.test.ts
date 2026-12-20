import { test, expect } from "vitest";
import { missions } from "./course";
import { commands } from "./commands";
test("command names are unique", () =>
  expect(new Set(commands.map(([name]) => name)).size).toBe(commands.length));
test("commands pair a git command with a description", () => {
  for (const [name, description] of commands) {
    expect(name.length > 0).toBe(true);
    expect(description.length).toBeGreaterThan(0);
  }
});
test("missions have unique titles and positive estimates", () => {
  expect(new Set(missions.map((mission) => mission.title)).size).toBe(
    missions.length,
  );
  for (const mission of missions) {
    expect(mission.title.length).toBeGreaterThan(0);
    expect(mission.brief.length).toBeGreaterThan(0);
    expect(mission.minutes).toBeGreaterThan(0);
    expect(mission.steps.length).toBeGreaterThan(0);
  }
  expect(missions.some((mission) => mission.boss)).toBe(true);
});
