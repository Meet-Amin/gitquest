# GitQuest

**Learn Git by running a café.** Start with Grandpa’s menu, save your first commit, and create a backup plan for a rainy day. GitQuest teaches Git through eight interactive lessons and a final challenge, all in your browser.

![Grandpa’s café](public/cafe.png)

You can take the course without installing Git, opening a system terminal, or creating an account. The simulator works with virtual text files, so you can experiment without changing anything on your computer.

[Getting started](#getting-started) · [Lessons](#lessons) · [Practice challenge](#practice-challenge) · [Local development](#local-development) · [Deploy to Vercel](#deploy-to-vercel)

## Getting started

1. Open the app at `/` or `/learn`. GitQuest takes you to your first unfinished lesson.
2. Follow Byte’s tour to get familiar with the terminal, or skip straight to the café. You can replay the tour from the header at any time.
3. Read the task, type a command, and press **Enter**. After a successful step, read the explanation and type `next`.
4. If you get stuck, type `hint` for a clue. In a lesson, type it again to see an example. You can also search the command guide.

### Your first three commands

In **Meet Git**, enter these commands one at a time, using `next` between steps:

```sh
pwd
ls
cat menu.txt
```

`pwd` tells you where you are, `ls` shows what’s in the folder, and `cat menu.txt` lets you read the café menu. You’ll use that same file to learn how Git tracks changes.

## Lessons

| # | Lesson | What you’ll practice |
| --- | --- | --- |
| 1 | Meet Git | Find your current folder, list files, and read `menu.txt`. |
| 2 | Initialize a repository | Start tracking the café folder with `git init` and inspect it with `git status`. |
| 3 | Your first commit | Stage the menu, check what’s selected, and save a snapshot with a message. |
| 4 | Explore commit history | Compare staged and unstaged edits, then read the history with `git log --oneline`. |
| 5 | Print day | **Review:** Select only `prices.txt` for the next commit and verify the result. |
| 6 | Make a backup plan | List branches, create `rain`, and switch to it. |
| 7 | Two versions of one invitation | Save a different invitation on `rain` and see how the file changes when you switch branches. |
| 8 | Weekend opening hours | **Review:** Create a branch, save new hours, and return to `main`. |

The two review lessons hide command examples until you ask for a hint. A wrong answer keeps you on the current step so you can try again.

### Why staging matters

Suppose you edit the menu, run `git add menu.txt`, and then change the price of tea again. Which price will the next commit save?

- `git diff` shows the edits you made **after staging**.
- `git diff --staged` shows what the next commit will save relative to the last commit.

Git saves the version you staged. To include the latest price, run `git add menu.txt` again before committing.

## Practice challenge

In **The festival flyer**, Mia needs a flyer for the town festival. Open `/learn/lessons/practice` to try the challenge independently. You start with an existing commit on `main` and two untracked files.

- Save `flyer.txt` on a new branch named `festival`.
- Keep the original `main` history unchanged.
- Keep `guests.txt` in the folder and out of every commit.
- Finish on `main` with nothing staged.

Type `check` or select **Check my work**. GitQuest inspects the files, branches, and commit history, so more than one command sequence can solve the challenge.

### Terminal controls

These shortcuts belong to GitQuest. They are separate from the Git and shell commands you’re learning.

| Command | Action |
| --- | --- |
| `mission` | Repeat the current task. |
| `hint` | Reveal progressively more specific guidance. |
| `help` | Show the available controls. |
| `clear` | Clear the terminal output. |
| `next` | Continue after a successful lesson step. |
| `check` | Evaluate the festival challenge. |
| `undo` / `redo` | Step backward or forward through up to 60 changes in practice. |

The simulator supports a subset of local Git and shell commands. It cannot run a system shell, access your real files, merge branches, or connect to remote repositories.

## Progress and storage

GitQuest stores progress in your browser. It does not sync across devices or browser profiles.

| Data | Storage | What happens on reload |
| --- | --- | --- |
| Completed lessons, accepted answers, and hints | Local storage (`gitquest:course:v1`) | The lesson resumes and the virtual files are rebuilt. |
| Tour completion and nickname | Local storage (`gitquest:byte:v1`, `gitquest:learner-name:v1`) | Your preferences are restored. Replay the tour to change your nickname. |
| Festival repository | Session storage | The repository survives a reload in the same tab. |
| Terminal output and practice undo history | Memory | Both are cleared. |

Clearing site data removes saved progress. If browser storage is unavailable, keep the tab open to retain your current work.

## Local development

GitQuest is a React and TypeScript app built with Vite. It uses React Router for navigation, Tailwind CSS for styling, and Vitest and Playwright for testing. The simulator runs entirely in the browser, so local development requires no database or API keys.

### Setup

Use **Node.js 24**, **npm 11**, and Git. If the repository is private, sign in with a GitHub account that has access before cloning.

```sh
git clone https://github.com/Meet-Amin/gitquest.git
cd gitquest
npm ci
npm run dev -- --host 127.0.0.1
```

Open [http://127.0.0.1:5173](http://127.0.0.1:5173) or the URL printed by Vite.

### Available scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the development server. |
| `npm run build` | Type-check the project and create a production build in `dist/`. |
| `npm run preview` | Serve the production build locally after running `npm run build`. |
| `npm run lint` | Check the source with ESLint. |
| `npm run format` | Format project files with Prettier. |
| `npm test` | Run Vitest tests for the simulator, course content, and learning logic. |
| `npm run test:e2e` | Run Playwright tests for lessons, routes, terminal controls, and practice. |

The Playwright configuration uses **Google Chrome** and starts or reuses a development server on port `5173`. Install Chrome before running the end-to-end tests.

### Project structure

```text
public/                 Café artwork and static assets
src/
  app/                  Shared layout, saved progress, and sound
  components/           Tour, command guide, file views, and UI controls
  content/              Lessons, walkthrough, command examples, and challenge
  engine/
    git/                Virtual files, staging, commits, branches, and shell
    learning/           Step validation, feedback, and challenge checks
  features/practice/    Practice terminal and undo/redo state
  pages/                Lesson and practice screens
  styles/               Global and practice styles
  main.tsx              App entry point, routing, and resume logic
tests/                  Playwright browser tests
vercel.json             Routing fallback for direct lesson links
```

### Editing the course

Edit [course.ts](src/content/course.ts) to change lesson steps, examples, and explanations. Keep existing lesson IDs stable because saved progress and direct links depend on them. The learning engine replays accepted answers to reconstruct the virtual repository, so check that earlier answers still work when changing a lesson.

The [tour](src/content/tour.ts) and [command guide](src/content/commands.ts) are separate from the lessons. To change the final exercise, update both the [starting files and brief](src/content/festival.ts) and the [completion checks](src/engine/learning/festival.ts).

## Deploy to Vercel

1. Open [Vercel’s New Project page](https://vercel.com/new) and connect your GitHub account.
2. Import `Meet-Amin/gitquest`. If it isn’t listed, grant the Vercel GitHub integration access to the repository.
3. Confirm the settings below and select **Deploy**.

| Setting | Value |
| --- | --- |
| Framework preset | Vite |
| Root directory | Repository root (`./`) |
| Install command | `npm ci` |
| Build command | `npm run build` |
| Output directory | `dist` |
| Environment variables | None required |

After deployment, open `/learn/lessons/meet-git` directly and refresh the page. The rewrite in [vercel.json](vercel.json) serves `index.html` for client-side routes so React Router can load the lesson. If you use another static host, configure the same fallback.
