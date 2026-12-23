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

// Lucky Box mission spell hides rewardWordCardId from opponent until answered correctly
const duringLuckySpell = {
  ...state,
  currentTurn: "host" as const,
  phase: "resolve_challenge" as const,
  activeChallenge: {
    cardId: "lucky-03",
    rewardWordCardId: "restaurant-cherry",
    answered: false,
    submittedAnswer: null,
    isCorrect: null,
    coinsAwarded: 0,
  },
};
assert.equal(
  sanitizeView(duringLuckySpell, "host").activeChallenge?.rewardWordCardId,
  "restaurant-cherry",
);
assert.equal(
  sanitizeView(duringLuckySpell, "guest").activeChallenge?.rewardWordCardId,
  undefined,
);

const afterLuckySpellCorrect = {
  ...duringLuckySpell,
  activeChallenge: {
    ...duringLuckySpell.activeChallenge,
    answered: true,
    submittedAnswer: "CHERRY",
    isCorrect: true,
  },
};
assert.equal(
  sanitizeView(afterLuckySpellCorrect, "guest").activeChallenge?.rewardWordCardId,
  "restaurant-cherry",
);

const afterLuckySpellWrong = {
  ...duringLuckySpell,
  activeChallenge: {
    ...duringLuckySpell.activeChallenge,
    answered: true,
    submittedAnswer: "APPLE",
    isCorrect: false,
  },
};
assert.equal(
  sanitizeView(afterLuckySpellWrong, "guest").activeChallenge?.rewardWordCardId,
  undefined,
);

// Event build_mission_sentence hides both rewardWordCardId and sentencePrompt from opponent until answered correctly
const duringEventSentence = {
  ...state,
  currentTurn: "host" as const,
  phase: "resolve_challenge" as const,
  activeChallenge: {
    cardId: "event-13",
    rewardWordCardId: "restaurant-cherry",
    sentencePrompt: {
      vietnamese: "Tôi muốn một quả anh đào",
      words: ["I", "want", "a", "cherry"],
    },
    answered: false,
    submittedAnswer: null,
    isCorrect: null,
    coinsAwarded: 0,
  },
};
assert.equal(
  sanitizeView(duringEventSentence, "host").activeChallenge?.rewardWordCardId,
  "restaurant-cherry",
);
assert.deepEqual(
  sanitizeView(duringEventSentence, "host").activeChallenge?.sentencePrompt
    ?.words,
  ["I", "want", "a", "cherry"],
);
assert.equal(
  sanitizeView(duringEventSentence, "guest").activeChallenge?.rewardWordCardId,
  undefined,
);
assert.equal(
  sanitizeView(duringEventSentence, "guest").activeChallenge?.sentencePrompt,
  undefined,
);

const afterEventSentenceCorrect = {
  ...duringEventSentence,
  activeChallenge: {
    ...duringEventSentence.activeChallenge,
    answered: true,
    submittedAnswer: "I want a cherry",
    isCorrect: true,
  },
};
assert.equal(
  sanitizeView(afterEventSentenceCorrect, "guest").activeChallenge
    ?.rewardWordCardId,
  "restaurant-cherry",
);
assert.deepEqual(
  sanitizeView(afterEventSentenceCorrect, "guest").activeChallenge
    ?.sentencePrompt?.words,
  ["I", "want", "a", "cherry"],
);

console.log("sanitizeView.test.ts PASSED");
