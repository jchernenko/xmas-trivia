import { useEffect, useMemo, useState } from "react";
import { Speech } from "../components/Speech";
import { Win } from "../components/Win";
import {
  ceremonyLine,
  playEffect,
  playUrl,
  readingMs,
  stopSpeech,
  withSpeaker,
} from "../audio/media";
import { Confetti } from "../components/Confetti";
import { fetchVoice } from "../game/remote";
import { sfx } from "../audio/sfx";
import { buildAwards } from "../game/awards";
import type { ScoreEntry } from "../types";

const REVEAL_HOLD_MS = 5000;

/**
 * The North Pole Trivia Awards: Santa announces each award, a drumroll plays, the winner's
 * name appears big. Started from the admin panel; tap anywhere to skip ahead.
 */
export function Ceremony({
  scores,
  mode,
  onDone,
}: {
  scores: ScoreEntry[];
  mode: "nice" | "naughty";
  onDone: () => void;
}) {
  const awards = useMemo(() => buildAwards(scores), [scores]);
  const [step, setStep] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [burst, setBurst] = useState(0);
  const award = awards[step];
  const line = ceremonyLine(mode, award.key);

  const next = () => {
    stopSpeech();
    if (step + 1 >= awards.length) onDone();
    else {
      setRevealed(false);
      setStep((s) => s + 1);
    }
  };

  useEffect(() => {
    let t = 0;
    const reveal = () => {
      if (!award.winner) {
        t = window.setTimeout(next, 1500);
        return;
      }
      sfx.drumroll();
      // Look up Santa saying the winner's name while the drums roll.
      const callout = fetchVoice(award.winner.initials).then((l) => l.callout);
      t = window.setTimeout(() => {
        setRevealed(true);
        playEffect(award.key === "coal" ? "coal" : award.key === "overall" ? "grand" : "reveal");
        if (award.key !== "coal") setBurst((b) => b + 1);
        void callout.then((line) => {
          if (line) window.setTimeout(() => playUrl(withSpeaker({ ...line }).url), 500);
        });
        t = window.setTimeout(next, REVEAL_HOLD_MS);
      }, 1600);
    };
    playUrl(line?.url, reveal, line ? readingMs(line.text) : 0);
    return () => {
      window.clearTimeout(t);
      stopSpeech();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per award
  }, [step]);

  return (
    <div className="screen center" onClick={next}>
      <Confetti burst={burst} />
      <Win title="AWARDS.EXE" icon="🎤" tone="red" className="ceremony-win">
        <div className="ceremony-trophy">
          {award.key === "coal" ? "🪨" : award.key === "outro" ? "🎄" : "🏆"}
        </div>
        {line && <Speech line={line} big />}
        <div className={revealed ? "ceremony-winner shown" : "ceremony-winner"}>
          {award.winner && revealed && (
            <>
              <span className="ceremony-initials">{award.winner.initials}</span>
              <span className="ceremony-detail">{award.winner.detail}</span>
            </>
          )}
        </div>
        <p className="tap-next">
          Award {step + 1} of {awards.length} · tap to skip ▸
        </p>
      </Win>
    </div>
  );
}
