// Hand-drawn SVG emblems, inked with currentColor so CSS sets their hue.
import type { Card } from "./game";
import type { HeroId } from "./content";

const svg = (body: string, label = "") =>
  `<svg viewBox="0 0 64 64" class="emblem" ${label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"'} fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;

const SWORD = `
  <path d="M32 5 L36 12 L36 40 L28 40 L28 12 Z" fill="currentColor" fill-opacity=".12"/>
  <path d="M32 12 L32 38"/>
  <path d="M20 41 Q32 46 44 41"/>
  <path d="M32 44 L32 54"/>
  <circle cx="32" cy="57" r="3"/>`;

const FLASK = `
  <path d="M27 6 H37 M28 6 V20 Q14 26 14 40 A18 18 0 0 0 50 40 Q50 26 36 20 V6"/>
  <path d="M16.5 40 A15.5 15.5 0 0 0 47.5 40 Q40 36 32 40 T16.5 40 Z" fill="currentColor" fill-opacity=".35" stroke="none"/>
  <circle cx="26" cy="46" r="2"/><circle cx="36" cy="50" r="1.5"/>`;

const SKULL = `
  <path d="M14 30 A18 18 0 0 1 50 30 Q50 40 44 43 V52 H20 V43 Q14 40 14 30 Z" fill="currentColor" fill-opacity=".1"/>
  <ellipse cx="24.5" cy="32" rx="5" ry="5.5" fill="currentColor"/>
  <ellipse cx="39.5" cy="32" rx="5" ry="5.5" fill="currentColor"/>
  <path d="M32 38 L29 44 H35 Z" fill="currentColor"/>
  <path d="M26 46 V52 M32 46 V52 M38 46 V52"/>`;

const CLAW = `
  <path d="M14 10 Q26 30 18 56"/>
  <path d="M28 6 Q40 30 32 58"/>
  <path d="M42 10 Q54 30 46 56"/>
  <path d="M10 22 L16 20 M24 18 L30 16 M38 22 L44 20" stroke-width="1.5"/>`;

const CROWN = `<path d="M20 9 L24 2 L28 7 L32 1 L36 7 L40 2 L44 9 Z" fill="currentColor" fill-opacity=".5" stroke-width="1.5"/>`;

const WINGS = `
  <path d="M8 26 Q2 12 10 4 Q12 16 20 20" stroke-width="2"/>
  <path d="M56 26 Q62 12 54 4 Q52 16 44 20" stroke-width="2"/>`;

export function cardEmblem(card: Card): string {
  switch (card.suit) {
    case "diamonds": return svg(SWORD);
    case "hearts": return svg(FLASK);
    case "clubs":
    case "spades": {
      const base = card.suit === "spades" ? SKULL : CLAW;
      const extra = card.rank === 14 ? WINGS : card.rank >= 11 ? CROWN : "";
      return svg(base + extra);
    }
  }
}

const HERO: Record<HeroId, string> = {
  knight: `
    <path d="M32 6 L52 12 V30 Q52 48 32 58 Q12 48 12 30 V12 Z" fill="currentColor" fill-opacity=".12"/>
    <path d="M32 14 V50 M20 26 H44"/>`,
  mage: `
    <path d="M32 4 L36 24 L56 28 L36 32 L32 52 L28 32 L8 28 L28 24 Z" fill="currentColor" fill-opacity=".15"/>
    <circle cx="32" cy="28" r="4"/><path d="M32 52 V60"/>`,
  thief: `
    <path d="M6 26 Q32 14 58 26 Q54 40 40 38 Q34 36 32 32 Q30 36 24 38 Q10 40 6 26 Z" fill="currentColor" fill-opacity=".15"/>
    <ellipse cx="20" cy="29" rx="5" ry="3" fill="currentColor"/><ellipse cx="44" cy="29" rx="5" ry="3" fill="currentColor"/>
    <path d="M44 44 L28 60 M40 46 L46 52"/>`,
  ranger: `
    <path d="M18 6 Q46 32 18 58"/>
    <path d="M18 6 L18 58" stroke-width="1.2"/>
    <path d="M12 32 H56 M50 26 L56 32 L50 38 M14 28 L10 32 L14 36"/>
    <path d="M44 10 Q52 12 54 20 Q46 20 44 10 Z" fill="currentColor" fill-opacity=".4"/>`,
};

export function heroEmblem(id: HeroId, label = ""): string {
  return svg(HERO[id], label);
}
