export type Objective =
  | {
      kind: "observe";
      command:
        | "pwd"
        | "ls"
        | "cat"
        | "status"
        | "diff"
        | "stagedDiff"
        | "log"
        | "branches";
      file?: string;
    }
  | { kind: "init" }
  | { kind: "stage" | "commit"; file: string }
  | { kind: "branch" | "switch" | "startBranch"; name: string }
  | { kind: "edit"; file: string; text: string };
export interface Step {
  title: string;
  task: string;
  goal: Objective;
  takeaway: string;
  example: string;
  hint: string;
}
export interface Mission {
  id: string;
  world: number;
  title: string;
  minutes: number;

  brief: string;
  setup: string[];
  steps: Step[];
  boss?: boolean;
}
