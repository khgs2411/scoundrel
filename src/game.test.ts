import { describe, expect, test } from "bun:test";
import {
  avoidRoom,
  buildDeck,
  canAvoid,
  canUseWeapon,
  kindOf,
  mulberry32,
  newGame,
  score,
  takeCard,
  type Card,
  type Suit,
} from "./game";

const c = (suit: Suit, rank: number): Card => ({ id: `${suit}-${rank}`, suit, rank });

describe("deck", () => {
  test("has 26 monsters, 9 weapons and 9 potions", () => {
    const deck = buildDeck();
    expect(deck).toHaveLength(44);
    expect(deck.filter((x) => kindOf(x) === "monster")).toHaveLength(26);
    expect(deck.filter((x) => kindOf(x) === "weapon").map((x) => x.rank)).toEqual([2, 3, 4, 5, 6, 7, 8, 9, 10]);
    expect(deck.filter((x) => kindOf(x) === "potion")).toHaveLength(9);
  });

  test("a seeded game deals the same room twice", () => {
    expect(newGame(mulberry32(7)).room).toEqual(newGame(mulberry32(7)).room);
  });
});

describe("rooms", () => {
  test("deals four cards and ends the turn after three are faced", () => {
    const g = newGame(undefined, [c("hearts", 2), c("diamonds", 3), c("diamonds", 4), c("clubs", 5), c("spades", 6), c("spades", 7), c("spades", 8)]);
    expect(g.room).toHaveLength(4);
    takeCard(g, "hearts-2");
    takeCard(g, "diamonds-3");
    takeCard(g, "diamonds-4");
    expect(g.room.map((x) => x.id)).toEqual(["clubs-5", "spades-6", "spades-7", "spades-8"]);
    expect(g.turn).toBe(2);
  });

  test("an avoided room goes to the bottom, and two rooms in a row cannot be avoided", () => {
    const deck = Array.from({ length: 8 }, (_, i) => c("clubs", i + 2));
    const g = newGame(undefined, deck);
    expect(canAvoid(g)).toBe(true);
    avoidRoom(g);
    expect(g.room.map((x) => x.rank)).toEqual([6, 7, 8, 9]);
    expect(g.dungeon.map((x) => x.rank)).toEqual([2, 3, 4, 5]);
    expect(canAvoid(g)).toBe(false);
  });

  test("a room cannot be avoided once a card is faced", () => {
    const g = newGame(undefined, [c("hearts", 2), c("clubs", 3), c("clubs", 4), c("clubs", 5), c("clubs", 6)]);
    takeCard(g, "hearts-2");
    expect(canAvoid(g)).toBe(false);
  });
});

describe("potions", () => {
  test("only the first potion of a turn heals, and never past 20", () => {
    const g = newGame(undefined, [c("clubs", 9), c("hearts", 5), c("hearts", 4), c("clubs", 2), c("clubs", 3)]);
    takeCard(g, "clubs-9", "bare");
    expect(g.hp).toBe(11);
    expect(takeCard(g, "hearts-5")).toMatchObject({ type: "heal", healed: 5 });
    expect(takeCard(g, "hearts-4")).toMatchObject({ type: "potion-wasted" });
    expect(g.hp).toBe(16);
  });
});

describe("weapons", () => {
  test("weapon reduces damage and then only strikes monsters of lower or equal value", () => {
    const g = newGame(undefined, [c("diamonds", 5), c("spades", 12), c("clubs", 12), c("spades", 13), c("clubs", 2)]);
    takeCard(g, "diamonds-5");
    takeCard(g, "spades-12", "weapon");
    expect(g.hp).toBe(13);
    expect(canUseWeapon(g, c("clubs", 12))).toBe(true);
    expect(canUseWeapon(g, c("spades", 13))).toBe(false);
    expect(() => takeCard(g, "spades-13", "weapon")).toThrow();
  });

  test("equipping a new weapon discards the old one and its slain monsters", () => {
    const g = newGame(undefined, [c("diamonds", 5), c("clubs", 3), c("diamonds", 8), c("clubs", 4), c("clubs", 2)]);
    takeCard(g, "diamonds-5");
    takeCard(g, "clubs-3", "weapon");
    expect(g.hp).toBe(20);
    takeCard(g, "diamonds-8");
    expect(g.weapon?.rank).toBe(8);
    expect(g.slain).toHaveLength(0);
    expect(g.discard.map((x) => x.id)).toEqual(["diamonds-5", "clubs-3"]);
  });
});

describe("ending and scoring", () => {
  test("dying scores minus every remaining monster", () => {
    const g = newGame(undefined, [c("spades", 14), c("clubs", 10), c("clubs", 3), c("hearts", 5), c("spades", 2)]);
    takeCard(g, "spades-14", "bare");
    takeCard(g, "clubs-10", "bare");
    expect(g.status).toBe("dead");
    expect(score(g)).toBe(0 - 3 - 2);
  });

  test("clearing the dungeon at full life on a potion adds the potion", () => {
    const g = newGame(undefined, [c("clubs", 2), c("diamonds", 2), c("clubs", 3), c("hearts", 7)]);
    takeCard(g, "diamonds-2");
    takeCard(g, "clubs-2", "weapon");
    takeCard(g, "clubs-3", "bare");
    expect(g.status).toBe("playing");
    takeCard(g, "hearts-7");
    expect(g.status).toBe("won");
    expect(g.hp).toBe(20);
    expect(score(g)).toBe(27);
  });

  test("clearing the dungeon otherwise scores remaining life", () => {
    const g = newGame(undefined, [c("clubs", 5), c("hearts", 2)]);
    takeCard(g, "clubs-5", "bare");
    takeCard(g, "hearts-2");
    expect(g.status).toBe("won");
    expect(score(g)).toBe(17);
  });
});
