import { type Session, type Tree, tip } from "@/engine/git";
import { changes, snapshot } from "@/engine/git/state";
export function Copies({ session }: { session: Session }) {
  const r = session.repo;
  const saved = r ? snapshot(r) : {};
  const staged: Tree = {};
  if (r)
    for (const p of changes(saved, r.index))
      staged[p] = r.index[p] ?? "(delete)";
  const views: [string, Tree, string][] = [
    ["Working files", session.files, "No files"],
    ["Selected changes", staged, "Nothing staged"],
    ["Last commit", saved, "Nothing saved"],
  ];
  return (
    <section className="mt-7 border-t pt-5">
      <h2 className="text-xl font-bold mb-3">Your folder</h2>
      <div className="grid sm:grid-cols-3 gap-4">
        {views.slice(0, r ? views.length : 1).map(([name, files, empty], i) => (
          <div key={name} className="border-l-2 pl-3">
            <h3 className="text-sm font-bold">
              {i > 0 ? "→ " : ""}
              {name}
            </h3>
            {Object.keys(files).length === 0 && (
              <p className="text-sm text-muted-foreground">{empty}</p>
            )}
            {Object.entries(files).map(([path, text]) => (
              <div key={path} className="mt-2">
                <code className="text-xs text-accent">
                  {path.replace(/^\/project\//, "")}
                </code>
                <p className="break-words">{text}</p>
              </div>
            ))}
          </div>
        ))}
      </div>
      {r && r.commits.length > 0 && (
        <div className="mt-6">
          <p className="text-sm text-muted-foreground">
            History · newest first · {r.commits.length} saved ·{" "}
            {r.head.type === "branch" && "On " + r.head.name}
          </p>
          <ol>
            {[...r.commits].reverse().map((c) => (
              <li
                key={c.id}
                className="flex flex-wrap gap-x-3 items-center text-sm mt-2"
              >
                <code className="text-primary">● {c.id}</code>
                <span className="break-all">{c.message}</span>
                <span className="text-accent">
                  {r.branches
                    .filter((b) => b.id === c.id)
                    .map((b) => b.name)
                    .join(", ")}{" "}
                  {tip(r) === c.id && "← HEAD"}
                </span>
              </li>
            ))}
          </ol>
        </div>
      )}
    </section>
  );
}
