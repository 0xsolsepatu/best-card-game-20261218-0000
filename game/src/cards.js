// Ember & Tide — the four suits and the card catalogue.
// Every suit is told apart by colour AND shape, never by text alone:
// Ember is an orange triangle, Tide a blue disc, Leaf a green diamond,
// Star a gold star. A card shows its cost in pips, its power big, and
// one short rule line, so a hand reads at thumbnail size.

export const SUITS = {
  ember: { key: "ember", name: "Ember", glyph: "▲", color: "#ff7a3c", dark: "#7a2d0e",
           rule: "Burns: +1 extra damage" },
  tide:  { key: "tide",  name: "Tide",  glyph: "●", color: "#39b6ff", dark: "#0d4a6e",
           rule: "Mends: heal 2, gain shield" },
  leaf:  { key: "leaf",  name: "Leaf",  glyph: "◆", color: "#52d273", dark: "#14532a",
           rule: "Grows: draw a card" },
  star:  { key: "star",  name: "Star",  glyph: "★", color: "#ffd23c", dark: "#6e5410",
           rule: "Echoes: next card +3" },
};

// [name, suit, cost, power, flavour-rule shown on the card face]
const CATALOGUE = [
  ["Cinder Imp",      "ember", 1, 3, "Deal 3, burn 1"],
  ["Kiln Serpent",    "ember", 2, 5, "Deal 5, burn 1"],
  ["Ashfall Giant",   "ember", 3, 8, "Deal 8, burn 1"],
  ["Spark Dancer",    "ember", 1, 2, "Deal 2, burn 1"],
  ["Magma Herald",    "ember", 4, 11, "Deal 11, burn 1"],
  ["Puddle Sprite",   "tide",  1, 2, "Deal 2, heal 2"],
  ["Reef Guardian",   "tide",  2, 4, "Deal 4, heal 2, shield 3"],
  ["Moonlit Whale",   "tide",  3, 6, "Deal 6, heal 2, shield 3"],
  ["Rain Caller",     "tide",  2, 3, "Deal 3, heal 2, shield 3"],
  ["Deep Current",    "tide",  4, 9, "Deal 9, heal 2, shield 3"],
  ["Seedling Scout",  "leaf",  1, 2, "Deal 2, draw 1"],
  ["Thorn Archer",    "leaf",  2, 4, "Deal 4, draw 1"],
  ["Old Root Sage",   "leaf",  3, 6, "Deal 6, draw 1"],
  ["Vine Trickster",  "leaf",  1, 3, "Deal 3, draw 1"],
  ["Canopy Titan",    "leaf",  4, 10, "Deal 10, draw 1"],
  ["Comet Kitten",    "star",  1, 2, "Deal 2, next +3"],
  ["Orbit Juggler",   "star",  2, 4, "Deal 4, next +3"],
  ["Nova Cartographer", "star", 3, 7, "Deal 7, next +3"],
  ["Twinkle Thief",   "star",  1, 3, "Deal 3, next +3"],
  ["Eclipse Queen",   "star",  4, 10, "Deal 10, next +3"],
];

let nextId = 1;

export function makeCard(row) {
  const [name, suit, cost, power, rule] = row;
  return { id: nextId++, name, suit, cost, power, rule };
}

// Two copies of every catalogue card: a 40-card deck both duelists share
// the shape of, so a hand is a decision, not a lottery.
export function buildDeck(rng) {
  const deck = [];
  for (const row of CATALOGUE) { deck.push(makeCard(row)); deck.push(makeCard(row)); }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

export function suitOf(card) { return SUITS[card.suit]; }
