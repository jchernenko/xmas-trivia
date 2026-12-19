import { afterEach, describe, expect, it, vi } from "vitest";
import clean from "../data/lines.json";
import naughty from "../data/lines-naughty.json";
import { pickLine, setNaughty, subtitle } from "./media";

afterEach(() => setNaughty(false));

describe("subtitle", () => {
  it("drops the voice's pause markers so they never show on screen", () => {
    expect(subtitle('Tickle Me Elmo incident. <break time="0.8s" /> So here\'s M C Jingles!')).toBe(
      "Tickle Me Elmo incident. So here's M C Jingles!",
    );
    expect(subtitle('Kidding!<break time="0.6s"/> ...Mostly.')).toBe("Kidding! ...Mostly.");
    expect(subtitle("No markers here.")).toBe("No markers here.");
  });
  it("no host line shows a marker", () => {
    setNaughty(true);
    for (let i = 0; i < 200; i++) expect(pickLine("santa", "streak").text).not.toContain("<");
  });
});

describe("pickLine", () => {
  it("uses clean lines by default", () => {
    for (let i = 0; i < 20; i++)
      expect(clean.elf.correct.map(subtitle)).toContain(pickLine("elf", "correct").text);
  });
  it("uses the naughty set when naughty mode is on", () => {
    setNaughty(true);
    for (let i = 0; i < 20; i++)
      expect(naughty.santa.intro.map(subtitle)).toContain(pickLine("santa", "intro").text);
  });
  it("naughty set covers every kind the clean set has", () => {
    for (const speaker of ["santa", "elf"] as const) {
      // Heckles only play on the scoreboard, which is always Nice, so they have no naughty version.
      const kinds = Object.keys(clean[speaker]).filter((k) => k !== "heckle");
      expect(Object.keys(naughty[speaker]).sort()).toEqual(kinds.sort());
    }
  });
});

describe("quipFor", () => {
  it("returns the nice or naughty quip for the current mode", async () => {
    const quips = (await import("../data/quips.json")).default as Record<
      string,
      { nice: string; naughty: string }
    >;
    const { quipFor } = await import("./media");
    const id = Object.keys(quips)[0];
    expect(quipFor(id)?.text).toBe(quips[id].nice);
    setNaughty(true);
    expect(quipFor(id)?.text).toBe(quips[id].naughty);
    expect(quipFor("no-such-question")).toBeUndefined();
  });
  it("every quip belongs to a real question", async () => {
    const quips = (await import("../data/quips.json")).default;
    const { ALL_QUESTIONS } = await import("../data");
    const ids = new Set(ALL_QUESTIONS.map((q) => q.id));
    for (const id of Object.keys(quips)) expect(ids.has(id), id).toBe(true);
  });
});

describe("heckles", () => {
  it("are always the clean lines, even if Naughty mode was left on", () => {
    setNaughty(true);
    for (let i = 0; i < 30; i++)
      expect(clean.elf.heckle.map(subtitle)).toContain(pickLine("elf", "heckle").text);
  });
});

describe("speaker speed", () => {
  it("Santa plays faster than recorded, the elf at normal speed", async () => {
    const { SPEAKER_RATE } = await import("./media");
    expect(SPEAKER_RATE.santa).toBeGreaterThan(1);
    expect(SPEAKER_RATE.elf).toBe(1);
    // Speeding up the singing would wreck the tune.
    expect(SPEAKER_RATE.singer).toBe(1);
  });
});

describe("playUrl when speech is stopped", () => {
  /** A stand-in for the browser's Audio: play() stays pending until the test settles it. */
  class FakeAudio {
    static last: FakeAudio;
    onended: (() => void) | null = null;
    onerror: (() => void) | null = null;
    playbackRate = 1;
    volume = 1;
    preservesPitch = true;
    reject!: (e: Error) => void;
    constructor(public src: string) {
      FakeAudio.last = this;
    }
    play() {
      return new Promise<void>((_, reject) => (this.reject = reject));
    }
    // Like a real browser: pausing before play() starts rejects the pending play().
    pause() {
      this.reject(new Error("AbortError: play() was interrupted by a call to pause()"));
    }
  }
  afterEach(() => vi.unstubAllGlobals());

  it("does not carry on to the next step when an answer cuts the line off", async () => {
    vi.stubGlobal("Audio", FakeAudio);
    const { playUrl, stopSpeech } = await import("./media");
    const done = vi.fn();
    playUrl("heads-up.mp3", done);
    stopSpeech();
    await new Promise((r) => setTimeout(r, 0));
    expect(done).not.toHaveBeenCalled();
  });

  it("does not carry on when a new line replaces it", async () => {
    vi.stubGlobal("Audio", FakeAudio);
    const { playUrl } = await import("./media");
    const done = vi.fn();
    playUrl("first.mp3", done);
    playUrl("second.mp3");
    await new Promise((r) => setTimeout(r, 0));
    expect(done).not.toHaveBeenCalled();
  });

  it("still carries on when a line plays to the end", async () => {
    vi.stubGlobal("Audio", FakeAudio);
    const { playUrl } = await import("./media");
    const done = vi.fn();
    playUrl("line.mp3", done);
    FakeAudio.last.onended?.();
    expect(done).toHaveBeenCalledOnce();
  });

  it("still carries on when a file fails to play on its own", async () => {
    vi.stubGlobal("Audio", FakeAudio);
    const { playUrl } = await import("./media");
    const done = vi.fn();
    playUrl("broken.mp3", done);
    FakeAudio.last.reject(new Error("NotSupportedError"));
    await new Promise((r) => setTimeout(r, 0));
    expect(done).toHaveBeenCalledOnce();
  });
});
