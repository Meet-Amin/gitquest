import { describe, expect, test } from "vitest";
import { createSession, deserialize, execute, serialize, tip } from "./index";

function fixture(...commands: string[]) {
  let session = createSession();
  function run(line: string) {
    const result = execute(session, line, () => 1234);
    expect(result.stderr, line).toEqual([]);
    session = result.session;
    return result.stdout;
  }
  function reject(line: string, reason: RegExp) {
    const before = serialize(session);
    const result = execute(session, line);
    expect(result.success, line).toBe(false);
    expect(result.stderr.join(" ")).toMatch(reason);
    expect(result.events).toEqual([]);
    expect(serialize(result.session)).toBe(before);
  }
  commands.forEach(run);
  return { run, reject, state: () => session };
}
const initial = [
  "git init",
  "echo first > a",
  "git add .",
  "git commit -m first",
];
describe("virtual shell", () => {
  test("paths, quoting, appending and creating nested directories", () => {
    const { run } = fixture(
      "mkdir -p docs/guide",
      "cd docs/guide",
      'touch "hello world"',
      'echo "a > b" > "hello world"',
      "echo 'c & d' >>hello\\ world",
    );
    expect(run("pwd")).toEqual(["/project/docs/guide"]);
    expect(run("ls")).toEqual(["hello world"]);
    expect(run('cat "hello world"')).toEqual(["a > b", "c & d"]);
    run("cd ../../../../..");
    expect(run("pwd")).toEqual(["/"]);
    expect(run("ls")).toEqual(["project/"]);
  });
  test("clear signals only the display", () => {
    const { state } = fixture(...initial);
    const result = execute(state(), "clear");
    expect(result.events).toEqual([{ type: "CLEAR" }]);
    expect(result.session).toEqual(state());
  });
  test("rejects unsupported syntax and partial writes", () => {
    const { reject } = fixture("mkdir x");
    reject("touch a x", /directory/);
    reject("echo hi > a b", /one output/);
    reject("echo 'hello", /quote/);
    reject("echo hi && pwd", /one command/);
    reject("touch .git/config", /internally/);
    reject("curl example.org", /unsupported/);
  });
});
describe("repository", () => {
  test("repository boundary and reinitialization", () => {
    const { run, reject } = fixture("touch outside", "mkdir inner", "cd inner");
    reject("git status", /not a git repository/);
    run("git init");
    expect(run("git status")).toContain("No commits yet");
    reject("git add ../outside", /outside repository/);
    run("touch a");
    run("git add .");
    run("git init");
    expect(run("git status -s")).toEqual(["A  a"]);
    run("cd ..");
    reject("git status", /not a git repository/);
  });
  test("staged snapshots remain independent of later edits", () => {
    const { run, state } = fixture(
      "git init",
      "echo one>a",
      "git add a",
      "echo two>>a",
    );
    const previous = state();
    expect(run("git status --short")).toEqual(["AM a"]);
    expect(run("git diff --cached")).toContain("+one");
    expect(run("git diff")).toContain("+two");
    run('git commit -m "First snapshot"');
    expect(previous.repo?.commits).toHaveLength(0);
    expect(run("git status -s")).toEqual([" M a"]);
    run("git add -A");
    expect(run("git diff")).toEqual([]);
    expect(run("git diff HEAD")).toContain("+two");
    run("git commit -m second");
    const commits = state().repo!.commits;
    expect(commits[0].snapshot["/project/a"]).toBe("one\n");
    expect(commits[1].parentIds).toEqual([commits[0].id]);
    expect(run("git log --oneline")).toEqual([
      commits[1].id + " second",
      commits[0].id + " First snapshot",
    ]);
    expect(run("git status")).toContain(
      "nothing to commit, working tree clean",
    );
  });
  test("staging from subdirectory, deletion and empty files", () => {
    const { run } = fixture(
      ...initial,
      "mkdir docs",
      "touch docs/b",
      "rm a",
      "cd docs",
      "git add .",
    );
    expect(run("git status -s")).toEqual([" D a", "A  docs/b"]);
    expect(run("git diff")).toContain("-first");
    run("git add -A");
    expect(run("git status -s")).toEqual(["D  a", "A  docs/b"]);
    run("git commit -m change");
    expect(run("git status -s")).toEqual([]);
  });
  test("invalid commands cannot mutate repository", () => {
    const { reject } = fixture("git init", "touch a");
    reject("git add a missing", /pathspec/);
    reject("git commit -m x", /nothing to commit/);
    reject('git commit -m ""', /empty/);
    reject("git log", /does not have any commits/);
    reject("git merge other", /unsupported/);
    reject("git branch bad..name", /valid branch/);
  });
  test("branch divergence and reachable history", () => {
    const { run, state } = fixture(
      ...initial,
      "git switch -c feature/login",
      "echo feature>a",
      "git add .",
      "git commit -m feature",
    );
    expect(run("git branch")).toEqual(["* feature/login", "  main"]);
    run("git checkout main");
    expect(run("cat a")).toEqual(["first"]);
    run("touch b");
    run("git add .");
    run("git commit -m main");
    expect(run("git log --oneline")).toHaveLength(2);
    expect(run("git log --all --oneline")).toHaveLength(3);
    run("git switch feature/login");
    expect(run("ls")).toEqual(["a"]);
    expect(run("cat a")).toEqual(["feature"]);
    expect(state().repo!.commits[2].parentIds).toEqual([
      state().repo!.commits[0].id,
    ]);
  });
  test("explicit branches and shortcut forms lead to equivalent snapshots", () => {
    const a = fixture(...initial, "git branch login", "git switch login");
    const b = fixture(...initial, "git checkout -b login");
    expect(a.state()).toEqual(b.state());
    a.reject("git switch -c login", /already exists/);
    a.reject("git switch unknown", /invalid reference/);
  });
  test("checkout refuses to clobber untracked or modified files", () => {
    const { run, reject } = fixture(
      ...initial,
      "git checkout -b other",
      "echo next>a",
      "touch b",
      "git add .",
      "git commit -m next",
      "git switch main",
      "echo mine>b",
    );
    reject("git switch other", /overwritten/);
    run("rm b");
    run("echo local>a");
    reject("git checkout other", /overwritten/);
    run("git add a");
    reject("git switch other", /overwritten/);
  });
  test("detached commits leave branch pointers unchanged", () => {
    const { run, state } = fixture(...initial);
    const id = tip(state().repo!)!;
    run("git checkout " + id);
    run("echo detached>a");
    run("git add .");
    run("git commit -m detached");
    expect(state().repo!.head.type).toBe("detached");
    expect(tip(state().repo!)).not.toEqual(id);
    run("git switch main");
    expect(tip(state().repo!)).toEqual(id);
    expect(run("cat a")).toEqual(["first"]);
  });
  test("session round trip preserves working tree, index, history and HEAD", () => {
    const { state } = fixture(
      ...initial,
      "git switch -c new",
      "echo staged>a",
      "git add .",
      "echo working>a",
    );
    const restored = deserialize(serialize(state()));
    expect(restored).toEqual(state());
    expect(execute(restored, "git status -s").stdout).toEqual(["MM a"]);
    restored.repo!.commits[0].parentIds.push("missing");
    expect(() => deserialize(serialize(restored))).toThrow();
    expect(() => deserialize('{"version":2}')).toThrow();
  });
});
test("checkout HEAD stays attached and unrelated changes follow the learner", () => {
  const { run, state } = fixture(
    ...initial,
    "git checkout HEAD",
    "git branch trial",
    "touch notes",
    "git add notes",
    "echo change>a",
    "git checkout trial",
  );
  expect(state().repo!.head).toEqual({ type: "branch", name: "trial" });
  expect(run("git status -s")).toEqual([" M a", "A  notes"]);
});
test("switching between tracked file and directory preserves both histories", () => {
  const { run, state } = fixture(
    ...initial,
    "git switch -c folder",
    "rm a",
    "mkdir a",
    "echo nested>a/b",
    "git add a/b",
    "git commit -m nested",
  );
  expect(deserialize(serialize(state()))).toEqual(state());
  run("git switch main");
  expect(run("cat a")).toEqual(["first"]);
  run("git switch folder");
  expect(run("cat a/b")).toEqual(["nested"]);
});
test("staged deletion and recreated untracked file remain distinct", () => {
  const { run } = fixture(
    ...initial,
    "rm a",
    "git add a",
    "echo replacement>a",
  );
  expect(run("git status -s")).toEqual(["D  a", "?? a"]);
  expect(run("git diff HEAD")).toContain("+++ /dev/null");
});
test("commit and branch events describe only successful actions", () => {
  const { state } = fixture("git init", "touch README.md", "git add .");
  const result = execute(state(), "git commit -m snapshot");
  expect(result.events.map((e) => e.type)).toEqual([
    "COMMIT_CREATED",
    "HEAD_MOVED",
  ]);
  const switched = execute(result.session, "git switch -c docs");
  expect(switched.events.map((e) => e.type)).toEqual([
    "BRANCH_CREATED",
    "HEAD_MOVED",
  ]);
});
