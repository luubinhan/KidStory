export type PlayerId = "host" | "guest";

export type MarketCategory = "restaurant" | "store" | "people" | "school" | "place";

export type BoardSpaceType =
  | "start"
  | "market"
  | "challenge"
  | "event"
  | "lucky_box"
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
  requiredWordIds: readonly [string, string, string?];
  coinReward: number;
  bonusPoints: number;
  difficulty: MissionDifficulty;
};

export type ChallengeDifficulty = "easy" | "medium" | "hard";

export type BuildSentenceChallenge = {
  id: string;
  type: "build_sentence";
  difficulty: ChallengeDifficulty;
  vietnamese: string;
  words: readonly string[];
  rewardWordCardId: string;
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
  | BuildSentenceChallenge
  | FindMeaningChallenge
  | SpellItChallenge;

export type EventEffectType =
  | "lucky_day"
  | "lost_wallet"
  | "market_festival"
  | "generous_customer"
  | "gift_exchange"
  | "find_treasure"
  | "kind_neighbor"
  | "build_mission_sentence";

export type EventCard = {
  id: string;
  effect: EventEffectType;
  title: string;
  emoji: string;
  description: string;
};

export type LuckyBoxEffectType =
  | "coins_1"
  | "coins_2"
  | "spell_mission_word"
  | "free_coupon"
  | "lose_1";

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
};

export type SentencePrompt = {
  vietnamese: string;
  words: readonly string[];
};

export type ActiveChallengeState = {
  cardId: string;
  rewardWordCardId?: string;
  sentencePrompt?: SentencePrompt;
  answered: boolean;
  submittedAnswer: string | null;
  isCorrect: boolean | null;
  coinsAwarded: number;
};

export type ActiveCardReveal = {
  kind: "event" | "lucky_box" | "bonus" | "start";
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
  | { type: "SKIP_MARKET"; endTurn?: boolean }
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
