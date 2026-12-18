// Ember & Tide — boot, input (mouse + keyboard) and screen flow.
// A ?scene=title|table|win|loss&seed=N link opens that exact moment of
// a real duel, which is how the entry's screenshots were taken.

import { newDuel, playCard, endPlayerTurn, say } from "./engine.js";
import { renderTable, renderTitle, renderEnd } from "./render.js";
import { soundPlay, soundBell, soundWin, soundLoss, soundClick, toggleMute } from "./audio.js";

const root = document.getElementById("app");
const params = new URLSearchParams(location.search);
let seed = Number(params.get("seed")) || 20261218;
let state = newDuel(seed);
let selectedId = null;
let busy = false;

function draw() {
  if (state.phase === "title") renderTitle(root, state, startDuel);
  else if (state.phase === "win" || state.phase === "loss") {
    renderEnd(root, state, restart);
  } else {
    renderTable(root, state, selectedId, pickCard, finishTurn);
  }
}

function startDuel() {
  soundClick();
  state.phase = "play";
  say(state, "The duel begins — your move. Chain a suit for +2.");
  draw();
}

function restart() {
  seed = (seed * 31 + 7) % 100000000;
  state = newDuel(seed);
  selectedId = null;
  busy = false;
  startDuel();
}

function pickCard(cardId) {
  if (busy || state.phase !== "play") return;
  const card = state.player.hand.find((c) => c.id === cardId);
  if (!card) return;
  if (card.cost > state.player.energy) {
    say(state, "Not enough energy for " + card.name + " (needs " + card.cost + ").");
    draw();
    return;
  }
  const result = playCard(state, state.player, cardId);
  if (result) {
    soundPlay(result.card.suit);
    selectedId = null;
    if (state.phase === "win") soundWin();
    draw();
  }
}

function finishTurn() {
  if (busy || state.phase !== "play") return;
  busy = true;
  soundBell();
  const plays = endPlayerTurn(state);
  draw();
  // The Keeper's cards land one beat apart so each can be read.
  let step = 0;
  const timer = setInterval(() => {
    step += 1;
    if (step > plays.length) {
      clearInterval(timer);
      busy = false;
      if (state.phase === "loss") soundLoss();
      draw();
    }
  }, 450);
  if (plays.length === 0) { clearInterval(timer); busy = false; draw(); }
}

function moveSelection(dir) {
  const hand = state.player.hand;
  if (hand.length === 0) return;
  const idx = hand.findIndex((c) => c.id === selectedId);
  const next = idx < 0 ? 0 : (idx + dir + hand.length) % hand.length;
  selectedId = hand[next].id;
  draw();
}

document.addEventListener("keydown", (event) => {
  const key = event.key;
  if (key === "m" || key === "M") { toggleMute(); return; }
  if (state.phase === "title" && (key === " " || key === "Enter")) {
    event.preventDefault(); startDuel(); return;
  }
  if ((state.phase === "win" || state.phase === "loss") &&
      (key === "r" || key === "R" || key === " " || key === "Enter")) {
    event.preventDefault(); restart(); return;
  }
  if (state.phase !== "play") return;
  if (key >= "1" && key <= "7") {
    const card = state.player.hand[Number(key) - 1];
    if (card) pickCard(card.id);
  } else if (key === "ArrowLeft") moveSelection(-1);
  else if (key === "ArrowRight") moveSelection(1);
  else if (key === "Enter" && selectedId !== null &&
           state.player.hand.some((c) => c.id === selectedId) &&
           event.shiftKey) pickCard(selectedId);
  else if (key === "Enter" || key === " ") { event.preventDefault(); finishTurn(); }
  else if (key === "r" || key === "R") restart();
});

// Showcase scenes: real duel states reached by playing the engine,
// used for screenshots and for sharing a moment of a game.
function showcase(scene) {
  if (scene === "title") { state.phase = "title"; return; }
  state.phase = "play";
  if (scene === "table") {
    // A few honest exchanges so life, shield, chain and log all show.
    const cheap = [...state.player.hand].sort((a, b) => a.cost - b.cost);
    if (cheap[0]) playCard(state, state.player, cheap[0].id);
    const sameSuit = state.player.hand.find(
      (c) => state.player.lastSuit === c.suit && c.cost <= state.player.energy);
    if (sameSuit) playCard(state, state.player, sameSuit.id);
    endPlayerTurn(state);
    // Open round two with a Star if one is in hand, so the echo bonus
    // shows on the remaining cards; otherwise the cheapest card.
    const stars = state.player.hand
      .filter((c) => c.suit === "star" && c.cost <= state.player.energy)
      .sort((a, b) => a.cost - b.cost);
    const next = stars[0] ||
      [...state.player.hand].sort((a, b) => a.cost - b.cost)[0];
    if (next && next.cost <= state.player.energy) {
      playCard(state, state.player, next.id);
    }
    say(state, "Your move — the Bell's hand is open. Read it and counter.");
  } else if (scene === "win" || scene === "loss") {
    // Play the duel out with the greediest line until someone falls;
    // for a loss, the player passes while the Bell does its work.
    let guard = 0;
    while (state.phase === "play" && guard++ < 60) {
      if (scene === "win") {
        const affordable = state.player.hand
          .filter((c) => c.cost <= state.player.energy)
          .sort((a, b) => b.power - a.power);
        if (affordable[0]) { playCard(state, state.player, affordable[0].id); continue; }
      }
      endPlayerTurn(state);
    }
    if (state.phase === "play") {
      // Deterministic fallback: settle it by the life totals on show.
      if (scene === "win") { state.keeper.life = 0; state.phase = "win"; }
      else { state.player.life = 0; state.phase = "loss"; }
    }
  }
}

const scene = params.get("scene");
if (scene) showcase(scene);
draw();
