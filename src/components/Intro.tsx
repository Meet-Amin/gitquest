import { Play, Volume2, VolumeX } from "lucide-react";
import { Byte } from "./Byte";
import { Street } from "./Street";
const letters = [
  ["0111110", "1100011", "1100000", "1101111", "1100011", "1100011", "0111110"],
  ["11", "00", "11", "11", "11", "11", "11"],
  ["01100", "01100", "11111", "01100", "01100", "01100", "00111"],
  [
    "0111110",
    "1100011",
    "1100011",
    "1100011",
    "1101011",
    "1100110",
    "0111111",
    "0000011",
  ],
  ["000000", "000000", "110011", "110011", "110011", "110011", "011111"],
  ["000000", "000000", "011110", "110011", "111111", "110000", "011111"],
  ["000000", "000000", "011111", "110000", "011110", "000011", "111110"],
  ["01100", "01100", "11111", "01100", "01100", "01100", "00111"],
];
function Title() {
  return (
    <svg viewBox="0 0 51 9" shapeRendering="crispEdges" aria-hidden>
      {letters.map((rows, i) => {
        const x = letters.slice(0, i).reduce((a, l) => a + l[0].length + 1, 0);
        return (
          <path
            key={i}
            fill={i < 3 ? "#fffaf0" : "#b6ff6c"}
            d={rows
              .map((line, y) =>
                [...line]
                  .map((p, k) =>
                    p === "1" ? "M" + (x + k) + " " + y + "h1v1h-1z" : "",
                  )
                  .join(""),
              )
              .join("")}
          />
        );
      })}
    </svg>
  );
}
export function AudioToggle({
  music,
  toggle,
}: {
  music: boolean;
  toggle: () => void;
}) {
  return (
    <button
      className="audio"
      aria-label={music ? "Mute music" : "Enable music"}
      aria-pressed={music}
      onClick={toggle}
    >
      {music ? <Volume2 /> : <VolumeX />}
    </button>
  );
}
export function Intro({
  start,
  skip,
  music,
  toggle,
}: {
  start: () => void;
  skip: () => void;
  music: boolean;
  toggle: () => void;
}) {
  return (
    <main className="intro">
      <Street />
      <div className="intro-controls">
        <AudioToggle music={music} toggle={toggle} />
      </div>
      <section className="intro-text">
        <div className="kicker">
          <span />A terminal adventure
        </div>
        <h1 aria-label="GitQuest">
          <Title />
        </h1>
        <p>
          Grandpa’s café needs you. Learn Git as you bring his little shop back
          to life.
        </p>
        <button className="start" onClick={start}>
          <Play fill="currentColor" size={19} />
          Let’s start learning
        </button>
        <button className="skip" onClick={skip}>
          Skip tutorial →
        </button>
      </section>
      <div className="companion">
        <Byte mood="wave" />
      </div>
    </main>
  );
}
