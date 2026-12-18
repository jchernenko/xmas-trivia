import { useEffect, useRef, useState } from "react";

interface TaskbarProps {
  onStart: () => void;
  /** Long-press the clock for 3 seconds to open the admin panel. */
  onSecret: () => void;
  task?: string;
  naughty?: boolean;
  volume: number;
  muted: boolean;
  onVolume: (v: number) => void;
  onMute: (m: boolean) => void;
  /** Background music on/off (same switch as the admin panel's). */
  music: boolean;
  onMusic: (on: boolean) => void;
}

const speakerIcon = (volume: number, muted: boolean) =>
  muted || volume === 0 ? "🔇" : volume < 0.34 ? "🔈" : volume < 0.67 ? "🔉" : "🔊";

export function Taskbar(props: TaskbarProps) {
  const { onStart, onSecret, task, naughty, volume, muted } = props;
  const [now, setNow] = useState(() => new Date());
  const [open, setOpen] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  const closeTimer = useRef<number | undefined>(undefined);

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 10_000);
    return () => window.clearInterval(id);
  }, []);

  // The volume window closes itself a few seconds after the last touch.
  const keepOpen = () => {
    window.clearTimeout(closeTimer.current);
    closeTimer.current = window.setTimeout(() => setOpen(false), 6000);
  };
  useEffect(() => () => window.clearTimeout(closeTimer.current), []);

  const press = () => {
    timer.current = window.setTimeout(onSecret, 3000);
  };
  const release = () => window.clearTimeout(timer.current);

  return (
    <nav className="taskbar" onClick={(e) => e.stopPropagation()}>
      <button className="btn start-btn" onClick={onStart}>
        <span className="start-logo">🎅</span> Start
      </button>
      {task && <span className="task-chip">{task}</span>}
      <span className="tray">
        {naughty && <span aria-label="Naughty mode on">😈</span>}
        <button
          className="tray-speaker"
          aria-label="Volume"
          aria-expanded={open}
          onClick={() => {
            setOpen((o) => !o);
            keepOpen();
          }}
        >
          {speakerIcon(volume, muted)}
        </button>
        <span
          className="tray-clock"
          onPointerDown={press}
          onPointerUp={release}
          onPointerLeave={release}
          onPointerCancel={release}
        >
          {now.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}
        </span>
      </span>
      {open && (
        <div className="volume-pop win" role="dialog" aria-label="Volume" onPointerDown={keepOpen}>
          <div className="volume-title">Volume</div>
          <div className="volume-pct">{muted ? "Muted" : `${Math.round(volume * 100)}%`}</div>
          <input
            id="volume-slider"
            className="volume-slider"
            type="range"
            min={0}
            max={100}
            step={5}
            value={Math.round(volume * 100)}
            aria-label="Volume level"
            onChange={(e) => {
              props.onVolume(Number(e.target.value) / 100);
              if (muted) props.onMute(false);
              keepOpen();
            }}
          />
          <label className="volume-mute">
            <input
              id="volume-mute"
              type="checkbox"
              checked={muted}
              onChange={(e) => {
                props.onMute(e.target.checked);
                keepOpen();
              }}
            />
            Mute
          </label>
          <label className="volume-mute">
            <input
              id="volume-music"
              type="checkbox"
              checked={props.music}
              onChange={(e) => {
                props.onMusic(e.target.checked);
                keepOpen();
              }}
            />
            Music
          </label>
        </div>
      )}
    </nav>
  );
}
