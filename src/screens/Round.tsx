import { useCallback, useEffect, useRef, useState } from "react";
import { Speech } from "../components/Speech";
import { Win } from "../components/Win";
import {
  BLIZZARD_MS,
  BLIZZARD_MULTIPLIER,
  fiftyFifty,
  isBlizzard,
  pickSnowball,
  scoreAnswer,
  SNOWBALL_MULTIPLIER,
  type RoundConfig,
} from "../game/engine";
import { LOW_TIME_MS, reactionFor, shouldHurry } from "../game/host";
import {
  choiceUrl,
  clipUrl,
  sceneUrl,
  pickLine,
  playUrl,
  promptUrl,
  readingMs,
  stopSpeech,
  voiceUrl,
  type Line,
} from "../audio/media";
import { sfx } from "../audio/sfx";
import { categoryLabel, type Category, type Question } from "../types";

const FEEDBACK_MIN_MS = 4000;
const LETTERS = ["A", "B", "C", "D"];

/** intro: Santa's welcome · listening: question audio playing (answers already allowed, clock not
 *  started) · answering: clock running · feedback: result, fact and a Santa/elf reaction. */
type Phase = "intro" | "listening" | "answering" | "feedback";

interface RoundProps {
  category: Category;
  questions: Question[];
  config: RoundConfig;
  onDone: (score: number, correct: number) => void;
  /** The player quit mid-round (after confirming): nothing is saved. */
  onQuit: () => void;
}

function questionAudio(q: Question) {
  if (q.type === "voice") return voiceUrl(q.id);
  if (q.type === "clip") return q.audio ? clipUrl(q.audio) : undefined;
  if (q.type === "scene") return sceneUrl(q.id);
  return promptUrl(q.id);
}

export function Round({ category, questions, config, onDone, onQuit }: RoundProps) {
  const QUESTION_MS = config.questionMs;
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>("intro");
  // The show opens with Santa introducing MC Jingles, then MC Jingles saying hello.
  const [intros] = useState(() => [pickLine("santa", "intro"), pickLine("elf", "intro")]);
  const [introStep, setIntroStep] = useState(0);
  const intro = intros[introStep];
  const [msLeft, setMsLeft] = useState(QUESTION_MS);
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [lastPoints, setLastPoints] = useState(0);
  const [reaction, setReaction] = useState<Line | null>(null);
  const [speechDone, setSpeechDone] = useState(true);
  const [minTimeUp, setMinTimeUp] = useState(false);
  /** Little Elves: which displayed answer MC Jingles is reading right now. */
  const [reading, setReading] = useState<number | null>(null);
  /** Which question is worth double (decided once per round). */
  const [snowball] = useState(() => pickSnowball(questions.length));
  /** Santa announcing the Snowball, shown while he says it. */
  const [announce, setAnnounce] = useState<Line | null>(null);
  /** Ask an Elf: used yet this round, and which displayed answers it took away. */
  const [lifelineUsed, setLifelineUsed] = useState(false);
  const [removed, setRemoved] = useState<number[]>([]);
  const [elfHelp, setElfHelp] = useState<Line | null>(null);
  /** The "quit this round?" pop-up is open: the clock is frozen and the round doesn't advance. */
  const [confirmQuit, setConfirmQuit] = useState(false);
  const pausedAt = useRef(0);
  const deadline = useRef(Infinity);
  const answered = useRef(false);
  /** The low-time moment has happened for this question (so the hurry line comes once at most). */
  const hurried = useRef(false);
  const streak = useRef({ right: 0, wrong: 0 });
  const q = questions[index];
  const isSnowball = index === snowball;
  // The Blizzard (the round's expert question, always last) gets more time and triple points.
  const blizzard = isBlizzard(q);
  const questionMs = blizzard ? BLIZZARD_MS : QUESTION_MS;
  const audio = questionAudio(q);
  // Voice questions with no recording yet fall back to showing the script on screen.
  const showScript = q.type === "voice" && !audio;

  const startAnswering = useCallback(() => {
    // Already answered while the voices were still going: the clock must not start.
    if (answered.current) return;
    setReading(null);
    deadline.current = performance.now() + questionMs;
    setMsLeft(questionMs);
    setPhase("answering");
  }, [questionMs]);

  // Santa opens the round (skippable). Subtitle-only if his audio isn't recorded yet.
  useEffect(() => {
    if (phase !== "intro") return;
    const last = introStep >= intros.length - 1;
    playUrl(
      intro.url,
      () => (last ? setPhase("listening") : setIntroStep((s) => s + 1)),
      readingMs(intro.text),
    );
    return stopSpeech;
  }, [phase, intro, introStep, intros.length]);

  // New question: play its audio, then start the clock.
  useEffect(() => {
    if (phase === "intro") return;
    setPicked(null);
    setReaction(null);
    setRemoved([]);
    setElfHelp(null);
    setAnnounce(null);
    answered.current = false;
    hurried.current = false;
    deadline.current = Infinity;
    setPhase("listening");
    // Once answered (or moved on), nothing still queued for this question may run: no more
    // voices, and above all no restarting the clock.
    let left = false;
    const over = () => left || answered.current;
    // Little Elves hear the question, then each answer (its button lights up as it's read).
    const choices =
      config.readChoices && q.choiceOrder
        ? q.choiceOrder.map((orig, shown) => ({ shown, url: choiceUrl(q.id, orig) }))
        : [];
    const readChoice = (i: number) => {
      if (over()) return;
      const c = choices[i];
      if (!c) return startAnswering();
      if (!c.url) return readChoice(i + 1);
      setReading(c.shown);
      playUrl(c.url, () => readChoice(i + 1));
    };
    const playAudio = () => {
      if (over()) return;
      if (audio) playUrl(audio, () => readChoice(0));
      else readChoice(0);
    };
    const readQuestion = () => {
      if (over()) return;
      setAnnounce(null);
      // Song clips: MC Jingles asks the question ("Name that tune!..."), then the song plays.
      if (q.type === "clip") playUrl(promptUrl(q.id), playAudio, readingMs(q.prompt));
      // Songs Santa describes: MC Jingles explains what's coming first.
      else if (q.type === "voice") {
        const heads = pickLine("elf", "describe");
        setAnnounce(heads);
        playUrl(
          heads.url,
          () => {
            if (over()) return;
            setAnnounce(null);
            playAudio();
          },
          readingMs(heads.text),
        );
      } else playAudio();
    };
    // The Snowball gets Santa's announcement (and a snowy banner) before the question is read.
    if (index === snowball || isBlizzard(q)) {
      const line = pickLine("santa", isBlizzard(q) ? "blizzard" : "snowball");
      setAnnounce(line);
      sfx.startup();
      playUrl(line.url, readQuestion, readingMs(line.text));
    } else readQuestion();
    return () => {
      left = true;
      stopSpeech();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- run once per question, not per phase
  }, [index, phase === "intro"]);

  const answer = useCallback(
    (choice: number | null) => {
      if (answered.current) return;
      answered.current = true;
      stopSpeech();
      // Answering while the question is still being read earns the full speed bonus.
      const left = Math.min(questionMs, Math.max(0, deadline.current - performance.now()));
      const isRight = choice === q.answer;
      setReading(null);
      const pts =
        scoreAnswer(isRight, left, questionMs) *
        (isSnowball ? SNOWBALL_MULTIPLIER : blizzard ? BLIZZARD_MULTIPLIER : 1);
      setElfHelp(null);
      setPicked(choice);
      setLastPoints(pts);
      setScore((s) => s + pts);
      if (isRight) setCorrect((c) => c + 1);
      streak.current = isRight
        ? { right: streak.current.right + 1, wrong: 0 }
        : { right: 0, wrong: streak.current.wrong + 1 };
      if (isRight) sfx.correct();
      else sfx.wrong();

      const line = reactionFor({
        questionId: q.id,
        index,
        isRight,
        timedOut: choice === null,
        total: questions.length,
        ...streak.current,
      });
      setReaction(line);
      setMinTimeUp(false);
      setSpeechDone(!line);
      setPhase("feedback");
      if (line) {
        window.setTimeout(
          () => playUrl(line.url, () => setSpeechDone(true), readingMs(line.text)),
          450,
        );
      }
    },
    [q, index, questions.length, questionMs, isSnowball, blizzard],
  );

  // Countdown (frozen while the quit pop-up is open).
  useEffect(() => {
    if (phase !== "answering" || confirmQuit) return;
    const id = window.setInterval(() => {
      const left = Math.max(0, deadline.current - performance.now());
      setMsLeft(left);
      if (left <= LOW_TIME_MS && Math.ceil(left / 1000) !== Math.ceil((left + 100) / 1000))
        sfx.tick();
      // Running low: sometimes MC Jingles hurries them along (once per question).
      if (left <= LOW_TIME_MS && left > 0 && !hurried.current) {
        hurried.current = true;
        if (shouldHurry(blizzard)) {
          const line = pickLine("elf", "hurry");
          setAnnounce(line);
          playUrl(line.url, () => setAnnounce(null), readingMs(line.text));
        }
      }
      if (left <= 0) answer(null);
    }, 100);
    return () => window.clearInterval(id);
  }, [phase, answer, confirmQuit, blizzard]);

  const openQuit = () => {
    sfx.click();
    pausedAt.current = performance.now();
    setConfirmQuit(true);
  };
  // Keep playing: the clock picks up with the time it had left.
  const keepPlaying = () => {
    sfx.click();
    if (Number.isFinite(deadline.current)) deadline.current += performance.now() - pausedAt.current;
    setConfirmQuit(false);
  };
  const quit = () => {
    stopSpeech();
    sfx.click();
    onQuit();
  };
  const quitDialog = confirmQuit && (
    <div className="quit-overlay" role="dialog" aria-modal="true" aria-label="Quit this round?">
      <Win title="QUIT.EXE" icon="🚪" tone="navy" className="quit-win">
        <p className="quit-text">
          🎅 Leaving already?
          <br />
          Your score for this round won't count.
        </p>
        <div className="row-end">
          <button className="btn" onClick={keepPlaying}>
            Keep playing
          </button>
          <button className="btn danger" onClick={quit}>
            Quit round
          </button>
        </div>
      </Win>
    </div>
  );

  // Ask an Elf (once per round, while the clock runs): two wrong answers disappear.
  const askElf = () => {
    if (lifelineUsed || phase !== "answering") return;
    setLifelineUsed(true);
    setRemoved(fiftyFifty(q.answer, q.choices.length));
    const line = pickLine("elf", "lifeline");
    setElfHelp(line);
    sfx.click();
    playUrl(line.url);
  };

  const next = useCallback(() => {
    stopSpeech();
    if (index + 1 >= questions.length) onDone(score, correct);
    else setIndex((i) => i + 1);
  }, [index, questions.length, onDone, score, correct]);

  // Auto-advance once the fact has been up a few seconds and Santa/the elf has finished talking.
  useEffect(() => {
    if (phase !== "feedback") return;
    const id = window.setTimeout(() => setMinTimeUp(true), FEEDBACK_MIN_MS);
    return () => window.clearTimeout(id);
  }, [phase, index]);
  useEffect(() => {
    if (phase === "feedback" && minTimeUp && speechDone && !confirmQuit) {
      const id = window.setTimeout(next, 600);
      return () => window.clearTimeout(id);
    }
  }, [phase, minTimeUp, speechDone, next, confirmQuit]);

  if (phase === "intro") {
    return (
      <div className="screen center">
        <Win
          title={intro.speaker === "santa" ? "SANTA.EXE" : "MC_JINGLES.EXE"}
          icon={intro.speaker === "santa" ? "🎅" : "🧝"}
          tone="green"
          className="intro-win"
        >
          <div className="intro-santa" key={introStep}>
            {intro.speaker === "santa" ? "🎅" : "🧝"}
          </div>
          <Speech line={intro} big />
          <div className="row-end">
            <button className="btn" onClick={openQuit}>
              ✕ Quit
            </button>
            <button className="btn" onClick={() => setPhase("listening")}>
              Skip ▸
            </button>
          </div>
        </Win>
        {quitDialog}
      </div>
    );
  }

  const segments = 20;
  const filled = Math.ceil((msLeft / questionMs) * segments);
  const listening = phase === "listening";
  // Last few seconds: the bar goes red and pulses, with a big countdown on it.
  const low = phase === "answering" && msLeft > 0 && msLeft <= LOW_TIME_MS;

  return (
    <div className="screen center">
      <Win
        title={`Question ${index + 1} of ${questions.length} — ${categoryLabel(category)}${category === "mixtape" ? ` · ${categoryLabel(q.category)}` : ""}`}
        icon="❓"
        tone="red"
        className={
          blizzard ? "round-win blizzard" : isSnowball ? "round-win snowball" : "round-win"
        }
        status={
          <>
            <span>Score: {score}</span>
            <span>Correct: {correct}</span>
            <span>
              {phase === "answering"
                ? `${Math.ceil(msLeft / 1000)}s`
                : listening && q.type === "mc" && audio
                  ? "🧝 MC Jingles is reading…"
                  : ""}
            </span>
          </>
        }
      >
        <div className={low ? "progress low" : "progress"} aria-label="time left">
          {Array.from({ length: segments }, (_, i) => (
            <span key={i} className={i < (listening ? segments : filled) ? "seg on" : "seg"} />
          ))}
          {low && (
            <span className="low-count" aria-live="assertive">
              ⏰ {Math.ceil(msLeft / 1000)}
            </span>
          )}
        </div>

        {isSnowball && <div className="snowball-banner">❄️ SNOWBALL! DOUBLE POINTS ❄️</div>}
        {blizzard && (
          <div className="snowball-banner blizzard-banner">
            🌨️ BLIZZARD! FINAL QUESTION · TRIPLE POINTS 🌨️
          </div>
        )}
        {announce && <Speech line={announce} />}
        <p className="prompt">{q.prompt}</p>

        {/* Song clips: once answered, reveal the song (the question may only ask for the artist). */}
        {phase === "feedback" && q.type === "clip" && q.clip ? (
          <div className="listen song-reveal">
            <span className="speaker">🎵</span>
            <span>
              <strong>{q.clip.title}</strong> · {q.clip.artist}
            </span>
          </div>
        ) : (
          audio &&
          q.type !== "mc" && (
            <div className="listen">
              <span className={listening ? "speaker pulse" : "speaker"}>
                {q.type === "scene" ? "🎭" : "📢"}
              </span>
              <span>
                {q.type === "scene"
                  ? listening
                    ? "The North Pole Players present…"
                    : "Name that movie!"
                  : listening
                    ? "Listen up…"
                    : q.type === "clip"
                      ? "Name that tune!"
                      : ""}
              </span>
              {phase === "answering" && (
                <button className="btn" onClick={() => playUrl(audio)}>
                  ↻ Replay
                </button>
              )}
            </div>
          )
        )}
        {showScript && <blockquote className="notepad">{q.script}</blockquote>}

        <div className="answers">
          {q.choices.map((c, i) => {
            const gone = removed.includes(i);
            let cls = reading === i ? "btn answer reading" : "btn answer";
            if (gone) cls += " gone";
            if (phase === "feedback") {
              if (i === q.answer) cls += " right";
              else if (i === picked) cls += " wrong";
              else cls += " dim";
            }
            return (
              <button
                key={i}
                className={cls}
                disabled={phase === "feedback" || gone}
                onClick={() => answer(i)}
              >
                <span className="answer-letter">{LETTERS[i]}</span>
                {c}
              </button>
            );
          })}
        </div>

        {phase !== "feedback" && (
          <div className="lifeline-row">
            <button
              className="btn lifeline"
              disabled={lifelineUsed || phase !== "answering"}
              onClick={askElf}
            >
              🧝 {lifelineUsed ? "Elf used" : "Ask an Elf (50/50)"}
            </button>
            {elfHelp && <Speech line={elfHelp} />}
            <button className="btn quit-btn" onClick={openQuit}>
              ✕ Quit
            </button>
          </div>
        )}
        {phase !== "feedback" && <div className="feedback placeholder" aria-hidden />}
        {phase === "feedback" && (
          <div className="feedback" onClick={next}>
            <strong className={picked === q.answer ? "ok" : "nope"}>
              {picked === q.answer
                ? `${isSnowball ? "SNOWBALL!" : blizzard ? "BLIZZARD!" : "ALL THAT!"} +${lastPoints}`
                : picked === null
                  ? "TIME'S UP!"
                  : "AS IF! ✗"}
            </strong>
            {q.fact && <span className="fact">💡 {q.fact}</span>}
            {reaction && <Speech line={reaction} />}
            <span className="tap-next">tap to continue ▸</span>
          </div>
        )}
      </Win>
      {quitDialog}
    </div>
  );
}
