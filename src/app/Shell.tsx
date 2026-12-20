import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { useLayoutEffect, useState } from "react";
import {
  RotateCcw,
  Check,
  List,
  LockKeyhole,
  Flag,
  ChevronDown,
  BookOpen,
} from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { Commands } from "@/components/Commands";
import { useProgress, storageWarning } from "./progress";
import { missions, chapters } from "@/content/course";
import { unlock } from "@/engine/learning/progress";

import { Intro, AudioToggle } from "@/components/Intro";
import { Tour } from "@/components/Tour";
import { sound } from "./sound";
import { Lesson } from "@/pages/Lesson";
const tourKey = "gitquest:byte:v1";
const nameKey = "gitquest:learner-name:v1";

function readName() {
  try {
    return localStorage.getItem(nameKey)?.trim() ?? "";
  } catch {
    return "";
  }
}

function Outline({ close }: { close: () => void }) {
  const progress = useProgress();
  return (
    <nav aria-label="Course outline">
      {chapters.map((chapter, i) => (
        <section key={chapter}>
          <h2>
            <span>0{i + 1}</span>
            {chapter}
          </h2>
          <ol>
            {missions.map((m, index) => {
              if (m.world !== i + 1) return null;
              const available = unlock(progress, index);
              const complete = progress.done.includes(m.id);
              const label = (
                <>
                  <span className="marker">
                    {complete ? (
                      <Check size={14} />
                    ) : available ? (
                      <i />
                    ) : (
                      <LockKeyhole size={12} />
                    )}
                  </span>
                  <span>{m.title}</span>
                </>
              );
              return (
                <li key={m.id}>
                  {available ? (
                    <NavLink
                      className={complete ? "finished" : ""}
                      onClick={close}
                      to={"/learn/lessons/" + m.id}
                    >
                      {label}
                    </NavLink>
                  ) : (
                    <span
                      title={"Complete " + missions[index - 1].title + " first"}
                      aria-disabled="true"
                    >
                      {label}
                    </span>
                  )}
                </li>
              );
            })}
          </ol>
        </section>
      ))}
      <NavLink
        className="practice-link"
        to="/learn/lessons/practice"
        onClick={close}
      >
        <Flag size={17} />
        Final practice
      </NavLink>
    </nav>
  );
}
export function Shell() {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  const p = useProgress();
  const [stage, setStage] = useState<"intro" | "tour" | "play">(() => {
    try {
      if (localStorage.getItem(tourKey)) return "play";
    } catch {
      /* in memory */
    }
    return p.done.length || Object.keys(p.runs).length ? "play" : "intro";
  });
  const [name, setName] = useState(readName);
  const [nameWarning, setNameWarning] = useState(false);
  function rememberName(value: string) {
    setName(value);
    try {
      localStorage.setItem(nameKey, value);
      setNameWarning(false);
    } catch {
      setNameWarning(true);
    }
  }
  const [music, setMusic] = useState(false);
  const [warning, setWarning] = useState(false);
  function toggle() {
    sound(!music);
    setMusic(!music);
  }
  function finish() {
    try {
      localStorage.setItem(tourKey, "seen");
    } catch {
      setWarning(true);
    }
    setStage("play");
  }
  useLayoutEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  if (stage === "intro")
    return (
      <Intro
        start={() => setStage("tour")}
        music={music}
        toggle={toggle}
        skip={finish}
      />
    );
  return (
    <>
      {stage === "tour" && (
        <Tour finish={finish} name={name} rememberName={rememberName} />
      )}
      <header>
        <div className="topline">
          <Link to="/learn" className="wordmark">
            <img src="/branch.svg" alt="" width={32} />
            GitQuest
          </Link>
          <div className="course-meter" id="tour-progress">
            <div>
              <span>{p.done.length}</span> / {missions.length} lessons
            </div>
            <Progress
              value={p.done.length}
              max={missions.length}
              label="Course progress"
            />
          </div>
          <Commands />
          <button
            className="replay"
            aria-label="Replay tutorial"
            title="Replay tutorial"
            onClick={() => {
              setOpen(false);
              setStage("tour");
            }}
          >
            <RotateCcw size={18} />
            <span>Tutorial</span>
          </button>
          <AudioToggle music={music} toggle={toggle} />
        </div>
      </header>
      <div className="course-shell">
        <aside className={open ? "show" : ""}>
          <div className="outline-title">
            <BookOpen size={19} /> Course outline
          </div>
          <button
            className="outline-toggle"
            aria-expanded={open}
            onClick={() => setOpen(!open)}
          >
            <List size={18} /> Course outline{" "}
            <ChevronDown className="ml-auto" size={16} />
          </button>
          <Outline close={() => setOpen(false)} />
        </aside>
        <div className="reading">
          {storageWarning() && <p role="alert">{storageWarning()}</p>}
          {warning && (
            <p role="alert">Your browser couldn’t remember the tutorial.</p>
          )}
          {nameWarning && (
            <p role="alert">
              Your browser couldn’t save your name. Byte will remember it until
              you reload.
            </p>
          )}
          <div hidden={stage === "tour"}>
            <Outlet key={pathname} context={name} />
          </div>
          {stage === "tour" && <Lesson preview />}
        </div>
      </div>
    </>
  );
}
