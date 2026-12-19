import { useCallback, useEffect, useState } from "react";
import { Snow } from "./components/Snow";
import { Taskbar } from "./components/Taskbar";
import { playablePool } from "./data";
import { GROWN_UP_MIX, pickRound, roundConfig, type RoundConfig } from "./game/engine";
import {
  addScore,
  loadDisabled,
  loadHeckles,
  loadMusicOn,
  loadMuted,
  loadVolume,
  loadRecent,
  loadScores,
  isNewChampion,
  mergeScores,
  missingFrom,
  pushRecent,
  removeScore,
  resetScores,
  saveDisabled,
  saveHeckles,
  saveMusicOn,
  saveMuted,
  saveVolume,
  saveRecent,
  saveScores,
} from "./game/scores";
import {
  fetchState,
  postScore,
  putDisabled,
  putRecent,
  removeRemoteScore,
  requestVoice,
  resetRemoteScores,
} from "./game/remote";
import {
  pickLine,
  playUrl,
  readingMs,
  setKids,
  setMuted,
  setVolume,
  setNaughty,
  type Line,
} from "./audio/media";
import { verdictFor } from "./game/host";
import { refreshMusicVolume, startMusic, stopMusic } from "./audio/music";
import { musicPlaysOn } from "./audio/musicScreens";
import { sfx } from "./audio/sfx";
import { Admin } from "./screens/Admin";
import { Ceremony } from "./screens/Ceremony";
import { Attract } from "./screens/Attract";
import { Initials } from "./screens/Initials";
import { Kids } from "./screens/Kids";
import { Pick } from "./screens/Pick";
import { Results } from "./screens/Results";
import { Round } from "./screens/Round";
import { categoryLabel, isKids, type Category, type Question, type ScoreEntry } from "./types";

type Screen =
  | { name: "attract" }
  | { name: "pick" }
  | { name: "kids" }
  | {
      name: "round";
      category: Category;
      questions: Question[];
      config: RoundConfig;
      key: number;
    }
  | {
      name: "initials";
      category: Category;
      score: number;
      correct: number;
      total: number;
      verdict: Line;
      heading: string | null;
    }
  | { name: "results"; entry: ScoreEntry; champion: Line | null }
  | { name: "admin" }
  | { name: "ceremony"; mode: "nice" | "naughty" };

/** No touches for this long sends the kiosk back to the scoreboard. */
const IDLE_MS = 90_000;

export function App() {
  const [screen, setScreen] = useState<Screen>({ name: "attract" });
  const [scores, setScores] = useState<ScoreEntry[]>(() => loadScores());
  const [disabled, setDisabled] = useState<string[]>(() => loadDisabled());
  const [muted, setMutedState] = useState(() => loadMuted());
  const [heckles, setHeckles] = useState(() => loadHeckles());
  /** Name typed by the current player, so "Play again" pre-fills it. Cleared on the scoreboard. */
  const [lastName, setLastName] = useState("");

  useEffect(() => {
    setMuted(muted);
    refreshMusicVolume();
  }, [muted]);
  const [musicOn, setMusicOn] = useState(() => loadMusicOn());
  const toggleMusic = (on: boolean) => {
    saveMusicOn(on);
    setMusicOn(on);
  };
  const [volume, setVolumeState] = useState(() => loadVolume());
  useEffect(() => setVolume(volume), [volume]);

  // On start-up, load what the kiosk server saved to disk, and send it anything this browser saved
  // while the server was unreachable. Without the server the game runs on the browser's copy.
  useEffect(() => {
    void fetchState().then((remote) => {
      if (!remote) return;
      const local = loadScores();
      for (const e of missingFrom(remote.scores, local)) void postScore(e);
      const merged = mergeScores(remote.scores, local);
      saveScores(merged);
      setScores(merged);
      if (remote.disabled.length) {
        saveDisabled(remote.disabled);
        setDisabled(remote.disabled);
      } else if (loadDisabled().length) void putDisabled(loadDisabled());
      if (remote.recent.length) saveRecent(remote.recent);
    });
  }, []);
  // Nice/Naughty is chosen per player on the category screen (naughty needs a grown-up check) and
  // resets to Nice whenever the kiosk goes back to the scoreboard.
  const [naughty, setNaughtyState] = useState(false);
  useEffect(() => setNaughty(naughty), [naughty]);

  const home = useCallback(() => {
    setLastName("");
    setNaughtyState(false);
    setKids(false);
    setScreen({ name: "attract" });
  }, []);

  // Background music plays on the scoreboard and the menus, and fades out when a round starts.
  const musicWanted = musicOn && musicPlaysOn(screen.name);
  useEffect(() => {
    if (musicWanted) void startMusic();
    else stopMusic();
  }, [musicWanted]);

  // Idle reset (not in admin, so the host can take their time there).
  useEffect(() => {
    if (screen.name === "attract" || screen.name === "admin" || screen.name === "ceremony") return;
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
    const config = roundConfig(category);
    // Kids' Corner is always Nice and uses the kid-friendly Santa & elf lines.
    if (config.kids) {
      setNaughtyState(false);
      setNaughty(false);
    }
    setKids(config.kids);
    const questions = pickRound(
      playablePool(category, disabled),
      loadRecent(),
      config.length,
      Math.random,
      config.kids ? undefined : GROWN_UP_MIX,
    );
    void putRecent(pushRecent(questions.map((q) => q.id)));
    sfx.startup();
    setScreen({ name: "round", category, questions, config, key: Date.now() });
  };

  const goKids = () => {
    sfx.click();
    setScreen({ name: "kids" });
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
        {screen.name === "attract" && (
          <Attract
            scores={scores}
            onPlay={goPick}
            onKids={goKids}
            heckles={heckles}
          />
        )}
        {screen.name === "kids" && (
          <Kids
            onPick={startRound}
            onBack={home}
            available={(c) => playablePool(c, disabled).length}
          />
        )}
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
            config={screen.config}
            onQuit={home}
            onDone={(score, correct) => {
              const { line: verdict, heading } = verdictFor(
                correct,
                screen.questions.length,
                isKids(screen.category),
              );
              playUrl(verdict.url, undefined, readingMs(verdict.text));
              setScreen({
                name: "initials",
                category: screen.category,
                score,
                correct,
                total: screen.questions.length,
                verdict,
                heading,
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
            heading={screen.heading}
            lastName={lastName}
            onSave={(initials) => {
              setLastName(initials);
              const entry: ScoreEntry = {
                initials,
                category: screen.category,
                score: screen.score,
                correct: screen.correct,
                at: Date.now(),
              };
              const all = addScore(entry);
              setScores(all);
              void postScore(entry);
              // Have Santa and MC Jingles record lines with this name (if the PC is online).
              void requestVoice(initials, { kids: isKids(screen.category), naughty });
              // Taking #1 on a board (with someone to dethrone) sets off the champion alert.
              const champ = isNewChampion(all, entry);
              const champion = champ ? pickLine("santa", "champion") : null;
              if (!champion) sfx.fanfare();
              setScreen({ name: "results", entry, champion });
            }}
          />
        )}
        {screen.name === "results" && (
          <Results
            entry={screen.entry}
            champion={screen.champion}
            naughty={naughty}
            scores={scores}
            onDone={home}
            onAgain={() =>
              setScreen(isKids(screen.entry.category) ? { name: "kids" } : { name: "pick" })
            }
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
              void putDisabled(next);
            }}
            onRemoveScore={(entry) => {
              setScores(removeScore(entry));
              void removeRemoteScore(entry);
            }}
            onResetScores={() => {
              resetScores();
              setScores([]);
              void resetRemoteScores();
            }}
            music={musicOn}
            onToggleMusic={() => toggleMusic(!musicOn)}
            heckles={heckles}
            onToggleHeckles={() => {
              saveHeckles(!heckles);
              setHeckles(!heckles);
            }}
            onToggleMute={() => {
              saveMuted(!muted);
              setMutedState(!muted);
            }}
            onClose={home}
            onCeremony={(mode) => setScreen({ name: "ceremony", mode })}
          />
        )}
        {screen.name === "ceremony" && (
          <Ceremony scores={scores} mode={screen.mode} onDone={home} />
        )}
      </main>
      <Taskbar
        onStart={goPick}
        onSecret={() => setScreen({ name: "admin" })}
        task={taskLabel}
        volume={volume}
        muted={muted}
        onVolume={(v) => {
          saveVolume(v);
          setVolumeState(v);
        }}
        onMute={(m) => {
          saveMuted(m);
          setMutedState(m);
        }}
        naughty={naughty}
        music={musicOn}
        onMusic={toggleMusic}
      />
    </div>
  );
}
