# World Battle · Frontiers

[Play on GitHub Pages](https://mkmdivy.github.io/Worldbattle/) · [Classic and multiplayer](https://mkmdivy.github.io/Worldbattle/classic.html) · [Tower Defense v3](https://mkmdivy.github.io/Worldbattle/defense.html)

Pick your capital, then a neighbour. Take Beijing for trade or Osaka for reach. Every province raises troops. A city-state can sell passage, lend gold or lose its vault to whoever takes it. The first capture pauses the game.

본진을 정하고 첫 출정지를 고르세요. 베이징은 수입을, 오사카는 사거리를 늘려 줍니다. 첫 점령 뒤에는 시간이 멈춥니다. 황금색 중립국을 누르면 거래 조건과 점령할 때 가져갈 국고를 비교할 수 있습니다.

English is the default. Change language during play without resetting your campaign. Games are saved on this browser. The older modes have separate saves.

[Roadmap](ROADMAP.md) · [Pixel art and fonts](art/PIXEL-CREDITS.md) · [Audio credits](CREDITS.md)

Run `node --test test/realms.test.mjs` from the repository root. GitHub Pages serves the root of `main`.

## 기존 전투

![World Battle](art/cover.webp)

세계지도 위에서 출신국을 뽑고, 병력을 모아 도시와 수도를 점령하는 실시간 게임입니다. 한국어와 영어를 지원합니다.

## 플레이

- 세계전은 238칸, 최대 15분입니다. 지역 전장 6개는 최대 7분입니다. 일반전은 2~4진영, 세계 생존전은 12·24진영으로 플레이하거나 관전 중 다음 판에 참가하세요.
- 아군 도시를 누르면 집결하고, 다른 도시를 누르면 중간 거점을 거쳐 진격합니다. 목표를 다시 누르거나 ×를 누르면 다음 출정을 중단합니다. 터치에서는 아군 땅을 길게 누른 뒤 끌어 한 부대만 이동합니다. 자동 모드에서도 직접 명령할 수 있습니다.
- 수도는 처음 60초 동안 보호됩니다. 수도를 잃으면 모든 땅이 넘어갑니다. 일반전에서 전장의 60%를 차지하거나 최후까지 남으면 승리하며, 시간이 끝나면 영토 수로 순위를 정합니다.
- 금광은 수입을 늘리고 요새는 방어력을 높입니다. 궁수탑과 수도는 병력이 10명 이상일 때 두 칸 이내의 전투를 지원합니다. 전투는 병력 수와 특성, 강화, 소폭의 무작위 변수로 판정합니다.
- 마지막 20% 시간에는 생산과 행군이 빨라집니다. 우승하면 다음 판에 병력 생산 두 배 또는 출발지 지정을 선택할 수 있습니다.

## 전술과 보물 쟁탈전

- 전술 상점에서 보급, 강행군, 철벽 수비, 진격의 깃발, 총동원 효과를 반복 구매할 수 있습니다. 왕실 명성은 이번 판 내내 누적되며 첫 구매는 100골드, 이후 35골드씩 가격이 올라갑니다.
- 임무는 자동으로 바뀌며 달성 시 즉시 골드를 받습니다. 명령은 일반전과 친구 대전에서 동일하게 작동합니다.
- 싱글 플레이 보물 쟁탈전은 6분입니다. 45초마다 보물 도시가 바뀝니다. 보물 패널을 누르면 그 도시로 이동 명령을 내립니다. 누적 90초를 보유하거나 최후까지 살아남으면 이깁니다. 제한 시간이 끝나면 생존자 중 보유 시간이 가장 긴 진영이 승리합니다.

## Development

Serve the repository root over HTTP with a static host supporting JavaScript modules. No build is required. The hosted source layout keeps the web files inside dist. The GitHub layout serves them from the root.

- Run `npm test` with Node 20 or newer. Run `node test/sim.js 3 normal all` for repeatable bot simulations across all seven maps.
- Optional browser checks use `npm install`, `npx playwright install chromium`, then `npm run test:ui` or `npm run shots`.
- The existing 0.5° raster and 238-tile board drive map geometry. Origins are weighted by land area using cosine latitude. Small origins share nearby tiles. A separate 0.5% world draw covers five rare nations. City labels are representative and regional maps include border areas.
- The 32 commander illustrations are shared among origins. The collection uses device voices for local quotes. Local saves and results are stored in this browser under wb_atlas_ keys. The game runs locally against bots.
- See [art notes](ART.md). The fonts include [Jua](art/OFL-Jua.txt) and [Lilita One](art/OFL-Lilita.txt). Country lines are adapted from the repository's existing dialogue data.

## Friend duels

Open [World Battle](https://mkmdivy.github.io/Worldbattle/), choose a map and press 친구와 대전. The host can share the invitation URL or ten-character room code. The other player opens the link and taps 참가. Both players must keep the game open. Duels run at 1× even while viewing upgrades. Both players can request a rematch. Solo saves stay separate.

The host simulates the match. The guest sends commands and receives snapshots. This mode is intended for trusted friends. WebRTC can disclose network addresses to the peer. Keep the invitation private. A room uses PeerJS Cloud for discovery and can fall back to WebSocket messaging through public EMQX or HiveMQ brokers. Room payloads are AES-GCM encrypted with an invite-derived key. Only the duel loads network libraries from jsDelivr. No account or microphone is required. Public services have no availability guarantee. Closing the host page ends the match. No reconnection, public matchmaking or anti-cheat service is included.

Battle audio uses two English voice actors and a bank of short effects. See [credits](CREDITS.md). Local device speech is optional. You may adjust the effect and voice levels separately. Speech language availability depends on the device.

## Combo rush

Capture distinct tiles manually within 4.2 seconds. At 3, 5 and 8 the window drops to 3.25, 2.45 and 1.65 seconds respectively. Automatic orders and recaptures of the same tile in the same chain do not advance the count. The second capture adds one troop, the third adds two and later captures add three. At 3, 5 and 8 captures, collect 6, 12 and 20 extra gold respectively. Each milestone also grants six seconds of 50% faster movement for newly dispatched manual squads. The bonuses apply identically to both seats of a friend duel.

Tap a faraway target to advance across the map. A bright line marks the route. Troops regroup before unfavorable engagements. Tap friendly land to rally nearby reserves. Tap the target again to cancel future dispatches. Moving squads finish their current march.

## World royale

The world map offers Classic, 12 and 24 factions. In royale, the last surviving capital wins. If several remain after 15 minutes, land holdings decide the winner. The top bar shows surviving factions. Tap the leading players to see all standings.

Choose Play online → World royale to invite 1 to 23 friends by a single link. Wait for the online count, then start. The host fills all vacant seats with bots. An invited player who disconnects during play hands their seat to a bot. Joining after launch, host migration, public matchmaking and relay fallback are unavailable in royale. Connections are direct WebRTC via PeerJS. Share the link only with friends you trust. Practical player capacity depends on host upload bandwidth, device and network reachability. Start a new room for another round. The separate 1v1 mode retains its relay and rematch options.

## Capital commands

The gold crown tracks home, including on the minimap. Tap the crown panel to recenter. As an enemy approaches the capital, tap the panel or press D to gain 80% extra capital defense for 2 seconds. It recharges in 14 game seconds. Tap the green recommendation or press Q to dispatch the displayed attacking force against the listed defenders. Recommendations respect half orders. Drag a friendly stack to order a single march. Red targeting rings mark incoming attacks on your territory, green rings mark outgoing attacks.

Battle voices now default to the CC0 Fighter announcer. Choose Cast or Local in settings for the commander recordings or installed device voices.

In Relic Rush, the gold expedition button hires 20 troops for 35 gold. They take 2.5 game seconds to arrive directly at the current relic city and resolve the encounter normally. The order has a 32-second cooldown. Capitals in this mode have 60% additional defense. A relic holder gains an extra 0.8 gold per game second.

## Map and touch controls

Tap any destination for a campaign order. Swipe anywhere on a touchscreen to move the map, including over your own towns. To move a specific squad, hold its city for 235 ms until the ring fills, then drag to the destination. On desktop, drag a friendly squad directly or hold Shift while dragging to pan. A coral arrow means the order is invalid. No automatic campaign will start from an invalid drag. Use the layers button or T to switch to a tactical view with simplified terrain and centered troop counts.

## Daily Blitz

[Today's challenge](https://mkmdivy.github.io/Worldbattle/?v=parade1#daily) has a 120-second match clock, a UTC date seed and an independent local save. Choose one of three perks before play, at 35 seconds and at 75 seconds. The match clock stops during each draft. Replaying a date reproduces its initial conditions. The challenge ends on elimination, victory or timeout. Progress is local to this browser. The share action offers a result and a link that opens the current UTC challenge.

Score = 20 × captures + 30 × peak lands + 150 × capitals taken + 40 × longest combo + 50 × completed missions. Medals start at 800, 1800 and 3200. The HUD compares five-second splits against the personal best. There is no global score service.

## Release plan

1. First match. Guide players through one attack, rally, and opening the shop. Existing saves remain playable.
2. Repeat play. Add a daily fixed start, three perk choices and personal best comparisons without changing friend matches.
3. Launch checks. Test restored simulations, score thresholds and all 27 perk combinations. Verify the public daily route, save isolation and share controls.
4. Before a wider release. Evaluate frame times on physical Android and iOS devices, check touch targets and text wrapping, stress-test full WebRTC rooms on mixed networks and playtest medal thresholds. Treat these as open checks until measured.

## Commander parade

[Preview the parade](https://mkmdivy.github.io/Worldbattle/?v=parade1#parade). All 32 commander types have distinct marching outfits. Some nations share a commander. The collection shows a live formation preview. Land marches display up to five figures when zoomed in. Tactical view keeps the compact troop counts. Disable motion effects to freeze the gait and flag.

Reach a 3, 5 or 8 capture combo to unlock a bronze, silver or gold banner for that commander. The best tier persists locally, including eligible records in the last 40 matches on upgrade. Only the local player's land formation carries the banner. It does not change match stats or networking.

## City production

A city shows its garrison and a mint bar for the next recruit. Zoom in for the countdown. Gold means local production is capped. Capitals pause at 45, other towns at 30, and incoming troops reserve space under the 99-unit stack limit. The player's rate counts cities currently producing. The store compares current rates with the next level before buying.

Auto claim waits eight game seconds at the start, reserves ten at home and four elsewhere, and targets neutral land only. A single tap on foreign land sets a campaign destination. Weak new towns can receive one reinforcement wave. Tap a friendly city to gather continuously, then tap it again or cancel to stop. Drag a squad for precise control. The map now filters unrelated enemy movements while playing. Spectators see all marches.
