import { BOARD_SIZE, BOARD_SPACES, CATEGORY_META } from "../data/boardSpaces";
import { CHALLENGE_CARDS, CHALLENGE_CARD_MAP } from "../data/challengeCards";
import { EVENT_CARDS, EVENT_CARD_MAP } from "../data/eventCards";
import { LUCKY_BOX_CARDS, LUCKY_BOX_CARD_MAP } from "../data/luckyBoxCards";
import { MISSION_CARDS, MISSION_CARD_MAP } from "../data/missionCards";
import { MISSION_SENTENCE_BY_WORD_ID } from "../data/missionSentences";
import {
  isTradeableWordCard,
  WORD_CARD_IDS_BY_CATEGORY,
  WORD_CARD_MAP,
} from "../data/wordCards";
import type {
  AuthoritativeGameState,
  GameIntent,
  MarketCategory,
  PlayerBuffs,
  PlayerId,
  PlayerState,
  SentencePrompt,
} from "../types";
import {
  areAllMissionsCompleted,
  getTotalCompletedSets,
  isMissionSatisfied,
} from "./collections";
import { buildGameResult } from "./scoring";

const STARTING_COINS = 10;
const MAX_LOG_ENTRIES = 20;

export function emptyBuffs(): PlayerBuffs {
  return {
    freeShopping: false,
  };
}

export function shuffle<T>(items: readonly T[], rng: () => number): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function rollDie(rng: () => number): number {
  return Math.floor(rng() * 6) + 1;
}

function otherPlayer(id: PlayerId): PlayerId {
  return id === "host" ? "guest" : "host";
}

function appendLog(
  state: AuthoritativeGameState,
  text: string,
): AuthoritativeGameState["log"] {
  const entry = {
    id: `${state.turnNumber}-${state.log.length}-${Date.now()}`,
    text,
  };
  return [entry, ...state.log].slice(0, MAX_LOG_ENTRIES);
}

export function getEffectiveCardPrice(
  basePrice: number,
  buffs: PlayerBuffs,
): number {
  const price = buffs.freeShopping ? basePrice - 1 : basePrice;
  return Math.max(0, price);
}

export function createInitialGameState(params: {
  hostName: string;
  hostAvatar: string;
  guestName: string;
  guestAvatar: string;
  rng?: () => number;
}): AuthoritativeGameState {
  const rng = params.rng ?? Math.random;

  const shuffledMissions = shuffle(
    MISSION_CARDS.map((m) => m.id),
    rng,
  );

  let hostRoll = rollDie(rng);
  let guestRoll = rollDie(rng);
  if (hostRoll === guestRoll) {
    hostRoll = (hostRoll % 6) + 1;
  }
  const firstTurn: PlayerId = hostRoll >= guestRoll ? "host" : "guest";
  const firstName =
    firstTurn === "host" ? params.hostName : params.guestName;

  return {
    phase: "turn_roll",
    currentTurn: firstTurn,
    turnNumber: 1,
    lastDiceRoll: null,
    openingRolls: { host: hostRoll, guest: guestRoll },
    players: {
      host: {
        id: "host",
        name: params.hostName,
        avatar: params.hostAvatar,
        position: 0,
        coins: STARTING_COINS,
        wordCardIds: [],
        missionIds: shuffledMissions.slice(0, 2),
        completedMissionIds: [],
        buffs: emptyBuffs(),
      },
      guest: {
        id: "guest",
        name: params.guestName,
        avatar: params.guestAvatar,
        position: 0,
        coins: STARTING_COINS,
        wordCardIds: [],
        missionIds: shuffledMissions.slice(2, 4),
        completedMissionIds: [],
        buffs: emptyBuffs(),
      },
    },
    decks: {
      words: {
        restaurant: shuffle(WORD_CARD_IDS_BY_CATEGORY.restaurant, rng),
        store: shuffle(WORD_CARD_IDS_BY_CATEGORY.store, rng),
        people: shuffle(WORD_CARD_IDS_BY_CATEGORY.people, rng),
        school: shuffle(WORD_CARD_IDS_BY_CATEGORY.school, rng),
        place: shuffle(WORD_CARD_IDS_BY_CATEGORY.place, rng),
      },
      challenges: shuffle(
        CHALLENGE_CARDS.map((c) => c.id),
        rng,
      ),
      events: shuffle(
        EVENT_CARDS.map((e) => e.id),
        rng,
      ),
      luckyBoxes: shuffle(
        LUCKY_BOX_CARDS.map((l) => l.id),
        rng,
      ),
    },
    activeMarket: null,
    activeChallenge: null,
    activeCardReveal: null,
    pendingTrade: null,
    log: [
      {
        id: "init-1",
        text: `Opening roll: ${params.hostName} (${hostRoll}) vs ${params.guestName} (${guestRoll}). ${firstName} goes first!`,
      },
    ],
    result: null,
  };
}

function drawFromDeck(
  deck: readonly string[],
  fullPool: readonly string[],
  count: number,
  rng: () => number,
): { drawn: string[]; nextDeck: string[] } {
  let working = [...deck];
  const drawn: string[] = [];

  for (let i = 0; i < count; i++) {
    if (working.length === 0) {
      working = shuffle(
        fullPool.filter((id) => !drawn.includes(id)),
        rng,
      );
      if (working.length === 0) break;
    }
    const top = working.shift();
    if (top) drawn.push(top);
  }

  return { drawn, nextDeck: working };
}

function checkMissionSetWin(
  state: AuthoritativeGameState,
  candidateId: PlayerId,
): AuthoritativeGameState {
  if (areAllMissionsCompleted(state.players[candidateId])) {
    const result = buildGameResult(state.players, candidateId);
    return {
      ...state,
      phase: "ended",
      activeMarket: null,
      activeChallenge: null,
      activeCardReveal: null,
      pendingTrade: null,
      result,
      log: appendLog(
        state,
        `🏆 ${state.players[candidateId].name} completed all missions and won Word Market!`,
      ),
    };
  }
  return state;
}

function updatePlayer(
  state: AuthoritativeGameState,
  playerId: PlayerId,
  updater: (p: PlayerState) => PlayerState,
): AuthoritativeGameState {
  return {
    ...state,
    players: {
      ...state.players,
      [playerId]: updater(state.players[playerId]),
    },
  };
}

export type TradeIntent = Extract<
  GameIntent,
  { type: "PROPOSE_TRADE" | "RESPOND_TRADE" }
>;

export function getTradeIntentError(
  state: AuthoritativeGameState,
  actorId: PlayerId,
  intent: TradeIntent,
): string | null {
  if (state.phase === "ended") {
    return "The game has already ended.";
  }

  if (intent.type === "RESPOND_TRADE") {
    const trade = state.pendingTrade;
    if (!trade) {
      return "This trade offer is no longer active.";
    }
    if (trade.to !== actorId) {
      return "Only the trade recipient can respond to this offer.";
    }
    if (!intent.accept) {
      return null;
    }

    const fromPlayer = state.players[trade.from];
    const toPlayer = state.players[trade.to];

    if (trade.offeredCoins > fromPlayer.coins) {
      return `Trade failed: ${fromPlayer.name} no longer has enough coins.`;
    }
    if (trade.requestedCoins > toPlayer.coins) {
      return `Trade failed: ${toPlayer.name} no longer has enough coins.`;
    }
    if (
      !trade.offeredCardIds.every(isTradeableWordCard) ||
      !trade.requestedCardIds.every(isTradeableWordCard)
    ) {
      return "Trade failed: one or more cards cannot be traded.";
    }
    if (!hasAllCards(fromPlayer.wordCardIds, trade.offeredCardIds)) {
      return `Trade failed: ${fromPlayer.name} no longer owns the offered word card(s).`;
    }
    if (!hasAllCards(toPlayer.wordCardIds, trade.requestedCardIds)) {
      return `Trade failed: ${toPlayer.name} no longer owns the requested word card(s).`;
    }
    return null;
  }

  if (actorId !== state.currentTurn) {
    return "Only the active turn player can propose a trade.";
  }
  if (state.pendingTrade) {
    return "There is already a pending trade offer.";
  }
  if (state.phase !== "turn_roll" && state.phase !== "turn_manage") {
    return "You can only propose a trade before rolling or after resolving your space.";
  }

  const me = state.players[actorId];
  const oppId = otherPlayer(actorId);
  const opp = state.players[oppId];

  const offeredCoins = Math.max(0, Math.floor(intent.offeredCoins));
  const requestedCoins = Math.max(0, Math.floor(intent.requestedCoins));

  const hasSomething =
    intent.offeredCardIds.length > 0 ||
    offeredCoins > 0 ||
    intent.requestedCardIds.length > 0 ||
    requestedCoins > 0;
  if (!hasSomething) {
    return "Please select at least one word card or coin to trade.";
  }

  if (offeredCoins > me.coins) {
    return "You do not have enough coins for this offer.";
  }
  if (requestedCoins > opp.coins) {
    return `${opp.name} does not have enough coins for this request.`;
  }
  if (!intent.offeredCardIds.every(isTradeableWordCard)) {
    return "One or more offered cards cannot be traded (People cards are non-tradeable).";
  }
  if (!intent.requestedCardIds.every(isTradeableWordCard)) {
    return "One or more requested cards cannot be traded (People cards are non-tradeable).";
  }
  if (!hasAllCards(me.wordCardIds, intent.offeredCardIds)) {
    return "You no longer own one or more of the offered word cards.";
  }
  if (!hasAllCards(opp.wordCardIds, intent.requestedCardIds)) {
    return `${opp.name} no longer owns one or more of the requested word cards.`;
  }

  return null;
}

export function reduceWordMarket(
  state: AuthoritativeGameState,
  actorId: PlayerId,
  intent: GameIntent,
  rng: () => number = Math.random,
): AuthoritativeGameState {
  if (state.phase === "ended") return state;

  if (intent.type === "RESPOND_TRADE") {
    const trade = state.pendingTrade;
    if (!trade || trade.to !== actorId) return state;

    if (!intent.accept) {
      let next: AuthoritativeGameState = {
        ...state,
        pendingTrade: null,
        log: appendLog(
          state,
          `${state.players[actorId].name} declined the trade offer.`,
        ),
      };
      if (trade.isGiftExchange) {
        next = updatePlayer(next, trade.from, (p) => ({
          ...p,
          coins: p.coins + 1,
        }));
        next = {
          ...next,
          log: appendLog(
            next,
            `🤝 Gift Exchange declined — ${next.players[trade.from].name} received +1 bonus coin.`,
          ),
        };
      }
      return next;
    }

    const fromPlayer = state.players[trade.from];
    const toPlayer = state.players[trade.to];

    if (
      trade.offeredCoins > fromPlayer.coins ||
      trade.requestedCoins > toPlayer.coins ||
      !trade.offeredCardIds.every(isTradeableWordCard) ||
      !trade.requestedCardIds.every(isTradeableWordCard) ||
      !hasAllCards(fromPlayer.wordCardIds, trade.offeredCardIds) ||
      !hasAllCards(toPlayer.wordCardIds, trade.requestedCardIds)
    ) {
      return {
        ...state,
        pendingTrade: null,
        log: appendLog(state, "Trade could not be completed (items changed)."),
      };
    }

    const nextFromCards = [
      ...removeCardsOnce(fromPlayer.wordCardIds, trade.offeredCardIds),
      ...trade.requestedCardIds,
    ];
    const nextToCards = [
      ...removeCardsOnce(toPlayer.wordCardIds, trade.requestedCardIds),
      ...trade.offeredCardIds,
    ];

    return {
      ...state,
      pendingTrade: null,
      players: {
        ...state.players,
        [trade.from]: {
          ...fromPlayer,
          coins: Math.max(
            0,
            fromPlayer.coins - trade.offeredCoins + trade.requestedCoins,
          ),
          wordCardIds: nextFromCards,
        },
        [trade.to]: {
          ...toPlayer,
          coins: Math.max(
            0,
            toPlayer.coins - trade.requestedCoins + trade.offeredCoins,
          ),
          wordCardIds: nextToCards,
        },
      },
      log: appendLog(
        state,
        `🤝 Trade accepted between ${fromPlayer.name} and ${toPlayer.name}!`,
      ),
    };
  }

  // All other intents require actor to be the current turn player
  if (actorId !== state.currentTurn) return state;

  switch (intent.type) {
    case "PROPOSE_TRADE": {
      if (state.pendingTrade) return state;
      if (state.phase !== "turn_roll" && state.phase !== "turn_manage") {
        return state;
      }
      const me = state.players[actorId];
      const oppId = otherPlayer(actorId);
      const opp = state.players[oppId];

      const offeredCoins = Math.max(0, Math.floor(intent.offeredCoins));
      const requestedCoins = Math.max(0, Math.floor(intent.requestedCoins));

      const hasSomething =
        intent.offeredCardIds.length > 0 ||
        offeredCoins > 0 ||
        intent.requestedCardIds.length > 0 ||
        requestedCoins > 0;
      if (!hasSomething) return state;

      if (
        offeredCoins > me.coins ||
        requestedCoins > opp.coins ||
        !intent.offeredCardIds.every(isTradeableWordCard) ||
        !intent.requestedCardIds.every(isTradeableWordCard) ||
        !hasAllCards(me.wordCardIds, intent.offeredCardIds) ||
        !hasAllCards(opp.wordCardIds, intent.requestedCardIds)
      ) {
        return state;
      }

      return {
        ...state,
        pendingTrade: {
          id: `trade-${state.turnNumber}-${Date.now()}`,
          from: actorId,
          to: oppId,
          offeredCardIds: [...intent.offeredCardIds],
          offeredCoins,
          requestedCardIds: [...intent.requestedCardIds],
          requestedCoins,
          isGiftExchange: intent.isGiftExchange,
        },
        log: appendLog(
          state,
          `🤝 ${me.name} sent a trade offer to ${opp.name}.`,
        ),
      };
    }

    case "CLAIM_MISSION": {
      if (state.phase !== "turn_roll" && state.phase !== "turn_manage") {
        return state;
      }
      const me = state.players[actorId];
      if (
        !me.missionIds.includes(intent.missionId) ||
        me.completedMissionIds.includes(intent.missionId)
      ) {
        return state;
      }
      if (!isMissionSatisfied(me.wordCardIds, intent.missionId)) {
        return state;
      }
      const mission = MISSION_CARD_MAP[intent.missionId];
      if (!mission) return state;

      let next = updatePlayer(state, actorId, (p) => ({
        ...p,
        coins: p.coins + mission.coinReward,
        completedMissionIds: [...p.completedMissionIds, mission.id],
      }));

      next = {
        ...next,
        log: appendLog(
          next,
          `🎯 ${me.name} completed mission "${mission.title}" (+${mission.coinReward} coins)!`,
        ),
      };

      return checkMissionSetWin(next, actorId);
    }

    case "ROLL_DICE": {
      if (state.phase !== "turn_roll" || state.pendingTrade) return state;
      const roll = rollDie(rng);
      const me = state.players[actorId];
      const rawNextPos = me.position + roll;
      const passedOrLandedStart = rawNextPos >= BOARD_SIZE;
      const nextPos = rawNextPos % BOARD_SIZE;
      const space = BOARD_SPACES[nextPos];

      let next = updatePlayer(state, actorId, (p) => ({
        ...p,
        position: nextPos,
        coins: p.coins + (passedOrLandedStart ? 2 : 0),
      }));
      next = {
        ...next,
        lastDiceRoll: roll,
        log: appendLog(
          next,
          `🎲 ${me.name} rolled ${roll} and landed on ${space.emoji} ${space.label}${passedOrLandedStart ? " (+2 coins for START!)" : ""}.`,
        ),
      };

      return resolveSpace(next, actorId, space.index, rng);
    }

    case "BUY_WORD_CARD": {
      if (state.phase !== "resolve_market" || !state.activeMarket) return state;
      const { category, drawnCardIds } = state.activeMarket;
      if (!drawnCardIds.includes(intent.cardId)) return state;

      const card = WORD_CARD_MAP[intent.cardId];
      if (!card) return state;

      const me = state.players[actorId];
      const price = getEffectiveCardPrice(card.price, me.buffs);
      if (me.coins < price) return state;

      const unselected = drawnCardIds.filter((id) => id !== intent.cardId);

      let next = updatePlayer(state, actorId, (p) => ({
        ...p,
        coins: p.coins - price,
        wordCardIds: [...p.wordCardIds, card.id],
        buffs: {
          ...p.buffs,
          freeShopping: false,
        },
      }));

      next = {
        ...next,
        phase: "turn_manage",
        activeMarket: null,
        decks: {
          ...next.decks,
          words: {
            ...next.decks.words,
            [category]: [...next.decks.words[category], ...unselected],
          },
        },
        log: appendLog(
          next,
          `🛒 ${me.name} bought ${card.emoji} ${card.word} for ${price} coin${price === 1 ? "" : "s"}.`,
        ),
      };

      return next;
    }

    case "SKIP_MARKET": {
      if (state.phase !== "resolve_market" || !state.activeMarket) return state;
      if (intent.endTurn && state.pendingTrade) return state;
      const { category, drawnCardIds } = state.activeMarket;
      const me = state.players[actorId];

      const next: AuthoritativeGameState = {
        ...state,
        phase: "turn_manage",
        activeMarket: null,
        decks: {
          ...state.decks,
          words: {
            ...state.decks.words,
            [category]: [...state.decks.words[category], ...drawnCardIds],
          },
        },
        log: appendLog(
          state,
          `${me.name} skipped buying at ${CATEGORY_META[category].name}.`,
        ),
      };

      if (intent.endTurn) {
        return {
          ...next,
          phase: "turn_roll",
          currentTurn: otherPlayer(actorId),
          turnNumber: next.turnNumber + 1,
        };
      }

      return next;
    }

    case "SUBMIT_CHALLENGE": {
      if (
        state.phase !== "resolve_challenge" ||
        !state.activeChallenge ||
        state.activeChallenge.answered
      ) {
        return state;
      }

      if (
        state.activeChallenge.sentencePrompt &&
        state.activeChallenge.rewardWordCardId
      ) {
        const wordCard = WORD_CARD_MAP[state.activeChallenge.rewardWordCardId];
        if (!wordCard) return state;

        const expectedSentence = normalizeSentence(
          state.activeChallenge.sentencePrompt.words.join(" "),
        );
        const isCorrect =
          normalizeSentence(intent.answer) === expectedSentence;
        const me = state.players[actorId];

        let next = state;
        if (isCorrect) {
          next = updatePlayer(next, actorId, (p) => ({
            ...p,
            wordCardIds: [...p.wordCardIds, wordCard.id],
          }));
        }

        next = {
          ...next,
          activeChallenge: {
            ...state.activeChallenge,
            answered: true,
            submittedAnswer: intent.answer.trim(),
            isCorrect,
            coinsAwarded: 0,
          },
          log: appendLog(
            next,
            isCorrect
              ? `⚡ ${me.name} built the sentence and received ${wordCard.emoji} ${wordCard.word}!`
              : `❌ ${me.name} missed the Event sentence challenge.`,
          ),
        };

        return next;
      }

      if (state.activeChallenge.rewardWordCardId) {
        const wordCard = WORD_CARD_MAP[state.activeChallenge.rewardWordCardId];
        if (!wordCard) return state;

        const isCorrect =
          normalizeSpelling(intent.answer) === normalizeSpelling(wordCard.word);
        const me = state.players[actorId];

        let next = state;
        if (isCorrect) {
          next = updatePlayer(next, actorId, (p) => ({
            ...p,
            wordCardIds: [...p.wordCardIds, wordCard.id],
          }));
        }

        next = {
          ...next,
          activeChallenge: {
            ...state.activeChallenge,
            answered: true,
            submittedAnswer: intent.answer.trim(),
            isCorrect,
            coinsAwarded: 0,
          },
          log: appendLog(
            next,
            isCorrect
              ? `🎁 ${me.name} spelled ${wordCard.word} and received ${wordCard.emoji} ${wordCard.word} for free!`
              : `❌ ${me.name} missed the Lucky Box spelling challenge.`,
          ),
        };

        return next;
      }

      const card = CHALLENGE_CARD_MAP[state.activeChallenge.cardId];
      if (!card) return state;

      if (card.type === "build_sentence") {
        const expectedSentence = normalizeSentence(card.words.join(" "));
        const isCorrect = normalizeSentence(intent.answer) === expectedSentence;
        const rewardWordCard = WORD_CARD_MAP[card.rewardWordCardId];
        const me = state.players[actorId];

        let next = state;
        if (isCorrect && rewardWordCard) {
          next = updatePlayer(next, actorId, (p) => ({
            ...p,
            wordCardIds: [...p.wordCardIds, rewardWordCard.id],
          }));
        }

        next = {
          ...next,
          activeChallenge: {
            ...state.activeChallenge,
            answered: true,
            submittedAnswer: intent.answer.trim(),
            isCorrect,
            coinsAwarded: 0,
          },
          log: appendLog(
            next,
            isCorrect && rewardWordCard
              ? `✅ ${me.name} built the sentence and received ${rewardWordCard.emoji} ${rewardWordCard.word}!`
              : `❌ ${me.name} missed the Challenge.`,
          ),
        };

        return next;
      }

      const normalizedAnswer = intent.answer.trim().toUpperCase();
      const expected =
        card.type === "spell_it"
          ? card.word.toUpperCase()
          : card.correctAnswer.trim().toUpperCase();
      const isCorrect = normalizedAnswer === expected;

      const me = state.players[actorId];
      const coinsAwarded = isCorrect ? card.coinReward : 0;

      let next = updatePlayer(state, actorId, (p) => ({
        ...p,
        coins: p.coins + coinsAwarded,
      }));

      return {
        ...next,
        activeChallenge: {
          ...state.activeChallenge,
          answered: true,
          submittedAnswer: intent.answer.trim(),
          isCorrect,
          coinsAwarded,
        },
        log: appendLog(
          next,
          isCorrect
            ? `✅ ${me.name} solved the Challenge and earned +${coinsAwarded} coin${coinsAwarded === 1 ? "" : "s"}!`
            : `❌ ${me.name} missed the Challenge.`,
        ),
      };
    }

    case "CONFIRM_MODAL": {
      if (
        state.phase === "resolve_challenge" &&
        state.activeChallenge?.answered
      ) {
        return {
          ...state,
          phase: "turn_manage",
          activeChallenge: null,
        };
      }
      if (state.phase === "resolve_card" && state.activeCardReveal) {
        return {
          ...state,
          phase: "turn_manage",
          activeCardReveal: null,
        };
      }
      return state;
    }

    case "END_TURN": {
      if (state.phase !== "turn_manage" || state.pendingTrade) return state;
      const nextPlayer = otherPlayer(actorId);
      return {
        ...state,
        phase: "turn_roll",
        currentTurn: nextPlayer,
        turnNumber: state.turnNumber + 1,
      };
    }

    default:
      return state;
  }
}

function resolveSpace(
  state: AuthoritativeGameState,
  actorId: PlayerId,
  spaceIndex: number,
  rng: () => number,
): AuthoritativeGameState {
  const space = BOARD_SPACES[spaceIndex];
  const me = state.players[actorId];

  if (space.type === "start") {
    return {
      ...state,
      phase: "resolve_card",
      activeCardReveal: {
        kind: "start",
        title: "Welcome Back to START!",
        emoji: "🏁",
        description: "You landed right on START and collected 2 coins!",
        coinDelta: 2,
      },
    };
  }

  if (space.type === "bonus") {
    const next = updatePlayer(state, actorId, (p) => ({
      ...p,
      coins: p.coins + 2,
    }));
    return {
      ...next,
      phase: "resolve_card",
      activeCardReveal: {
        kind: "bonus",
        title: "Market Bonus!",
        emoji: "⭐",
        description: "Great job exploring Word Market! Receive 2 free coins.",
        coinDelta: 2,
      },
    };
  }

  if (space.type === "market" && space.category) {
    const category: MarketCategory = space.category;
    const { drawn, nextDeck } = drawFromDeck(
      state.decks.words[category],
      WORD_CARD_IDS_BY_CATEGORY[category],
      3,
      rng,
    );

    return {
      ...state,
      phase: "resolve_market",
      decks: {
        ...state.decks,
        words: {
          ...state.decks.words,
          [category]: nextDeck,
        },
      },
      activeMarket: {
        category,
        drawnCardIds: drawn,
      },
    };
  }

  if (space.type === "challenge") {
    const { drawn, nextDeck } = drawFromDeck(
      state.decks.challenges,
      CHALLENGE_CARDS.map((c) => c.id),
      1,
      rng,
    );
    const cardId = drawn[0] ?? CHALLENGE_CARDS[0].id;
    return {
      ...state,
      phase: "resolve_challenge",
      decks: {
        ...state.decks,
        challenges: nextDeck,
      },
      activeChallenge: {
        cardId,
        answered: false,
        submittedAnswer: null,
        isCorrect: null,
        coinsAwarded: 0,
      },
    };
  }

  if (space.type === "event") {
    const { drawn, nextDeck } = drawFromDeck(
      state.decks.events,
      EVENT_CARDS.map((e) => e.id),
      1,
      rng,
    );
    const cardId = drawn[0] ?? EVENT_CARDS[0].id;
    const card = EVENT_CARD_MAP[cardId];
    const withDeck: AuthoritativeGameState = {
      ...state,
      decks: { ...state.decks, events: nextDeck },
    };
    return applyEventCard(withDeck, actorId, card.id, rng);
  }

  if (space.type === "lucky_box") {
    const { drawn, nextDeck } = drawFromDeck(
      state.decks.luckyBoxes,
      LUCKY_BOX_CARDS.map((l) => l.id),
      1,
      rng,
    );
    const cardId = drawn[0] ?? LUCKY_BOX_CARDS[0].id;
    const withDeck: AuthoritativeGameState = {
      ...state,
      decks: { ...state.decks, luckyBoxes: nextDeck },
    };
    return applyLuckyBoxCard(withDeck, actorId, cardId, rng);
  }

  return { ...state, phase: "turn_manage" };
}

function getSentencePromptForWord(
  wordCardId: string,
  rng: () => number,
): SentencePrompt | null {
  const mapped = MISSION_SENTENCE_BY_WORD_ID[wordCardId];
  if (mapped) return mapped;

  const fallbackCards = CHALLENGE_CARDS.filter(
    (c) => c.type === "build_sentence",
  );
  if (fallbackCards.length === 0) return null;
  const picked = fallbackCards[Math.floor(rng() * fallbackCards.length)];
  return { vietnamese: picked.vietnamese, words: picked.words };
}

function applyEventCard(
  state: AuthoritativeGameState,
  actorId: PlayerId,
  eventId: string,
  rng: () => number,
): AuthoritativeGameState {
  const card = EVENT_CARD_MAP[eventId];
  const oppId = otherPlayer(actorId);
  const me = state.players[actorId];
  const opp = state.players[oppId];

  if (card.effect === "build_mission_sentence") {
    const rewardWordCardId = pickMissionWord(me, rng);
    const sentencePrompt = rewardWordCardId
      ? getSentencePromptForWord(rewardWordCardId, rng)
      : null;
    if (rewardWordCardId && sentencePrompt) {
      return {
        ...state,
        phase: "resolve_challenge",
        activeChallenge: {
          cardId: card.id,
          rewardWordCardId,
          sentencePrompt,
          answered: false,
          submittedAnswer: null,
          isCorrect: null,
          coinsAwarded: 0,
        },
        log: appendLog(state, `⚡ Event: ${card.title} (${me.name}).`),
      };
    }
    const fallbackNext = updatePlayer(state, actorId, (p) => ({
      ...p,
      coins: p.coins + 1,
    }));
    return {
      ...fallbackNext,
      phase: "resolve_card",
      activeCardReveal: {
        kind: "event",
        title: card.title,
        emoji: card.emoji,
        description: card.description,
        coinDelta: 1,
      },
      log: appendLog(fallbackNext, `⚡ Event: ${card.title} (${me.name}).`),
    };
  }

  let next = state;
  let coinDelta = 0;
  let description = card.description;
  let triggersGiftExchange = false;

  switch (card.effect) {
    case "lucky_day":
      coinDelta = 3;
      next = updatePlayer(next, actorId, (p) => ({ ...p, coins: p.coins + 3 }));
      break;
    case "lost_wallet": {
      const lost = Math.min(2, me.coins);
      coinDelta = -lost;
      next = updatePlayer(next, actorId, (p) => ({
        ...p,
        coins: Math.max(0, p.coins - 2),
      }));
      break;
    }
    case "market_festival": {
      const sets = getTotalCompletedSets(me.wordCardIds);
      coinDelta = sets;
      next = updatePlayer(next, actorId, (p) => ({
        ...p,
        coins: p.coins + sets,
      }));
      description =
        sets > 0
          ? `You have ${sets} completed set${sets === 1 ? "" : "s"} — receive +${sets} coin${sets === 1 ? "" : "s"}!`
          : "You don't have a completed set yet, so 0 bonus coins this time.";
      break;
    }
    case "generous_customer":
      coinDelta = 2;
      next = updatePlayer(next, actorId, (p) => ({ ...p, coins: p.coins + 2 }));
      break;
    case "gift_exchange":
      if (
        me.wordCardIds.some(isTradeableWordCard) &&
        opp.wordCardIds.some(isTradeableWordCard)
      ) {
        triggersGiftExchange = true;
      } else {
        coinDelta = 1;
        next = updatePlayer(next, actorId, (p) => ({
          ...p,
          coins: p.coins + 1,
        }));
        description =
          "Not enough cards to swap yet — enjoy +1 friendly bonus coin instead!";
      }
      break;
    case "find_treasure":
      coinDelta = 5;
      next = updatePlayer(next, actorId, (p) => ({ ...p, coins: p.coins + 5 }));
      break;
    case "kind_neighbor": {
      const transfer = opp.coins > 0 ? 1 : 0;
      coinDelta = transfer;
      if (transfer > 0) {
        next = updatePlayer(next, oppId, (p) => ({
          ...p,
          coins: p.coins - 1,
        }));
        next = updatePlayer(next, actorId, (p) => ({
          ...p,
          coins: p.coins + 1,
        }));
      } else {
        description = `${opp.name} has 0 coins right now, so no coin was transferred.`;
      }
      break;
    }
  }

  return {
    ...next,
    phase: "resolve_card",
    activeCardReveal: {
      kind: "event",
      title: card.title,
      emoji: card.emoji,
      description,
      coinDelta,
      triggersGiftExchange,
    },
    log: appendLog(next, `⚡ Event: ${card.title} (${me.name}).`),
  };
}

function normalizeSpelling(text: string): string {
  return text.replace(/[^A-Za-z0-9]/g, "").toUpperCase();
}

function pickMissionWord(
  player: PlayerState,
  rng: () => number,
): string | null {
  const owned = new Set(player.wordCardIds);
  const completed = new Set(player.completedMissionIds);

  const collectWords = (
    missionIds: readonly string[],
    onlyUnowned: boolean,
  ): string[] => {
    const words = new Set<string>();
    for (const missionId of missionIds) {
      const mission = MISSION_CARD_MAP[missionId];
      if (!mission) continue;
      for (const wordId of mission.requiredWordIds) {
        if (!WORD_CARD_MAP[wordId]) continue;
        if (onlyUnowned && owned.has(wordId)) continue;
        words.add(wordId);
      }
    }
    return [...words];
  };

  const uncompletedMissions = player.missionIds.filter(
    (id) => !completed.has(id),
  );
  let pool = collectWords(uncompletedMissions, true);
  if (pool.length === 0) pool = collectWords(player.missionIds, true);
  if (pool.length === 0) pool = collectWords(player.missionIds, false);
  if (pool.length === 0) return null;

  return pool[Math.floor(rng() * pool.length)];
}

function applyLuckyBoxCard(
  state: AuthoritativeGameState,
  actorId: PlayerId,
  luckyId: string,
  rng: () => number,
): AuthoritativeGameState {
  const card = LUCKY_BOX_CARD_MAP[luckyId];
  const me = state.players[actorId];

  if (card.effect === "spell_mission_word") {
    const rewardWordCardId = pickMissionWord(me, rng);
    if (rewardWordCardId) {
      return {
        ...state,
        phase: "resolve_challenge",
        activeChallenge: {
          cardId: card.id,
          rewardWordCardId,
          answered: false,
          submittedAnswer: null,
          isCorrect: null,
          coinsAwarded: 0,
        },
        log: appendLog(state, `🎁 Lucky Box: ${card.title} (${me.name}).`),
      };
    }
    const fallbackNext = updatePlayer(state, actorId, (p) => ({
      ...p,
      coins: p.coins + 1,
    }));
    return {
      ...fallbackNext,
      phase: "resolve_card",
      activeCardReveal: {
        kind: "lucky_box",
        title: card.title,
        emoji: card.emoji,
        description: card.description,
        coinDelta: 1,
      },
      log: appendLog(fallbackNext, `🎁 Lucky Box: ${card.title} (${me.name}).`),
    };
  }

  let next = state;
  let coinDelta = 0;

  switch (card.effect) {
    case "coins_1":
      coinDelta = 1;
      next = updatePlayer(next, actorId, (p) => ({ ...p, coins: p.coins + 1 }));
      break;
    case "coins_2":
      coinDelta = 2;
      next = updatePlayer(next, actorId, (p) => ({ ...p, coins: p.coins + 2 }));
      break;
    case "free_coupon":
      next = updatePlayer(next, actorId, (p) => ({
        ...p,
        buffs: { ...p.buffs, freeShopping: true },
      }));
      break;
    case "lose_1": {
      const lost = Math.min(1, me.coins);
      coinDelta = -lost;
      next = updatePlayer(next, actorId, (p) => ({
        ...p,
        coins: Math.max(0, p.coins - 1),
      }));
      break;
    }
  }

  return {
    ...next,
    phase: "resolve_card",
    activeCardReveal: {
      kind: "lucky_box",
      title: card.title,
      emoji: card.emoji,
      description: card.description,
      coinDelta,
    },
    log: appendLog(next, `🎁 Lucky Box: ${card.title} (${me.name}).`),
  };
}

function normalizeSentence(sentence: string): string {
  return sentence.trim().replace(/\s+/g, " ").toUpperCase();
}

function hasAllCards(owned: readonly string[], needed: readonly string[]): boolean {
  const counts = new Map<string, number>();
  for (const id of owned) counts.set(id, (counts.get(id) ?? 0) + 1);
  for (const id of needed) {
    const left = counts.get(id) ?? 0;
    if (left <= 0) return false;
    counts.set(id, left - 1);
  }
  return true;
}

function removeCardsOnce(
  owned: readonly string[],
  toRemove: readonly string[],
): string[] {
  const counts = new Map<string, number>();
  for (const id of toRemove) counts.set(id, (counts.get(id) ?? 0) + 1);

  const result: string[] = [];
  for (const id of owned) {
    const left = counts.get(id) ?? 0;
    if (left > 0) {
      counts.set(id, left - 1);
    } else {
      result.push(id);
    }
  }
  return result;
}
