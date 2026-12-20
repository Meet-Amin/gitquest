import { expect, test } from "vitest";
import { missions } from "@/content/course";
import {
  decode,
  initial,
  resume,
  submit,
  unlock,
  emptyRun,
  type Progress,
} from "./progress";
import { attempt, start } from "./coach";
import { snapshot } from "../git/state";
import type { Step } from "./types";

function example(step: Step) {
  return step.example!;
}
function play(p: Progress, index: number) {
  const m = missions[index];
  for (const [i, step] of m.steps.entries()) {
    const { progress, result } = submit(p, index, example(step));
    expect(result.ok, m.id + " " + step.title).toBe(true);
    p = decode(JSON.stringify(progress));
    const state = resume(index, p.runs[m.id]);
    expect(state.step).toBe(i);
    expect(state.session).toEqual(result.session);
    if (i < m.steps.length - 1)
      p = {
        ...p,
        runs: {
          ...p.runs,
          [m.id]: { ...p.runs[m.id], ready: false, hints: 0 },
        },
      };
  }
  return p;
}
test("every lesson can be resumed after each step and counts once", () => {
  let p = initial;
  expect(unlock(p, 1)).toBe(false);
  expect(() => submit(p, 1, "git init")).toThrow();
  for (const [i, m] of missions.entries()) {
    expect(unlock(p, i)).toBe(true);
    p = play(p, i);
    expect(p.done).toContain(m.id);
  }
  expect(p.done).toHaveLength(missions.length);
  expect(p.independent).toHaveLength(2);

  const replay = play({ ...p, runs: { ...p.runs, "meet-git": emptyRun } }, 0);
  expect(replay.done).toEqual(p.done);
});
test("an incorrect answer is explained without advancing", () => {
  const wrong = submit(initial, 0, "0");
  expect(wrong.progress).toBe(initial);
  expect(wrong.result.feedback).toContain("pwd");
});
test("staged content stays separate and any meaningful message works", () => {
  const m = missions[3];
  let session = start(m);
  for (const step of m.steps) {
    const input =
      step.goal.kind === "commit"
        ? 'git commit -m "Friday tea"'
        : step.example === "git diff --staged"
          ? "git diff --cached"
          : example(step);
    const result = attempt(session, step, input);
    expect(result.ok).toBe(true);
    session = result.session;
  }
  expect(snapshot(session.repo!)["/project/menu.txt"]).toBe("Tea 3\n");
  expect(session.files["/project/menu.txt"]).toBe("Tea 4\n");
});
test("the print challenge rejects broad staging and leaves both files untouched", () => {
  const m = missions[4];
  const s = start(m);
  for (const line of [
    "git add .",
    "git add costs.txt",
    "rm costs.txt",
    "git add prices",
  ]) {
    const a = attempt(s, m.steps[1], line);
    expect(a.ok).toBe(false);
    expect(a.session).toBe(s);
  }
  expect(attempt(s, m.steps[1], "git add ./prices.txt").ok).toBe(true);
});
test("either shortcut or separate branch and switch works, with a reload between commands", () => {
  const i = missions.length - 1;
  const p = { ...initial, done: missions.slice(0, i).map((m) => m.id) };
  const half = submit(p, i, "git branch weekend");
  expect(half.result.ok).toBe(false);
  const restored = decode(JSON.stringify(half.progress));
  const complete = submit(restored, i, "git checkout weekend");
  expect(complete.result.ok).toBe(true);
  expect(complete.result.session).toEqual(
    submit(p, i, "git switch -c weekend").result.session,
  );
});
test("assisted work counts toward completion but not independent recall", () => {
  const p = {
    ...initial,
    done: missions.slice(0, 4).map((m) => m.id),
    runs: { "print-day": { ...emptyRun, assisted: true } },
  };
  const result = play(p, 4);
  expect(result.independent).toEqual([]);
  expect(result.done).toContain("print-day");
});

import { checkFestival } from "./festival";
import { seedSession } from "../git/scenario";
import { festival } from "@/content/festival";
test("independent challenge checks both paths and catches earlier private commits", () => {
  const evaluate = (...commands: string[]) =>
    checkFestival(seedSession([...festival.commands, ...commands]));
  expect(
    evaluate(
      "git add flyer.txt",
      "git branch festival",
      "git switch festival",
      'git commit -m "Event"',
      "git checkout main",
    ),
  ).toBeNull();
  expect(
    evaluate(
      "git switch -c festival",
      "git add .",
      'git commit -m "oops"',
      "rm guests.txt",
      "git add .",
      'git commit -m "remove"',
      "git switch main",
    ),
  ).toContain("in history");
  expect(
    evaluate("git add flyer.txt", 'git commit -m "wrong branch"'),
  ).toContain("main has moved");
});
test("first commands get file and folder guidance without a misleading Git prefix", () => {
  const m = missions[0],
    s = start(m);
  expect(attempt(s, m.steps[1], "1s").feedback).toContain("lowercase L");
  expect(attempt(s, m.steps[1], "ls .").ok).toBe(true);
  expect(attempt(s, m.steps[2], "cat menu").feedback).toContain("menu.txt");
  expect(attempt(s, m.steps[2], "cat ./menu.txt").ok).toBe(true);
});
test("a second add cannot replace the approved price during the commit step", () => {
  const m = missions[3];
  let s = start(m);
  for (const step of m.steps.slice(0, 6))
    s = attempt(s, step, example(step)).session;
  const retry = attempt(s, m.steps[6], "git add menu.txt");
  expect(retry.ok).toBe(false);
  expect(retry.session.repo?.index["/project/menu.txt"]).toBe("Tea 3\n");
  expect(retry.feedback).toContain("already staged");
});
test("all eight lesson IDs and old saved answers remain usable", () => {
  expect(missions.map((m) => m.id)).toEqual([
    "meet-git",
    "start-history",
    "first-commit",
    "compare-versions",
    "print-day",
    "rain-plan",
    "indoor-party",
    "weekend",
  ]);
  const old = {
    ...initial,
    done: missions.slice(0, 3).map((m) => m.id),
    runs: {
      "meet-git": {
        ...emptyRun,
        answers: ["1", "ls", "cat menu.txt"],
        ready: true,
      },
      "start-history": {
        ...emptyRun,
        answers: ["git init", "git status", "0"],
        ready: true,
      },
      "compare-versions": {
        ...emptyRun,
        answers: ["Tea 3", "git diff", "git add .", "Tea 4", "2"],
        ready: true,
      },
    },
  };
  const restored = decode(JSON.stringify(old));
  expect(
    resume(3, restored.runs["compare-versions"]).session.files[
      "/project/menu.txt"
    ],
  ).toBe("Tea 4\n");
});
