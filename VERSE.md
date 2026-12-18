# MUKTIverse

Run `npm ci` and `npm run dev`. Open `/#showdown` and click the black hole, or go directly to `/verse`. A WebGL 2 browser is required. Three.js and the scene are confined to the game route.

Move with WASD or touch, drag to rotate the camera, jump with Space or the touch arrow, and press E or tap the prompt to interact. The compass offers guided travel. On Sky Circuit jump at each pause. Free movement requires timing the jumps yourself. Collect the first crystal, finish the six island missions and return to the central sphere. The individual final challenge and the community health bar are separate.

## Boss Rush

Open Boss Rush at the Nexus or from any island. Move with WASD, arrows or the touch stick. Collect cyan cores to expose the Creator, jump the orange shockwaves and leave red circles before they detonate. Hold F or Fire to shoot. Tap the wave counter to pause or leave. Each wave restores one heart and grants 20 shards plus 60–150 XP. There is no final wave. The best cleared wave survives retries.

Open Rewards to preview the MUKTI ’27 shirt from both sides. Equipping costs 350 shards once. The wearable in `public/mukti/suit.glb` is a simplified copy of the supplied MUKTI shirt with compressed textures, loaded on demand.

Share a completed mission from its result screen, or the best wave from Pilot. Clearing wave three unlocks a gold card. Players can download a 1080 × 1350 PNG or initiate sharing themselves. On desktop, Share copies a caption when the native share sheet is unavailable. The cards are for social use and are generated on the client.

Sound starts muted. The speaker enables movement and combat effects and a looping Web Audio synth rendering of bars 1–7 of J. S. Bach’s Prelude in C major, BWV 846 (Bach-Gesellschaft Ausgabe, volume XIV, 1866). The game suspends audio while the tab is hidden.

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
