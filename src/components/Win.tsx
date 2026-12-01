import type { ReactNode } from "react";

interface WinProps {
  title: string;
  icon?: string;
  tone?: "red" | "green" | "navy";
  className?: string;
  status?: ReactNode;
  children: ReactNode;
}

/** A Windows-95-style window with a (decorative) title bar and optional status bar. */
export function Win({ title, icon, tone = "red", className = "", status, children }: WinProps) {
  return (
    <section className={`win ${className}`}>
      <header className={`win-title tone-${tone}`}>
        <span className="win-title-text">
          {icon && <span className="win-icon">{icon}</span>}
          {title}
        </span>
        <span className="win-controls" aria-hidden>
          <span>_</span>
          <span>□</span>
          <span>×</span>
        </span>
      </header>
      <div className="win-body">{children}</div>
      {status && <footer className="win-status">{status}</footer>}
    </section>
  );
}
