import { useSyncExternalStore } from "react";
import { initial, decode, type Progress } from "@/engine/learning/progress";
const key = "gitquest:course:v1";
let state = initial;
let warning = "";
try {
  const saved = localStorage.getItem(key);
  if (saved) state = decode(saved);
} catch {
  warning = "Saved lessons could not be opened. Starting from the beginning.";
}
const listeners = new Set<() => void>();
function subscribe(fn: () => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}
export function useProgress() {
  return useSyncExternalStore(subscribe, () => state);
}
export function storageWarning() {
  return warning;
}
export function saveProgress(next: Progress) {
  state = next;
  try {
    localStorage.setItem(key, JSON.stringify(next));
    warning = "";
  } catch {
    warning =
      "Storage unavailable. Keep this page open to retain your progress.";
  }
  listeners.forEach((fn) => fn());
}
