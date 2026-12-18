# MUKTIverse

Run `npm ci` and `npm run dev`. Open `/#showdown` and click the black hole, or go directly to `/verse`. A WebGL 2 browser is required. Three.js and the scene are confined to the game route.

Move with WASD or touch, drag to rotate the camera, jump with Space or the touch arrow, and press E or tap the prompt to interact. The compass offers guided travel. On Sky Circuit jump at each pause. Free movement requires timing the jumps yourself. Kepler Station has gone silent. Select the compass and deploy to a field mission. Each of the first six routes ends at an alien nest. Kill the brood, get within ten metres of its heart, and destroy it to restore the station. The recovered transmission appears on the result and in Atlas. The six facilities account for 90% of liberation. Kill Vesper after all six are online to clear the remaining 10% and watch the ending. An earlier hunt earns its normal rewards and leaves the campaign open. Replay routes to improve your score. The optional terminal challenges and community event remain independent.

## Hunt Vesper

Start from the crossed blades. Strafe with WASD or the touch stick. Drag the viewfinder onto the cyan weak point. Hold F or Fire to shoot, release to recharge, press E or Strike within eight metres for melee. Shift sprints, C walks and Q dodges. Jump the sweep with Space. An evasion in the final ten ticks of a sweep, cleaver or starfall gives a short counter window. Strike from any distance or shoot while it lasts. Gravity wells and heart ruptures require crossing the marked boundary. Avoid two attacks in each of the first two phases and three in the final phase to break the armour. Tap Vesper’s name to pause. The kill clock stops at the final hit. Choose Descend further after victory for a faster rematch.

## Field missions and records

The compass opens Atlas. Pick a route for direct deployment, or follow bridges on foot and look for side paths beyond the six original islands. Two distinct course wins open Ashfall and three open The Throat. Six hidden echoes unlock Ghost Frequency. The original terminals remain as optional challenges. A first route clear unlocks the lance and three unlock a shield that restores hull on counters. Jump again in the air for a boost costing 16 stamina. Sprinting spends stamina. A rescue at the middle crossing costs three seconds and works once per run. Watch for orange collapsing lifts and moving decks. On foot outside missions, watch for ambushes on infected routes. Hold F for short bursts against the nearest visible target within 17 m. Release between bursts to manage heat. Strike with E inside 3.7 m to bypass armour. Clear a red circle or dodge on impact. Scores include time, remaining hull, difficulty and accuracy. The crash site also rewards oxygen conservation. Daily credit is shared with the corresponding island and rolls over at midnight IST.

Pilot shows the last eight results, titles, course records and grade. Grades E through SSS require 0, 1, 2, 3, 5, 7, 9 and 12 marks. Each route gives one mark. A kill gives two. Finding every echo, a 6,000-point combat score and reaching depth three each give one more. Rankings includes XP, teams, colleges, highest combat score, sum of personal course bests and fastest kill. Timing uses active simulation ticks. The server validates the input stream and elapsed credit, not a client-provided score. This does not prevent scripted inputs or multiple identities.

Rewards offers a preview of the MUKTI ’27 shirt. Equipping it costs 350 shards once. After a win, download a 1080 × 1350 PNG or initiate sharing. Desktop can copy a caption if native sharing is unavailable. The client-generated cards are for social use. Depth three unlocks the gold frame.

## Art, audio and performance

The game builds its 3D geometry, astronomical projection, joint animation and sound effects in code. The black hole uses original generated artwork in public/verse/eclipse.webp. The scans and lighting in public/verse are from Poly Haven under [CC0](https://polyhaven.com/license). These include [Rock Face 03](https://polyhaven.com/a/rock_face_03) and [Rusty Metal 02](https://polyhaven.com/a/rusty_metal_02) with diffuse, normal and roughness maps, [Fabric Pattern 07](https://polyhaven.com/a/fabric_pattern_07) normal and roughness maps and the [Moonless Golf](https://polyhaven.com/a/moonless_golf) HDR environment. The on-demand wearable in `public/mukti/suit.glb` is a simplified copy of the project owner’s supplied MUKTI shirt with compressed textures. The character and creatures are original designs. Sound starts muted. The speaker enables effects, filtered wind and a looping Web Audio synth adaptation of bars 1–7 of J. S. Bach’s Prelude in C major, BWV 846 (public-domain Bach-Gesellschaft Ausgabe, volume XIV, 1866). Playback rate responds to combat phases. Hidden tabs suspend audio.

Select **Play transmission** on a completed route or in **Atlas → Recovered transmissions** to hear the crew reports. This control uses an installed English voice when the browser exposes one. The text is always available. Playback stops on exit or when switching tabs.

Controls offers adaptive, performance and quality resolution. Performance mode halves the rock instances, lowers the shadow update rate and hides the extra vapour layer. Region detail is culled by distance and sector. Vesper’s scene is constructed on first entry and cached for rematches. Asset resources are released on route exit.

## Simulation tests

Run the movement and combat tests with the installed TypeScript compiler and Node.

```sh
out=$(mktemp -d)
node_modules/.bin/tsc --skipLibCheck --target es2020 --module commonjs --outDir "$out" src/app/verse/arena.test.ts && node --test "$out/arena.test.js"
```

## Saves and hosting

- Development uses ignored files in `.verse-data/`. This is for a single local server. The HttpOnly cookie identifies a pilot for one year. Clearing cookies or switching browsers creates a new pilot.
- Production requires HTTPS, PostgreSQL and the Prisma migration in `prisma/migrations/20261218000000_verse`. Review all pending migrations before using the project's `npm run db:deploy`. Use `VERSE_DATABASE=postgres` to exercise the database in development against a test database.
- A server replays input at 30 ticks per second. XP, shard balances, suits and one-time completion are server-owned. Other pilots are interpolated snapshots, refreshed about every 1.8 seconds. At most 12 are shown. Progress since the last sync can be lost when closing a tab.
- Names, teams and colleges are self-reported. Browser identities do not verify unique participants. For a public prize competition, link eligibility to verified registration, moderate names and rate-limit session creation. Load-test the database and check hardware performance on event devices.

## Optional campus signals

Generate a different random token for each location. For example, run:

```sh
node -e 'const c=require("node:crypto"),v=c.randomBytes(24).toString("hex"); console.log("/verse?signal="+v,c.createHash("sha256").update(v).digest("hex"))'
```

Encode the site's HTTPS origin plus that path as a QR code. Set the server variable `VERSE_QR_HASHES` to the comma-separated hashes without spaces. Restart the server. Each pilot can collect a signal once for 100 XP and 100 shards. Links can be shared and do not prove physical attendance.

## Optional prizes

Leave `VERSE_PRIZES` unset for digital rewards only. The suit locker accepts a server-only JSON array of prize objects with a unique name, a positive integer shard cost and a list of unique vendor-issued codes. Example shape with no stock:

```json
[{"name":"Festival sticker pack","cost":1000,"codes":[]}]
```

A confirmed claim deducts shards and saves a code to the pilot. Keep names and issued codes stable. The provider or event desk must verify and mark codes used at fulfilment. This feature does not change checkout prices or process payments.
