import assert from "node:assert/strict";
import { BOARD_SIZE } from "../data/boardSpaces";
import { MISSION_CARD_MAP } from "../data/missionCards";
import {
  createInitialGameState,
  getEffectiveCardPrice,
  getTradeIntentError,
  reduceWordMarket,
} from "./engine";

function fixedRng(values: number[]): () => number {
  let idx = 0;
  return () => {
    const val = values[idx % values.length];
    idx++;
    return val;
  };
}

// 1. Setup deals 2 distinct missions per player and 10 coins
const initial = createInitialGameState({
  hostName: "An",
  hostAvatar: "🦊",
  guestName: "Binh",
  guestAvatar: "🐰",
  rng: fixedRng([0.5, 0.2, 0.8, 0.1]),
});

assert.equal(initial.players.host.coins, 10);
assert.equal(initial.players.guest.coins, 10);
assert.equal(initial.players.host.missionIds.length, 2);
assert.equal(initial.players.guest.missionIds.length, 2);
assert.equal(
  new Set([
    ...initial.players.host.missionIds,
    ...initial.players.guest.missionIds,
  ]).size,
  4,
);

// 2. Effective price buffs
assert.equal(getEffectiveCardPrice(2, { freeShopping: true }), 1);
assert.equal(getEffectiveCardPrice(1, { freeShopping: true }), 0);
assert.equal(getEffectiveCardPrice(2, { freeShopping: false }), 2);

// 3. Out-of-turn intent is ignored
const nonActive = initial.currentTurn === "host" ? "guest" : "host";
const ignored = reduceWordMarket(initial, nonActive, { type: "ROLL_DICE" });
assert.equal(ignored, initial);

// 4. Roll 1 -> lands on index 1 (Restaurant) -> draws 3 cards -> buys 1 -> turn_manage -> end turn
const active = initial.currentTurn;
const rolled = reduceWordMarket(
  initial,
  active,
  { type: "ROLL_DICE" },
  fixedRng([0.0]), // roll = 1
);
assert.equal(rolled.players[active].position, 1);
assert.equal(rolled.phase, "resolve_market");
assert.equal(rolled.activeMarket?.drawnCardIds.length, 3);

const buyId = rolled.activeMarket!.drawnCardIds[0];
const bought = reduceWordMarket(rolled, active, {
  type: "BUY_WORD_CARD",
  cardId: buyId,
});
assert.equal(bought.phase, "turn_manage");
assert.ok(bought.players[active].wordCardIds.includes(buyId));
assert.ok(bought.players[active].coins < 10);

const endedTurn = reduceWordMarket(bought, active, { type: "END_TURN" });
assert.equal(endedTurn.phase, "turn_roll");
assert.equal(endedTurn.currentTurn, nonActive);

// 5. Passing START awards +2 coins
const nearStart = {
  ...initial,
  currentTurn: "host" as const,
  players: {
    ...initial.players,
    host: { ...initial.players.host, position: BOARD_SIZE - 2, coins: 10 },
  },
};
const wrapped = reduceWordMarket(
  nearStart,
  "host",
  { type: "ROLL_DICE" },
  fixedRng([0.5]), // roll = 4 -> wraps to index 2 (Store)
);
assert.equal(wrapped.players.host.position, 2);
assert.equal(wrapped.players.host.coins, 12);

// 6. Challenge awards coins on correct answer
const beforeChallenge = {
  ...initial,
  currentTurn: "host" as const,
  phase: "resolve_challenge" as const,
  players: {
    ...initial.players,
    host: {
      ...initial.players.host,
      coins: 10,
    },
  },
  activeChallenge: {
    cardId: "ch-spell-2", // DRESS, coinReward: 2
    answered: false,
    submittedAnswer: null,
    isCorrect: null,
    coinsAwarded: 0,
  },
};
const afterChallenge = reduceWordMarket(beforeChallenge, "host", {
  type: "SUBMIT_CHALLENGE",
  answer: "dress",
});
assert.equal(afterChallenge.activeChallenge?.isCorrect, true);
assert.equal(afterChallenge.activeChallenge?.coinsAwarded, 2);
assert.equal(afterChallenge.players.host.coins, 12);

// 7. Trade proposal & acceptance swaps cards and coins atomically
const tradeReady = {
  ...initial,
  currentTurn: "host" as const,
  phase: "turn_manage" as const,
  players: {
    host: {
      ...initial.players.host,
      coins: 10,
      wordCardIds: ["restaurant-cherry"],
    },
    guest: {
      ...initial.players.guest,
      coins: 10,
      wordCardIds: ["store-hat"],
    },
  },
};
const proposed = reduceWordMarket(tradeReady, "host", {
  type: "PROPOSE_TRADE",
  offeredCardIds: ["restaurant-cherry"],
  offeredCoins: 1,
  requestedCardIds: ["store-hat"],
  requestedCoins: 0,
});
assert.ok(proposed.pendingTrade);
const accepted = reduceWordMarket(proposed, "guest", {
  type: "RESPOND_TRADE",
  accept: true,
});
assert.equal(accepted.pendingTrade, null);
assert.deepEqual(accepted.players.host.wordCardIds, ["store-hat"]);
assert.deepEqual(accepted.players.guest.wordCardIds, ["restaurant-cherry"]);
assert.equal(accepted.players.host.coins, 9);
assert.equal(accepted.players.guest.coins, 11);

// 7b. People category cards cannot be traded
const peopleTradeReady = {
  ...initial,
  currentTurn: "host" as const,
  phase: "turn_manage" as const,
  players: {
    host: {
      ...initial.players.host,
      coins: 10,
      wordCardIds: ["people-father", "restaurant-cherry"],
    },
    guest: {
      ...initial.players.guest,
      coins: 10,
      wordCardIds: ["people-mother", "store-hat"],
    },
  },
};
const blockedOffer = reduceWordMarket(peopleTradeReady, "host", {
  type: "PROPOSE_TRADE",
  offeredCardIds: ["people-father"],
  offeredCoins: 0,
  requestedCardIds: ["store-hat"],
  requestedCoins: 0,
});
assert.equal(blockedOffer.pendingTrade, null);

const blockedRequest = reduceWordMarket(peopleTradeReady, "host", {
  type: "PROPOSE_TRADE",
  offeredCardIds: ["restaurant-cherry"],
  offeredCoins: 0,
  requestedCardIds: ["people-mother"],
  requestedCoins: 0,
});
assert.equal(blockedRequest.pendingTrade, null);

// 7c. getTradeIntentError reports clear messages for invalid trade proposals and responses
assert.ok(
  getTradeIntentError(peopleTradeReady, "host", {
    type: "PROPOSE_TRADE",
    offeredCardIds: ["people-father"],
    offeredCoins: 0,
    requestedCardIds: ["store-hat"],
    requestedCoins: 0,
  }),
);
assert.ok(
  getTradeIntentError(tradeReady, "host", {
    type: "PROPOSE_TRADE",
    offeredCardIds: [],
    offeredCoins: 0,
    requestedCardIds: [],
    requestedCoins: 0,
  }),
);
assert.equal(
  getTradeIntentError(proposed, "guest", {
    type: "RESPOND_TRADE",
    accept: true,
  }),
  null,
);
const staleProposed = {
  ...proposed,
  players: {
    ...proposed.players,
    host: { ...proposed.players.host, wordCardIds: [] },
  },
};
assert.ok(
  getTradeIntentError(staleProposed, "guest", {
    type: "RESPOND_TRADE",
    accept: true,
  }),
);

// 8. Completing 3 collection sets does NOT end the game; completing all missions wins
const threeSetsNotWin = {
  ...initial,
  currentTurn: "host" as const,
  phase: "resolve_market" as const,
  players: {
    ...initial.players,
    host: {
      ...initial.players.host,
      coins: 10,
      missionIds: ["mission-01", "mission-04"],
      completedMissionIds: [],
      wordCardIds: [
        "restaurant-cherry",
        "restaurant-banana",
        "restaurant-orange",
        "store-hat",
        "store-t-shirt",
        "store-shorts",
        "people-father",
        "people-mother",
      ],
    },
  },
  activeMarket: {
    category: "people" as const,
    drawnCardIds: ["people-brother", "people-sister", "people-cousin"],
  },
};
const boughtThirdSet = reduceWordMarket(threeSetsNotWin, "host", {
  type: "BUY_WORD_CARD",
  cardId: "people-brother",
});
assert.equal(boughtThirdSet.phase, "turn_manage");
assert.equal(boughtThirdSet.result, null);

// Claiming first mission awards coins and keeps playing
const claimedFirst = reduceWordMarket(boughtThirdSet, "host", {
  type: "CLAIM_MISSION",
  missionId: "mission-01",
});
assert.equal(claimedFirst.phase, "turn_manage");
assert.equal(claimedFirst.result, null);
assert.deepEqual(claimedFirst.players.host.completedMissionIds, ["mission-01"]);

// Claiming final mission immediately wins with reason "mission_set"
const readyForFinalMission = {
  ...claimedFirst,
  players: {
    ...claimedFirst.players,
    host: {
      ...claimedFirst.players.host,
      wordCardIds: [
        ...claimedFirst.players.host.wordCardIds,
        "school-book",
        "school-pencil",
      ],
    },
  },
};
const wonByMissions = reduceWordMarket(readyForFinalMission, "host", {
  type: "CLAIM_MISSION",
  missionId: "mission-04",
});
assert.equal(wonByMissions.phase, "ended");
assert.equal(wonByMissions.result?.reason, "mission_set");
assert.equal(wonByMissions.result?.winnerId, "host");
assert.equal(wonByMissions.result?.players[0].playerId, "host");
assert.equal(wonByMissions.result?.players[0].completedMissions, 2);

// 9. Landing on former Delivery space (index 10) resolves as Place market
const beforePlace = {
  ...initial,
  currentTurn: "host" as const,
  phase: "turn_roll" as const,
  players: {
    ...initial.players,
    host: { ...initial.players.host, position: 9, coins: 10 },
  },
};
const landedOnPlace = reduceWordMarket(
  beforePlace,
  "host",
  { type: "ROLL_DICE" },
  fixedRng([0.0]), // roll = 1 -> index 10 (Place)
);
assert.equal(landedOnPlace.players.host.position, 10);
assert.equal(landedOnPlace.phase, "resolve_market");
assert.equal(landedOnPlace.activeMarket?.category, "place");
assert.equal(landedOnPlace.activeMarket?.drawnCardIds.length, 3);

// 10. SKIP_MARKET with endTurn: true skips buying and immediately ends the turn
const skippedAndEnded = reduceWordMarket(landedOnPlace, "host", {
  type: "SKIP_MARKET",
  endTurn: true,
});
assert.equal(skippedAndEnded.phase, "turn_roll");
assert.equal(skippedAndEnded.activeMarket, null);
assert.equal(skippedAndEnded.currentTurn, "guest");
assert.equal(skippedAndEnded.turnNumber, landedOnPlace.turnNumber + 1);
assert.equal(
  skippedAndEnded.decks.words.place.length,
  landedOnPlace.decks.words.place.length + 3,
);

// 11. Lucky Box spell_mission_word picks a word from player's missionIds and awards it for free on correct spelling
const beforeLuckySpell = {
  ...initial,
  currentTurn: "host" as const,
  phase: "turn_roll" as const,
  decks: {
    ...initial.decks,
    luckyBoxes: ["lucky-03", "lucky-04"],
  },
  players: {
    ...initial.players,
    host: {
      ...initial.players.host,
      position: 6,
      coins: 5,
      missionIds: ["mission-02", "mission-12"], // store-hat, store-t-shirt, store-shorts + school-notebook, school-ruler, school-bag
      wordCardIds: ["store-hat"],
    },
  },
};
const landedOnLuckySpell = reduceWordMarket(
  beforeLuckySpell,
  "host",
  { type: "ROLL_DICE" },
  fixedRng([0.0, 0.0]), // roll = 1 -> index 7 (Lucky Box), pick index 0 from unowned mission words ("store-t-shirt")
);
assert.equal(landedOnLuckySpell.players.host.position, 7);
assert.equal(landedOnLuckySpell.phase, "resolve_challenge");
assert.equal(landedOnLuckySpell.activeChallenge?.cardId, "lucky-03");
assert.equal(landedOnLuckySpell.activeChallenge?.rewardWordCardId, "store-t-shirt");

const allowedMissionWords = new Set(
  beforeLuckySpell.players.host.missionIds.flatMap(
    (id) => MISSION_CARD_MAP[id].requiredWordIds,
  ),
);
assert.ok(
  allowedMissionWords.has(landedOnLuckySpell.activeChallenge!.rewardWordCardId!),
);

// Correct spelling (without hyphen) awards the card with 0 coins spent
const afterLuckySpellRight = reduceWordMarket(landedOnLuckySpell, "host", {
  type: "SUBMIT_CHALLENGE",
  answer: "tshirt",
});
assert.equal(afterLuckySpellRight.activeChallenge?.isCorrect, true);
assert.equal(afterLuckySpellRight.players.host.coins, 5);
assert.ok(afterLuckySpellRight.players.host.wordCardIds.includes("store-t-shirt"));

const afterLuckySpellConfirm = reduceWordMarket(afterLuckySpellRight, "host", {
  type: "CONFIRM_MODAL",
});
assert.equal(afterLuckySpellConfirm.phase, "turn_manage");
assert.equal(afterLuckySpellConfirm.activeChallenge, null);

// Wrong spelling does not award the word card or deduct coins
const afterLuckySpellWrong = reduceWordMarket(landedOnLuckySpell, "host", {
  type: "SUBMIT_CHALLENGE",
  answer: "wrongword",
});
assert.equal(afterLuckySpellWrong.activeChallenge?.isCorrect, false);
assert.equal(afterLuckySpellWrong.players.host.coins, 5);
assert.equal(
  afterLuckySpellWrong.players.host.wordCardIds.includes("store-t-shirt"),
  false,
);

// 12. Build-sentence challenge awards the reward word card on correct order
const beforeBuildSentence = {
  ...initial,
  currentTurn: "host" as const,
  phase: "resolve_challenge" as const,
  players: {
    ...initial.players,
    host: {
      ...initial.players.host,
      coins: 10,
      wordCardIds: [],
    },
  },
  activeChallenge: {
    cardId: "ch-sentence-1", // "I need a hat" -> store-hat
    answered: false,
    submittedAnswer: null,
    isCorrect: null,
    coinsAwarded: 0,
  },
};
const afterBuildSentenceRight = reduceWordMarket(beforeBuildSentence, "host", {
  type: "SUBMIT_CHALLENGE",
  answer: "I need a hat",
});
assert.equal(afterBuildSentenceRight.activeChallenge?.isCorrect, true);
assert.equal(afterBuildSentenceRight.activeChallenge?.coinsAwarded, 0);
assert.equal(afterBuildSentenceRight.players.host.coins, 10);
assert.deepEqual(afterBuildSentenceRight.players.host.wordCardIds, ["store-hat"]);

const afterBuildSentenceWrong = reduceWordMarket(beforeBuildSentence, "host", {
  type: "SUBMIT_CHALLENGE",
  answer: "I hat need a",
});
assert.equal(afterBuildSentenceWrong.activeChallenge?.isCorrect, false);
assert.deepEqual(afterBuildSentenceWrong.players.host.wordCardIds, []);

// 13. Event build_mission_sentence picks a mission word + sentence prompt and awards it on correct sentence
const beforeEventSentence = {
  ...initial,
  currentTurn: "host" as const,
  phase: "turn_roll" as const,
  decks: {
    ...initial.decks,
    events: ["event-13"],
  },
  players: {
    ...initial.players,
    host: {
      ...initial.players.host,
      position: 5,
      coins: 5,
      missionIds: ["mission-02", "mission-12"], // store-hat, store-t-shirt, store-shorts + school-notebook, school-ruler, school-bag
      wordCardIds: ["store-hat"],
    },
  },
};
const landedOnEventSentence = reduceWordMarket(
  beforeEventSentence,
  "host",
  { type: "ROLL_DICE" },
  fixedRng([0.0, 0.0]), // roll = 1 -> index 6 (Event), pick index 0 from unowned mission words ("store-t-shirt")
);
assert.equal(landedOnEventSentence.players.host.position, 6);
assert.equal(landedOnEventSentence.phase, "resolve_challenge");
assert.equal(landedOnEventSentence.activeChallenge?.cardId, "event-13");
assert.equal(
  landedOnEventSentence.activeChallenge?.rewardWordCardId,
  "store-t-shirt",
);
assert.ok(landedOnEventSentence.activeChallenge?.sentencePrompt);

const expectedEventSentence =
  landedOnEventSentence.activeChallenge!.sentencePrompt!.words.join(" ");
const afterEventSentenceRight = reduceWordMarket(
  landedOnEventSentence,
  "host",
  {
    type: "SUBMIT_CHALLENGE",
    answer: expectedEventSentence,
  },
);
assert.equal(afterEventSentenceRight.activeChallenge?.isCorrect, true);
assert.equal(afterEventSentenceRight.players.host.coins, 5);
assert.ok(
  afterEventSentenceRight.players.host.wordCardIds.includes("store-t-shirt"),
);

const afterEventSentenceConfirm = reduceWordMarket(
  afterEventSentenceRight,
  "host",
  { type: "CONFIRM_MODAL" },
);
assert.equal(afterEventSentenceConfirm.phase, "turn_manage");
assert.equal(afterEventSentenceConfirm.activeChallenge, null);

const afterEventSentenceWrong = reduceWordMarket(
  landedOnEventSentence,
  "host",
  {
    type: "SUBMIT_CHALLENGE",
    answer: "wrong sentence order",
  },
);
assert.equal(afterEventSentenceWrong.activeChallenge?.isCorrect, false);
assert.equal(
  afterEventSentenceWrong.players.host.wordCardIds.includes("store-t-shirt"),
  false,
);

console.log("engine.test.ts PASSED");
