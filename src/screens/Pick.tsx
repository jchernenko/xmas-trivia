import { Win } from "../components/Win";
import { sfx } from "../audio/sfx";
import { CATEGORIES, type Category } from "../types";

export function Pick({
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
        title="Choose a category"
        icon="📂"
        tone="navy"
        className="pick-win"
        status="10 questions · 15 seconds each · faster = more points"
      >
        <div className="pick-grid">
          {CATEGORIES.map((c) => {
            const n = available(c.id);
            return (
              <button
                key={c.id}
                className="btn pick-tile"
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
