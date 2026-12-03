// Shared by the game (src/) and the kiosk server (server/): what a player name may be, and a
// family-friendly filter. Plain JS so Node can load it without a build step.
export const NAME_MAX = 10;

/** Uppercase letters with single spaces, apostrophes or hyphens between them. */
/** @param {string} raw @returns {string} */
export function cleanName(raw) {
  return raw.toUpperCase().replace(/\s+/g, " ").trim().slice(0, NAME_MAX).trim();
}

/** @param {string} name */
export const isValidName = (name) => /^[A-Z](?:[A-Z '-]{0,8}[A-Z])?$/.test(name);

// Blocked anywhere in the name once spaces and punctuation are squashed out ("F U C K", "SH-IT").
const NEVER = [
  "FUCK",
  "SHIT",
  "CUNT",
  "NIGG",
  "FAGG",
  "BITCH",
  "WHORE",
  "SLUT",
  "TWAT",
  "PUSSY",
  "PENIS",
  "VAGIN",
  "PORN",
  "DILDO",
  "JIZZ",
  "BOOB",
  "TITTY",
  "TITTIE",
  "NAZI",
  "RAPIST",
  "WANK",
];
// Blocked only as a whole word, because as part of a word they're innocent (CASSIE, HANCOCK, GRAPE).
const WORDS = [
  "ASS",
  "ASSES",
  "ASSHAT",
  "COCK",
  "COCKS",
  "FAG",
  "FAGS",
  "CUM",
  "TIT",
  "TITS",
  "SEX",
  "SEXY",
  "RAPE",
  "ANAL",
  "BALLS",
  "HOE",
  "HOES",
  "BUTT",
  "BUTTS",
  "POOP",
  "POO",
  "FART",
  "PEE",
  "CRAP",
  "DAMN",
  "HELL",
  "KKK",
];

/** @param {string} name @returns {boolean} */
export function isFamilyFriendly(name) {
  const squashed = name.replace(/[^A-Z]/g, "");
  if (NEVER.some((w) => squashed.includes(w))) return false;
  if (name.split(/[ '-]+/).some((w) => WORDS.includes(w))) return false;
  return true;
}

/** "MARY JO" -> "Mary Jo", "O'BRIEN" -> "O'Brien": how Santa should say it. @param {string} name */
export const speakableName = (name) =>
  name.toLowerCase().replace(/(^|[ '-])([a-z])/g, (_, sep, c) => sep + c.toUpperCase());
