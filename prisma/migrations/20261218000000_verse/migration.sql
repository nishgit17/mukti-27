CREATE TABLE "verse_players" (
  "id" TEXT PRIMARY KEY,
  "state" JSONB NOT NULL,
  "xp" INTEGER NOT NULL DEFAULT 0,
  "damage" INTEGER NOT NULL DEFAULT 0,
  "updatedAt" TIMESTAMP(3) NOT NULL
);
CREATE INDEX "verse_players_xp_idx" ON "verse_players"("xp");
CREATE INDEX "verse_players_updatedAt_idx" ON "verse_players"("updatedAt");
