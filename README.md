# Tower Atlas

[Play in English or Korean](https://mkmdivy.github.io/Worldbattle/)

Choose a tower and a capital. Every house starts with one tower. Each capture brings a new tower online. Reach travels through friendly sites. At 42 towers, or as the last house standing, you win. After ten minutes the highest tower count wins, then total captures and finally starting order.

타워와 시작 도시를 고르세요. 점령한 지역에는 내 타워가 생깁니다. 아군 땅을 따라 사거리가 늘어납니다. 42곳을 차지하거나 마지막까지 살아남으면 승리합니다. 10분이 지나면 보유 지역 수, 누적 점령 수, 시작 순서로 승부를 정합니다.

Each tower has four ranks each in attack, range, and defense. Appearance changes at levels 2 and 4. Web Audio effects start with interaction.

타워마다 공격, 사거리, 성벽을 각각 4단계까지 강화할 수 있습니다. 2레벨과 4레벨에 외형이 바뀝니다. 처음 누른 뒤부터 효과음이 재생됩니다.

The game uses a nine-frame illustrated tower atlas. The coastline is derived from [Natural Earth 1:110m land](https://github.com/nvkelso/natural-earth-vector/blob/master/geojson/ne_110m_land.geojson), public domain. Cities are spaced for play. Regions and routes are fictional. Cinzel Decorative and Barlow Condensed are distributed with their SIL Open Font Licenses.

Serve the root directory over HTTP. Run tests with `node --test siege.test.mjs`. Publish English and Korean together from main on GitHub Pages. Existing levels migrate to the three paths.

Tap an in-range target to spend a shot. Follow up within 0.5 seconds of impact for double damage. Each of three shared charges takes 2 seconds to refill. Choose one class perk at level 2 and a capture perk at level 4. Perks stay until the tower changes hands.

사거리 안의 타워를 누르면 직접 사격합니다. 적중 후 0.5초 안에 다시 쏘면 두 배 피해를 줍니다. 최대 세 발까지 모이며 2초마다 한 발씩 충전됩니다. 2레벨에는 전용 특성, 4레벨에는 점령 특성을 고릅니다. 타워를 빼앗기면 특성이 사라집니다.
