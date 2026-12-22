export type PlayerId = "host" | "guest";

export type MarketCategory = "restaurant" | "store" | "people" | "school";

export type BoardSpaceType =
  | "start"
  | "market"
  | "challenge"
  | "event"
  | "lucky_box"
  | "delivery"
  | "bonus";

export type BoardSpace = {
  index: number;
  type: BoardSpaceType;
  category?: MarketCategory;
  label: string;
  emoji: string;
  image?: string;
  row: number;
  col: number;
};

export type WordCard = {
  id: string;
  word: string;
  vietnamese: string;
  category: MarketCategory;
  emoji: string;
  img?: string;
  price: 1 | 2 | 3;
  value: 1 | 2 | 3;
};

export type MissionDifficulty = "easy" | "medium" | "hard";

export type MissionCard = {
  id: string;
  title: string;
  customerEmoji: string;
  story: string;
  requiredWordIds: readonly [string, string, string];
  coinReward: number;
  bonusPoints: number;
  difficulty: MissionDifficulty;
};

export type ChallengeDifficulty = "easy" | "medium" | "hard";

export type GuessWordChallenge = {
  id: string;
  type: "guess_word";
  difficulty: ChallengeDifficulty;
  coinReward: 1 | 2 | 3;
  clue: string;
  options: readonly [string, string, string, string];
  correctAnswer: string;
};

export type FindMeaningChallenge = {
  id: string;
  type: "find_meaning";
  difficulty: ChallengeDifficulty;
  coinReward: 1 | 2 | 3;
  word: string;
  emoji: string;
  options: readonly [string, string, string, string];
  correctAnswer: string;
};

export type SpellItChallenge = {
  id: string;
  type: "spell_it";
  difficulty: ChallengeDifficulty;
  coinReward: 1 | 2 | 3;
  word: string;
  vietnamese: string;
  emoji: string;
};

export type ChallengeCard =
  | GuessWordChallenge
  | FindMeaningChallenge
  | SpellItChallenge;

export type EventEffectType =
  | "lucky_day"
  | "free_shopping"
  | "lost_wallet"
  | "double_reward"
  | "market_festival"
  | "generous_customer"
  | "price_increase"
  | "gift_exchange"
  | "special_discount"
  | "market_closed"
  | "find_treasure"
  | "kind_neighbor";

export type EventCard = {
  id: string;
  effect: EventEffectType;
  title: string;
  emoji: string;
  description: string;
  isKeptForLater: boolean;
};

export type LuckyBoxEffectType =
  | "coins_1"
  | "coins_2"
  | "coins_3"
  | "coins_4"
  | "free_coupon"
  | "lose_1"
  | "steal_1"
  | "double_next_challenge";

export type LuckyBoxCard = {
  id: string;
  effect: LuckyBoxEffectType;
  title: string;
  emoji: string;
  description: string;
};

export type WinMode = "collection_race" | "timed";

export type GameSettings = {
  winMode: WinMode;
  timeLimitMinutes: 10 | 15 | 20;
};

export type PlayerBuffs = {
  freeShopping: boolean;
  doubleReward: boolean;
  priceIncrease: boolean;
  specialDiscount: boolean;
  marketClosed: boolean;
};

export type PlayerState = {
  id: PlayerId;
  name: string;
  avatar: string;
  position: number;
  coins: number;
  wordCardIds: string[];
  missionIds: string[];
  completedMissionIds: string[];
  buffs: PlayerBuffs;
};

export type TradeOffer = {
  id: string;
  from: PlayerId;
  to: PlayerId;
  offeredCardIds: string[];
  offeredCoins: number;
  requestedCardIds: string[];
  requestedCoins: number;
  isGiftExchange?: boolean;
};

export type TurnPhase =
  | "turn_roll"
  | "resolve_market"
  | "resolve_challenge"
  | "resolve_card"
  | "turn_manage"
  | "ended";

export type ActiveMarketOffer = {
  category: MarketCategory;
  drawnCardIds: string[];
  blockedByClosed: boolean;
};

export type ActiveChallengeState = {
  cardId: string;
  answered: boolean;
  submittedAnswer: string | null;
  isCorrect: boolean | null;
  coinsAwarded: number;
  doubled: boolean;
};

export type ActiveCardReveal = {
  kind: "event" | "lucky_box" | "delivery" | "bonus" | "start";
  title: string;
  emoji: string;
  description: string;
  coinDelta: number;
  triggersGiftExchange?: boolean;
};

export type ActivityLogEntry = {
  id: string;
  text: string;
};

export type PlayerScoreBreakdown = {
  playerId: PlayerId;
  name: string;
  avatar: string;
  coins: number;
  cardPoints: number;
  completedSets: number;
  setBonusPoints: number;
  completedMissions: number;
  missionBonusPoints: number;
  totalScore: number;
};

export type GameResult = {
  reason: "collection_race" | "time_expired";
  winnerId: PlayerId | null;
  isTie: boolean;
  scores: readonly [PlayerScoreBreakdown, PlayerScoreBreakdown];
};

export type AuthoritativeGameState = {
  settings: GameSettings;
  phase: TurnPhase;
  currentTurn: PlayerId;
  turnNumber: number;
  lastDiceRoll: number | null;
  openingRolls: Record<PlayerId, number>;
  players: Record<PlayerId, PlayerState>;
  decks: {
    words: Record<MarketCategory, string[]>;
    challenges: string[];
    events: string[];
    luckyBoxes: string[];
  };
  activeMarket: ActiveMarketOffer | null;
  activeChallenge: ActiveChallengeState | null;
  activeCardReveal: ActiveCardReveal | null;
  pendingTrade: TradeOffer | null;
  remainingSeconds: number | null;
  log: ActivityLogEntry[];
  result: GameResult | null;
};

export type PublicOpponentState = {
  id: PlayerId;
  name: string;
  avatar: string;
  position: number;
  coins: number;
  wordCardIds: string[];
  completedMissionIds: string[];
  uncompletedMissionCount: number;
  buffs: PlayerBuffs;
};

export type PlayerView = {
  viewerId: PlayerId;
  settings: GameSettings;
  phase: TurnPhase;
  currentTurn: PlayerId;
  turnNumber: number;
  lastDiceRoll: number | null;
  openingRolls: Record<PlayerId, number>;
  me: PlayerState;
  opponent: PublicOpponentState;
  activeMarket: ActiveMarketOffer | null;
  activeChallenge: ActiveChallengeState | null;
  activeCardReveal: ActiveCardReveal | null;
  pendingTrade: TradeOffer | null;
  remainingSeconds: number | null;
  log: ActivityLogEntry[];
  result: GameResult | null;
};

export type GameIntent =
  | { type: "ROLL_DICE" }
  | { type: "BUY_WORD_CARD"; cardId: string }
  | { type: "SKIP_MARKET" }
  | { type: "SUBMIT_CHALLENGE"; answer: string }
  | { type: "CONFIRM_MODAL" }
  | { type: "CLAIM_MISSION"; missionId: string }
  | {
      type: "PROPOSE_TRADE";
      offeredCardIds: string[];
      offeredCoins: number;
      requestedCardIds: string[];
      requestedCoins: number;
      isGiftExchange?: boolean;
    }
  | { type: "RESPOND_TRADE"; accept: boolean }
  | { type: "END_TURN" }
  | { type: "TIME_EXPIRED" };

export type PeerMessage =
  | { type: "HELLO"; name: string; avatar: string }
  | { type: "LOBBY_STATE"; hostName: string; hostAvatar: string; settings: GameSettings }
  | { type: "INTENT"; intent: GameIntent }
  | { type: "VIEW"; view: PlayerView }
  | { type: "ERROR"; message: string };
