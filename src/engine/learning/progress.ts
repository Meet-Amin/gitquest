import { missions } from "@/content/course";
import { start, attempt } from "./coach";
export interface Run {
  answers: string[];
  hints: number;
  assisted: boolean;
  ready: boolean;
}
export interface Progress {
  done: string[];
  independent: string[];
  runs: Record<string, Run>;
}
export const initial: Progress = { done: [], independent: [], runs: {} };
export const emptyRun: Run = {
  answers: [],
  hints: 0,
  assisted: false,
  ready: false,
};
export function unlock(progress: Progress, index: number) {
  return (
    index >= 0 &&
    index < missions.length &&
    missions.slice(0, index).every((m) => progress.done.includes(m.id))
  );
}
// Replay only accepted actions. This keeps saved lessons independent of UI and practice state.
export function resume(index: number, run: Run) {
  const mission = missions[index];
  let session = start(mission),
    step = 0;
  let last: ReturnType<typeof attempt> | undefined;
  for (const answer of run.answers) {
    const result = attempt(session, mission.steps[step], answer);
    if (!result.ok && result.session === session)
      throw new Error("Invalid saved answer");
    session = result.session;
    last = result;
    if (result.ok) step++;
  }
  return { session, step: step - Number(run.ready), last };
}
export function submit(p: Progress, index: number, input: string) {
  const mission = missions[index];
  const run = p.runs[mission.id] ?? emptyRun;
  if (!unlock(p, index) || run.ready) throw new Error("Step unavailable");
  const { session, step } = resume(index, run);
  const result = attempt(session, mission.steps[step], input);
  if (!result.ok && result.session === session) return { progress: p, result };
  const done = result.ok && step === mission.steps.length - 1;
  const updated = {
    ...run,
    answers: [...run.answers, input],
    ready: result.ok,
  };
  const progress: Progress = {
    ...p,
    runs: { ...p.runs, [mission.id]: updated },
    done:
      done && !p.done.includes(mission.id) ? [...p.done, mission.id] : p.done,
    independent:
      done &&
      mission.boss &&
      !run.assisted &&
      !p.independent.includes(mission.id)
        ? [...p.independent, mission.id]
        : p.independent,
  };
  return { progress, result };
}
// Old quizzes stored answer indices. Their replacement commands only read files.
const legacyChecks: Record<string, [number, string]> = {
  "meet-git": [0, "1"],
  "start-history": [2, "0"],
  "compare-versions": [4, "2"],
  "indoor-party": [3, "0"],
};
export function decode(raw: string): Progress {
  const p: Progress = JSON.parse(raw);
  if (
    !Array.isArray(p.done) ||
    !Array.isArray(p.independent) ||
    !p.runs ||
    typeof p.runs !== "object" ||
    Array.isArray(p.runs)
  )
    throw new Error("Invalid progress");
  if (
    p.done.some((id, i) => missions[i]?.id !== id) ||
    p.independent.some((id) => !p.done.includes(id))
  )
    throw new Error("Invalid completion");
  for (const [id, run] of Object.entries(p.runs)) {
    const i = missions.findIndex((m) => m.id === id);
    if (
      !unlock(p, i) ||
      !Array.isArray(run.answers) ||
      run.answers.length > missions[i].steps.length + 1 ||
      typeof run.ready !== "boolean" ||
      typeof run.assisted !== "boolean" ||
      ![0, 1, 2].includes(run.hints)
    )
      throw new Error("Invalid lesson");
    const old = legacyChecks[id];
    if (old && run.answers[old[0]] === old[1])
      run.answers[old[0]] = missions[i].steps[old[0]].example;
    // Old file edits held plain text. Branch creation may take two commands.
    const offset =
      id === "weekend" && /^git\s+branch\s/.test(run.answers[0]?.trim())
        ? 1
        : 0;
    missions[i].steps.forEach(({ goal, example }, n) => {
      if (goal.kind === "edit" && run.answers[n + offset]?.trim() === goal.text)
        run.answers[n + offset] = example;
    });
    const { step, last } = resume(i, run);
    if (
      step < 0 ||
      step >= missions[i].steps.length ||
      (run.ready && !last?.ok)
    )
      throw new Error("Invalid step");
  }
  return p;
}
