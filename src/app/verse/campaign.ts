import { sectors } from "./routes";
import type { Profile } from "./game";
export const guardians = ["Serrix", "The Choir", "Vesper"];
export const itinerary = [0, 1, -1, 2, 3, -2, 4, 5, -3];
export const stage = (me: Profile) => itinerary[me.chapter ?? 0];
export function destination(me: Profile) {
  const i = stage(me);
  return i === undefined
    ? "Campaign complete"
    : me.transmission !== undefined
      ? "Decode transmission"
      : i < 0
        ? guardians[-i - 1]
        : sectors[i][0];
}
export const locks = [
  [
    "The relay logs are hidden. Which command lists every file?",
    "ls -a",
    "ls -d",
    "pwd",
  ],
  [
    "The sentry transmits 10110 in binary. What is its decimal value?",
    "12",
    "22",
    "26",
  ],
  [
    "Which structure removes the last item inserted first?",
    "Queue",
    "Graph",
    "Stack",
  ],
  [
    "The airlock needs a new local copy of the remote repository. Which Git command does that?",
    "git commit",
    "git clone",
    "git add",
  ],
  [
    "Which operator finishes the loop after exactly ten passes?  for (let i = 0; i __ 10; i++)",
    "<=",
    ">",
    "<",
  ],
  [
    "Which search finds a code in a sorted array in O(log n) time?",
    "Binary search",
    "Linear search",
    "Full traversal",
  ],
];
