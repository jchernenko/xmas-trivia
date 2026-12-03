import { useEffect, useRef, useState } from "react";
import { Board } from "../components/Board";
import { Speech } from "../components/Speech";
import { Win } from "../components/Win";
import { pickLine, playUrl, readingMs, stopSpeech, withSpeaker, type Line } from "../audio/media";
import { fetchVoice } from "../game/remote";
import { duckMusic, startMusic, stopMusic } from "../audio/music";
import { topScores } from "../game/scores";
import type { Category, ScoreEntry } from "../types";

/** MC Jingles calls people over about every 3–4 minutes while nobody is playing. */
const HECKLE_FIRST_MS = 75_000;
const HECKLE_EVERY_MS = 180_000;
const HECKLE_JITTER_MS = 60_000;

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
  heckles,
  music,
}: {
  scores: ScoreEntry[];
  onPlay: () => void;
  onKids: () => void;
  /** MC Jingles calling people over (turned off in the admin panel). */
  heckles: boolean;
  /** Play the music folder's songs while the scoreboard is up (admin panel switch). */
  music: boolean;
}) {
  useEffect(() => {
    if (!music) return;
    void startMusic();
    return stopMusic;
  }, [music]);
  const [i, setI] = useState(0);
  useEffect(() => {
    const id = window.setInterval(() => setI((n) => (n + 1) % BOARDS.length), 6000);
    return () => window.clearInterval(id);
  }, []);
  const cat = BOARDS[i];

  const [heckle, setHeckle] = useState<Line | null>(null);
  const scoresRef = useRef(scores);
  scoresRef.current = scores;
  useEffect(() => {
    if (!heckles) return;
    let timer = 0;
    let hide = 0;
    const schedule = (ms: number) => {
      timer = window.setTimeout(async () => {
        // Most heckles name the current champ, if MC Jingles has recorded their name.
        const champName = topScores(scoresRef.current, "all")[0]?.initials;
        const named = champName ? await fetchVoice(champName) : {};
        const options = ["heckle-1", "heckle-2"].map((k) => named[k]).filter(Boolean);
        const line: Line =
          options.length && Math.random() < 0.7
            ? withSpeaker({ ...options[Math.floor(Math.random() * options.length)] })
            : pickLine("elf", "heckle");
        setHeckle(line);
        duckMusic(true);
        playUrl(
          line.url,
          () => {
            duckMusic(false);
            hide = window.setTimeout(() => setHeckle(null), 2500);
          },
          readingMs(line.text),
        );
        schedule(HECKLE_EVERY_MS + Math.random() * HECKLE_JITTER_MS);
      }, ms);
    };
    schedule(HECKLE_FIRST_MS);
    return () => {
      window.clearTimeout(timer);
      window.clearTimeout(hide);
      stopSpeech();
    };
  }, [heckles]);
  const champ = topScores(scores, "all")[0];

  return (
    <div className="screen attract" onClick={onPlay}>
      <h1 className="logo">
        <span className="logo-line">TOTALLY 90's</span>
        <span className="logo-line xmas">XMAS TRIVIA</span>
      </h1>
      <Win title="HISCORES.EXE" icon="🏆" tone="green" className="attract-win">
        <Board entries={topScores(scores, cat)} category={cat} />
      </Win>
      {heckle && (
        <div className="heckle">
          <Speech line={heckle} />
          {champ && (
            <p className="heckle-champ">
              👑 Champ to beat: <b>{champ.initials}</b> with {champ.score.toLocaleString()}
            </p>
          )}
        </div>
      )}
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
