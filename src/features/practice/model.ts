import { seedSession } from "@/engine/git/scenario";
import { deserialize, execute, serialize, type Session } from "@/engine/git";
import { festival } from "@/content/festival";
export type Entry = {
  line: string;
  output: string[];
  error: boolean;
  action?: boolean;
};
type Frame = { session: Session; label: string };
export type Timeline = {
  past: Frame[];
  session: Session;
  future: Frame[];
  entries: Entry[];
  history: string[];
};
export function load(session = seedSession(festival.commands)): Timeline {
  return { session, past: [], future: [], entries: [], history: [] };
}
const key = "gitquest:playground:v1:festival";
export function restore() {
  try {
    const raw = sessionStorage.getItem(key);
    if (raw) return load(deserialize(JSON.parse(raw).data));
  } catch {
    /* Start a fresh exercise if the saved data is unreadable. */
  }
  return load();
}
export function save({ session }: Timeline) {
  try {
    sessionStorage.setItem(
      key,
      JSON.stringify({ scenario: "festival", data: serialize(session) }),
    );
    return true;
  } catch {
    return false;
  }
}
export function record(
  t: Timeline,
  line: string,
  result = execute(t.session, line),
  action = false,
): Timeline {
  const changed =
    result.success && serialize(t.session) !== serialize(result.session);
  const entry = {
    line,
    output: [...result.stdout, ...result.stderr],
    error: !result.success,
    action,
  };
  return {
    ...t,
    session: changed ? result.session : t.session,
    past: changed
      ? [...t.past, { session: t.session, label: line }].slice(-60)
      : t.past,
    future: changed ? [] : t.future,
    entries: result.events.some((e) => e.type === "CLEAR")
      ? []
      : [...t.entries, entry].slice(-180),
    history: action ? t.history : [...t.history, line].slice(-100),
  };
}
export function move(t: Timeline, undo: boolean): Timeline {
  const from = undo ? "past" : "future",
    to = undo ? "future" : "past";
  const next = t[from].at(-1);
  if (!next) return t;
  return {
    ...t,
    session: next.session,
    [from]: t[from].slice(0, -1),
    [to]: [...t[to], { session: t.session, label: next.label }],
    entries: [
      ...t.entries,
      {
        line: (undo ? "Undo · " : "Redo · ") + next.label,
        output: [],
        action: true,
        error: false,
      },
    ].slice(-180),
  };
}
export function quote(word: string) {
  return /^[\w./-]+$/.test(word) ? word : JSON.stringify(word);
}
export function suggestions(session: Session, input: string) {
  const base = [
    "git init",
    "git status",
    "git add",
    "git commit -m",
    "git log",
    "git diff",
    "git branch",
    "git switch",
    "git checkout",
    "pwd",
    "cd",
    "mkdir",
    "ls",
    "echo",
    "cat",
    "touch",
    "rm",
    "clear",
  ];
  const files = [
    ...new Set([
      ...Object.keys(session.files),
      ...Object.keys(session.repo?.index ?? {}),
    ]),
  ];
  const choices = [
    ...base,
    "git diff --staged",
    "git log --oneline",
    "git add .",
    "git switch -c",
    "git checkout -b",
  ];
  for (const b of session.repo?.branches ?? [])
    choices.push(
      "git switch " + quote(b.name),
      "git checkout " + quote(b.name),
    );
  for (const dir of session.directories) choices.push("cd " + quote(dir));
  for (const path of files) {
    const name = path.startsWith(session.cwd + "/")
      ? path.slice(session.cwd.length + 1)
      : path;
    for (const cmd of ["cat", "rm", "git add"])
      choices.push(cmd + " " + quote(name));
  }
  return choices.filter((x) => x.startsWith(input) && x !== input);
}
