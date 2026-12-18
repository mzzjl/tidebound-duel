// Tidebound Duel card pool. Every card is an original tide-pool creature
// or spell: cost in shells, attack / health, and one readable ability.
// Ability keys are interpreted by main.js:
//   rush   - may attack the turn it is played
//   guard  - enemies must attack this creature before others / the hero
//   heal   - restore N life to your hero when played
//   draw   - draw N cards when played
//   blast  - deal N damage to the enemy hero when played
//   rally  - your other creatures gain +1 attack when played
window.TIDE_CARDS = [
  { id: 'crab',    name: 'Lantern Crab',      cost: 1, atk: 2, hp: 1, tribe: 'Crab',     glyph: '✦', hue: '#c96f2e', text: 'Rush. Its lantern never waits for permission.', ability: 'rush' },
  { id: 'mussel',  name: 'Bastion Mussel',    cost: 1, atk: 0, hp: 4, tribe: 'Shell',    glyph: '⬢', hue: '#4a6b8a', text: 'Guard. It has one job and it is this.', ability: 'guard' },
  { id: 'gull',    name: 'Harbour Gull',      cost: 2, atk: 2, hp: 2, tribe: 'Bird',     glyph: '⌒', hue: '#7d9bb3', text: 'Draw a card. It brought you somebody\'s lunch.', ability: 'draw', amount: 1 },
  { id: 'eel',     name: 'Static Eel',        cost: 2, atk: 3, hp: 1, tribe: 'Eel',      glyph: 'ϟ', hue: '#b8a12e', text: 'Rush. Handle with dry hands only.', ability: 'rush' },
  { id: 'anemone', name: 'Choir Anemone',     cost: 2, atk: 1, hp: 4, tribe: 'Coral',    glyph: '✿', hue: '#b34a7d', text: 'Restore 3 life. The tide sings you back together.', ability: 'heal', amount: 3 },
  { id: 'urchin',  name: 'Spite Urchin',      cost: 3, atk: 3, hp: 3, tribe: 'Urchin',   glyph: '✺', hue: '#5b4a8a', text: 'Deal 2 damage to the enemy hero. Pure spite, delivered.', ability: 'blast', amount: 2 },
  { id: 'turtle',  name: 'Chart Turtle',      cost: 3, atk: 2, hp: 5, tribe: 'Turtle',   glyph: '⬣', hue: '#3e7d5a', text: 'Guard. Every route is on its back, eventually.', ability: 'guard' },
  { id: 'squid',   name: 'Ink Squid',         cost: 3, atk: 4, hp: 2, tribe: 'Squid',    glyph: '♆', hue: '#33415e', text: 'Draw a card. The contract was in invisible ink.', ability: 'draw', amount: 1 },
  { id: 'seal',    name: 'Drum Seal',         cost: 4, atk: 3, hp: 4, tribe: 'Seal',     glyph: '◎', hue: '#8a6b4a', text: 'Rally: your other creatures gain +1 attack.', ability: 'rally' },
  { id: 'ray',     name: 'Moon Ray',          cost: 4, atk: 4, hp: 4, tribe: 'Ray',      glyph: '☾', hue: '#4a5d9e', text: 'A quiet shadow with excellent timing.', ability: null },
  { id: 'otter',   name: 'Smuggler Otter',    cost: 4, atk: 3, hp: 3, tribe: 'Otter',    glyph: '⚓', hue: '#7d5a3a', text: 'Draw 2 cards. No questions about the cargo.', ability: 'draw', amount: 2 },
  { id: 'shark',   name: 'Ledger Shark',      cost: 5, atk: 5, hp: 4, tribe: 'Shark',    glyph: '♜', hue: '#5e7d8a', text: 'Rush. Every debt comes due at low tide.', ability: 'rush' },
  { id: 'whale',   name: 'Chapel Whale',      cost: 5, atk: 4, hp: 7, tribe: 'Whale',    glyph: '♰', hue: '#2e5d7d', text: 'Restore 4 life. Services held at dawn, daily.', ability: 'heal', amount: 4 },
  { id: 'kraken',  name: 'Young Kraken',      cost: 6, atk: 6, hp: 6, tribe: 'Kraken',   glyph: '♆', hue: '#6b2e4a', text: 'Deal 3 damage to the enemy hero. Eight arms, no patience.', ability: 'blast', amount: 3 },
  { id: 'leviathan', name: 'Old Leviathan',   cost: 8, atk: 8, hp: 8, tribe: 'Leviathan', glyph: '♛', hue: '#1d4a5e', text: 'Guard. The harbour was built around it, politely.', ability: 'guard' },
  { id: 'storm',   name: 'Storm Herald',      cost: 6, atk: 5, hp: 5, tribe: 'Spirit',   glyph: '☁', hue: '#546e8a', text: 'Rally: your other creatures gain +1 attack.', ability: 'rally' },
];

// A 24-card deck: two copies of the cheap and mid cards, one of the giants.
window.TIDE_DECK = [
  'crab', 'crab', 'mussel', 'mussel', 'gull', 'gull', 'eel', 'eel',
  'anemone', 'anemone', 'urchin', 'urchin', 'turtle', 'turtle',
  'squid', 'squid', 'seal', 'seal', 'ray', 'ray', 'otter', 'shark',
  'whale', 'kraken',
];
