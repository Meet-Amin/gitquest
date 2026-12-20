// All file keys are absolute virtual paths. Branch names are never object keys.
export type Tree = Record<string, string>;
export type Head =
  { type: "branch"; name: string } | { type: "detached"; id: string };
export interface Commit {
  id: string;
  parentIds: string[];
  message: string;
  author: string;
  timestamp: number;
  snapshot: Tree;
}
export interface Repository {
  root: string;
  head: Head;
  branches: { name: string; id: string | null }[];
  index: Tree;
  commits: Commit[];
}
export interface Session {
  version: 1;
  cwd: string;
  directories: string[];
  files: Tree;
  repo: Repository | null;
}
export type SimulationEvent =
  | { type: "INITIALIZED"; root: string }
  | { type: "FILE_CHANGED"; path: string }
  | { type: "INDEX_CHANGED"; paths: string[] }
  | { type: "COMMIT_CREATED"; id: string }
  | { type: "BRANCH_CREATED"; name: string }
  | { type: "HEAD_MOVED"; head: Head }
  | { type: "CLEAR" };
export function createSession(): Session {
  return {
    version: 1,
    cwd: "/project",
    directories: ["/", "/project"],
    files: {},
    repo: null,
  };
}
export function inside(path: string, dir: string) {
  return path === dir || path.startsWith(dir === "/" ? "/" : dir + "/");
}
export function parent(path: string) {
  return path.slice(0, path.lastIndexOf("/")) || "/";
}
export function resolve(cwd: string, input: string) {
  if (!input || input.includes("\0")) throw new Error("Invalid file name");
  const parts = input.startsWith("/") ? [] : cwd.split("/").filter(Boolean);
  for (const part of input.split("/")) {
    if (!part || part === ".") continue;
    if (part === "..") parts.pop();
    else if (part === ".git")
      throw new Error("Simulator: .git metadata is managed internally");
    else parts.push(part);
  }
  return "/" + parts.join("/");
}
export function ensureDir(s: Session, dir: string) {
  const missing: string[] = [];
  while (!s.directories.includes(dir)) {
    if (dir in s.files) throw new Error(dir + ": Not a directory");
    missing.push(dir);
    dir = parent(dir);
  }
  s.directories.push(...missing.reverse());
}
export function tip(r: Repository) {
  const h = r.head;
  return h.type === "branch"
    ? r.branches.find((b) => b.name === h.name)!.id
    : h.id;
}
export function snapshot(r: Repository): Tree {
  const id = tip(r);
  return r.commits.find((c) => c.id === id)?.snapshot ?? {};
}
export function changes(a: Tree, b: Tree) {
  return [...new Set([...Object.keys(a), ...Object.keys(b)])]
    .filter((path) => a[path] !== b[path])
    .sort();
}
export function validName(name: string) {
  return (
    !!name &&
    name !== "HEAD" &&
    !/^[-/]|[/.]$|[\s~^:?*[\\\p{Cc}]|\.\.|@\{/u.test(name) &&
    name
      .split("/")
      .every((part) => part && !part.startsWith(".") && !part.endsWith(".lock"))
  );
}
export function serialize(s: Session) {
  return JSON.stringify(s);
}
export function deserialize(json: string): Session {
  const s: Session = JSON.parse(json);
  const check = (ok: unknown) => {
    if (!ok) throw new Error("Invalid or unsupported GitQuest session");
  };
  const canonical = (path: string) =>
    typeof path === "string" && resolve("/", path) === path;
  const tree = (t: Tree, root: string) => {
    check(t && typeof t === "object" && !Array.isArray(t));
    for (const [p, v] of Object.entries(t)) {
      check(
        canonical(p) && p !== root && inside(p, root) && typeof v === "string",
      );
      for (let d = parent(p); d !== "/"; d = parent(d)) check(!(d in t));
    }
  };
  check(
    s?.version === 1 &&
      Array.isArray(s.directories) &&
      s.directories.includes("/") &&
      s.directories.includes(s.cwd),
  );
  tree(s.files, "/");
  for (const d of s.directories)
    check(canonical(d) && s.directories.includes(parent(d)) && !(d in s.files));
  for (const p of Object.keys(s.files))
    check(s.directories.includes(parent(p)));
  const r = s.repo;
  if (r !== null) {
    check(
      r &&
        s.directories.includes(r.root) &&
        Array.isArray(r.commits) &&
        Array.isArray(r.branches),
    );
    tree(r.index, r.root);
    const ids = new Set<string>();
    for (const c of r.commits) {
      check(
        typeof c.id === "string" &&
          /^[a-f0-9]{7}$/.test(c.id) &&
          !ids.has(c.id) &&
          typeof c.message === "string" &&
          typeof c.author === "string" &&
          Number.isFinite(c.timestamp),
      );
      check(
        Array.isArray(c.parentIds) && c.parentIds.every((id) => ids.has(id)),
      );
      ids.add(c.id);
      tree(c.snapshot, r.root);
    }
    const names = new Set<string>();
    for (const b of r.branches) {
      check(
        typeof b.name === "string" &&
          validName(b.name) &&
          !names.has(b.name) &&
          (b.id === null ? ids.size === 0 : ids.has(b.id)),
      );
      names.add(b.name);
    }
    check(
      r.head?.type === "branch"
        ? names.has(r.head.name)
        : r.head?.type === "detached" && ids.has(r.head.id),
    );
  }
  return s;
}
