export const festival = {
  name: "The festival flyer",
  brief:
    "Mia wants to share the café’s festival flyer with the town. Save flyer.txt on a branch named festival. Keep the original main unchanged. Leave guests.txt on your device and out of every commit. Finish back on main with no staged changes.",
  commands: [
    "git init",
    'echo "Town festival" > event.txt',
    "git add event.txt",
    'git commit -m "Announce festival"',
    'echo "Sunday at noon" > flyer.txt',
    'echo "Volunteer list" > guests.txt',
  ],
  hints: [
    "A new branch starts at the same saved version as main. Make sure you are on the new branch before you commit.",
    "Select only flyer.txt. A dot would select the guest list too. Check the selection with git status.",
    'One solution is git switch -c festival, then git add flyer.txt, then git commit -m "Save flyer", then git switch main. Run each command separately.',
  ],
};
