// Ember & Tide — duel rules, turn flow and the opponent's brain.
// Open-hand duel: both hands lie face-up, so the Keeper's next move can
// be read and countered. Energy grows by one each round (cap 6).
// Chaining the same suit twice in a turn adds +2; a Star card echoes
// +3 into the next card played. First to bring the other to 0 life wins.

import { buildDeck, suitOf } from "./cards.js";

export const MAX_LIFE = 36;
export const HAND_SIZE = 5;

// Small deterministic RNG so a seed always deals the same duel.
export function seededRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function duelist(name, title) {
  return { name, title, life: MAX_LIFE, shield: 0, hand: [], deck: [],
           discard: [], energy: 0, echo: 0, lastSuit: null, chain: 0 };
}

export function newDuel(seed) {
  const rng = seededRng(seed);
  const state = {
    seed, rng, round: 1, phase: "title", turn: "player",
    player: duelist("You", "Lantern Keeper of the Low Shore"),
    keeper: duelist("The Hollow Bell", "Keeper of the Sunken Stair"),
    log: [], winner: null, lastPlayed: null, floaters: [],
  };
  state.player.deck = buildDeck(rng);
  state.keeper.deck = buildDeck(rng);
  drawCards(state, state.player, HAND_SIZE);
  drawCards(state, state.keeper, HAND_SIZE);
  startTurn(state, state.player);
  return state;
}

export function drawCards(state, who, count) {
  for (let i = 0; i < count; i++) {
    if (who.deck.length === 0) { who.deck = who.discard; who.discard = []; }
    if (who.deck.length === 0 || who.hand.length >= 7) return;
    who.hand.push(who.deck.pop());
  }
}

export function startTurn(state, who) {
  who.energy = Math.min(2 + state.round, 6);
  who.lastSuit = null;
  who.chain = 0;
  drawCards(state, who, 1);
}

// What a card would do right now, including chain and echo bonuses.
// The table shows this number on the card, so a play is never a guess.
export function previewDamage(state, who, card) {
  let dmg = card.power + who.echo;
  if (who.lastSuit === card.suit) dmg += 2;
  if (card.suit === "ember") dmg += 1;
  return dmg;
}

export function canPlay(who, card) { return card.cost <= who.energy; }

function hurt(state, target, amount, sourceName) {
  const blocked = Math.min(target.shield, amount);
  target.shield -= blocked;
  const through = amount - blocked;
  target.life -= through;
  state.floaters.push({ side: target === state.player ? "player" : "keeper",
                        text: through > 0 ? "-" + through : "blocked",
                        kind: through > 0 ? "hurt" : "block" });
  if (blocked > 0) say(state, target.name + "'s shield soaks " + blocked + ".");
  if (target.life <= 0) {
    target.life = 0;
    state.winner = target === state.player ? "keeper" : "player";
    state.phase = state.winner === "player" ? "win" : "loss";
    say(state, sourceName + " ends the duel.");
  }
  return through;
}

export function say(state, line) {
  state.log.push(line);
  if (state.log.length > 6) state.log.shift();
}

// Play one card from a duelist's hand at the other. Returns a summary
// the renderer uses for the flip-and-snap animation, or null if illegal.
export function playCard(state, who, cardId) {
  if (state.phase !== "play") return null;
  const idx = who.hand.findIndex((c) => c.id === cardId);
  if (idx < 0) return null;
  const card = who.hand[idx];
  if (!canPlay(who, card)) return null;
  const foe = who === state.player ? state.keeper : state.player;
  const chained = who.lastSuit === card.suit;
  const damage = previewDamage(state, who, card);

  who.hand.splice(idx, 1);
  who.discard.push(card);
  who.energy -= card.cost;
  who.echo = 0;
  who.chain = chained ? who.chain + 1 : 1;
  who.lastSuit = card.suit;
  state.lastPlayed = { card, by: who === state.player ? "player" : "keeper", damage };

  const suit = suitOf(card);
  say(state, (who.name === "You" ? "You play " : who.name + " plays ") +
      card.name + " " + suit.glyph +
      " for " + damage + (chained ? " (chain +2)" : "") + ".");
  hurt(state, foe, damage, card.name);
  if (state.phase !== "play") return { card, damage };

  if (card.suit === "tide") {
    who.life = Math.min(MAX_LIFE, who.life + 2);
    if (card.cost >= 2) who.shield += 3;
    state.floaters.push({ side: who === state.player ? "player" : "keeper",
                          text: "+2 life", kind: "heal" });
  }
  if (card.suit === "leaf") drawCards(state, who, 1);
  if (card.suit === "star") who.echo = 3;
  return { card, damage };
}

// The Keeper's readable brain: it values finishing blows first, then
// damage per energy, then healing when hurt. Its hand is face-up, so
// the player can see the threat and race, shield or heal against it.
export function keeperChoice(state) {
  const k = state.keeper;
  const playable = k.hand.filter((c) => canPlay(k, c));
  if (playable.length === 0) return null;
  const score = (c) => {
    let v = previewDamage(state, k, c) * 2 - c.cost;
    if (previewDamage(state, k, c) >= state.player.life + state.player.shield) v += 100;
    if (c.suit === "tide" && k.life <= 10) v += 6;
    if (c.suit === "leaf") v += 2;
    if (c.suit === "star" && playable.length > 1) v += 3;
    if (k.lastSuit === c.suit) v += 3;
    return v;
  };
  return playable.sort((a, b) => score(b) - score(a))[0];
}

// The threat to show during the player's turn: the Keeper's best card
// judged with the energy it will have next round, not the spent pool
// left over from its last turn. This is the readable intent to counter.
export function keeperIntent(state) {
  const k = state.keeper;
  const savedEnergy = k.energy;
  const savedSuit = k.lastSuit;
  k.energy = Math.min(3 + state.round, 6);
  k.lastSuit = null;
  const pick = keeperChoice(state);
  k.energy = savedEnergy;
  k.lastSuit = savedSuit;
  return pick;
}

// One full Keeper turn, played card by card so the table can animate it.
// Returns the list of plays; the caller steps through them with delays.
export function keeperTurn(state) {
  const plays = [];
  let guard = 0;
  while (state.phase === "play" && guard++ < 8) {
    const pick = keeperChoice(state);
    if (!pick) break;
    const result = playCard(state, state.keeper, pick.id);
    if (!result) break;
    plays.push(result);
  }
  return plays;
}

export function endPlayerTurn(state) {
  if (state.phase !== "play" || state.turn !== "player") return [];
  state.turn = "keeper";
  startTurn(state, state.keeper);
  const plays = keeperTurn(state);
  if (state.phase === "play") {
    state.round += 1;
    state.turn = "player";
    startTurn(state, state.player);
    say(state, "Round " + state.round + " — the tide rises, energy grows.");
  }
  return plays;
}
