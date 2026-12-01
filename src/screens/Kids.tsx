import { Win } from "../components/Win";
import { sfx } from "../audio/sfx";
import { KIDS, type Category } from "../types";

/** Kids' Corner: pick an age group. Always Nice, 10 questions, extra time. */
export function Kids({
  onPick,
  onBack,
  available,
}: {
  onPick: (c: Category) => void;
  onBack: () => void;
  available: (c: Category) => number;
}) {
  return (
    <div className="screen center">
      <Win
        title="KIDS_CORNER.EXE"
        icon="🧸"
        tone="green"
        className="pick-win kids-win"
        status="10 questions · lots of time · MC Jingles reads them to you!"
      >
        <p className="kids-hello">Hi, little elf! How old are you?</p>
        <div className="pick-grid">
          {KIDS.map((k) => {
            const n = available(k.id);
            return (
              <button
                key={k.id}
                className="btn pick-tile kids-tile"
                disabled={n === 0}
                onClick={() => {
                  sfx.click();
                  onPick(k.id);
                }}
              >
                <span className="pick-icon">{k.icon}</span>
                <span className="pick-label">{k.label}</span>
                <span className="pick-blurb">{n === 0 ? "Coming soon" : k.ages}</span>
              </button>
            );
          })}
        </div>
        <div className="row-end">
          <button className="btn" onClick={onBack}>
            Back
          </button>
        </div>
      </Win>
    </div>
  );
}
