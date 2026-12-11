import assert from "node:assert/strict";
import {
  DEFAULT_TEAM_TILES_PREFS,
  TEAM_TILES_STORAGE_KEY,
  type TeamTilesStorageBlob,
} from "../../types/teamTiles";
import {
  clearTeamTilesActiveGame,
  loadTeamTilesStorage,
  saveTeamTilesStorage,
} from "./storage";

class MemoryStorage implements Storage {
  private map = new Map<string, string>();
  get length() { return this.map.size; }
  clear() { this.map.clear(); }
  getItem(key: string) { return this.map.has(key) ? this.map.get(key)! : null; }
  key(index: number) { return [...this.map.keys()][index] ?? null; }
  removeItem(key: string) { this.map.delete(key); }
  setItem(key: string, value: string) { this.map.set(key, value); }
}

const mem = new MemoryStorage();
assert.deepEqual(loadTeamTilesStorage(mem), {
  prefs: DEFAULT_TEAM_TILES_PREFS,
  activeGame: null,
});

const blob: TeamTilesStorageBlob = {
  prefs: { ...DEFAULT_TEAM_TILES_PREFS, boardSize: 24, soundOn: false },
  activeGame: null,
};
saveTeamTilesStorage(blob, mem);
assert.deepEqual(loadTeamTilesStorage(mem), blob);

const keptPrefs = { ...DEFAULT_TEAM_TILES_PREFS, boardSize: 24 as const };
mem.setItem(TEAM_TILES_STORAGE_KEY, JSON.stringify({
  prefs: keptPrefs,
  activeGame: {},
}));
assert.deepEqual(loadTeamTilesStorage(mem), {
  prefs: keptPrefs,
  activeGame: null,
});

mem.setItem(TEAM_TILES_STORAGE_KEY, "{not-json");
assert.deepEqual(loadTeamTilesStorage(mem), {
  prefs: DEFAULT_TEAM_TILES_PREFS,
  activeGame: null,
});
assert.equal(mem.getItem(TEAM_TILES_STORAGE_KEY), null);

saveTeamTilesStorage({
  prefs: DEFAULT_TEAM_TILES_PREFS,
  activeGame: {
    tiles: [],
    scores: [1, 2],
    currentTeamIndex: 0,
    phase: "board",
    activeTileIndex: null,
    prefs: DEFAULT_TEAM_TILES_PREFS,
  },
}, mem);
clearTeamTilesActiveGame(mem);
const after = loadTeamTilesStorage(mem);
assert.equal(after.activeGame, null);
assert.deepEqual(after.prefs, DEFAULT_TEAM_TILES_PREFS);

console.log("storage.test.ts: ok");
