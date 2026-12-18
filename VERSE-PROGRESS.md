# MUKTIverse · The last transmission

Baseline ef910f6 on codex/feat-3d-model-added. The existing Next route, site portal, procedural Nexus, supplied shirt, local saves, Prisma and 30 Hz replay are preserved. The old stationary eye, automatic damage, quiz chain and overhead camera were the principal limits. Keep changes isolated to the game. No deployment or remote push requested.

## Roadmap and resume point

1. In progress · rebuild the fight as a separate third-person stage. Shared inputs, orbit strafing, aim, stamina, evasion, weak points, escalating patterns, victory, replay, desktop and touch.
2. Art and feel · articulated creature, astronaut details, camera, weather, impact, audio, accessible graphics and HUD. Browser test encounter and iterate.
3. Exploration · extend six routes, region landmarks and hazards, skill contracts, secrets, progressive gates, unlocks and daily replay.
4. Competition · server records, grades E through SSS, history, event boards, rewards, titles and social proof.
5. Validation · deterministic tests and actual Chrome play, interruption and persistence, touch layout, performance sampling, lint, type checks and production build. Document sources and remaining limitations.

Resume with step 1 in src/app/verse/arena.ts. Use the API as authority for awards and treat browser input as untrusted. Preserve pre-existing profiles. Do not commit local saves or unrelated scripts/backups. Dev URL http://localhost:3001/verse. No new build tested yet. Update this document at each milestone.


## Combat milestone

Steps 1 and 2 playable. Vesper has a dedicated lazily constructed scene with articulated horns, claws, telegraphs, ground warnings, camera, effects, impact noise and tempo changes to the existing Bach loop. The server replays fixed inputs including aim. Counters, melee, dodge, sprint, three phases, death, rematch depth and persistent records implemented. Local Chrome played the intro, strafing, shooting, jump, defeat and retry on desktop and narrow viewport. Adjusted camera distance and hand deformation after inspection. TypeScript and four combat tests passed including victory replay. Remaining risk areas include real mobile performance, balance and the absence of a full browser win test yet. Resume at step 3. Do not use the old Boss Rush instructions in VERSE.md until refreshed.


## Frontier milestone

Steps 3 and 4 implemented. The world now extends beyond each island to a 99 m gate with a separate echo spur. Seven contracts share fixed tick physics with the server. Towers were moved away from lanes after a visual review. Rank progression, a weapon and shield, per-course bests, history and three competition boards are in place. Existing challenge terminals can still be used. Eleven deterministic tests passed, including seven input-only course completions. Chrome verified relay, orchard, wreck, fall and retry views. TypeScript and focused Next lint passed. Resume at step 5 with end-to-end victory and reload, then review the leaderboard, tune and build. Production Postgres and physical phone performance remain untested. The tunnel is a covered rock passage on the ridge, not subterranean terrain.


## Full browser playthrough

The first win exposed a score discrepancy during the death sequence and an easy route through the phase transitions. Fixed both. The killing blow now freezes the timer and two successful evasions are required in each phase. A new local test pilot cleared Glass Orchard in 5.53 s with 2,933 points, unlocked the lance, cleared Vesper with five timed dodges and 18 weak shots in 13.93 s. 7,748 on the results screen matched the saved score. Reload preserved both records. Continued to depth 2 and verified the fastest-kill leaderboard. 13 simulation tests pass. Next run the production build, check difficulty, performance and interruption handling, then clean up only generated test pilots.


## Current handoff · local playable build

This section supersedes the earlier resume notes. The engine, encounter, contracts and progression are implemented locally. No remote changes, database deployment or event release. The previous checkpoints are ef910f6 (baseline), 5c2e3d2 (combat) and f9110a3 (frontier). The commit containing this section is the validation checkpoint.

- The last combat pass moved the gravity well into the final phase, added a third seal there and varied rematch attack order. Ashfall now predicts movement. Stamina has an exhaustion threshold. Network requests time out and hidden tabs release held inputs.
- A fresh headless Chrome playthrough earned 2,913 points in Glass Orchard. Vesper took 16.80 s of active simulation with 19 weak hits and four perfect dodges. The game and server agreed on 7,483 points after the death animation. Reload, depth 2, pause, quit and fastest-kill board passed. The run used automated keyboard and mouse inputs. This is not a human difficulty estimate.
- Short Chrome samples counted about 60 WebGL clears per second at 1280 × 800 in the hub and 1024 × 640 and 312 × 675 in combat with performance mode. Offline simulation showed reconnect and regained a playable fight. A portrait backward dodge exposed a pillar blocking the camera. Moved pillars beyond the camera and suppressed near-view debris. Follow-up 390 × 844 checks confirmed the view, HUD and shirt preview. Test-only pilots were moved outside the project.
- All 13 tests passed using the command in VERSE.md. TypeScript, scoped Next lint, git diff --check and an isolated production Next build passed. /verse first-load JS is 277 kB. Existing image lint and browser-data warnings remain elsewhere.
- Scope and known limits · the six extensions are linear routes with optional side paths. The tunnel is a roofed ridge. The procedural astronaut and monster retain a stylized look. One major boss, scripted sentries and bombardment are implemented. There is no general roaming enemy AI, second mini-boss or fully destructible scenery. Simulated time pauses on interruption. Up to one sync interval can be lost and local browser identity is not verified event identity. Asset sources and operating notes are in VERSE.md.
- Production persistence check passed on the final Next build and an isolated PostgreSQL 15 cluster over a private Unix socket. Applied the Verse migration, initialized five concurrent pilots and checked all three event board orders with fixture records. Verified two submissions of one revision only advanced state once, an unearned descent was refused, too many movement ticks triggered a resync, and the pilot could exit. Shut down the test services. The festival database was untouched.
- Exact resume point for further work · profile physical student devices and playtest the final phase with humans. If extending the content, add a branching cave and a mobile adversary to the covered route, reusing the server simulation. No automated continuation scheduled.

## Reclamation · simulation milestone
Branch baseline 79de226. Seven routes now have deterministic traversal tests through the updated gate conditions including colony combat. Shared state covers moving and failing surfaces, boost, checkpoint, six alien variants, roaming ambushes, campaign records and mobile Vesper. Existing profiles keep their earned items and records. New nests are tracked separately. Next integrate rendering in frontier.ts, world.ts and combat.ts, update HUD and finale, then browser validation. Intermediate checkpoint only, previous renderer still references old route data.

## Reclamation · art and progression
Integrated the shared simulation with the 3D station, canyon, astronaut rig, alien life, Vesper and planetary ending. Authored original eclipse sky art and included the Poly Haven material sources in VERSE.md. The pilot is built from articulated garment meshes and hardware. The last six nests unlock the final 10% by defeating Vesper. Practice hunts remain available.

All 16 tests passed, including serialized server replay through all six regions, repeated clears, finale and rematch. TypeScript, focused lint, an isolated Next production build and an isolated PostgreSQL verification passed. Visual checks included desktop, portrait, mission, Vesper and summit states. The production game route measured 289 kB of initial JS plus separately loaded art. No deployment. Continue with live keyboard playtesting and Performance mode verification. The previous development servers were restarted after timeouts.

## Reclamation · browser checks and final polish
- Added mechanical sentries, relay gantries, light strips attached to each moving span, nest portals, alien armour and regional lighting. The active portal is visible from deployment. Ashfall strike markers follow deck elevation. Portrait traversal has more forward visibility. Arena pylons fade in the camera path and broken pylons keep their molten damage markers.
- Debriefs replace the stale objective with rewards and optional local speech playback. Atlas retains transcripts on devices without local voices. Returning home preserves cleared territory immediately.
- Automated Chrome keyboard input in Performance mode completed The Last Relay with all three relays, 81% hull, 13.50 simulation seconds and 4,837 points. Confirmed a rank increase and the same result on reload. A second run tested a Glass Orchard failure. Moved only test pilots out of the local saves. A short hub sample counted around 60 animation callbacks per second. This does not measure sustained GPU throughput.
- Checked staged Chrome views of stations, relay gates, sentries, nest combat, elevated Ashfall danger zones, Vesper and molten hazards. Inspected 390 × 844 portrait views, including rewards and the playback control. Verified play and stop button state. These are browser viewport checks, not physical phone tests.
- Final checks passed for all 16 Node tests, TypeScript, scoped Next lint, git diff --check and isolated Next production build. The game loads 291 kB of initial JS plus art. Other pages retain pre-existing image lint warnings and Browserslist data is stale.
- Resume with physical device profiling and human difficulty tuning on Ashfall, The Throat and the final Vesper phase. The character and aliens are original articulated meshes with stylized details. Routes are designed corridors with side paths, lighting uses layered fog, and traversal uses boosts and short mantles without wall running. No automated continuation or deployment scheduled.

## Linear campaign and combat controls

- Start at the forward pier or choose Start campaign. Returning saves can use Atlas. Six connected sectors use 80 m offsets. Two sectors and their question locks precede each of Serrix, The Choir and Vesper. Server-side checkpoints advance after the correct answer or guardian kill. Legacy islands are optional. The home page entry is outside the black hole on desktop and mobile.
- Added a reduced, rigged NASA Z-2 player, animated ground creatures and three guardian variants. The Choir has extra jaws and layered wings. See VERSE.md for credits, rebuild instructions for the creatures and artwork limitations. The shirt keeps its fitted lightweight body. The sound switch enables a faster Grieg adaptation.
- Arrows consistently move, R recentres, and held left click, F or Fire tracks threats and the nest heart. A live test caught early mouse holds being lost at the nest boundary. The corrected run collected all three relays, cleared the brood and core in 12.33 simulation seconds with 5,058 points, restored the result after reload, rejected a wrong answer and entered Glass Orchard on the right one. Moved only generated test saves out of local storage.
- Rechecked the ground camera, three guardians and desktop and portrait layouts in Chrome. In separate 4.2 second samples, 252 animation frames issued WebGL colour clears during The Choir and another 252 during a Glass Orchard encounter at 1056 × 672. Staged encounters used simulated snapshots. These counts measure submissions, not GPU completion or sustained phone performance.
- All 18 Node tests pass including a full nine-stage replay, checkpoint reloads, wrong answers and no-target shots. TypeScript, scoped lint and a clean temporary production build passed. The game has 295 kB initial JS plus assets. Next reported unrelated image warnings and stale Browserslist data.
- Next validation should use physical phones, check long sessions and tune higher-sector difficulty with people playing. No deployment or remote push.
