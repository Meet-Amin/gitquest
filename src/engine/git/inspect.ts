import {
  changes,
  inside,
  snapshot,
  tip,
  type Repository,
  type Tree,
} from "./state";
import { usage } from "./shell";
export function relative(r: Repository, p: string) {
  return p.slice(r.root === "/" ? 1 : r.root.length + 1);
}
export function status(r: Repository, files: Tree, short: boolean) {
  const base = snapshot(r);
  const staged = changes(base, r.index);
  const working = changes(r.index, files).filter((p) => p in r.index);
  const untracked = Object.keys(files)
    .filter((p) => inside(p, r.root) && !(p in r.index))
    .sort();
  const kind = (p: string) =>
    !(p in base) ? "A" : !(p in r.index) ? "D" : "M";
  const work = (p: string) => (!(p in files) ? "D" : "M");
  if (short)
    return [
      ...[...new Set([...staged, ...working])]
        .sort()
        .map(
          (p) =>
            (staged.includes(p) ? kind(p) : " ") +
            (working.includes(p) ? work(p) : " ") +
            " " +
            relative(r, p),
        ),
      ...untracked.map((p) => "?? " + relative(r, p)),
    ];
  const output = [
    r.head.type === "branch"
      ? "On branch " + r.head.name
      : "HEAD detached at " + r.head.id,
  ];
  if (!tip(r)) output.push("", "No commits yet");
  const label = { A: "new file", M: "modified", D: "deleted" };
  if (staged.length)
    output.push(
      "",
      "Changes to be committed:",
      ...staged.map((p) => "  " + label[kind(p)] + ": " + relative(r, p)),
    );
  if (working.length)
    output.push(
      "",
      "Changes not staged for commit:",
      ...working.map((p) => "  " + label[work(p)] + ": " + relative(r, p)),
    );
  if (untracked.length)
    output.push(
      "",
      "Untracked files:",
      ...untracked.map((p) => "  " + relative(r, p)),
    );
  if (!staged.length)
    output.push(
      "",
      working.length
        ? "no changes added to commit"
        : untracked.length
          ? "nothing added to commit but untracked files present"
          : tip(r)
            ? "nothing to commit, working tree clean"
            : 'nothing to commit (create/copy files and use "git add" to track)',
    );
  return output;
}
export function diff(r: Repository, files: Tree, mode?: string) {
  const cached = mode === "--staged" || mode === "--cached";
  const before = mode ? snapshot(r) : r.index;
  const after = cached
    ? r.index
    : Object.fromEntries(
        Object.entries(files).filter(([path]) => path in r.index),
      );
  const output: string[] = [];
  const lines = (text: string) =>
    text ? text.replace(/\n$/, "").split("\n") : [];
  for (const p of changes(before, after)) {
    const name = relative(r, p);
    output.push("diff --git a/" + name + " b/" + name);
    if (!(p in before)) output.push("new file mode 100644");
    if (!(p in after)) output.push("deleted file mode 100644");
    const a = lines(before[p]),
      b = lines(after[p]);
    if (!a.length && !b.length) continue;
    output.push(
      "--- " + (p in before ? "a/" + name : "/dev/null"),
      "+++ " + (p in after ? "b/" + name : "/dev/null"),
    );
    // One full-file hunk with shared leading and trailing lines as context.
    let left = 0,
      right = 0;
    while (left < Math.min(a.length, b.length) && a[left] === b[left]) left++;
    while (
      right < Math.min(a.length, b.length) - left &&
      a[a.length - 1 - right] === b[b.length - 1 - right]
    )
      right++;
    output.push(
      "@@ -" +
        (a.length ? 1 : 0) +
        "," +
        a.length +
        " +" +
        (b.length ? 1 : 0) +
        "," +
        b.length +
        " @@",
      ...a.slice(0, left).map((l) => " " + l),
      ...a.slice(left, a.length - right).map((l) => "-" + l),
      ...b.slice(left, b.length - right).map((l) => "+" + l),
      ...a.slice(a.length - right).map((l) => " " + l),
    );
  }
  return output;
}
export function log(r: Repository, args: string[]) {
  usage(
    args.every((a) => ["--oneline", "--all"].includes(a)),
    "git log [--oneline] [--all]",
  );
  const reachable = new Set(
    args.includes("--all") ? r.branches.map((b) => b.id) : [],
  );
  reachable.add(tip(r));
  const output: string[] = [];
  for (const c of [...r.commits].reverse()) {
    if (!reachable.has(c.id)) continue;
    c.parentIds.forEach((id) => reachable.add(id));
    if (args.includes("--oneline"))
      output.push(c.id + " " + c.message.split("\n")[0]);
    else
      output.push(
        "commit " + c.id,
        "Author: " + c.author,
        "Date: " + new Date(c.timestamp).toISOString(),
        "",
        "    " + c.message,
        "",
      );
  }
  if (!output.length)
    throw new Error("fatal: your current branch does not have any commits yet");
  return output;
}
