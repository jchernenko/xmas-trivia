import { useCallback, useEffect, useRef, useState } from "react";
import { Win } from "../components/Win";
import { QUESTION_MS, scoreAnswer } from "../game/engine";
import { clipUrl, hostLineUrl, playUrl, stopSpeech, voiceUrl } from "../audio/media";
import { sfx } from "../audio/sfx";
import { categoryLabel, type Category, type Question } from "../types";

const FEEDBACK_MS = 4500;
const LETTERS = ["A", "B", "C", "D"];

type Phase = "listening" | "answering" | "feedback";

interface RoundProps {
  category: Category;
  questions: Question[];
  onDone: (score: number, correct: number) => void;
}

export function Round({ category, questions, onDone }: RoundProps) {
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>("listening");
  const [msLeft, setMsLeft] = useState(QUESTION_MS);
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [lastPoints, setLastPoints] = useState(0);
  const deadline = useRef(0);
  const answered = useRef(false);
  const q = questions[index];
  const audio =
    q.type === "voice"
      ? voiceUrl(q.id)
      : q.type === "clip" && q.audio
        ? clipUrl(q.audio)
        : undefined;
  // Voice questions with no recording yet fall back to showing the script on screen.
  const showScript = q.type === "voice" && !audio;

  const startAnswering = useCallback(() => {
    deadline.current = performance.now() + QUESTION_MS;
    setMsLeft(QUESTION_MS);
    setPhase("answering");
  }, []);

  // New question: play its audio (if any), then start the clock.
  useEffect(() => {
    setPicked(null);
    answered.current = false;
    setPhase("listening");
    if (audio) playUrl(audio, startAnswering);
    else startAnswering();
    return stopSpeech;
  }, [index, audio, startAnswering]);

  const answer = useCallback(
    (choice: number | null) => {
      if (answered.current) return;
      answered.current = true;
      const left = Math.max(0, deadline.current - performance.now());
      const isRight = choice === q.answer;
      const pts = scoreAnswer(isRight, left);
      setPicked(choice);
      setLastPoints(pts);
      setScore((s) => s + pts);
      if (isRight) setCorrect((c) => c + 1);
      setPhase("feedback");
      if (isRight) sfx.correct();
      else sfx.wrong();
      // Host reactions on about half the answers so they stay funny.
      if (Math.random() < 0.5) {
        window.setTimeout(() => playUrl(hostLineUrl(isRight ? "correct" : "wrong")), 400);
      }
    },
    [q],
  );

  // Countdown.
  useEffect(() => {
    if (phase !== "answering") return;
    const id = window.setInterval(() => {
      const left = Math.max(0, deadline.current - performance.now());
      setMsLeft(left);
      if (left <= 5000 && Math.ceil(left / 1000) !== Math.ceil((left + 100) / 1000)) sfx.tick();
      if (left <= 0) answer(null);
    }, 100);
    return () => window.clearInterval(id);
  }, [phase, answer]);

  const next = useCallback(() => {
    stopSpeech();
    if (index + 1 >= questions.length) onDone(score, correct);
    else setIndex((i) => i + 1);
  }, [index, questions.length, onDone, score, correct]);

  // Auto-advance after feedback.
  useEffect(() => {
    if (phase !== "feedback") return;
    const id = window.setTimeout(next, FEEDBACK_MS);
    return () => window.clearTimeout(id);
  }, [phase, next]);

  const segments = 20;
  const filled = Math.ceil((msLeft / QUESTION_MS) * segments);

  return (
    <div className="screen center">
      <Win
        title={`Question ${index + 1} of ${questions.length} — ${categoryLabel(category)}`}
        icon="❓"
        tone="red"
        className="round-win"
        status={
          <>
            <span>Score: {score}</span>
            <span>Correct: {correct}</span>
            <span>{phase === "answering" ? `${Math.ceil(msLeft / 1000)}s` : ""}</span>
          </>
        }
      >
        <div className="progress" aria-label="time left">
          {Array.from({ length: segments }, (_, i) => (
            <span
              key={i}
              className={i < (phase === "listening" ? segments : filled) ? "seg on" : "seg"}
            />
          ))}
        </div>

        <p className="prompt">{q.prompt}</p>

        {audio && (
          <div className="listen">
            <span className={phase === "listening" ? "speaker pulse" : "speaker"}>📢</span>
            <span>
              {phase === "listening" ? "Listen up..." : q.type === "clip" ? "Name that tune!" : ""}
            </span>
            {phase === "answering" && (
              <button className="btn" onClick={() => playUrl(audio)}>
                ↻ Replay
              </button>
            )}
          </div>
        )}
        {showScript && <blockquote className="notepad">{q.script}</blockquote>}

        <div className="answers">
          {q.choices.map((c, i) => {
            let cls = "btn answer";
            if (phase === "feedback") {
              if (i === q.answer) cls += " right";
              else if (i === picked) cls += " wrong";
              else cls += " dim";
            }
            return (
              <button
                key={i}
                className={cls}
                disabled={phase !== "answering"}
                onClick={() => answer(i)}
              >
                <span className="answer-letter">{LETTERS[i]}</span>
                {c}
              </button>
            );
          })}
        </div>

        {phase !== "feedback" && <div className="feedback placeholder" aria-hidden />}
        {phase === "feedback" && (
          <div className="feedback" onClick={next}>
            <strong className={picked === q.answer ? "ok" : "nope"}>
              {picked === q.answer
                ? `ALL THAT! +${lastPoints}`
                : picked === null
                  ? "TIME'S UP!"
                  : "AS IF! ✗"}
            </strong>
            {q.fact && <span className="fact">💡 {q.fact}</span>}
            <span className="tap-next">tap to continue ▸</span>
          </div>
        )}
      </Win>
    </div>
  );
}
