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


## Rules (current)
- 238 hex territories (`node tools/board.js` builds `data/board.json`), named after capitals and big cities.
- Each player starts on a real capital ★ with a castle, plus two neighbours; the rest of the world is neutral.
- Deploy → Attack → Move, classic dice (3 vs 2; a player's home capital defends with 3).
- +1 army per capital city held, continent bonuses, cards.
- Taking an enemy's home capital hands you their whole empire. Win at 60% of the world or the last one standing.
- Seats: You / Friend (pass the phone) / AI / Off. Sound effects and music can be switched off in the menu.
