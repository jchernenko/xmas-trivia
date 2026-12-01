import { useState } from "react";
import { Win } from "../components/Win";
import { sfx } from "../audio/sfx";
import { Speech } from "../components/Speech";
import type { Line } from "../audio/media";

const KEYS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");

export function Initials({
  score,
  correct,
  total,
  verdict,
  onSave,
}: {
  verdict: Line;
  score: number;
  correct: number;
  total: number;
  onSave: (initials: string) => void;
}) {
  const [text, setText] = useState("");
  const type = (k: string) => {
    sfx.click();
    setText((t) => (t.length < 3 ? t + k : t));
  };

  return (
    <div className="screen center">
      <Win title="ROUND COMPLETE!" icon="✨" tone="green" className="initials-win">
        <p className="big-score">
          {score} <small>points</small>
        </p>
        <Speech line={verdict} />
        <p className="sub">
          {correct} of {total} correct. Enter your initials:
        </p>
        <div className="slots">
          {[0, 1, 2].map((i) => (
            <span key={i} className={i === text.length ? "slot active" : "slot"}>
              {text[i] ?? "_"}
            </span>
          ))}
        </div>
        <div className="keys">
          {KEYS.map((k) => (
            <button key={k} className="btn key" onClick={() => type(k)}>
              {k}
            </button>
          ))}
          <button className="btn key wide" onClick={() => setText((t) => t.slice(0, -1))}>
            ⌫
          </button>
          <button
            className="btn key wide ok-key"
            disabled={text.length === 0}
            onClick={() => onSave(text)}
          >
            OK
          </button>
        </div>
      </Win>
    </div>
  );
}
