import { useEffect, useRef, useState } from "react";

interface TaskbarProps {
  onStart: () => void;
  /** Long-press the clock for 3 seconds to open the admin panel. */
  onSecret: () => void;
  task?: string;
  naughty?: boolean;
}

export function Taskbar({ onStart, onSecret, task, naughty }: TaskbarProps) {
  const [now, setNow] = useState(() => new Date());
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 10_000);
    return () => window.clearInterval(id);
  }, []);

  const press = () => {
    timer.current = window.setTimeout(onSecret, 3000);
  };
  const release = () => window.clearTimeout(timer.current);

  return (
    <nav className="taskbar">
      <button className="btn start-btn" onClick={onStart}>
        <span className="start-logo">🎅</span> Start
      </button>
      {task && <span className="task-chip">{task}</span>}
      <span
        className="tray"
        onPointerDown={press}
        onPointerUp={release}
        onPointerLeave={release}
        onPointerCancel={release}
      >
        {naughty && "😈 "}🔊 {now.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}
      </span>
    </nav>
  );
}
