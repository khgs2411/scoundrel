import {
  avoidRoom, canAvoid, canUseWeapon, kindOf, newGame, score, takeCard, weaponDamage,
  PICKS_PER_ROOM, type Card, type FightMode, type GameState, type Outcome,
} from "./game";
import { HEROES, cardFamily, cardName, rankMark, the, type Hero, type HeroId } from "./content";
import { cardEmblem, heroEmblem } from "./emblems";

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const BEST_KEY = "scoundrel.best";
const HERO_KEY = "scoundrel.hero";

let game: GameState | null = null;
let hero: Hero = HEROES[0]!;
let pendingMonster: string | null = null;
let shownIds = new Set<string>();
let entries: { text: string; tone: string }[] = [];

const reduceMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// ---------- Chronicle ----------

function log(text: string, tone = "") {
  entries.unshift({ text, tone });
  entries = entries.slice(0, 80);
}

function narrate(o: Outcome, g: GameState) {
  switch (o.type) {
    case "equip":
      log(o.replaced
        ? `You cast aside ${the(o.replaced)} and take up ${the(o.card)} (${o.card.rank}).`
        : `You take up ${the(o.card)} (${o.card.rank}).`, "weapon");
      break;
    case "heal":
      log(o.healed > 0 ? `You drink ${the(o.card)} and recover ${o.healed} life.` : `You drink ${the(o.card)}, but your wounds are already closed.`, "heal");
      break;
    case "potion-wasted":
      log(`${capital(the(o.card))} spills to the floor. One potion per room is all the body can take.`, "muted");
      break;
    case "fight": {
      const foe = capital(the(o.card));
      if (o.mode === "weapon") {
        const w = the(g.weapon!);
        log(o.damage === 0 ? `${foe} falls to ${w} without landing a blow.` : `${foe} falls to ${w}, but wounds you for ${o.damage}.`, "fight");
      } else {
        log(`You wrestle ${the(o.card)} barehanded and lose ${o.damage} life.`, "hurt");
      }
    }
  }
}

const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

// ---------- Rendering ----------

function cardNote(g: GameState, card: Card): string {
  switch (kindOf(card)) {
    case "potion":
      if (g.potionUsedThisTurn) return "Wasted this room";
      return g.hp === g.maxHp ? "Life is full" : `Heals ${Math.min(card.rank, g.maxHp - g.hp)}`;
    case "weapon":
      return g.weapon ? `Replaces ${g.weapon.rank}` : "Equip";
    case "monster":
      if (canUseWeapon(g, card)) return `Strike −${weaponDamage(g, card)}`;
      return `Bare hands −${card.rank}`;
  }
}

function cardFace(card: Card, extra = ""): string {
  return `
    <span class="card-family">${cardFamily(card)}</span>
    <span class="card-rank" aria-hidden="true">${rankMark(card)}</span>
    <span class="card-art">${cardEmblem(card)}</span>
    <span class="card-name">${cardName(card)}</span>
    ${extra}`;
}

function cardClasses(card: Card): string {
  return `card card-${kindOf(card)} card-${card.suit}`;
}

function renderRoom(g: GameState) {
  const list = $("room-cards");
  const playing = g.status === "playing";
  const fresh = g.room.filter((c) => !shownIds.has(c.id));
  list.innerHTML = g.room.map((card, i) => {
    const note = playing ? cardNote(g, card) : "";
    const dealt = fresh.includes(card) && !reduceMotion() ? ` is-dealt" style="--deal:${fresh.indexOf(card)}` : "";
    const selected = pendingMonster === card.id ? " is-selected" : "";
    const label = `${cardName(card)}, ${cardFamily(card).toLowerCase()} worth ${card.rank}. ${note}.`;
    return `<li><button type="button" class="${cardClasses(card)}${selected}${dealt}" data-id="${card.id}"
      aria-label="${label}" ${playing ? "" : "disabled"} aria-keyshortcuts="${i + 1}">
      ${cardFace(card, `<span class="card-note">${note}</span><kbd class="card-key">${i + 1}</kbd>`)}
    </button></li>`;
  }).join("");
  shownIds = new Set(g.room.map((c) => c.id));
}

function renderEncounter(g: GameState) {
  const box = $("encounter");
  const card = g.room.find((c) => c.id === pendingMonster);
  if (!card || g.status !== "playing") {
    box.hidden = true;
    box.innerHTML = "";
    return;
  }
  const usable = canUseWeapon(g, card);
  const last = g.slain[g.slain.length - 1];
  let weaponLine = "";
  if (g.weapon && usable) {
    const dmg = weaponDamage(g, card);
    weaponLine = `<button type="button" class="btn btn-gilt" data-fight="weapon"><kbd>W</kbd> Strike with ${cardName(g.weapon)}, lose ${dmg}</button>`;
  } else if (g.weapon && last) {
    weaponLine = `<p class="encounter-note">${capital(the(g.weapon))} last slew a ${rankMark(last)} and is too dull for a ${rankMark(card)}.</p>`;
  } else {
    weaponLine = `<p class="encounter-note">You carry no weapon.</p>`;
  }
  box.hidden = false;
  box.innerHTML = `
    <p class="encounter-title">${capital(the(card))} bars the way.</p>
    ${weaponLine}
    <div class="encounter-actions">
      <button type="button" class="btn btn-blood" data-fight="bare"><kbd>B</kbd> Fight barehanded, lose ${card.rank}</button>
      <button type="button" class="btn btn-quiet" data-fight="cancel"><kbd>Esc</kbd> Step back</button>
    </div>`;
}

function renderArmory(g: GameState) {
  const el = $("armory");
  if (!g.weapon) {
    el.innerHTML = `<p class="empty">Bare hands. Face a weapon in a room to take it up.</p>`;
    return;
  }
  const last = g.slain[g.slain.length - 1];
  const reach = last ? `Strikes foes of ${rankMark(last)} or lower` : "Unblooded: strikes any foe";
  el.innerHTML = `
    <div class="${cardClasses(g.weapon)} card-small" aria-label="${cardName(g.weapon)}, weapon worth ${g.weapon.rank}">
      ${cardFace(g.weapon)}
    </div>
    <ol class="slain" aria-label="Monsters slain by this weapon">
      ${g.slain.map((c, i) => `<li class="${cardClasses(c)} card-small card-slain" style="--i:${i}" aria-label="${cardName(c)}, ${c.rank}">${cardFace(c)}</li>`).join("")}
    </ol>
    <p class="reach">${reach}</p>`;
}

function renderLife(g: GameState) {
  $("life-value").textContent = String(g.hp);
  $("life-track").innerHTML = Array.from({ length: g.maxHp }, (_, i) => `<i class="${i < g.hp ? "on" : ""}"></i>`).join("");
  $("life").classList.toggle("is-low", g.hp <= 6);
}

function renderHint(g: GameState) {
  const flee = $<HTMLButtonElement>("btn-flee");
  flee.disabled = !canAvoid(g);
  let hint: string;
  if (g.status !== "playing") hint = g.status === "won" ? "The dungeon is cleared." : "Your descent has ended.";
  else if (g.dungeon.length === 0 && g.room.length <= PICKS_PER_ROOM - g.takenThisTurn) hint = "The last cards of the dungeon. Face them all.";
  else {
    const left = PICKS_PER_ROOM - g.takenThisTurn;
    hint = `Face ${left} more ${left === 1 ? "card" : "cards"}; the last one waits for the next room.`;
    if (g.avoidedLast && g.takenThisTurn === 0) hint += " You fled the last room, so this one must be faced.";
  }
  $("hint").textContent = hint;
}

function render() {
  if (!game) return;
  const g = game;
  renderLife(g);
  renderRoom(g);
  renderEncounter(g);
  renderArmory(g);
  renderHint(g);
  $("room-number").textContent = String(g.turn);
  $("dungeon-count").textContent = String(g.dungeon.length);
  $("dungeon-stack").classList.toggle("is-empty", g.dungeon.length === 0);
  $("discard-count").textContent = String(g.discard.length);
  $("discard-stack").classList.toggle("is-empty", g.discard.length === 0);
  $("chronicle").innerHTML = entries.map((e) => `<li class="${e.tone}">${e.text}</li>`).join("");
  renderBest();
}

function renderBest() {
  const best = localStorage.getItem(BEST_KEY);
  $("best").textContent = best === null ? "" : `Best score ${best}`;
}

function pulse(className: string) {
  const el = $("life");
  el.classList.remove("is-hit", "is-healed");
  void el.offsetWidth;
  el.classList.add(className);
}

function focusRoom(index = 0) {
  const cards = $("room-cards").querySelectorAll<HTMLButtonElement>("button.card");
  (cards[Math.min(index, cards.length - 1)] ?? $("btn-flee")).focus();
}

// ---------- Actions ----------

function face(cardId: string) {
  if (!game || game.status !== "playing") return;
  const card = game.room.find((c) => c.id === cardId);
  if (!card) return;
  if (kindOf(card) === "monster") {
    pendingMonster = cardId;
    render();
    ($("encounter").querySelector<HTMLButtonElement>("button[data-fight]") ?? undefined)?.focus();
    return;
  }
  resolve(cardId);
}

function resolve(cardId: string, mode?: FightMode) {
  if (!game) return;
  const g = game;
  const index = g.room.findIndex((c) => c.id === cardId);
  const turnBefore = g.turn;
  const outcome = takeCard(g, cardId, mode);
  pendingMonster = null;
  narrate(outcome, g);
  if (outcome.type === "fight" && outcome.damage > 0) pulse("is-hit");
  if (outcome.type === "heal" && outcome.healed > 0) pulse("is-healed");
  if (g.turn !== turnBefore && g.status === "playing") log(`You press deeper. Room ${g.turn} opens before you.`, "room");
  render();
  if (g.status !== "playing") finish();
  else focusRoom(g.turn !== turnBefore ? 0 : index);
}

function flee() {
  if (!game || !canAvoid(game)) return;
  pendingMonster = null;
  avoidRoom(game);
  log(`${hero.name.split(" ")[0]} slips away. The room's dangers sink to the bottom of the dungeon. Room ${game.turn} opens.`, "room");
  render();
  focusRoom(0);
}

function finish() {
  if (!game) return;
  const s = score(game);
  const prev = localStorage.getItem(BEST_KEY);
  const isBest = prev !== null && s > Number(prev);
  if (prev === null || isBest) localStorage.setItem(BEST_KEY, String(s));
  const first = hero.name.split(" ")[0];
  if (game.status === "won") {
    $("end-title").textContent = "Daylight";
    $("end-text").textContent = `${hero.name} climbs out of the dungeon with ${game.hp} life and a story nobody will believe.`;
    log(`${first} walks out into the light.`, "room");
  } else {
    $("end-title").textContent = "Fallen in the deep";
    $("end-text").textContent = `${hero.name} falls with ${game.dungeon.length + game.room.length} cards still unturned. Their monsters count against you.`;
    log(`${first} falls. The dungeon keeps its secrets.`, "hurt");
  }
  $("end-score").innerHTML = `Score <strong>${s}</strong>${isBest ? `<span class="end-best">New best</span>` : ""}`;
  render();
  $<HTMLDialogElement>("dlg-end").showModal();
}

function start(id: HeroId) {
  hero = HEROES.find((h) => h.id === id) ?? HEROES[0]!;
  localStorage.setItem(HERO_KEY, hero.id);
  game = newGame();
  pendingMonster = null;
  shownIds = new Set();
  entries = [];
  log(`${hero.name} lights a torch and descends. Room 1 opens before you.`, "room");
  $("hero-emblem").innerHTML = heroEmblem(hero.id);
  $("hero-name").textContent = hero.name;
  $("hero-class").textContent = hero.title;
  render();
  focusRoom(0);
}

// ---------- Wiring ----------

function buildHeroPicker() {
  const saved = localStorage.getItem(HERO_KEY) ?? "knight";
  $("hero-pick").insertAdjacentHTML("beforeend", HEROES.map((h) => `
    <label class="hero-option">
      <input type="radio" name="hero" value="${h.id}" ${h.id === saved ? "checked" : ""} />
      <span class="hero-option-emblem">${heroEmblem(h.id)}</span>
      <span class="hero-option-title">${h.title}</span>
      <span class="hero-option-name">${h.name}</span>
      <span class="hero-option-blurb">${h.blurb}</span>
    </label>`).join(""));
}

function selectedHero(): HeroId {
  const input = document.querySelector<HTMLInputElement>('input[name="hero"]:checked');
  return (input?.value as HeroId) ?? "knight";
}

function anyDialogOpen() {
  return document.querySelector("dialog[open]") !== null;
}

function init() {
  buildHeroPicker();
  const startDlg = $<HTMLDialogElement>("dlg-start");
  const rulesDlg = $<HTMLDialogElement>("dlg-rules");
  const endDlg = $<HTMLDialogElement>("dlg-end");

  startDlg.addEventListener("close", () => {
    if (startDlg.returnValue === "start" || !game) start(selectedHero());
    startDlg.returnValue = "";
  });
  endDlg.addEventListener("close", () => {
    if (endDlg.returnValue === "again") startDlg.showModal();
    endDlg.returnValue = "";
  });

  $("btn-new").addEventListener("click", () => startDlg.showModal());
  $("btn-rules").addEventListener("click", () => rulesDlg.showModal());
  $("btn-start-rules").addEventListener("click", () => rulesDlg.showModal());
  $("btn-flee").addEventListener("click", flee);

  $("room-cards").addEventListener("click", (e) => {
    const btn = (e.target as HTMLElement).closest<HTMLButtonElement>("button.card");
    if (btn?.dataset.id) face(btn.dataset.id);
  });
  $("encounter").addEventListener("click", (e) => {
    const btn = (e.target as HTMLElement).closest<HTMLButtonElement>("button[data-fight]");
    if (!btn || !pendingMonster) return;
    const choice = btn.dataset.fight;
    if (choice === "cancel") cancelEncounter();
    else resolve(pendingMonster, choice as FightMode);
  });

  document.addEventListener("keydown", (e) => {
    if (!game || anyDialogOpen() || e.metaKey || e.ctrlKey || e.altKey) return;
    const key = e.key.toLowerCase();
    if (/^[1-4]$/.test(key)) {
      const card = game.room[Number(key) - 1];
      if (card) { e.preventDefault(); face(card.id); }
    } else if (key === "f") flee();
    else if (pendingMonster && key === "w") {
      const card = game.room.find((c) => c.id === pendingMonster);
      if (card && canUseWeapon(game, card)) resolve(pendingMonster, "weapon");
    } else if (pendingMonster && key === "b") resolve(pendingMonster, "bare");
    else if (pendingMonster && key === "escape") cancelEncounter();
  });

  renderBest();
  startDlg.showModal();
}

function cancelEncounter() {
  const id = pendingMonster;
  pendingMonster = null;
  render();
  $("room-cards").querySelector<HTMLButtonElement>(`button[data-id="${id}"]`)?.focus();
}

init();
