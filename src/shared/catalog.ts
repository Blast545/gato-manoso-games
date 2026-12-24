// Every game on the site. The main page lists them, and the game server only
// opens rooms for the ones in GAMES. Adding a game: see docs/GAMES.md.

export interface GameInfo {
  title: string;
  /** One sentence for the main page. */
  blurb: string;
  players: string;
  /** Where this device keeps the solo game. Changing it loses saved games. */
  saveKey: string;
  speedKey: string;
}

export const GAMES = {
  smallworld: {
    title: 'Small World Underground',
    blurb: 'Lead odd races through the caves, and drop them when they run out of steam.',
    players: '2 to 5 players',
    saveKey: 'swu-save-v1',
    speedKey: 'swu-speed',
  },
  brass: {
    title: 'Brass: Birmingham',
    blurb: 'Build mills, canals and railways through the Industrial Revolution.',
    players: '2 to 4 players',
    saveKey: 'brass-save-v1',
    speedKey: 'brass-speed',
  },
  sierra: {
    title: 'Sierra Mansa',
    blurb: 'Grow a quiet valley hex by hex, and give its animals a home they like.',
    players: '1 to 4 players',
    saveKey: 'sierra-save-v1',
    speedKey: 'sierra-speed',
  },
  moonwrack: {
    title: 'Moonwrack',
    blurb: 'Race through a drowned city by lantern light, with a satchel of eight magical curios.',
    players: '2 to 4 players',
    saveKey: 'moonwrack-save-v1',
    speedKey: 'moonwrack-speed',
  },
  tickingpost: {
    title: 'The Ticking Post',
    blurb: 'Work the night shift together, and quiet each ticking parcel before midnight.',
    players: '2 to 5 players',
    saveKey: 'tickingpost-save-v1',
    speedKey: 'tickingpost-speed',
  },
  strandline: {
    title: 'Strandline',
    blurb: 'Build a rocky shore at low tide, join its pools, and settle what the sea left behind.',
    players: '1 to 4 players',
    saveKey: 'strandline-save-v1',
    speedKey: 'strandline-speed',
  },
} as const satisfies Record<string, GameInfo>;

export type GameId = keyof typeof GAMES;

export const GAME_IDS = Object.keys(GAMES) as GameId[];

export const isGameId = (value: unknown): value is GameId =>
  typeof value === 'string' && Object.hasOwn(GAMES, value);

/** Rooms, links and seats from before there were several games carry no name. */
export const FIRST_GAME: GameId = 'smallworld';

/** The address of a game, or of one of its online rooms. */
export const gamePath = (game: GameId, room?: string | null): string =>
  room ? `/${game}/?room=${room}` : `/${game}/`;
