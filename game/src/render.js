// Ember & Tide — drawing the table, the hands and the screens.
// Cards are DOM, so they flip, lift and snap with CSS transitions;
// every number a decision needs (cost, power, preview damage, life,
// shield, energy) is printed large enough to read in a thumbnail.

import { SUITS, suitOf } from "./cards.js";
import { MAX_LIFE, canPlay, previewDamage, keeperIntent } from "./engine.js";

const el = (tag, cls, text) => {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text !== undefined) node.textContent = text;
  return node;
};

export function cardElement(state, who, card, opts) {
  const suit = suitOf(card);
  const node = el("button", "card suit-" + card.suit);
  node.type = "button";
  node.style.setProperty("--suit", suit.color);
  node.style.setProperty("--suit-dark", suit.dark);
  node.dataset.cardId = String(card.id);
  const affordable = canPlay(who, card);
  if (opts && opts.playable) {
    node.classList.add(affordable ? "playable" : "too-dear");
    if (opts.selected) node.classList.add("selected");
  }
  if (opts && opts.small) node.classList.add("small");

  const top = el("div", "card-top");
  const cost = el("span", "cost", "◆".repeat(card.cost));
  cost.title = "Costs " + card.cost + " energy";
  top.append(cost, el("span", "cost-num", String(card.cost)));
  node.append(top);

  node.append(el("div", "glyph", suit.glyph));
  const power = el("div", "power", String(card.power));
  power.title = "Power " + card.power;
  node.append(power);
  node.append(el("div", "card-name", card.name));
  node.append(el("div", "card-rule", card.rule));
  node.append(el("div", "card-suit", suit.glyph + " " + suit.name.toUpperCase()));

  if (opts && opts.playable && affordable) {
    const preview = previewDamage(state, who, card);
    if (preview !== card.power) {
      node.append(el("div", "preview", "hits " + preview));
    }
  }
  return node;
}

function lifeBar(who) {
  const wrap = el("div", "life-wrap");
  const bar = el("div", "life-bar");
  const fill = el("div", "life-fill");
  fill.style.width = Math.max(0, (who.life / MAX_LIFE) * 100) + "%";
  bar.append(fill);
  const label = el("div", "life-label",
    "♥ " + who.life + " / " + MAX_LIFE + (who.shield > 0 ? "   ⛨ shield " + who.shield : ""));
  wrap.append(bar, label);
  return wrap;
}

function duelistPanel(state, who, side) {
  const panel = el("div", "panel panel-" + side);
  const head = el("div", "panel-head");
  head.append(el("div", "panel-name", who.name));
  head.append(el("div", "panel-title", who.title));
  panel.append(head, lifeBar(who));
  const meta = el("div", "panel-meta");
  meta.append(el("span", "energy", "⚡ " + who.energy + " energy"));
  meta.append(el("span", "deck-count", "deck " + who.deck.length));
  if (who.echo > 0) meta.append(el("span", "echo", "★ echo +3 ready"));
  if (who.chain >= 1 && who.lastSuit) {
    meta.append(el("span", "chain",
      SUITS[who.lastSuit].glyph + " chain " + who.chain + " — same suit +2"));
  }
  panel.append(meta);
  return panel;
}

function handRow(state, who, side, selectedId, onPick) {
  const row = el("div", "hand hand-" + side);
  who.hand.forEach((card, i) => {
    const node = cardElement(state, who, card, {
      playable: side === "player" && state.phase === "play",
      small: side === "keeper",
      selected: card.id === selectedId,
    });
    if (side === "player") {
      node.append(el("span", "hotkey", String(i + 1)));
      node.addEventListener("click", () => onPick(card.id));
    } else {
      node.disabled = true;
    }
    row.append(node);
  });
  if (who.hand.length === 0) row.append(el("div", "empty-hand", "no cards in hand"));
  return row;
}

function centreStrip(state) {
  const strip = el("div", "centre");
  const round = el("div", "round-badge", "ROUND " + state.round);
  strip.append(round);
  if (state.lastPlayed) {
    const { card, by, damage } = state.lastPlayed;
    const suit = suitOf(card);
    const played = el("div", "last-played suit-" + card.suit);
    played.style.setProperty("--suit", suit.color);
    played.textContent = (by === "player" ? "You played " : "The Bell played ") +
      card.name + " " + suit.glyph + " — " + damage + " damage";
    strip.append(played);
  } else {
    strip.append(el("div", "last-played hint",
      "Chain the same suit for +2 · Star echoes +3 into your next card"));
  }
  const threat = state.phase === "play" ? keeperIntent(state) : null;
  const intent = el("div", "intent");
  if (threat) {
    const suit = suitOf(threat);
    intent.textContent = "☠ Keeper intent: " + threat.name + " " + suit.glyph +
      " threatens " + previewDamage(state, state.keeper, threat) +
      " — race it, shield, or heal";
  } else {
    intent.textContent = "☠ Keeper intent: gathering strength…";
  }
  strip.append(intent);
  return strip;
}

function logPanel(state) {
  const box = el("div", "log");
  for (const line of state.log.slice(-4)) box.append(el("div", "log-line", line));
  return box;
}

export function renderTable(root, state, selectedId, onPick, onEndTurn) {
  root.replaceChildren();
  const table = el("div", "table");

  const top = el("div", "side side-keeper");
  top.append(duelistPanel(state, state.keeper, "keeper"));
  top.append(handRow(state, state.keeper, "keeper", null, onPick));
  table.append(top);

  table.append(centreStrip(state));

  const bottom = el("div", "side side-player");
  bottom.append(handRow(state, state.player, "player", selectedId, onPick));
  const foot = el("div", "player-foot");
  foot.append(duelistPanel(state, state.player, "player"));
  const controls = el("div", "controls");
  const end = el("button", "end-turn", "END TURN ⏎");
  end.type = "button";
  end.disabled = state.phase !== "play";
  end.addEventListener("click", onEndTurn);
  controls.append(end);
  controls.append(el("div", "keys-hint",
    "Click a card or press 1–7 · ←/→ choose · Enter ends turn · M mute · R restart"));
  foot.append(controls);
  bottom.append(foot);
  table.append(bottom);

  table.append(logPanel(state));
  root.append(table);
}

function suitLegend() {
  const row = el("div", "legend");
  for (const suit of Object.values(SUITS)) {
    const chip = el("div", "legend-chip");
    chip.style.setProperty("--suit", suit.color);
    chip.append(el("span", "legend-glyph", suit.glyph));
    chip.append(el("span", "legend-text", suit.name + " — " + suit.rule));
    row.append(chip);
  }
  return row;
}

export function renderTitle(root, state, onStart) {
  root.replaceChildren();
  const screen = el("div", "screen screen-title");
  screen.append(el("div", "title-kicker", "AN OPEN-HAND CARD DUEL"));
  screen.append(el("h1", "game-title", "EMBER & TIDE"));
  screen.append(el("p", "title-sub",
    "Both hands lie face-up. Read the Hollow Bell's cards, chain suits, " +
    "echo Stars, and bring its 36 life to zero before it rings you out."));
  const sample = el("div", "hand hand-sample");
  for (const card of state.player.hand.slice(0, 5)) {
    const node = cardElement(state, state.player, card, {});
    node.disabled = true;
    sample.append(node);
  }
  screen.append(sample);
  screen.append(suitLegend());
  const start = el("button", "big-button", "▶  START THE DUEL   (Space)");
  start.type = "button";
  start.addEventListener("click", onStart);
  screen.append(start);
  screen.append(el("p", "title-keys",
    "Mouse: click a card to play it · Keyboard: 1–7 play, ←/→ choose, " +
    "Enter ends your turn · Energy grows every round"));
  root.append(screen);
}

export function renderEnd(root, state, onRestart) {
  root.replaceChildren();
  const won = state.phase === "win";
  const screen = el("div", "screen " + (won ? "screen-win" : "screen-loss"));
  if (won) {
    const confetti = el("div", "confetti");
    const colours = ["#ff7a3c", "#39b6ff", "#52d273", "#ffd23c"];
    for (let i = 0; i < 70; i++) {
      const bit = el("span", "confetti-bit");
      bit.style.left = ((i * 37) % 100) + "%";
      bit.style.background = colours[i % 4];
      bit.style.animationDelay = "-" + ((i * 13) % 32) / 10 + "s";
      bit.style.transform = "rotate(" + ((i * 47) % 360) + "deg)";
      confetti.append(bit);
    }
    screen.append(confetti);
  }
  screen.append(el("div", "end-glyph", won ? "★" : "☠"));
  screen.append(el("h1", "end-title", won ? "VICTORY!" : "DEFEAT"));
  screen.append(el("p", "end-sub", won
    ? "The Hollow Bell cracks and falls silent. The tide keeps your name."
    : "The Bell tolls once for you. The stair goes down into dark water."));
  const stats = el("div", "end-stats");
  stats.append(el("div", "stat", "Rounds: " + state.round));
  stats.append(el("div", "stat", "Your life: ♥ " + state.player.life + " / " + MAX_LIFE));
  stats.append(el("div", "stat", "Keeper life: ♥ " + state.keeper.life + " / " + MAX_LIFE));
  stats.append(el("div", "stat",
    "Score: " + (won ? 1000 + state.player.life * 40 - state.round * 25
                     : Math.max(0, 400 - state.keeper.life * 10))));
  screen.append(stats);
  const again = el("button", "big-button", won ? "▶  DUEL AGAIN   (R)" : "↻  TRY AGAIN   (R)");
  again.type = "button";
  again.addEventListener("click", onRestart);
  screen.append(again);
  root.append(screen);
}
