import { type Session, inside, snapshot, changes } from "./state";
import type { Result } from "./index";
// Editor actions accept literal file contents without interpreting shell syntax.
export function edit(session: Session, path: string, content: string): Result {
  if (!(path in session.files) || !path.startsWith("/"))
    throw new Error("Select an existing virtual file");
  return {
    session: { ...session, files: { ...session.files, [path]: content } },
    events: [{ type: "FILE_CHANGED", path }],
    success: true,
    exitCode: 0,
    stdout: [],
    stderr: [],
  };
}
export function unstage(session: Session, path: string): Result {
  const r = session.repo;
  if (!r || !inside(path, r.root)) throw new Error("Select a repository file");
  const base = snapshot(r);
  const index = { ...r.index };
  // Restore related paths together for file-to-directory replacements.
  const paths = changes(base, index).filter(
    (p) => inside(p, path) || inside(path, p),
  );
  for (const p of paths) {
    if (p in base) index[p] = base[p];
    else delete index[p];
  }
  return {
    session: { ...session, repo: { ...r, index } },
    events: [{ type: "INDEX_CHANGED", paths }],
    success: true,
    exitCode: 0,
    stdout: [],
    stderr: [],
  };
}
