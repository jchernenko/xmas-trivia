/** Screens where the background music plays: the scoreboard and the menus around a game. It fades
 *  out when a round starts (Santa's intro, questions, clips) and stays off for the ceremony and admin. */
const MUSIC_SCREENS = ["attract", "pick", "kids", "initials", "results"] as const;

export const musicPlaysOn = (screen: string) =>
  (MUSIC_SCREENS as readonly string[]).includes(screen);
