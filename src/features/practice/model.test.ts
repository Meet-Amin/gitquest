import { test, expect } from "vitest";
import { createSession, deserialize, serialize } from "@/engine/git";
import { edit, unstage } from "@/engine/git/actions";
import { load, move, record, suggestions, quote } from "./model";

test("only mutations advance time, a new edit invalidates redo", () => {
  const before = load();
  const after = record(before, "git add .");
  const back = move(after, true);
  const inspected = record(record(back, "git status"), "git switch unknown");
  expect(inspected.past).toHaveLength(0);
  expect(move(inspected, false).session).toEqual(after.session);
  expect(record(inspected, "touch example").future).toHaveLength(0);
  expect(record(inspected, "clear").entries).toEqual([]);
});
test("visual and shell edits share the same snapshots", () => {
  const start = load();
  const staged = record(start, "git add .");
  const path = "/project/flyer.txt";
  const literal = '$(touch secret)\n> "hello"\n';
  const edited = record(
    staged,
    "Editor",
    edit(staged.session, path, literal),
    true,
  );
  expect(edited.session.repo?.index[path]).toEqual(start.session.files[path]);
  const removed = record(
    edited,
    "Unstage",
    unstage(edited.session, path),
    true,
  );
  expect(removed.session.repo?.index).toEqual({
    ...start.session.repo!.index,
    "/project/guests.txt": start.session.files["/project/guests.txt"],
  });
  expect(removed.session.files).toEqual({
    ...start.session.files,
    [path]: literal,
  });
  expect(removed.history).toEqual(["git add ."]);
  expect(move(removed, true).session).toEqual(edited.session);
  expect(deserialize(serialize(removed.session))).toEqual(removed.session);
});
test("completion quotes literal filenames and knows local branches", () => {
  const file = 'my "trail".md';
  const t = record(load(), "touch " + quote(file));
  expect(suggestions(t.session, "git switch m")).toContain("git switch main");
  const [line] = suggestions(t.session, 'git add "my');
  expect(record(t, line).session.repo?.index["/project/" + file]).toBe("");
});
test("blank scenario supports detached work and undo", () => {
  let t = load(createSession());
  for (const command of [
    "git init",
    "touch notes",
    "git add .",
    "git commit -m notes",
    "git switch --detach HEAD",
  ])
    t = record(t, command);
  expect(t.session.repo?.head.type).toBe("detached");
  expect(move(t, true).session.repo?.head.type).toBe("branch");
});
