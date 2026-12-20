# GitQuest

GitQuest is a self-paced Git course for first-time terminal users. Open `/` or `/learn` to resume. The course includes eight lessons across Git essentials and branches, followed by an independent festival exercise. The command guide provides searchable examples. All commands run in a virtual folder.

## Playing

First-time learners can take Byte’s tour or skip straight to Grandpa’s café. Replay the tutorial from the header at any time without changing progress. Music is off by default. Byte asks for a name or nickname at the end of the tour. Replay the tutorial to change it.

Type a command and press Enter. In lessons, use `mission` to repeat the task, `hint` for a clue and again for an example, `help` for controls, and `next` after success. The festival exercise adds `check`, `undo` and `redo`. All of these are GitQuest controls, separate from the simulated Git and shell commands.

## Development

Use Node 24 and npm 11. Run `npm ci` then `npm run dev -- --host 127.0.0.1`. Production hosting needs an SPA fallback to index.html for lesson links.

- `npm run build` checks TypeScript and bundles the app.
- `npm run lint` checks source quality.
- `npm test` runs simulator and learning tests.
- `npm run test:e2e` runs the course in Chrome with Playwright.

## Course structure

Edit the walkthrough in `src/content/tour.ts` and lessons and explanations in `src/content/course.ts`. Keep lesson IDs stable. The learning engine replays accepted answers to reconstruct the current virtual files. Each step checks an outcome, a specific inspection command, or a text edit. Wrong answers preserve the current step. Two review lessons hide command examples until requested.

The final exercise at `/learn/lessons/practice` checks the resulting history, branches and files. It accepts multiple command sequences. Undo and redo cover up to 60 changes. The simulator supports local text files and a subset of Git commands. It cannot access real files, invoke a shell, merge branches or contact remote services.

## Storage

Byte saves the name in local storage under `gitquest:learner-name:v1` when you press Enter. It stays in this browser until you replace it or clear site data. Finishing or skipping the tutorial sets `gitquest:byte:v1` in local storage. The course retains its original `gitquest:course:v1` local storage key for completed lessons, accepted answers and hints. Final practice retains its previous tab-specific session storage key. Reloading clears terminal output and undo history while preserving the virtual repository. Clearing browser data removes progress. Use fictional information in the exercises.
