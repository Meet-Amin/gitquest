import { parse, shell, usage } from "./shell";
import {
  changes,
  inside,
  resolve,
  snapshot,
  tip,
  type Session,
  type SimulationEvent,
  type Repository,
} from "./state";
import { diff, log, relative, status } from "./inspect";
import { branches } from "./branches";
export { createSession, serialize, deserialize, tip } from "./state";
export type {
  Session,
  Repository,
  Head,
  Commit,
  SimulationEvent,
  Tree,
} from "./state";
export interface Result {
  session: Session;
  success: boolean;
  stdout: string[];
  stderr: string[];
  exitCode: number;
  events: SimulationEvent[];
}
function stage(
  s: Session,
  r: Repository,
  args: string[],
  events: SimulationEvent[],
) {
  const all = args[0] === "-A" || args[0] === "--all";
  if (all || args[0] === "--") args.shift();
  usage(
    (all || args.length) && args.every((a) => !a.startsWith("-")),
    "git add <path>... | -A",
  );
  const targets = args.length ? args.map((a) => resolve(s.cwd, a)) : [r.root];
  const pool = new Set([...Object.keys(r.index), ...Object.keys(s.files)]);
  const paths = new Set<string>();
  for (const target of targets) {
    if (!inside(target, r.root))
      throw new Error("fatal: path outside repository: " + target);
    const matches = [...pool].filter((p) => inside(p, target));
    if (!matches.length && !s.directories.includes(target))
      throw new Error(
        "fatal: pathspec '" + relative(r, target) + "' did not match any files",
      );
    for (const p of matches) {
      if (p in s.files) {
        for (const indexed of Object.keys(r.index)) {
          if (indexed !== p && (inside(p, indexed) || inside(indexed, p))) {
            delete r.index[indexed];
            paths.add(indexed);
          }
        }
        r.index[p] = s.files[p];
      } else delete r.index[p];
      paths.add(p);
    }
  }
  events.push({ type: "INDEX_CHANGED", paths: [...paths] });
  return [];
}
function commit(
  r: Repository,
  args: string[],
  events: SimulationEvent[],
  clock: () => number,
) {
  usage(args.length === 2 && args[0] === "-m", 'git commit -m "message"');
  const message = args[1].trim();
  if (!message) throw new Error("Aborting commit due to empty commit message.");
  const changed = changes(snapshot(r), r.index);
  if (!changed.length) throw new Error("nothing to commit (no staged changes)");
  const previous = tip(r);
  // Synthetic identifiers deliberately do not depend on real Git objects.
  let sequence = 0xa00000 + r.commits.length;
  let id: string;
  do {
    id = (++sequence).toString(16).padStart(7, "0");
  } while (r.commits.some((c) => c.id === id));
  const timestamp = clock();
  r.commits.push({
    id,
    message,
    parentIds: previous ? [previous] : [],
    author: "Explorer <explorer@gitquest.local>",
    timestamp,
    snapshot: { ...r.index },
  });
  const head = r.head;
  if (head.type === "branch")
    r.branches.find((b) => b.name === head.name)!.id = id;
  else head.id = id;
  events.push({ type: "COMMIT_CREATED", id }, { type: "HEAD_MOVED", head });
  const label = head.type === "branch" ? head.name : "detached HEAD";
  return [
    "[" +
      label +
      (previous ? "" : " (root-commit)") +
      " " +
      id +
      "] " +
      message,
    changed.length + " file" + (changed.length === 1 ? "" : "s") + " changed",
  ];
}
function git(
  s: Session,
  [cmd, ...args]: string[],
  events: SimulationEvent[],
  clock: () => number,
) {
  const r = s.repo;
  if (cmd === "init") {
    usage(!args.length, "git init");
    if (r && s.cwd !== r.root)
      throw new Error("Simulator: one repository per session");
    if (!r) {
      s.repo = {
        root: s.cwd,
        head: { type: "branch", name: "main" },
        branches: [{ name: "main", id: null }],
        index: {},
        commits: [],
      };
      events.push({ type: "INITIALIZED", root: s.cwd });
    }
    return [
      (r ? "Reinitialized existing" : "Initialized empty") +
        " Git repository in " +
        s.cwd.replace(/\/$/, "") +
        "/.git/",
    ];
  }
  if (!r || !inside(s.cwd, r.root))
    throw new Error(
      "fatal: not a git repository (or any of the parent directories): .git",
    );
  switch (cmd) {
    case "status":
      usage(
        !args.length ||
          (args.length === 1 && ["-s", "--short"].includes(args[0])),
        "git status [--short]",
      );
      return status(r, s.files, !!args.length);
    case "add":
      return stage(s, r, args, events);
    case "commit":
      return commit(r, args, events, clock);
    case "log":
      return log(r, args);
    case "diff":
      usage(
        !args.length ||
          (args.length === 1 &&
            ["--staged", "--cached", "HEAD"].includes(args[0])),
        "git diff [--staged | HEAD]",
      );
      if (args[0] === "HEAD" && !tip(r))
        throw new Error("fatal: unknown revision HEAD");
      return diff(r, s.files, args[0]);
    case "branch":
    case "checkout":
    case "switch":
      return branches(s, r, cmd, args, events);
    default:
      throw new Error(
        "Simulator: unsupported Git command: " + (cmd ?? "(none)"),
      );
  }
}
// A command acts on a private draft. Only publish it and its events on success.
export function execute(
  session: Session,
  line: string,
  clock: () => number = Date.now,
): Result {
  try {
    const draft = structuredClone(session);
    const parsed = parse(line);
    const events: SimulationEvent[] = [];
    const stdout =
      parsed.args[0] === "git"
        ? git(draft, parsed.args.slice(1), events, clock)
        : shell(draft, parsed, events);
    return {
      session: draft,
      events: structuredClone(events),
      stdout,
      stderr: [],
      success: true,
      exitCode: 0,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return {
      session,
      events: [],
      stdout: [],
      stderr: [message],
      success: false,
      exitCode: message.startsWith("fatal:") ? 128 : 1,
    };
  }
}
