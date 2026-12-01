import { useEffect } from "react";
import { Board } from "../components/Board";
import { Win } from "../components/Win";
import { rankOf, topScores } from "../game/scores";
import { categoryLabel, type ScoreEntry } from "../types";

export function Results({
  entry,
  scores,
  onDone,
  onAgain,
}: {
  entry: ScoreEntry;
  scores: ScoreEntry[];
  onDone: () => void;
  onAgain: () => void;
}) {
  useEffect(() => {
    const id = window.setTimeout(onDone, 20_000);
    return () => window.clearTimeout(id);
  }, [onDone]);

  const rank = rankOf(scores, entry, entry.category);
  return (
    <div className="screen center">
      <Win title="RESULTS.TXT" icon="📄" tone="navy" className="results-win">
        <p className="rank-line">
          {entry.initials}, you're <strong>#{rank}</strong> in {categoryLabel(entry.category)}!
        </p>
        <Board
          entries={topScores(scores, entry.category)}
          category={entry.category}
          highlight={entry}
        />
        <div className="row-end">
          <button className="btn" onClick={onAgain}>
            Play again
          </button>
          <button className="btn" onClick={onDone}>
            Done
          </button>
        </div>
      </Win>
    </div>
  );
}
