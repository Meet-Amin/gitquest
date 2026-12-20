import { useState, useRef, useLayoutEffect } from "react";
import {
  Navigate,
  useNavigate,
  useParams,
  useLocation,
  useOutletContext,
} from "react-router-dom";
import {
  ArrowRight,
  Lightbulb,
  CornerDownLeft,
  Terminal,
  RotateCcw,
  FolderOpen,
  Layers,
  GitCommitHorizontal,
  GitBranch,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useProgress, saveProgress } from "@/app/progress";
import { missions } from "@/content/course";
import { Byte } from "@/components/Byte";
import { Street } from "@/components/Street";
import { emptyRun, resume, submit, unlock } from "@/engine/learning/progress";
import { changes, snapshot } from "@/engine/git/state";
import { tip, type Session } from "@/engine/git";
import { playSuccess } from "@/app/sound";

function Visual({
  session,
  preview,
  discovery,
}: {
  session: Session;
  preview: boolean;
  discovery?: "pwd" | "ls" | "cat";
}) {
  const r = session.repo;
  const saved = r ? snapshot(r) : {};
  const pending = r ? changes(saved, r.index) : [];
  const columns = [
    {
      title: "Working files",
      Icon: FolderOpen,
      files:
        discovery === "pwd" || discovery === "ls"
          ? []
          : Object.keys(session.files),
      data: discovery === "cat" ? undefined : session.files,
    },
    { title: "Selected changes", Icon: Layers, files: pending, data: r?.index },
    {
      title: "Last commit",
      Icon: GitCommitHorizontal,
      files: Object.keys(saved),
      data: saved,
    },
  ];
  return (
    <section
      className="visual"
      id={preview ? "tour-visual" : undefined}
      aria-label="Git visualization"
    >
      <div className="lanes">
        {columns.map(({ title, Icon, files, data }, i) => (
          <div key={title}>
            <h3>
              <Icon size={16} />
              {title}
            </h3>
            {files.length ? (
              files.map((p) => (
                <div className="paper" key={p + data?.[p]}>
                  <code>{p.split("/").pop()}</code>
                  <div>{data?.[p]}</div>
                </div>
              ))
            ) : (
              <span className="empty">
                {i === 0
                  ? discovery === "pwd"
                    ? "Find your folder"
                    : "Run ls to explore"
                  : i === 1
                    ? "Nothing staged"
                    : "Nothing saved"}
              </span>
            )}
          </div>
        ))}
      </div>
      {r && (
        <div className="pathway">
          <GitBranch size={16} />
          {r.commits.length === 0
            ? "No commits yet"
            : r.commits.map((c) => (
                <span
                  key={c.id}
                  className={tip(r) === c.id ? "here" : ""}
                  title={c.id}
                >
                  <b>● {c.id}</b> {c.message}
                </span>
              ))}
          {r.branches.map((b) => (
            <code
              key={
                b.name +
                b.id +
                (r.head.type === "branch" && r.head.name === b.name)
              }
              className={
                r.head.type === "branch" && r.head.name === b.name ? "here" : ""
              }
            >
              {b.name} {b.id && "→ " + b.id}
              {r.head.type === "branch" && r.head.name === b.name && " (HEAD)"}
            </code>
          ))}
        </div>
      )}
    </section>
  );
}
type Entry = { line: string; output: string[]; ok: boolean };
export function Lesson({ preview = false }: { preview?: boolean }) {
  const { id } = useParams();
  const p = useProgress();
  const index = preview ? 0 : missions.findIndex((m) => m.id === id);
  if (!unlock(p, index)) return <Navigate to="/learn" replace />;
  return <Adventure index={index} preview={preview} />;
}
function Adventure({ index, preview }: { index: number; preview: boolean }) {
  const p = useProgress(),
    m = missions[index];
  const run = preview ? emptyRun : (p.runs[m.id] ?? emptyRun);
  const { step, session, last } = resume(index, run);
  const item = m.steps[step],
    end = step === m.steps.length - 1;
  const [input, setInput] = useState("");
  const [entries, setEntries] = useState<Entry[]>(() =>
    last ? [{ line: run.answers.at(-1)!, output: last.output, ok: true }] : [],
  );
  const [note, setNote] = useState("");
  const [wrong, setWrong] = useState(false);
  const field = useRef<HTMLInputElement>(null),
    output = useRef<HTMLDivElement>(null);
  const [pos, history] = useState(0);
  const nav = useNavigate();
  const location = useLocation();
  const name = useOutletContext<string>();
  const update = (patch: Partial<typeof run>) =>
    saveProgress({ ...p, runs: { ...p.runs, [m.id]: { ...run, ...patch } } });
  const example =
    last && !last.ok && item.goal.kind === "startBranch"
      ? "git switch " + item.goal.name
      : item.example;
  const prompt = run.ready
    ? item.takeaway
    : !last?.ok && last
      ? last.feedback
      : item.task;
  const message = note || prompt;
  function hint() {
    if (run.ready) {
      setNote("Type next to continue.");
      return;
    }
    setWrong(false);
    const level = Math.min(run.hints + 1, 2);
    update({ hints: level, assisted: true });
    setNote(
      level === 1 && (!last || last.ok)
        ? item.hint
        : "Type this command: " + example,
    );
    field.current?.focus();
  }
  function next() {
    if (!run.ready) {
      setNote("Finish this step first. Type hint if you need a clue.");
      return;
    }
    setNote("");
    setWrong(false);
    setInput("");
    history(0);
    if (end)
      nav("/learn/lessons/" + (missions[index + 1]?.id ?? "practice"), {
        state: { focusCommand: true },
      });
    else update({ ready: false, hints: 0 });
    field.current?.focus();
  }
  function send() {
    const line = input.trim();
    if (!line || preview) return;
    setInput("");
    history(0);
    setWrong(false);
    if (line === "next") return next();
    if (line === "hint") return hint();
    if (line === "mission") {
      setNote(prompt);
      return;
    }
    if (line === "help") {
      setNote(
        "Type hint for a clue, mission to repeat my instructions, clear to tidy the terminal, or next after completing a step.",
      );
      return;
    }
    if (line === "clear") {
      setEntries([]);
      setNote("");
      return;
    }
    if (run.ready) {
      setNote("Step complete! Type next to continue.");
      return;
    }
    const { progress, result } = submit(p, index, line);
    setEntries((old) =>
      [
        ...old,
        { line, output: result.output, ok: result.ok || p !== progress },
      ].slice(-60),
    );
    setWrong(progress === p);
    if (result.ok) playSuccess();
    setNote(result.feedback);
    if (progress !== p) saveProgress(progress);
  }
  useLayoutEffect(() => {
    if (output.current) output.current.scrollTop = output.current.scrollHeight;
  }, [entries]);
  const target = (name: string) => (preview ? "tour-" + name : undefined);
  return (
    <main className="adventure">
      <section
        className={
          "cafe-world " +
          (preview ? "sleeping" : "awake") +
          (m.world === 2 ? " rainy" : "")
        }
        id={target("world")}
      >
        <Street />
        <div className="story">
          <div className="meta">
            Chapter 0{m.world} · Lesson 0{index + 1}
          </div>
          <h1>{m.title}</h1>
          <p>{m.brief}</p>
        </div>
      </section>
      <div className="mission-wrap">
        <section className="mission-box" id={target("mission")}>
          {!preview && (
            <Byte mood={run.ready ? "happy" : wrong ? "thinking" : "idle"} />
          )}
          <div>
            <div className="meta">
              Byte{" "}
              <span>
                · Step {step + 1}/{m.steps.length}
              </span>
            </div>
            <h2>{item.title}</h2>
            <p
              aria-live="polite"
              key={message}
              className={wrong ? "text-warning" : ""}
            >
              {name && run.ready && end && message === item.takeaway && (
                <>
                  Nice work, <bdi>{name}</bdi>!{" "}
                </>
              )}
              {message}
            </p>
          </div>
        </section>
        <Button id={target("hint")} variant="outline" size="sm" onClick={hint}>
          <Lightbulb /> Hint
        </Button>
      </div>
      <Visual
        session={session}
        preview={preview}
        discovery={
          m.id === "meet-git"
            ? (["pwd", "ls", "cat"] as const)[run.answers.length]
            : undefined
        }
      />
      <section className="shell-box" id={target("terminal")}>
        <div className="shell-title">
          <Terminal size={17} />
          Terminal <span>Simulated</span>
          <small>/project</small>
        </div>
        <div className="shell-output" role="log" ref={output}>
          {!entries.length && (
            <span>
              {name && (
                <>
                  Hi, <bdi className="text-primary">{name}</bdi>!{" "}
                </>
              )}
              Type a command below. Use <b>hint</b> for a clue.
            </span>
          )}
          {entries.map((e, i) => (
            <div key={i}>
              <code>$ {e.line}</code>
              <pre className={e.ok ? "" : "text-warning"}>
                {e.output.map((row, n) => (
                  <span
                    key={n}
                    className={
                      row.startsWith("+")
                        ? "text-primary"
                        : row.startsWith("-")
                          ? "text-destructive"
                          : undefined
                    }
                  >
                    {n > 0 && "\n"}
                    {row}
                  </span>
                ))}
              </pre>
            </div>
          ))}
        </div>
        <form
          className="command-line"
          onSubmit={(e) => {
            e.preventDefault();
            send();
            field.current?.focus();
          }}
        >
          <span>$</span>
          <input
            ref={field}
            autoFocus={!preview && location.state?.focusCommand}
            aria-label="Command"
            placeholder={
              run.ready ? "Type next to continue" : "Type your command…"
            }
            spellCheck={false}
            autoCapitalize="off"
            autoComplete="off"
            value={input}
            onChange={(e) => {
              setInput(e.target.value);
              history(0);
            }}
            onKeyDown={(e) => {
              if (["ArrowUp", "ArrowDown"].includes(e.key)) {
                e.preventDefault();
                const n = Math.max(
                  0,
                  Math.min(
                    entries.length,
                    pos + (e.key === "ArrowUp" ? 1 : -1),
                  ),
                );
                history(n);
                setInput(n ? entries.at(-n)!.line : "");
              }
            }}
          />
          <button aria-label="Run command">
            <CornerDownLeft size={18} />
          </button>
        </form>
      </section>
      {run.ready && (
        <div className="flex gap-3 mt-4 items-center flex-wrap">
          <span className="text-primary mr-auto">
            {end ? "Lesson complete!" : "Step complete!"}
          </span>
          {end && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setNote("");
                setInput("");
                setEntries([]);
                history(0);
                update(emptyRun);
              }}
            >
              <RotateCcw /> Replay
            </Button>
          )}
          <Button size="sm" onClick={next}>
            {end
              ? missions[index + 1]
                ? "Next lesson"
                : "Final practice"
              : "Next step"}
            <ArrowRight />
          </Button>
        </div>
      )}
    </main>
  );
}
