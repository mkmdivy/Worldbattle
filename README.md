# World Battle

![World Battle](art/cover.webp)

세계지도 위에서 출신국을 뽑고, 병력을 모아 도시와 수도를 점령하는 실시간 게임입니다. 한국어와 영어를 지원합니다.

## 플레이

- 세계전은 238칸, 최대 15분입니다. 지역 전장 6개는 최대 7분입니다. 봇 1~3명과 플레이하거나 관전 중 다음 판에 참가하세요.
- 노란 점선이 있는 땅을 누르면 인접한 병력이 출정합니다. 한 부대만 보내려면 드래그하세요. 자동 모드에서도 직접 명령할 수 있습니다.
- 수도는 처음 60초 동안 보호됩니다. 수도를 잃으면 모든 땅이 넘어갑니다. 전장의 60%를 차지하거나 최후까지 남으면 승리하며, 시간이 끝나면 영토 수로 순위를 정합니다.
- 금광은 수입을 늘리고 요새는 방어력을 높입니다. 궁수탑과 수도는 병력이 10명 이상일 때 두 칸 이내의 전투를 지원합니다. 전투는 병력 수와 특성, 강화, 소폭의 무작위 변수로 판정합니다.
- 마지막 20% 시간에는 생산과 행군이 빨라집니다. 우승하면 다음 판에 병력 생산 두 배 또는 출발지 지정을 선택할 수 있습니다.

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

While a manually ordered squad is moving, tap a teal dotted tile to queue one more destination. Tap the reservation again to cancel. Survivors only continue if they win and can leave at least one defender behind. The queued order retains the chosen send fraction.

## World royale

The world map offers Classic, 12 and 24 factions. In royale, the last surviving capital wins. If several remain after 15 minutes, land holdings decide the winner. The top bar shows surviving factions. Tap the leading players to see all standings.

Choose Play online → World royale to invite 1 to 23 friends by a single link. Wait for the online count, then start. The host fills all vacant seats with bots. An invited player who disconnects during play hands their seat to a bot. Joining after launch, host migration, public matchmaking and relay fallback are unavailable in royale. Connections are direct WebRTC via PeerJS. Share the link only with friends you trust. Practical player capacity depends on host upload bandwidth, device and network reachability. Start a new room for another round. The separate 1v1 mode retains its relay and rematch options.

## Capital commands

The gold crown tracks home, including on the minimap. Tap the crown panel to recenter. As an enemy approaches the capital, tap the panel or press D to gain 80% extra capital defense for 2 seconds. It recharges in 14 game seconds. Tap the green recommendation or press Q to dispatch the displayed attacking force against the listed defenders. Recommendations respect half orders. Select a friendly tile to take manual control. Red targeting rings mark incoming attacks on your territory, green rings mark outgoing attacks.

Battle voices now default to the CC0 Fighter announcer. Choose Cast or Local in settings for the commander recordings or installed device voices.
