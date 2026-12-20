import { useState } from "react";
import { useOutletContext } from "react-router-dom";
import { Dialog } from "radix-ui";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/dialog";
import { Byte } from "@/components/Byte";
import { Copies } from "@/components/Copies";
import { Terminal } from "@/features/practice/Terminal";
import {
  restore,
  load,
  save,
  record,
  move,
  type Timeline,
} from "@/features/practice/model";
import { festival } from "@/content/festival";
import { checkFestival } from "@/engine/learning/festival";
import "@/styles/practice.css";

export default function Practice() {
  const name = useOutletContext<string>();
  const [t, set] = useState(restore);
  const [hints, hint] = useState(0);
  const [note, setNote] = useState("");
  const [complete, setComplete] = useState(false);
  const [stored, store] = useState(true);
  const [version, reset] = useState(0);
  function update(next: Timeline) {
    if (t.session !== next.session) {
      setComplete(false);
      setNote("");
      store(save(next));
    }
    set(next);
  }
  function run(line: string) {
    switch (line) {
      case "mission":
        return setNote(festival.brief);
      case "help":
        return setNote(
          "Type mission to hear the task, hint for a clue, undo or redo to revisit changes, clear to tidy the terminal, or check to check your work.",
        );
      case "hint": {
        const level = Math.min(hints + 1, festival.hints.length);
        hint(level);
        return setNote(festival.hints[level - 1]);
      }
      case "check": {
        const problem = checkFestival(t.session);
        setComplete(!problem);
        return setNote(
          problem ??
            "Practice complete. The flyer is on festival, the guest list stayed private, and main is unchanged.",
        );
      }
      case "undo":
      case "redo": {
        const next = move(t, line === "undo");
        if (next === t) return setNote("There’s nothing to " + line + " yet.");
        return update(next);
      }
      default:
        return update(record(t, line));
    }
  }
  return (
    <main>
      <div className="meta">Final practice</div>
      <h1 className="text-4xl font-bold mt-3">{festival.name}</h1>
      <div className="mission-box my-5">
        <Byte mood={complete ? "happy" : note ? "thinking" : "idle"} />
        <p role="status">
          {name && !note && (
            <>
              One last mission, <bdi>{name}</bdi>!{" "}
            </>
          )}
          {note || festival.brief}
        </p>
      </div>
      <Terminal timeline={t} run={run} key={version} />
      <div className="flex items-center gap-1 flex-wrap mt-4">
        <Button size="sm" onClick={() => run("check")}>
          Check my work
        </Button>
        {hints < festival.hints.length && (
          <Button size="sm" variant="ghost" onClick={() => run("hint")}>
            {hints === 2 ? "Show solution" : "Hint"}
          </Button>
        )}
        <Button
          variant="ghost"
          size="sm"
          disabled={!t.past.length}
          onClick={() => run("undo")}
        >
          Undo
        </Button>
        <Button
          variant="ghost"
          size="sm"
          disabled={!t.future.length}
          onClick={() => run("redo")}
        >
          Redo
        </Button>
        <Modal
          title="Restart practice?"
          description="This replaces the virtual files in this exercise. Your lesson progress stays saved."
          trigger={
            <Button size="sm" variant="ghost">
              Restart
            </Button>
          }
        >
          <Dialog.Close asChild>
            <Button
              onClick={() => {
                update(load());
                hint(0);
                reset(version + 1);
              }}
            >
              Restart practice
            </Button>
          </Dialog.Close>
        </Modal>
      </div>
      {!stored && (
        <p role="alert">
          Keep this page open. Your practice folder could not be saved.
        </p>
      )}
      <Copies session={t.session} />
    </main>
  );
}
