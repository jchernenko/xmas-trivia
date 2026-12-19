import { useEffect, useState } from "react";
import { Win } from "../components/Win";
import { sfx } from "../audio/sfx";
import { Speech } from "../components/Speech";
import { playUrl, readingMs, type Line } from "../audio/media";
import { cleanName, isFamilyFriendly, isValidName, NAME_MAX } from "../game/names";

// QWERTY, so grown-ups find letters fast; kids get the same big keys.
const ROWS = ["QWERTYUIOP", "ASDFGHJKL", "ZXCVBNM"];

/** End of round: score, Santa's verdict, and an on-screen keyboard to enter a name. */
export function Initials({
  score,
  correct,
  total,
  verdict,
  heading,
  lastName,
  onSave,
}: {
  verdict: Line;
  /** How the round went ("🪨 COAL 🪨"), for grown-up rounds; kids get none. */
  heading?: string | null;
  score: number;
  correct: number;
  total: number;
  /** The name typed last time on this kiosk visit ("Play again" pre-fills it). */
  lastName?: string;
  onSave: (name: string) => void;
}) {
  // Santa's verdict plays once the round screen has closed (closing it stops all speech, so
  // starting the line any earlier cuts it off).
  useEffect(() => {
    playUrl(verdict.url, undefined, readingMs(verdict.text));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per name screen
  }, []);
  const [text, setText] = useState(lastName ?? "");
  const [problem, setProblem] = useState("");
  const type = (k: string) => {
    sfx.click();
    setProblem("");
    setText((t) => {
      if (t.length >= NAME_MAX) return t;
      if (k === " " && (t.length === 0 || t.endsWith(" "))) return t;
      return t + k;
    });
  };
  const save = () => {
    const name = cleanName(text);
    if (!isValidName(name)) return setProblem("Type at least one letter.");
    if (!isFamilyFriendly(name)) {
      sfx.wrong();
      return setProblem("🎅 Santa says: try a nicer name! Kids can see this board.");
    }
    onSave(name);
  };

  return (
    <div className="screen center">
      <Win title="ROUND COMPLETE!" icon="✨" tone="green" className="initials-win">
        <p className="big-score">
          {score} <small>points</small>
        </p>
        {heading && <div className="verdict-heading">{heading}</div>}
        <Speech line={verdict} />
        <p className="sub">
          {correct} of {total} correct. Type your name for the scoreboard:
        </p>
        <div className="name-field" aria-live="polite">
          {text}
          <span className="caret">_</span>
          <span className="name-count">
            {text.length}/{NAME_MAX}
          </span>
        </div>
        <p className={problem ? "name-problem" : "name-problem hidden"}>{problem || "."}</p>
        <div className="qwerty">
          {ROWS.map((row) => (
            <div key={row} className="qwerty-row">
              {row.split("").map((k) => (
                <button key={k} className="btn key" onClick={() => type(k)}>
                  {k}
                </button>
              ))}
            </div>
          ))}
          <div className="qwerty-row">
            <button className="btn key wide" onClick={() => setText((t) => t.slice(0, -1))}>
              ⌫ Delete
            </button>
            <button className="btn key space" onClick={() => type(" ")}>
              Space
            </button>
            <button className="btn key wide ok-key" disabled={!text.trim()} onClick={save}>
              OK ▸
            </button>
          </div>
        </div>
      </Win>
    </div>
  );
}
