import assert from "node:assert/strict";
import { BOARD_SIZE } from "../data/boardSpaces";
import { createInitialGameState, getEffectiveCardPrice, reduceWordMarket } from "./engine";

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
  settings: { winMode: "collection_race", timeLimitMinutes: 15 },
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
assert.equal(
  getEffectiveCardPrice(2, {
    freeShopping: true,
    doubleReward: false,
    priceIncrease: false,
    specialDiscount: false,
    marketClosed: false,
  }),
  1,
);
assert.equal(
  getEffectiveCardPrice(2, {
    freeShopping: false,
    doubleReward: false,
    priceIncrease: false,
    specialDiscount: true,
    marketClosed: false,
  }),
  0,
);
assert.equal(
  getEffectiveCardPrice(3, {
    freeShopping: false,
    doubleReward: false,
    priceIncrease: true,
    specialDiscount: true,
    marketClosed: false,
  }),
  4,
);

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

// 6. Challenge with doubleReward buff
const beforeChallenge = {
  ...initial,
  currentTurn: "host" as const,
  phase: "resolve_challenge" as const,
  players: {
    ...initial.players,
    host: {
      ...initial.players.host,
      coins: 10,
      buffs: { ...initial.players.host.buffs, doubleReward: true },
    },
  },
  activeChallenge: {
    cardId: "ch-spell-1", // ORANGE, coinReward: 1
    answered: false,
    submittedAnswer: null,
    isCorrect: null,
    coinsAwarded: 0,
    doubled: false,
  },
};
const afterChallenge = reduceWordMarket(beforeChallenge, "host", {
  type: "SUBMIT_CHALLENGE",
  answer: "orange",
});
assert.equal(afterChallenge.activeChallenge?.isCorrect, true);
assert.equal(afterChallenge.activeChallenge?.coinsAwarded, 2);
assert.equal(afterChallenge.players.host.coins, 12);
assert.equal(afterChallenge.players.host.buffs.doubleReward, false);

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

// 8. Collection Race win when completing 3rd set
const almostWon = {
  ...initial,
  currentTurn: "host" as const,
  phase: "resolve_market" as const,
  players: {
    ...initial.players,
    host: {
      ...initial.players.host,
      coins: 10,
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
    blockedByClosed: false,
  },
};
const won = reduceWordMarket(almostWon, "host", {
  type: "BUY_WORD_CARD",
  cardId: "people-brother",
});
assert.equal(won.phase, "ended");
assert.equal(won.result?.reason, "collection_race");
assert.equal(won.result?.winnerId, "host");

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

console.log("engine.test.ts PASSED");
