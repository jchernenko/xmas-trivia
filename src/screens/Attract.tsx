import { useEffect, useState } from "react";
import { Board } from "../components/Board";
import { Win } from "../components/Win";
import { topScores } from "../game/scores";
import type { Category, ScoreEntry } from "../types";

const BOARDS: (Category | "all")[] = [
  "all",
  "general",
  "music",
  "tvmovies",
  "christmas",
  "mixtape",
  "kidslittle",
  "kidsbig",
];

export function Attract({
  scores,
  onPlay,
  onKids,
}: {
  scores: ScoreEntry[];
  onPlay: () => void;
  onKids: () => void;
}) {
  const [i, setI] = useState(0);
  useEffect(() => {
    const id = window.setInterval(() => setI((n) => (n + 1) % BOARDS.length), 6000);
    return () => window.clearInterval(id);
  }, []);
  const cat = BOARDS[i];

  return (
    <div className="screen attract" onClick={onPlay}>
      <h1 className="logo">
        <span className="logo-line">TOTALLY 90's</span>
        <span className="logo-line xmas">XMAS TRIVIA</span>
      </h1>
      <Win title="HISCORES.EXE" icon="🏆" tone="green" className="attract-win">
        <Board entries={topScores(scores, cat)} category={cat} />
      </Win>
      <div className="attract-buttons">
        <button className="btn btn-huge blink">▶ TOUCH TO PLAY</button>
        <button
          className="btn btn-huge kids-btn"
          onClick={(e) => {
            e.stopPropagation();
            onKids();
          }}
        >
          🧸 KIDS' CORNER
        </button>
      </div>
      <div className="marquee">
        <span>
          ★ Welcome to the information superhighway ★ Pick a category, answer 15 questions, get on
          the board ★ Faster answers = more points ★ Don't have a cow, man ★
        </span>
      </div>
    </div>
  );
}
