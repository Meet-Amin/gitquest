import {
  changes,
  ensureDir,
  inside,
  parent,
  snapshot,
  tip,
  validName,
  type Head,
  type Repository,
  type Session,
  type SimulationEvent,
} from "./state";
import { usage } from "./shell";
export function branches(
  s: Session,
  r: Repository,
  cmd: string,
  args: string[],
  events: SimulationEvent[],
) {
  const current = r.head.type === "branch" ? r.head.name : null;
  if (cmd === "branch" && !args.length) {
    const names = r.branches
      .filter((b) => b.id)
      .map((b) => b.name)
      .sort()
      .map((n) => (n === current ? "* " : "  ") + n);
    if (r.head.type === "detached")
      names.unshift("* (HEAD detached at " + r.head.id + ")");
    return names;
  }
  const flag = cmd === "checkout" ? "-b" : "-c";
  const create = cmd === "branch" || args[0] === flag;
  const detach = args[0] === "--detach";
  if (cmd !== "branch" && (create || detach)) args.shift();
  usage(
    args.length === 1 && !args[0].startsWith("-"),
    "git " +
      cmd +
      (cmd === "branch" ? " [name]" : " [" + flag + " | --detach] name"),
  );
  const name = args[0];
  const branch = r.branches.find((b) => b.name === name);
  const id = tip(r);
  if (create) {
    if (!validName(name))
      throw new Error("fatal: '" + name + "' is not a valid branch name");
    if (branch)
      throw new Error("fatal: a branch named '" + name + "' already exists");
    if (
      r.branches.some(
        (b) => name.startsWith(b.name + "/") || b.name.startsWith(name + "/"),
      )
    )
      throw new Error("fatal: conflicting branch name");
    if (!id) {
      if (cmd === "branch")
        throw new Error("fatal: not a valid object name: HEAD");
      r.branches = [];
    }
    r.branches.push({ name, id });
    events.push({ type: "BRANCH_CREATED", name });
    if (cmd === "branch") return [];
    r.head = { type: "branch", name };
    events.push({ type: "HEAD_MOVED", head: r.head });
    return ["Switched to a new branch '" + name + "'"];
  }
  if (cmd === "checkout" && name === "HEAD" && !detach && id) return [];
  let head: Head;
  if (branch && !detach) {
    if (current === name) return ["Already on '" + name + "'"];
    head = { type: "branch", name };
  } else {
    const target =
      name === "HEAD"
        ? id
        : (branch?.id ?? r.commits.find((c) => c.id === name)?.id);
    if (!target) throw new Error("fatal: invalid reference: " + name);
    if (!detach && cmd === "switch")
      throw new Error(
        "fatal: a branch is expected; use git switch --detach " + name,
      );
    head = { type: "detached", id: target };
  }
  const before = snapshot(r),
    after = snapshot({ ...r, head });
  // Carry local edits only where switching cannot discard them.
  const paths = changes(before, after);
  // Remove old files first so a path can switch between a file and a directory.
  paths.sort((a, b) => Number(a in after) - Number(b in after));
  for (const p of paths) {
    if (r.index[p] === after[p]) continue;
    if (r.index[p] !== before[p] || s.files[p] !== before[p])
      throw new Error(
        "error: local changes would be overwritten by checkout: " + p,
      );
    if (p in after) {
      if (
        Object.keys(r.index).some(
          (key) => key !== p && (inside(p, key) || inside(key, p)),
        )
      )
        throw new Error("error: staged file would be overwritten: " + p);
      if (s.directories.includes(p))
        throw new Error("error: directory would be overwritten: " + p);
      ensureDir(s, parent(p));
      s.files[p] = r.index[p] = after[p];
    } else {
      delete s.files[p];
      delete r.index[p];
      for (let d = parent(p); d !== r.root; d = parent(d)) {
        if (
          inside(s.cwd, d) ||
          Object.keys(s.files).some((f) => parent(f) === d) ||
          s.directories.some((dir) => parent(dir) === d)
        )
          break;
        s.directories = s.directories.filter((dir) => dir !== d);
      }
    }
  }
  r.head = head;
  events.push({ type: "HEAD_MOVED", head });
  return [
    head.type === "branch"
      ? "Switched to branch '" + name + "'"
      : "HEAD is now at " + head.id,
  ];
}
