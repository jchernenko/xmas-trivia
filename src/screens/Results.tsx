import { useEffect, useState } from "react";
import { Board } from "../components/Board";
import { Win } from "../components/Win";
import { rankOf, topScores } from "../game/scores";
import { categoryLabel, type ScoreEntry } from "../types";
import { Speech } from "../components/Speech";
import { playEffect, playUrl, readingMs, stopSpeech, withSpeaker, type Line } from "../audio/media";
import { Confetti } from "../components/Confetti";
import { waitForVoice } from "../game/remote";
import { isKids } from "../types";

/** How long to wait for the name line to be recorded before using the generic one. */
const NAME_WAIT_MS = 4000;

export function Results({
  entry,
  champion,
  naughty,
  scores,
  onDone,
  onAgain,
}: {
  entry: ScoreEntry;
  champion: Line | null;
  naughty: boolean;
  scores: ScoreEntry[];
  onDone: () => void;
  onAgain: () => void;
}) {
  useEffect(() => {
    const id = window.setTimeout(onDone, 20_000);
    return () => window.clearTimeout(id);
  }, [onDone]);

  // Champions (and every kid) get a line with their own name if it's ready in time; otherwise
  // champions hear the generic line and kids hear nothing extra.
  const kids = isKids(entry.category);
  const [spoken, setSpoken] = useState<Line | null>(champion);
  // The champion party starts straight away: confetti and cheering, then Santa (named if ready).
  useEffect(() => {
    if (champion) playEffect(kids ? "kids" : "champion");
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per results screen
  }, []);
  useEffect(() => {
    const kind = champion
      ? kids
        ? "champion-kids"
        : naughty
          ? "champion-naughty"
          : "champion-nice"
      : kids
        ? "kids-praise"
        : null;
    if (!kind) return;
    let cancelled = false;
    void waitForVoice(entry.initials, kind, NAME_WAIT_MS).then((named) => {
      if (cancelled) return;
      const line = named ? withSpeaker({ ...named }) : champion;
      if (!line) return;
      setSpoken(line);
      playUrl(line.url, undefined, readingMs(line.text));
    });
    return () => {
      cancelled = true;
      stopSpeech();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per results screen
  }, []);

  const rank = rankOf(scores, entry, entry.category);
  return (
    <div className="screen center">
      {champion && <Confetti burst={1} />}
      <Win
        title={champion ? "NEW_CHAMPION.EXE" : "RESULTS.TXT"}
        icon={champion ? "🏆" : "📄"}
        tone={champion ? "red" : "navy"}
        className={champion ? "results-win champion" : "results-win"}
      >
        {champion && (
          <>
            <div className="champion-banner">🏆 NEW CHAMPION! 🏆</div>
            {spoken && <Speech line={spoken} />}
          </>
        )}
        {!champion && spoken && <Speech line={spoken} />}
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
