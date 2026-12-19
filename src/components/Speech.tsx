import type { Line } from "../audio/media";

const WHO = {
  santa: { icon: "🎅", name: "Santa" },
  elf: { icon: "🧝", name: "MC Jingles" },
  singer: { icon: "🎅🎵", name: "Santa (singing)" },
};

/** A subtitle for whatever Santa or the elf is saying (useful at a loud party, and the fallback
 *  when a line has no recording). */
export function Speech({ line, big = false }: { line: Line; big?: boolean }) {
  const who = WHO[line.speaker];
  return (
    <p className={`speech speech-${line.speaker}${big ? " big" : ""}`}>
      <span className="speech-who">
        {who.icon} {who.name}:
      </span>{" "}
      “{line.text.replaceAll("M C Jingles", "MC Jingles")}”
    </p>
  );
}
