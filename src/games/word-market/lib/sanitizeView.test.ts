import assert from "node:assert/strict";
import { createInitialGameState } from "./engine";
import { sanitizeView } from "./sanitizeView";

const state = createInitialGameState({
  hostName: "An",
  hostAvatar: "🦊",
  guestName: "Binh",
  guestAvatar: "🐰",
  settings: { winMode: "timed", timeLimitMinutes: 10 },
});

const guestView = sanitizeView(state, "guest");
assert.equal(guestView.viewerId, "guest");
assert.deepEqual(guestView.me.missionIds, state.players.guest.missionIds);
assert.equal(guestView.opponent.uncompletedMissionCount, 2);
assert.equal("missionIds" in guestView.opponent, false);
assert.equal("decks" in guestView, false);

const hostView = sanitizeView(state, "host");
assert.equal(hostView.viewerId, "host");
assert.deepEqual(hostView.me.missionIds, state.players.host.missionIds);
assert.equal(hostView.opponent.uncompletedMissionCount, 2);
assert.equal("missionIds" in hostView.opponent, false);

console.log("sanitizeView.test.ts PASSED");
