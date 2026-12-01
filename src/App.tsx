import { useCallback, useEffect, useState } from "react";
import { Snow } from "./components/Snow";
import { Taskbar } from "./components/Taskbar";
import { playablePool } from "./data";
import { pickRound } from "./game/engine";
import {
  addScore,
  loadDisabled,
  loadMuted,
  loadRecent,
  loadScores,
  pushRecent,
  resetScores,
  saveDisabled,
  saveMuted,
} from "./game/scores";
import { playUrl, readingMs, setMuted, setNaughty, type Line } from "./audio/media";
import { verdictFor } from "./game/host";
import { sfx } from "./audio/sfx";
import { Admin } from "./screens/Admin";
import { Attract } from "./screens/Attract";
import { Initials } from "./screens/Initials";
import { Pick } from "./screens/Pick";
import { Results } from "./screens/Results";
import { Round } from "./screens/Round";
import { categoryLabel, type Category, type Question, type ScoreEntry } from "./types";

type Screen =
  | { name: "attract" }
  | { name: "pick" }
  | { name: "round"; category: Category; questions: Question[]; key: number }
  | {
      name: "initials";
      category: Category;
      score: number;
      correct: number;
      total: number;
      verdict: Line;
    }
  | { name: "results"; entry: ScoreEntry }
  | { name: "admin" };

/** No touches for this long sends the kiosk back to the scoreboard. */
const IDLE_MS = 60_000;

export function App() {
  const [screen, setScreen] = useState<Screen>({ name: "attract" });
  const [scores, setScores] = useState<ScoreEntry[]>(() => loadScores());
  const [disabled, setDisabled] = useState<string[]>(() => loadDisabled());
  const [muted, setMutedState] = useState(() => loadMuted());

  useEffect(() => setMuted(muted), [muted]);
  // Nice/Naughty is chosen per player on the category screen (naughty needs a grown-up check) and
  // resets to Nice whenever the kiosk goes back to the scoreboard.
  const [naughty, setNaughtyState] = useState(false);
  useEffect(() => setNaughty(naughty), [naughty]);

  const home = useCallback(() => {
    setNaughtyState(false);
    setScreen({ name: "attract" });
  }, []);

  // Idle reset (not in admin, so the host can take their time there).
  useEffect(() => {
    if (screen.name === "attract" || screen.name === "admin") return;
    let id = window.setTimeout(home, IDLE_MS);
    const reset = () => {
      window.clearTimeout(id);
      id = window.setTimeout(home, IDLE_MS);
    };
    window.addEventListener("pointerdown", reset);
    return () => {
      window.clearTimeout(id);
      window.removeEventListener("pointerdown", reset);
    };
  }, [screen.name, home]);

  const startRound = (category: Category) => {
    const questions = pickRound(playablePool(category, disabled), loadRecent());
    pushRecent(questions.map((q) => q.id));
    sfx.startup();
    setScreen({ name: "round", category, questions, key: Date.now() });
  };

  const goPick = () => {
    sfx.click();
    setScreen({ name: "pick" });
  };

  const taskLabel =
    screen.name === "round"
      ? `❓ ${categoryLabel(screen.category)}`
      : screen.name === "attract"
        ? "🏆 HISCORES.EXE"
        : undefined;

  return (
    <div className="desktop">
      <Snow />
      <main className="stage">
        {screen.name === "attract" && <Attract scores={scores} onPlay={goPick} />}
        {screen.name === "pick" && (
          <Pick
            naughty={naughty}
            onNaughtyChange={setNaughtyState}
            onPick={startRound}
            onBack={home}
            available={(c) => playablePool(c, disabled).length}
          />
        )}
        {screen.name === "round" && (
          <Round
            key={screen.key}
            category={screen.category}
            questions={screen.questions}
            onDone={(score, correct) => {
              const verdict = verdictFor(correct, screen.questions.length);
              playUrl(verdict.url, undefined, readingMs(verdict.text));
              setScreen({
                name: "initials",
                category: screen.category,
                score,
                correct,
                total: screen.questions.length,
                verdict,
              });
            }}
          />
        )}
        {screen.name === "initials" && (
          <Initials
            score={screen.score}
            correct={screen.correct}
            total={screen.total}
            verdict={screen.verdict}
            onSave={(initials) => {
              const entry: ScoreEntry = {
                initials,
                category: screen.category,
                score: screen.score,
                correct: screen.correct,
                at: Date.now(),
              };
              setScores(addScore(entry));
              sfx.fanfare();
              setScreen({ name: "results", entry });
            }}
          />
        )}
        {screen.name === "results" && (
          <Results
            entry={screen.entry}
            scores={scores}
            onDone={home}
            onAgain={() => setScreen({ name: "pick" })}
          />
        )}
        {screen.name === "admin" && (
          <Admin
            scores={scores}
            disabled={disabled}
            muted={muted}
            onToggleQuestion={(id) => {
              const next = disabled.includes(id)
                ? disabled.filter((x) => x !== id)
                : [...disabled, id];
              saveDisabled(next);
              setDisabled(next);
            }}
            onResetScores={() => {
              resetScores();
              setScores([]);
            }}
            onToggleMute={() => {
              saveMuted(!muted);
              setMutedState(!muted);
            }}
            onClose={home}
          />
        )}
      </main>
      <Taskbar
        onStart={goPick}
        onSecret={() => setScreen({ name: "admin" })}
        task={taskLabel}
        naughty={naughty}
      />
    </div>
  );
}
