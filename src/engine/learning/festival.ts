import { type Session } from "../git";
import { changes } from "../git/state";
import { seedSession } from "../git/scenario";
import { festival } from "@/content/festival";

const seed = seedSession(festival.commands);
const original = seed.repo!.commits[0];
const flyer = "/project/flyer.txt";
const guests = "/project/guests.txt";
export function checkFestival(s: Session) {
  const repo = s.repo;
  if (!repo) return "Start with the festival project.";
  const pointer = (name: string) =>
    repo.branches.find((b) => b.name === name)?.id;
  if (
    repo.commits.some(
      (c) =>
        guests in c.snapshot ||
        Object.values(c.snapshot).includes(seed.files[guests]),
    )
  )
    return "The guest list is in history. Deleting it later still leaves the earlier copy. Undo the commit or reset and try again.";
  if (s.files[guests] !== seed.files[guests])
    return "Keep the original guest list in the folder. Undo the edit or reset.";
  if (guests in repo.index)
    return "The private guest list is selected. Remove it from the staging area before committing.";
  if (pointer("main") !== original.id)
    return "The original main has moved. Undo the commit on main or reset to try again.";
  const branch = repo.commits.find((c) => c.id === pointer("festival"));
  if (!branch) return "The festival branch is missing.";
  if (branch.snapshot[flyer] !== seed.files[flyer])
    return "The festival branch needs a saved version of the original flyer.";
  if (
    changes(branch.snapshot, {
      ...original.snapshot,
      [flyer]: seed.files[flyer],
    }).length
  )
    return "Keep the event announcement and add only the flyer to it.";
  if (repo.head.type !== "branch" || repo.head.name !== "main")
    return "The flyer is safe on festival. Return to main.";
  if (changes(repo.index, original.snapshot).length)
    return "There are still changes waiting to be committed on main.";
  return null;
}
