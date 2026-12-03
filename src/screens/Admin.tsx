import { useMemo, useState } from "react";
import { Win } from "../components/Win";
import { ALL_QUESTIONS } from "../data";
import { categoryLabel, type ScoreEntry } from "../types";

const PIN = import.meta.env.VITE_ADMIN_PIN || "1225";

interface AdminProps {
  scores: ScoreEntry[];
  disabled: string[];
  muted: boolean;
  onToggleQuestion: (id: string) => void;
  onResetScores: () => void;
  onRemoveScore: (entry: ScoreEntry) => void;
  onToggleMute: () => void;
  heckles: boolean;
  onToggleHeckles: () => void;
  music: boolean;
  onToggleMusic: () => void;
  onClose: () => void;
  onCeremony: (mode: "nice" | "naughty") => void;
}

export function Admin(props: AdminProps) {
  const [pin, setPin] = useState("");
  const [unlocked, setUnlocked] = useState(false);

  if (!unlocked) {
    const press = (d: string) => {
      const next = (pin + d).slice(0, 4);
      setPin(next);
      if (next.length === 4) {
        if (next === PIN) setUnlocked(true);
        else setPin("");
      }
    };
    return (
      <div className="screen center">
        <Win title="Enter Password" icon="🔑" tone="navy" className="pin-win">
          <p className="slots">{"●".repeat(pin.length).padEnd(4, "○")}</p>
          <div className="pinpad">
            {"123456789".split("").map((d) => (
              <button key={d} className="btn key" onClick={() => press(d)}>
                {d}
              </button>
            ))}
            <button className="btn key" onClick={props.onClose}>
              ✕
            </button>
            <button className="btn key" onClick={() => press("0")}>
              0
            </button>
          </div>
        </Win>
      </div>
    );
  }
  return <AdminPanel {...props} />;
}

function AdminPanel({
  scores,
  disabled,
  muted,
  onToggleQuestion,
  onResetScores,
  onRemoveScore,
  onToggleMute,
  heckles,
  onToggleHeckles,
  music,
  onToggleMusic,
  onClose,
  onCeremony,
}: AdminProps) {
  const [filter, setFilter] = useState("");
  const [confirmReset, setConfirmReset] = useState(false);
  const shown = useMemo(() => {
    const f = filter.toLowerCase();
    return ALL_QUESTIONS.filter(
      (q) => !f || q.id.includes(f) || q.prompt.toLowerCase().includes(f),
    );
  }, [filter]);

  const exportScores = () => {
    const blob = new Blob([JSON.stringify(scores, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `trivia-scores-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  return (
    <div className="screen center">
      <Win
        title="Control Panel"
        icon="⚙️"
        tone="navy"
        className="admin-win"
        status={`${scores.length} scores saved · ${disabled.length} questions disabled`}
      >
        <div className="admin-actions">
          <button className="btn" onClick={onToggleMute}>
            {muted ? "🔇 Unmute" : "🔊 Mute"}
          </button>
          <button className="btn" onClick={() => onCeremony("nice")}>
            🎤 Awards ceremony (Nice)
          </button>
          <button className="btn danger" onClick={() => onCeremony("naughty")}>
            🎤 Awards ceremony (Naughty)
          </button>
          <button className="btn" onClick={onToggleMusic}>
            {music ? "🎵 Scoreboard music: ON" : "🎵 Scoreboard music: OFF"}
          </button>
          <button className="btn" onClick={onToggleHeckles}>
            {heckles ? "📣 Heckles: ON" : "🤫 Heckles: OFF"}
          </button>
          <button className="btn" onClick={exportScores}>
            💾 Export scores
          </button>
          {confirmReset ? (
            <button
              className="btn danger"
              onClick={() => {
                onResetScores();
                setConfirmReset(false);
              }}
            >
              Really wipe all scores?
            </button>
          ) : (
            <button className="btn" onClick={() => setConfirmReset(true)}>
              🗑️ Reset scores
            </button>
          )}
          <button className="btn" onClick={onClose}>
            Close
          </button>
        </div>
        <details className="admin-scores">
          <summary>🏆 Scores ({scores.length}): remove a rude or test name</summary>
          <ul className="qlist">
            {[...scores]
              .sort((a, b) => b.at - a.at)
              .map((e) => (
                <li key={`${e.at}-${e.initials}-${e.category}`}>
                  <button className="btn tiny" onClick={() => onRemoveScore(e)}>
                    Remove
                  </button>
                  <span className="qid">{e.initials}</span>
                  <span className="qcat">{categoryLabel(e.category)}</span>
                  <span className="qtext">{e.score} points</span>
                </li>
              ))}
          </ul>
        </details>
        <input
          className="field"
          placeholder="Find a question (id or text)…"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        />
        <ul className="qlist">
          {shown.map((q) => {
            const off = disabled.includes(q.id);
            return (
              <li key={q.id} className={off ? "off" : ""}>
                <button className="btn tiny" onClick={() => onToggleQuestion(q.id)}>
                  {off ? "Enable" : "Disable"}
                </button>
                <span className="qid">{q.id}</span>
                <span className="qcat">{categoryLabel(q.category)}</span>
                <span className="qtext">
                  {q.prompt} <em>→ {q.choices[q.answer]}</em>
                </span>
              </li>
            );
          })}
        </ul>
      </Win>
    </div>
  );
}
