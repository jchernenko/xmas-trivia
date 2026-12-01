import { useEffect } from "react";
import { Board } from "../components/Board";
import { Win } from "../components/Win";
import { rankOf, topScores } from "../game/scores";
import { categoryLabel, type ScoreEntry } from "../types";
import { Speech } from "../components/Speech";
import type { Line } from "../audio/media";

export function Results({
  entry,
  champion,
  scores,
  onDone,
  onAgain,
}: {
  entry: ScoreEntry;
  champion: Line | null;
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
      <Win
        title={champion ? "NEW_CHAMPION.EXE" : "RESULTS.TXT"}
        icon={champion ? "🏆" : "📄"}
        tone={champion ? "red" : "navy"}
        className={champion ? "results-win champion" : "results-win"}
      >
        {champion && (
          <>
            <div className="champion-banner">🏆 NEW CHAMPION! 🏆</div>
            <Speech line={champion} />
          </>
        )}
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
