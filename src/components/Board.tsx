import type { Category, ScoreEntry } from "../types";
import { categoryLabel } from "../types";

interface BoardProps {
  entries: ScoreEntry[];
  category: Category | "all";
  highlight?: ScoreEntry;
}

/** Top-10 high score table. Empty rows are shown as dashes so the board always looks full. */
export function Board({ entries, category, highlight }: BoardProps) {
  const rows = Array.from({ length: 10 }, (_, i) => entries[i]);
  return (
    <div className="board">
      <h2 className="board-title">{categoryLabel(category)} — TOP 10</h2>
      <ol className="board-list">
        {rows.map((e, i) => (
          <li key={i} className={e && e === highlight ? "board-row me" : "board-row"}>
            <span className="board-rank">{String(i + 1).padStart(2, " ")}.</span>
            <span className="board-name">{e ? e.initials : "---"}</span>
            {category === "all" && (
              <span className="board-cat">{e ? categoryLabel(e.category) : ""}</span>
            )}
            <span className="board-score">{e ? String(e.score).padStart(4, "0") : "0000"}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}
