// Fantasy names for every card and hero. Rules never read this file.
import { kindOf, type Card } from "./game";

export type HeroId = "knight" | "mage" | "thief" | "ranger";

export interface Hero {
  id: HeroId;
  title: string;
  name: string;
  blurb: string;
}

export const HEROES: Hero[] = [
  { id: "knight", title: "Knight", name: "Sir Aldric of the Marches", blurb: "Sworn to the last keep of the west. Trusts steel over luck." },
  { id: "mage", title: "Mage", name: "Ysolde of the Grey Tower", blurb: "Reads the old runes by staff-light. Spends nothing she need not." },
  { id: "thief", title: "Thief", name: "Wren Quickfingers", blurb: "Came for the dragon's hoard. Knows when to slip out a back door." },
  { id: "ranger", title: "Ranger", name: "Halvard of the North Wood", blurb: "Walked the wild roads for twenty winters. Reads every track." },
];

const RANK_MARK: Record<number, string> = { 11: "J", 12: "Q", 13: "K", 14: "A" };

export function rankMark(card: Card): string {
  return RANK_MARK[card.rank] ?? String(card.rank);
}

const BEASTS: Record<number, string> = {
  2: "Cave Rat", 3: "Bog Goblin", 4: "Marsh Kobold", 5: "Hill Wolf", 6: "Orc Raider",
  7: "Warg", 8: "Barrow Hound", 9: "Stone Troll", 10: "Ogre Chieftain",
  11: "Wyvern", 12: "Fen Hydra", 13: "Mountain Giant", 14: "Red Dragon",
};

const UNDEAD: Record<number, string> = {
  2: "Restless Bones", 3: "Crypt Bat", 4: "Ghoul", 5: "Skeleton Archer", 6: "Grave Wight",
  7: "Shade", 8: "Banshee", 9: "Vampire Thrall", 10: "Wraith",
  11: "Death Knight", 12: "Lich Queen", 13: "Necromancer King", 14: "Shadow Dragon",
};

const WEAPONS: Record<number, string> = {
  2: "Thief's Dirk", 3: "Hunting Knife", 4: "Ranger's Shortbow", 5: "Apprentice's Wand",
  6: "Footman's Mace", 7: "Yew Longbow", 8: "Dwarven Axe", 9: "Archmage's Staff", 10: "Dragonsbane",
};

const POTIONS: Record<number, string> = {
  2: "Sprig of Feverwort", 3: "Waybread", 4: "Healer's Poultice", 5: "Draught of Mending",
  6: "Elven Cordial", 7: "Blessed Spring Water", 8: "Phoenix Tear", 9: "Troll-blood Tonic", 10: "Elixir of Life",
};

export function cardName(card: Card): string {
  switch (card.suit) {
    case "clubs": return BEASTS[card.rank]!;
    case "spades": return UNDEAD[card.rank]!;
    case "diamonds": return WEAPONS[card.rank]!;
    case "hearts": return POTIONS[card.rank]!;
  }
}

/** The family a card belongs to, shown on its face. */
export function cardFamily(card: Card): string {
  switch (card.suit) {
    case "clubs": return "Beast";
    case "spades": return "Undead";
    case "diamonds": return "Weapon";
    case "hearts": return "Potion";
  }
}

/** "the Stone Troll", but proper names stand alone. */
export function the(card: Card): string {
  const name = cardName(card);
  return name === "Dragonsbane" || name === "Waybread" ? name : `the ${name}`;
}

export function isMonster(card: Card): boolean {
  return kindOf(card) === "monster";
}
