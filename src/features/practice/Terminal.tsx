import { useLocation } from "react-router-dom";
import { useRef, useState, useLayoutEffect } from "react";

import { Terminal as Prompt, CornerDownLeft, Eraser } from "lucide-react";
import { suggestions, type Timeline } from "./model";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/dialog";
export function Terminal({
  timeline: t,
  run,
}: {
  timeline: Timeline;
  run: (line: string) => void;
}) {
  const location = useLocation();
  const [input, setInput] = useState("");
  const [index, setIndex] = useState(0);
  const [options, setOptions] = useState<string[]>([]);
  const draft = useRef("");
  const log = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLInputElement>(null);
  useLayoutEffect(() => {
    if (log.current) log.current.scrollTop = log.current.scrollHeight;
  }, [t.entries]);
  function update(value: string) {
    setInput(value);
    setOptions([]);
    setIndex(0);
  }
  const { cwd, repo } = t.session;
  const branch = repo?.head.type === "branch" ? repo.head.name : repo?.head.id;
  return (
    <section className="console" aria-label="Simulated terminal">
      <div className="bar">
        <h2>
          <Prompt /> Terminal
        </h2>
        <span className="sim-label">SIMULATED</span>
        <div className="ml-auto flex items-center">
          <Modal
            title="Terminal guide"
            description="Commands affect virtual files in this tab only. Use ↑ and ↓ for history and Tab for suggestions."
            trigger={
              <Button variant="ghost" size="sm">
                Help
              </Button>
            }
          >
            <div className="grid gap-3 text-sm">
              <p>
                The event folder already has a saved version. Run git status to
                see the files, git branch to see where you are, or git log
                --oneline to read the history. Use Undo to reverse the last
                change.
              </p>
              <p>Choose Hint if you need help deciding what to do next.</p>
            </div>
          </Modal>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Clear terminal"
            onClick={() => run("clear")}
          >
            <Eraser />
          </Button>
        </div>
      </div>
      <div className="output" role="log" ref={log}>
        {!t.entries.length && (
          <div className="text-muted-foreground">
            <p>
              Start with <b>git status</b> to see your files. Type <b>hint</b>{" "}
              for a clue, <b>help</b> for controls or <b>check</b> to check your
              work.
            </p>
          </div>
        )}
        {t.entries.map((e, i) => (
          <div key={i}>
            <span className={e.action ? "text-accent" : "text-primary"}>
              {e.action ? "↳ " : "$ "}
            </span>
            {e.line}
            {e.output.length > 0 && (
              <pre
                className={
                  e.error ? "text-destructive" : "text-muted-foreground"
                }
              >
                {e.output.join("\n")}
              </pre>
            )}
          </div>
        ))}
      </div>
      {options.length > 0 && (
        <div className="px-4 flex flex-wrap gap-3 max-h-24 overflow-auto text-xs font-mono">
          {options.slice(0, 12).map((v) => (
            <button
              className="text-accent py-2"
              key={v}
              onClick={() => {
                update(v);
                field.current?.focus();
              }}
            >
              {v}
            </button>
          ))}
        </div>
      )}
      <form
        className="prompt"
        onSubmit={(e) => {
          e.preventDefault();
          if (input.trim()) run(input.trim());
          update("");
          field.current?.focus();
        }}
      >
        <span className="prompt-path text-accent" title={cwd}>
          {cwd}
          {branch && " (" + branch + ")"}
        </span>
        <span className="text-primary">$</span>
        <input
          ref={field}
          autoFocus={location.state?.focusCommand}
          aria-label="Command"
          value={input}
          placeholder="Type a command…"
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          onChange={(e) => update(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Escape") setOptions([]);
            if (options.length && e.key === "ArrowDown") {
              e.preventDefault();
              update(options[0]);
              return;
            }
            if (e.key === "Tab" && !e.shiftKey && input && !options.length) {
              const matches = suggestions(t.session, input);
              if (matches.length) {
                e.preventDefault();
                if (matches.length === 1) update(matches[0]);
                else setOptions(matches);
              }
            }
            if (["ArrowUp", "ArrowDown"].includes(e.key)) {
              e.preventDefault();
              if (!index) draft.current = input;
              const n = Math.max(
                0,
                Math.min(
                  t.history.length,
                  index + (e.key === "ArrowUp" ? 1 : -1),
                ),
              );
              setIndex(n);
              setOptions([]);
              setInput(n ? t.history.at(-n)! : draft.current);
            }
          }}
        />
        <Button size="icon" variant="ghost" aria-label="Run command">
          <CornerDownLeft />
        </Button>
      </form>
    </section>
  );
}
