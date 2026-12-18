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

