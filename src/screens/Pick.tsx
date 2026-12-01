import { useState } from "react";
import { Win } from "../components/Win";
import { sfx } from "../audio/sfx";
import { makeMathCheck } from "../game/ageCheck";
import { QUESTION_MS, ROUND_LENGTH } from "../game/engine";
import { CATEGORIES, type Category } from "../types";

interface PickProps {
  onPick: (c: Category) => void;
  onBack: () => void;
  available: (c: Category) => number;
  naughty: boolean;
  onNaughtyChange: (n: boolean) => void;
}

export function Pick({ onPick, onBack, available, naughty, onNaughtyChange }: PickProps) {
  const [checking, setChecking] = useState(false);

  if (checking) {
    return (
      <AgeCheck
        onPass={() => {
          setChecking(false);
          onNaughtyChange(true);
        }}
        onCancel={() => setChecking(false)}
      />
    );
  }

  return (
    <div className="screen center">
      <Win
        title="Choose a category"
        icon="📂"
        tone="navy"
        className="pick-win"
        status={`${ROUND_LENGTH} questions · ${QUESTION_MS / 1000} seconds each · faster = more points`}
      >
        <div className="mode-switch" role="radiogroup" aria-label="Host mode">
          <button
            role="radio"
            aria-checked={!naughty}
            className={!naughty ? "btn mode on nice" : "btn mode"}
            onClick={() => onNaughtyChange(false)}
          >
            😇 Nice
          </button>
          <button
            role="radio"
            aria-checked={naughty}
            className={naughty ? "btn mode on naughty" : "btn mode"}
            onClick={() => !naughty && setChecking(true)}
          >
            😈 Naughty <small>(18+)</small>
          </button>
        </div>
        <div className="pick-grid">
          {CATEGORIES.map((c) => {
            const n = available(c.id);
            return (
              <button
                key={c.id}
                className={c.id === "mixtape" ? "btn pick-tile wide" : "btn pick-tile"}
                disabled={n === 0}
                onClick={() => {
                  sfx.click();
                  onPick(c.id);
                }}
              >
                <span className="pick-icon">{c.icon}</span>
                <span className="pick-label">{c.label}</span>
                <span className="pick-blurb">{n === 0 ? "Coming soon" : c.blurb}</span>
              </button>
            );
          })}
        </div>
        <div className="row-end">
          <button className="btn" onClick={onBack}>
            Cancel
          </button>
        </div>
      </Win>
    </div>
  );
}

function AgeCheck({ onPass, onCancel }: { onPass: () => void; onCancel: () => void }) {
  const [q, setQ] = useState(() => makeMathCheck());
  const [entry, setEntry] = useState("");
  const [failed, setFailed] = useState(false);

  const press = (d: string) => {
    sfx.click();
    setFailed(false);
    setEntry((e) => (e.length < 3 ? e + d : e));
  };
  const submit = () => {
    if (Number(entry) === q.answer) {
      sfx.correct();
      onPass();
    } else {
      sfx.wrong();
      setFailed(true);
      setEntry("");
      setQ(makeMathCheck());
    }
  };

  return (
    <div className="screen center">
      <Win title="AGE_CHECK.EXE" icon="🔞" tone="red" className="pin-win age-win">
        <p className="age-warning">
          ⚠️ Naughty mode gets raunchy: swearing and dirty jokes from Santa &amp; MC Jingles.
          <strong> Look around first and make sure there are no kids nearby.</strong>
        </p>
        <p className="sub">Prove you're a grown-up:</p>
        <p className="math">
          {q.a} × {q.b} = <span className="math-entry">{entry || "?"}</span>
        </p>
        <p className={failed ? "age-fail" : "age-fail hidden"}>Nice try, kid. 🎅</p>
        <div className="pinpad">
          {"123456789".split("").map((d) => (
            <button key={d} className="btn key" onClick={() => press(d)}>
              {d}
            </button>
          ))}
          <button className="btn key" onClick={() => setEntry((e) => e.slice(0, -1))}>
            ⌫
          </button>
          <button className="btn key" onClick={() => press("0")}>
            0
          </button>
          <button className="btn key ok-key" disabled={!entry} onClick={submit}>
            OK
          </button>
        </div>
        <div className="row-end">
          <button className="btn" onClick={onCancel}>
            Stay nice
          </button>
        </div>
      </Win>
    </div>
  );
}
