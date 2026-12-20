import type { Mission, Step, Objective } from "@/engine/learning/types";
function practice(
  title: string,
  task: string,
  goal: Objective,
  example: string,
  hint: string,
  takeaway: string,
): Step {
  return { title, task, goal, example, hint, takeaway };
}
function edit(
  title: string,
  task: string,
  file: string,
  text: string,
  takeaway: string,
): Step {
  return practice(
    title,
    task +
      " The > sign writes the text on its left into the file on its right, replacing the old contents.",
    { kind: "edit", file, text },
    'echo "' + text + '" > ' + file,
    "Use echo, the new line in quotes, then > and the file name.",
    takeaway,
  );
}
const menu = ['echo "Tea 2" > menu.txt'];
const shop = [...menu, "git init"];
const saved = [...shop, "git add menu.txt", 'git commit -m "Open the cafe"'];
const invite = [
  "git init",
  'echo "Meet at the park" > invite.txt',
  "git add invite.txt",
  'git commit -m "Plan the party"',
];
const draft = [...invite, "git switch -c rain"];
export const missions: Mission[] = [
  {
    id: "meet-git",
    world: 1,
    title: "Meet Git",
    minutes: 3,

    brief:
      "Grandpa left you the keys to his café and a note. “Find my old menu before you open the doors.”",
    setup: menu,
    steps: [
      practice(
        "Find Grandpa’s folder",
        "Mia, the café chef, found Grandpa’s laptop. Type pwd to see which folder is open, then press Enter.",
        { kind: "observe", command: "pwd" },
        "pwd",
        "Use the initials of print working directory.",
        "You’re in /project, the folder on Grandpa’s laptop where we’ll look for his menu.",
      ),
      practice(
        "Look inside the folder",
        "A folder holds files. Type ls (lowercase L and S) to list the files in Grandpa’s folder.",
        { kind: "observe", command: "ls" },
        "ls",
        "Use a lowercase L followed by a lowercase S, with no space.",
        "The terminal lists one file, menu.txt. The .txt ending tells you it’s a text file.",
      ),
      practice(
        "Read the menu",
        "Read the menu with cat. Type cat, a space, then the file name you just found.",
        { kind: "observe", command: "cat", file: "menu.txt" },
        "cat menu.txt",
        "Use cat followed by the name from the list.",
        "“Tea 2” means tea costs $2. You used ls to find the file and cat to read it. Neither command changed it.",
      ),
    ],
  },
  {
    id: "start-history",
    world: 1,
    title: "Initialize a repository",
    minutes: 3,

    brief:
      "“Don’t lose that recipe!” Mia calls from the kitchen. Git can keep a history of the menu as we change it.",
    setup: menu,
    steps: [
      practice(
        "Start a history",
        "Type git to tell the computer which tool to use. Add a space and init, short for “initialize” or “set up”.",
        { kind: "init" },
        "git init",
        "Type git, a space, then init.",
        "Your café folder is now a Git repository. That means Git can keep a history here. It starts empty.",
      ),
      practice(
        "Ask what Git sees",
        "Run git status to see which files Git knows about and which changes are ready to save.",
        { kind: "observe", command: "status" },
        "git status",
        "Use Git’s status command.",
        "Git sees menu.txt. “Untracked” means you haven’t selected or saved it in Git yet.",
      ),
      practice(
        "Check the original menu",
        "Mia wants to know if setting up Git changed the price. Read menu.txt again.",
        { kind: "observe", command: "cat", file: "menu.txt" },
        "cat menu.txt",
        "Use cat and the file name.",
        "Tea still costs $2. Git set up a local history without changing or uploading your menu.",
      ),
    ],
  },
  {
    id: "first-commit",
    world: 1,
    title: "Your first commit",
    minutes: 5,
    brief:
      "Mia has the chalkboard ready. Save Grandpa’s prices before she writes the new ones.",
    setup: shop,
    steps: [
      practice(
        "Choose what to save",
        "A commit is a saved version of your project. First choose the menu. Run git add followed by its file name. Git copies the current contents into the staging area, where changes wait for the next commit.",
        { kind: "stage", file: "menu.txt" },
        "git add menu.txt",
        "Use add and the exact file name.",
        "Git often stays quiet when a command works. Look under “Selected changes” below. Tea 2 is ready to commit.",
      ),
      practice(
        "Save a snapshot",
        "Run git commit to save the selected version. Use -m to give it a message. Put your own short note in quotes so Git reads it as one message.",
        { kind: "commit", file: "menu.txt" },
        'git commit -m "Open the cafe"',
        "Use commit followed by -m and a quoted note.",
        "Look under “Last commit” for Tea 2. The letters and numbers beside your note identify this saved version.",
      ),
      practice(
        "Check your work",
        "Ask Git if any changes still need saving.",
        { kind: "observe", command: "status" },
        "git status",
        "Use the command that reports the state of the folder.",
        "Your file matches the saved version. Git calls this a clean working tree. There’s nothing left to commit.",
      ),
    ],
  },
  {
    id: "compare-versions",
    world: 1,
    title: "Explore commit history",
    minutes: 6,

    brief:
      "You approved a price of $3. Mia wants to try $4. Keep the $3 version while you try the idea.",
    setup: saved,
    steps: [
      edit(
        "Update the price",
        'Raise the price to $3. Type echo "Tea 3" > menu.txt.',
        "menu.txt",
        "Tea 3",
        "You saved the file on your computer. Git’s last commit still has Tea 2.",
      ),
      practice(
        "Compare the two prices",
        "Run git diff to see edits you haven’t staged. Look for the two lines that mention tea.",
        { kind: "observe", command: "diff" },
        "git diff",
        "Use git diff without any options.",
        "The minus sign marks the old line, Tea 2. The plus sign marks its replacement, Tea 3. Comparing them left both versions alone.",
      ),
      practice(
        "Select today’s price",
        "Prepare the price of 3 for the next commit.",
        { kind: "stage", file: "menu.txt" },
        "git add menu.txt",
        "Use add to select the current menu.",
        "The selected copy now says Tea 3.",
      ),
      edit(
        "Try another price",
        "Change the 3 to a 4 and save the file. This time, skip git add.",
        "menu.txt",
        "Tea 4",
        "Compare “Working files” with “Selected changes”. They now show different prices.",
      ),
      practice(
        "Which price did you select?",
        "Mia wants to print the $3 menu. Ask Git which changes are ready and which are still being edited.",
        { kind: "observe", command: "status" },
        "git status",
        "Use status to see both kinds of change.",
        "The same file appears twice. Tea 3 is selected for the next commit, while Tea 4 is still a draft.",
      ),
      practice(
        "Verify your prediction",
        "Use --staged to compare the selected copy with the last commit.",
        { kind: "observe", command: "stagedDiff" },
        "git diff --staged",
        "Add the --staged option to git diff.",
        "The + line shows Tea 3. This is the change ready to save.",
      ),
      practice(
        "Save the approved price",
        "Save Tea 3 in Git. Keep Tea 4 in the file for later.",
        { kind: "commit", file: "menu.txt" },
        'git commit -m "Raise tea to 3"',
        "The file is already staged. Give the commit a message.",
        "The saved price is 3. Your file still shows 4. You can keep working after a commit.",
      ),
      practice(
        "Read the timeline",
        "Use git log to read the history. Add --oneline to show just the ID and message for each saved version.",
        { kind: "observe", command: "log" },
        "git log --oneline",
        "Ask Git for its log.",
        "The newest commit comes first. Your opening menu is still in the history below it.",
      ),
    ],
  },
  {
    id: "print-day",
    world: 1,
    title: "Print day",
    minutes: 5,

    boss: true,

    brief:
      "Mia needs the café’s bread prices for the printer. Keep the private costs out of the saved version. Try from memory first.",
    setup: [
      "git init",
      'echo "Bread 4" > prices.txt',
      'echo "Flour 1" > costs.txt',
    ],
    steps: [
      practice(
        "Check the project",
        "Ask Git to report which files are waiting.",
        { kind: "observe", command: "status" },
        "git status",
        "Which command shows untracked files?",
        "Both files are new. Only the prices belong in this version.",
      ),
      practice(
        "Keep costs private",
        "Select prices.txt only. Leave costs.txt out.",
        { kind: "stage", file: "prices.txt" },
        "git add prices.txt",
        "Use add with one name. A dot would include both files.",
        "Only prices.txt is selected. You can still read costs.txt in your folder.",
      ),
      practice(
        "Save the price list",
        "Record a version with a note describing the price list.",
        { kind: "commit", file: "prices.txt" },
        'git commit -m "Save bread prices"',
        "Use commit and its message option.",
        "The snapshot contains prices.txt. The private costs are still outside this history.",
      ),
      practice(
        "Find the saved note",
        "Show the history to check your note.",
        { kind: "observe", command: "log" },
        "git log --oneline",
        "Ask Git for its log.",
        "Your note identifies the saved price list. The costs stayed out of the commit.",
      ),
    ],
  },
  {
    id: "rain-plan",
    world: 2,
    title: "Make a backup plan",
    minutes: 4,

    brief:
      "We’re throwing a café reopening party at the park. Mia spots rain clouds. Can we keep a second invitation ready?",
    setup: invite,
    steps: [
      practice(
        "Find your starting point",
        "A branch lets you work on one version of a plan while keeping another. Run git branch to list the branches you have now.",
        { kind: "observe", command: "branches" },
        "git branch",
        "Use branch by itself.",
        "The star marks main. HEAD means “where I am now”. Right now HEAD points to main.",
      ),
      practice(
        "Name another path",
        "Create a branch named rain without switching yet. Both names will point to the same invitation.",
        { kind: "branch", name: "rain" },
        "git branch rain",
        "Put the new name after git branch.",
        "Look at the history below. Both main and rain point to the same commit. You’re still on main.",
      ),
      practice(
        "Move to rain",
        "Switch to rain so your next commit will belong to the indoor plan.",
        { kind: "switch", name: "rain" },
        "git switch rain",
        "Use switch followed by the branch name.",
        "HEAD now points to rain. The invitation looks the same because both names still point to the same commit.",
      ),
    ],
  },
  {
    id: "indoor-party",
    world: 2,
    title: "Two versions of one invitation",
    minutes: 5,

    brief:
      "The library next door can host our party. Save that plan on rain, then check the original on main.",
    setup: draft,
    steps: [
      edit(
        "Change the meeting place",
        "In invite.txt, replace “park” with “library” and save the file.",
        "invite.txt",
        "Meet at the library",
        "This is an edit in your folder. Save it on rain before switching away.",
      ),
      practice(
        "Choose the invitation",
        "Select the indoor invitation.",
        { kind: "stage", file: "invite.txt" },
        "git add invite.txt",
        "Select the file with add.",
        "The indoor version is ready.",
      ),
      practice(
        "Save the indoor option",
        "Commit the new venue on rain.",
        { kind: "commit", file: "invite.txt" },
        'git commit -m "Move inside"',
        "Use commit with a short message.",
        "The rain label moved to your new commit. main stayed at the park.",
      ),
      practice(
        "Check the two plans",
        "Mia needs to know which invitation is open before sending it. List your branches and find the star.",
        { kind: "observe", command: "branches" },
        "git branch",
        "Use branch without a name to list your options.",
        "The star marks rain. The indoor invitation is open, and the park plan is still on main.",
      ),
      practice(
        "Visit the original",
        "Switch to main and watch the invitation change.",
        { kind: "switch", name: "main" },
        "git switch main",
        "Use switch with the original branch name.",
        "The park is back. The library invitation is still safe on rain.",
      ),
      practice(
        "Bring back the rain plan",
        "Return to rain. Try git checkout followed by the branch name. For an existing branch, it works like git switch.",
        { kind: "switch", name: "rain" },
        "git checkout rain",
        "Use checkout rain or switch rain after git.",
        "The invitation says library again. Both versions are available without copying folders.",
      ),
    ],
  },
  {
    id: "weekend",
    world: 2,
    title: "Weekend opening hours",
    minutes: 5,

    boss: true,

    brief:
      "The café is open! Mia wants to try a later start on weekends. Keep our weekday hours on main.",
    setup: [
      "git init",
      'echo "Open at 9" > hours.txt',
      "git add .",
      'git commit -m "Weekday hours"',
    ],
    steps: [
      practice(
        "Start a separate plan",
        "Create a branch called weekend and move onto it. You can do this in two commands or use -c with switch to create and switch together.",
        { kind: "startBranch", name: "weekend" },
        "git switch -c weekend",
        "Create weekend with branch, then switch to it.",
        "HEAD points to weekend. New commits here will leave main alone.",
      ),
      edit(
        "Change Saturday’s hours",
        "Change the 9 in hours.txt to 10 and save the file.",
        "hours.txt",
        "Open at 10",
        "Only the working file has changed.",
      ),
      practice(
        "Prepare the new hours",
        "Select the changed file.",
        { kind: "stage", file: "hours.txt" },
        "git add hours.txt",
        "Pick the file with add.",
        "The weekend hours are ready.",
      ),
      practice(
        "Record your decision",
        "Save the new hours with a note.",
        { kind: "commit", file: "hours.txt" },
        'git commit -m "Open later on weekends"',
        "Use the commit message option.",
        "The weekend branch now has a separate version.",
      ),
      practice(
        "Return to the weekday plan",
        "Go back to main and check the original time below.",
        { kind: "switch", name: "main" },
        "git switch main",
        "Switch to the original branch.",
        "Main still opens at 9. You saved and verified two independent versions.",
      ),
    ],
  },
];

export const chapters = ["Git essentials", "Working with branches"];
