# World Battle

A world-conquest board game for phones. The world map is cut into a hex grid; each land hex is a territory.
The rules are classic **Risk**, nothing more:

1. **Deploy** — 1 army for every 3 territories (at least 3), plus a bonus for each whole continent you hold.
2. **Attack** — from a territory with 2+ armies into a neighbour. Attacker rolls up to 3 dice, defender up to 2;
   highest dice are compared in pairs, ties go to the defender. Win a territory and you move armies in.
   Take at least one territory in a turn and you get a card; three cards (a set) trade for armies (4, 6, 8, 10, 12, 15, …).
3. **Move** — once per turn, shift armies between two of your territories connected through your land.

Win by holding two thirds of the territories, or by knocking everyone out. You play against 1–3 AI players.

Play: open `index.html` through a web server (GitHub Pages serves it as is). The game saves itself in the browser.

## Files
| | |
|---|---|
| `index.html` | the whole game: rules, AI, board drawing, the miniature sprites (SVG), phone UI |
| `data/board.json` | the board: 76 hex territories, neighbours, sea crossings, continents and bonuses |
| `tools/board.js` | builds `board.json` from the country raster (`node tools/board.js 19`, the number is the hex size) |
| `data/map.json` | world country raster (0.5°), `data/cities.json` real city names used for territory names |
| `test/` | `sim.js` AI-only games must finish; `flow.js` one human turn through the buttons; `shots.js` phone screenshots |
| `legacy/` | the previous real-time version, kept for parts (also on the `legacy-v1` branch) |

## Pieces
Classic Risk miniatures drawn in SVG: infantry = 1, cavalry = 5, artillery = 10. A territory shows up to three
figures and its exact count on a badge. One symbol per piece serves every player (the plastic colour is `currentColor`).


## Game feel (benchmarks: State.io / Galcon one-gesture control, Candy Crush combos, Clash Royale & Brawl Stars impact, Vampire Survivors reward drip)
- Matches are played on one region (Europe, S. America, Africa, Asia, Americas, Europe+Africa, or the World) fitted to the phone screen: no panning needed.
- Lands one tap would probably take glow green; tapping one sends every neighbouring army at once.
- Captures: white flip, particles, +1 coin flying to the HUD, shake + short hit-stop, vibration, rising-pitch chime.
- Captures within 3 s chain into a COMBO; each step adds bonus troops (up to +5). Banners for first capture, cities ★, capitals 👑, whole continents.
- Capitals are shielded for the first minute. Region matches last 7 minutes, the World 15.

## Rules (current: real time)
- 238 hex territories named after capitals and big cities (`node tools/board.js` builds `data/board.json`).
- Everyone plays at once. Each player starts on a real capital 🏰 plus two neighbours; the rest is neutral.
- Owned land makes soldiers by itself: capital fastest, cities ★ faster, a whole continent ×2. Natural growth stops at 30 (capital 45); no stack passes 99.
- Tap your land, then where to send (or drag). Troops march over your own land; on arrival Risk dice decide (3 vs 2, a capital defends with 3, ties to the defender).
- Take an enemy capital and their whole empire is yours.
- Cannons: a land with 10+ troops shells enemies up to 2 hexes away every ~3 s (50% to kill one), backing up attacks first.
- ⬇ Gather: with one of your lands selected, every connected land sends its troops there (nearest first, up to 99).
- 🤖 Auto: your borders attack when win chance ≥ 75% and back-line stacks move to the front; manual orders still work.
- A match lasts 15 minutes: 60% of the world or last one standing wins early, otherwise most land wins.
- AI: easy / normal / hard. `node test/sim.js 3 normal` runs AI-only games; `node test/flow.js` plays a little as a human.
