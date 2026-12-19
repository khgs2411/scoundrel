// Scoundrel rules engine (Zach Gage & Kurt Bieg, v1.0, 2011). Pure and UI-free.

export type Suit = "clubs" | "spades" | "diamonds" | "hearts";
export type Kind = "monster" | "weapon" | "potion";

export interface Card {
  id: string;
  suit: Suit;
  /** 2..14 — Jack 11, Queen 12, King 13, Ace 14. */
  rank: number;
}

export type Status = "playing" | "won" | "dead";
export type FightMode = "weapon" | "bare";

export interface GameState {
  /** Index 0 is the top of the Dungeon. */
  dungeon: Card[];
  room: Card[];
  discard: Card[];
  weapon: Card | null;
  /** Monsters slain by the equipped weapon, oldest first. */
  slain: Card[];
  hp: number;
  maxHp: number;
  /** True when the previous room was avoided, so this one may not be. */
  avoidedLast: boolean;
  potionUsedThisTurn: boolean;
  takenThisTurn: number;
  lastCard: Card | null;
  status: Status;
  turn: number;
}

/** What happened when a card was faced, for the UI to narrate. */
export type Outcome =
  | { type: "equip"; card: Card; replaced: Card | null }
  | { type: "heal"; card: Card; healed: number }
  | { type: "potion-wasted"; card: Card }
  | { type: "fight"; card: Card; mode: FightMode; damage: number };

export const MAX_HP = 20;
export const ROOM_SIZE = 4;
export const PICKS_PER_ROOM = 3;

export function kindOf(card: Card): Kind {
  if (card.suit === "diamonds") return "weapon";
  if (card.suit === "hearts") return "potion";
  return "monster";
}

/** 44 cards: all clubs and spades, diamonds and hearts 2–10 (no red faces or red aces). */
export function buildDeck(): Card[] {
  const deck: Card[] = [];
  for (const suit of ["clubs", "spades", "diamonds", "hearts"] as Suit[]) {
    const top = suit === "clubs" || suit === "spades" ? 14 : 10;
    for (let rank = 2; rank <= top; rank++) deck.push({ id: `${suit}-${rank}`, suit, rank });
  }
  return deck;
}

export function shuffle<T>(items: T[], rng: () => number): T[] {
  const out = items.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

/** Small seeded PRNG so games and tests can be reproduced. */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function newGame(rng: () => number = Math.random, dungeon?: Card[]): GameState {
  const state: GameState = {
    dungeon: dungeon ? dungeon.slice() : shuffle(buildDeck(), rng),
    room: [],
    discard: [],
    weapon: null,
    slain: [],
    hp: MAX_HP,
    maxHp: MAX_HP,
    avoidedLast: false,
    potionUsedThisTurn: false,
    takenThisTurn: 0,
    lastCard: null,
    status: "playing",
    turn: 0,
  };
  startTurn(state);
  return state;
}

function startTurn(state: GameState): void {
  while (state.room.length < ROOM_SIZE && state.dungeon.length > 0) {
    state.room.push(state.dungeon.shift()!);
  }
  state.potionUsedThisTurn = false;
  state.takenThisTurn = 0;
  state.turn += 1;
  if (state.room.length === 0) state.status = "won";
}

export function canAvoid(state: GameState): boolean {
  return (
    state.status === "playing" &&
    !state.avoidedLast &&
    state.takenThisTurn === 0 &&
    state.room.length === ROOM_SIZE &&
    state.dungeon.length > 0
  );
}

/** Scoop the whole room to the bottom of the Dungeon and deal a fresh one. */
export function avoidRoom(state: GameState): void {
  if (!canAvoid(state)) throw new Error("This room cannot be avoided.");
  state.dungeon.push(...state.room);
  state.room = [];
  state.avoidedLast = true;
  startTurn(state);
}

/** A weapon may only strike monsters no stronger than the last one it slew. */
export function canUseWeapon(state: GameState, monster: Card): boolean {
  if (!state.weapon || kindOf(monster) !== "monster") return false;
  const last = state.slain[state.slain.length - 1];
  return !last || monster.rank <= last.rank;
}

export function weaponDamage(state: GameState, monster: Card): number {
  return Math.max(0, monster.rank - (state.weapon?.rank ?? 0));
}

/** Face one card of the room. `mode` is required for monsters. */
export function takeCard(state: GameState, cardId: string, mode?: FightMode): Outcome {
  if (state.status !== "playing") throw new Error("The game is over.");
  const index = state.room.findIndex((c) => c.id === cardId);
  if (index < 0) throw new Error("That card is not in the room.");
  const card = state.room[index]!;
  let outcome: Outcome;

  switch (kindOf(card)) {
    case "weapon": {
      const replaced = state.weapon;
      if (replaced) state.discard.push(replaced, ...state.slain);
      state.weapon = card;
      state.slain = [];
      outcome = { type: "equip", card, replaced };
      break;
    }
    case "potion": {
      state.discard.push(card);
      if (state.potionUsedThisTurn) {
        outcome = { type: "potion-wasted", card };
      } else {
        const before = state.hp;
        state.hp = Math.min(state.maxHp, state.hp + card.rank);
        state.potionUsedThisTurn = true;
        outcome = { type: "heal", card, healed: state.hp - before };
      }
      break;
    }
    case "monster": {
      if (!mode) throw new Error("Choose how to fight the monster.");
      if (mode === "weapon" && !canUseWeapon(state, card)) {
        throw new Error("Your weapon cannot strike this monster.");
      }
      const damage = mode === "weapon" ? weaponDamage(state, card) : card.rank;
      if (mode === "weapon") state.slain.push(card);
      else state.discard.push(card);
      state.hp = Math.max(0, state.hp - damage);
      outcome = { type: "fight", card, mode, damage };
      break;
    }
  }

  state.room.splice(index, 1);
  state.takenThisTurn += 1;
  state.lastCard = card;

  if (state.hp <= 0) {
    state.status = "dead";
  } else if (state.takenThisTurn >= PICKS_PER_ROOM || state.room.length === 0) {
    state.avoidedLast = false;
    startTurn(state);
  }
  return outcome;
}

/**
 * Dead: life (0) minus every monster still unfaced in the Dungeon and the room.
 * Survived: remaining life, plus the potion's value if life is full and the last card was a potion.
 */
export function score(state: GameState): number {
  if (state.status === "dead") {
    const remaining = [...state.dungeon, ...state.room]
      .filter((c) => kindOf(c) === "monster")
      .reduce((sum, c) => sum + c.rank, 0);
    return state.hp - remaining;
  }
  if (state.hp === state.maxHp && state.lastCard && kindOf(state.lastCard) === "potion") {
    return state.hp + state.lastCard.rank;
  }
  return state.hp;
}
