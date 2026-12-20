import { execute, tip, type Session } from "../git";

import { resolve } from "../git/state";
import { parse } from "../git/shell";
import { changes, snapshot } from "../git/state";
import type { Mission, Step } from "./types";

import { seedSession } from "../git/scenario";
export function start(m: Mission) {
  return seedSession(m.setup);
}
function explain(error: string, cmd: string, step: Step) {
  const goal = step.goal;
  if (goal.kind === "edit") return step.hint;
  if (goal.kind === "observe" && goal.command === "pwd")
    return "Type pwd by itself to print the name of this folder.";
  if (cmd.startsWith("$"))
    return "The $ marks where you type. Leave it out of your command.";
  if (error.includes("quote"))
    return "Close the quotation marks around your message.";
  if (
    goal.kind === "observe" &&
    (goal.command === "ls" || goal.command === "cat")
  ) {
    if (goal.command === "ls")
      return "Type ls by itself. The first letter is a lowercase L. You don’t need git for this command.";
    return (
      "Type cat, then a space, then " +
      goal.file +
      ". Use the full name, including .txt."
    );
  }
  if (
    error.includes("invalid reference") &&
    (goal.kind === "switch" || goal.kind === "startBranch")
  ) {
    return goal.kind === "startBranch"
      ? "Check that you’ve created " + goal.name + " before switching to it."
      : "Check the branch name. You’re looking for " + goal.name + ".";
  }
  if (error.includes("nothing to commit"))
    return "No changes are selected. Use git add with the name of the file you want to save.";
  if (error.includes("pathspec") || error.includes("No such file"))
    return goal.kind === "stage"
      ? "Check the file name. Type " +
          goal.file +
          " exactly, including the ending."
      : "Check the file name, including its ending and capital letters.";
  if (error.includes("git commit") || error.includes("empty commit"))
    return 'Write git commit, then -m and a short message in quotes. For example, git commit -m "Save changes".';
  if (error.includes("not a git repository"))
    return "This folder has no history yet. Set one up first.";
  if (error.includes("already exists"))
    return "That branch exists already. Switch to it using its name.";
  if (!cmd.startsWith("git "))
    return "Check the spelling and spaces. Git commands start with git followed by a space.";
  return "Check the command and spaces. Open a hint for a smaller step.";
}
export function attempt(session: Session, step: Step, input: string) {
  const goal = step.goal;
  const fail = (feedback: string, output: string[] = []) => ({
    ok: false,
    session,
    feedback,
    output,
  });
  const pass = (next = session, output: string[] = []) => ({
    ok: true,
    session: next,
    feedback: step.takeaway,
    output,
  });
  const line = input.trim();
  const result = execute(session, line, () =>
    Date.UTC(2026, 0, 1, 11, session.repo?.commits.length ?? 0),
  );
  if (!result.success)
    return fail(explain(result.stderr[0], line, step), result.stderr);
  const next = result.session,
    r = next.repo;
  const { args } = parse(line);
  const [program, cmd, option] = args;
  const git = program === "git";
  let ok = false;
  switch (goal.kind) {
    case "edit": {
      const path = "/project/" + goal.file;
      if (
        program === "echo" &&
        next.files[path] === goal.text + "\n" &&
        result.events.some((e) => e.type === "FILE_CHANGED" && e.path === path)
      )
        return pass(next);
      return fail(
        "Write “" +
          goal.text +
          "” to " +
          goal.file +
          " using echo and >. Your file is unchanged.",
      );
    }
    case "observe":
      switch (goal.command) {
        case "pwd":
          ok = program === "pwd";
          break;
        case "ls":
          ok =
            program === "ls" &&
            (args.length === 1 || resolve(session.cwd, cmd) === session.cwd);
          break;
        case "cat":
          ok =
            program === "cat" &&
            args.length === 2 &&
            resolve(session.cwd, cmd) === "/project/" + goal.file;
          break;
        case "status":
          ok = git && cmd === "status";
          break;
        case "log":
          ok = git && cmd === "log";
          break;
        case "branches":
          ok = git && cmd === "branch" && args.length === 2;
          break;
        case "diff":
          ok = git && cmd === "diff" && !option;
          break;
        case "stagedDiff":
          ok =
            git && cmd === "diff" && ["--cached", "--staged"].includes(option);
          break;
      }
      break;
    case "init":
      ok = !!r && !session.repo;
      break;
    case "stage": {
      const path = "/project/" + goal.file;
      if (r && git && cmd === "add") {
        const pending = changes(snapshot(r), r.index);
        if (pending.some((p) => p !== path))
          return fail(
            pending.includes(path)
              ? "That selects other files too, including " +
                  pending
                    .filter((p) => p !== path)
                    .map((p) => p.slice(session.cwd.length + 1))
                    .join(", ") +
                  ". I left your selection unchanged. Name only " +
                  goal.file +
                  "."
              : "You selected " +
                  pending[0].slice(session.cwd.length + 1) +
                  ". Leave it out and select " +
                  goal.file +
                  " instead. I kept your original selection.",
          );
        ok = pending.includes(path) && r.index[path] === session.files[path];
      }
      break;
    }
    case "commit": {
      const path = "/project/" + goal.file;
      ok =
        !!r &&
        result.events.some((e) => e.type === "COMMIT_CREATED") &&
        snapshot(r)[path] === session.repo?.index[path];
      break;
    }
    case "branch":
    case "switch":
    case "startBranch": {
      if (!r || !session.repo) break;
      const exists = r.branches.some(
        (b) => b.name === goal.name && b.id === tip(session.repo!),
      );
      const active = r.head.type === "branch" && r.head.name === goal.name;
      if (goal.kind === "branch") {
        if (exists && active)
          return fail(
            "That would also switch branches. Try creating just the label first.",
          );
        ok = exists && !active;
      } else if (goal.kind === "startBranch") {
        if (
          exists &&
          !active &&
          git &&
          cmd === "branch" &&
          option === goal.name
        )
          return {
            ok: false,
            session: next,
            feedback: "The branch exists. Now switch to " + goal.name + ".",
            output: result.stdout,
          };
        ok = exists && active;
      } else
        ok = active && session.repo.branches.some((b) => b.name === goal.name);
      break;
    }
  }
  if (ok) return pass(next, result.stdout);
  if (goal.kind === "observe" && git && cmd === "diff") {
    if (goal.command === "stagedDiff")
      return fail(
        "This compares the working file. To check what the next commit will save, compare the selected changes with the last commit.",
        result.stdout,
      );
    if (goal.command === "diff")
      return fail(
        "To see the price you just typed, compare the working file with the staged copy. Use git diff by itself.",
        result.stdout,
      );
  }
  if (goal.kind === "commit" && git && cmd === "add")
    return fail(
      "The file is already staged. I kept that selection so you can save it with git commit.",
    );
  if (goal.kind === "init" && program === "ls")
    return fail(
      "You found the file. Now set up Git in this folder.",
      result.stdout,
    );

  const changed = JSON.stringify(session) !== JSON.stringify(next);
  return changed
    ? fail(
        "That would change something else. I kept your work as it was. " +
          step.hint,
      )
    : fail("That works, but there’s another step. " + step.hint, result.stdout);
}
