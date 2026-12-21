# Word Market Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship **Word Market** at `/games-v2/word-market` — a 2-player online (2 separate devices) English vocabulary board game using PeerJS WebRTC, a Host-authoritative pure reducer, 28-space market board, 48 Word Cards, 12 Mission Cards, 16 auto-graded Challenge Cards, 12 Event Cards, 8 Lucky Box Cards, real-time Trading, and Collection Race / Timed Match modes (no KidStory coin/diamond rewards).

**Architecture:** Duck-style module at `src/games/word-market/`. Pure `lib/` modules implement collections, scoring, the authoritative reducer (`engine.ts`), view sanitization (`sanitizeView.ts`), and PeerJS transport (`peerTransport.ts`). `useWordMarketSession.ts` orchestrates networking, Host state dispatch, Guest intent forwarding, timer ticks, and TTS. Thin Tailwind + Radix UI components render Lobby, 28-space Board, Merchant Board, Shop/Challenge/Event/Trade/Rulebook modals, and End Screen.

**Tech Stack:** React 19, TypeScript, Vite 6, Tailwind CSS v4, `peerjs`, `lucide-react`, `motion`, `react-hot-toast`, `react-router-dom`, standalone `npx tsx` + `assert()` tests.

**Spec:** `docs/superpowers/specs/2026-12-21-word-market-game-design.md`

## Global Constraints

- Game id: `word-market`; route: `/games-v2/word-market`; UI name: **Word Market**
- `coinReward: 0`, `diamondReward: 0` in `src/data/gamesV2.ts`; do **not** call `completeGameV2`
- 2 human players on 2 separate devices via `peerjs` (no backend, no API keys)
- All Challenge Cards are **100% auto-graded** (Guess the Word MC, Find the Meaning MC, Spell It) — no Make a Sentence
- Coin balances never drop below `0`
- Private uncompleted Mission Cards must never be sent to the opponent in `PlayerView`
- Use Radix UI wrappers from `src/components/ui/` (never `@luckyluu/wonder-ui`) and `cn()` from `src/lib/utils.ts`
- Tests: standalone `npx tsx src/games/word-market/lib/<name>.test.ts` with Node `assert` — no Jest/Vitest
- Verify with `npm run lint` and `npm run build`

---

## File Map

| File | Responsibility |
|------|----------------|
| `package.json` | Add `peerjs` dependency |
| `src/games/word-market/types.ts` | Domain, state, intent, protocol, and sanitized view types |
| `src/games/word-market/data/boardSpaces.ts` | 28 clockwise board spaces with `8×8` grid coordinates & theme metadata |
| `src/games/word-market/data/wordCards.ts` | 48 Word Cards (4 categories × 12) with emoji, EN, VI, price, value |
| `src/games/word-market/data/missionCards.ts` | 12 Mission Cards (customer story, 3 required word IDs, rewards) |
| `src/games/word-market/data/challengeCards.ts` | 16 auto-graded Challenge Cards (Guess / Meaning / Spell It) |
| `src/games/word-market/data/eventCards.ts` | 12 Event Cards (immediate & next-action buffs/debuffs) |
| `src/games/word-market/data/luckyBoxCards.ts` | 8 Lucky Box mystery cards |
| `src/games/word-market/lib/collections.ts` | Set counting per category & eligible/completed mission checks |
| `src/games/word-market/lib/collections.test.ts` | `assert()` unit tests for collections & missions |
| `src/games/word-market/lib/scoring.ts` | Score breakdown & tie-breaker ranking |
| `src/games/word-market/lib/scoring.test.ts` | `assert()` unit tests for scoring & ties |
| `src/games/word-market/lib/engine.ts` | Pure Host-authoritative reducer for all game intents |
| `src/games/word-market/lib/engine.test.ts` | `assert()` unit tests for turns, market, challenges, events, trades, win |
| `src/games/word-market/lib/sanitizeView.ts` | Filter `AuthoritativeGameState` → `PlayerView` per player |
| `src/games/word-market/lib/sanitizeView.test.ts` | `assert()` unit tests proving opponent missions & decks stay hidden |
| `src/games/word-market/lib/roomCode.ts` | 6-char room code generator, normalizer, Peer ID & invite URL builder |
| `src/games/word-market/lib/peerTransport.ts` | PeerJS Host/Guest connection manager with typed callbacks |
| `src/games/word-market/useWordMarketSession.ts` | React hook bridging PeerJS transport, reducer, timer, and TTS |
| `src/games/word-market/components/WordMarketLobby.tsx` | Create/Join room, player profile, game mode settings, waiting room |
| `src/games/word-market/components/WordMarketBoard.tsx` | `8×8` perimeter 28-space board, animated pawns, central town + die |
| `src/games/word-market/components/WordMarketMerchantBar.tsx` | 2-player top HUD (coins, sets, timer, turn indicator, connection badge) |
| `src/games/word-market/components/WordMarketMerchantBoard.tsx` | Local merchant's 4 category trays, private missions, buffs, Trade/Rules buttons |
| `src/games/word-market/components/WordMarketShopModal.tsx` | Draw 3 Word Cards → Buy 1 or Skip (shows active price buffs) |
| `src/games/word-market/components/WordMarketChallengeModal.tsx` | Auto-graded MC & Spell It tile builder + feedback |
| `src/games/word-market/components/WordMarketCardEventModal.tsx` | Reveal modal for Event, Lucky Box, Delivery, Bonus spaces |
| `src/games/word-market/components/WordMarketTradeModal.tsx` | Propose trade form + Opponent Accept/Decline dialog |
| `src/games/word-market/components/WordMarketRulebookModal.tsx` | Concise child-friendly rules & scoring reference |
| `src/games/word-market/components/WordMarketEndScreen.tsx` | Final score breakdown table, winner/tie banner, Play Again |
| `src/games/word-market/WordMarketGamePage.tsx` | Top-level page wiring Lobby / Active Game / End Screen |
| `src/data/gamesV2.ts` | Add `word-market` entry (`0` coins / `0` diamonds) |
| `src/App.tsx` | Register `/games-v2/word-market` route |
| `AGENTS.md` | Document `/games-v2/word-market` in Routes table |

---

### Task 1: Install `peerjs` and define core domain & protocol types

**Files:**
- Modify: `package.json`
- Create: `src/games/word-market/types.ts`

**Steps:**
- [ ] Run `npm install peerjs` and verify `package.json` + lockfile update cleanly.
- [ ] Create `src/games/word-market/types.ts` defining:
  - `PlayerId = "host" | "guest"`
  - `MarketCategory = "fruit" | "animal" | "toy" | "school"`
  - `BoardSpaceType = "start" | "market" | "challenge" | "event" | "lucky_box" | "delivery" | "bonus"`
  - `BoardSpace`, `WordCard`, `MissionCard`, `ChallengeCard` (`"guess_word" | "find_meaning" | "spell_it"`), `EventCard`, `LuckyBoxCard`
  - `WinMode = "collection_race" | "timed"` and `GameSettings` (`winMode`, `timeLimitMinutes: 10 | 15 | 20`)
  - `PlayerBuffs` (`freeShopping`, `doubleReward`, `priceIncrease`, `specialDiscount`, `marketClosed`)
  - `PlayerState` (`id`, `name`, `avatar`, `position`, `coins`, `wordCardIds`, `missionIds`, `completedMissionIds`, `buffs`)
  - `TradeOffer` (`id`, `from`, `to`, `offeredCardIds`, `offeredCoins`, `requestedCardIds`, `requestedCoins`, `isGiftExchange?: boolean`)
  - `TurnPhase = "turn_roll" | "resolve_market" | "resolve_challenge" | "resolve_card" | "turn_manage" | "ended"`
  - `AuthoritativeGameState` and sanitized `PlayerView` (`me`, `opponent` with `completedMissions` + `uncompletedMissionCount` only)
  - `GameIntent` union (`ROLL_DICE`, `BUY_WORD_CARD`, `SKIP_MARKET`, `SUBMIT_CHALLENGE`, `CONFIRM_MODAL`, `CLAIM_MISSION`, `PROPOSE_TRADE`, `RESPOND_TRADE`, `END_TURN`, `TIME_EXPIRED`, `REMATCH`)
  - `PeerMessage` union (`HELLO`, `INTENT`, `VIEW`, `ERROR`)
- [ ] Run `npm run lint` to confirm zero type errors.

---

### Task 2: Author static game datasets (Board, 48 Words, 12 Missions, 16 Challenges, 12 Events, 8 Lucky Boxes)

**Files:**
- Create: `src/games/word-market/data/boardSpaces.ts`
- Create: `src/games/word-market/data/wordCards.ts`
- Create: `src/games/word-market/data/missionCards.ts`
- Create: `src/games/word-market/data/challengeCards.ts`
- Create: `src/games/word-market/data/eventCards.ts`
- Create: `src/games/word-market/data/luckyBoxCards.ts`

**Steps:**
- [ ] Author `boardSpaces.ts`: exact 28 spaces (`index 0..27`) with `row` & `col` on an `8×8` perimeter (`1 START`, `4 FRUIT`, `4 ANIMAL`, `4 TOY`, `4 SCHOOL`, `3 CHALLENGE`, `3 EVENT`, `2 LUCKY BOX`, `2 DELIVERY`, `1 BONUS`), evenly interleaved so players frequently hit markets and special spaces.
- [ ] Author `wordCards.ts`: all 48 Word Cards from `docs/word-market.md` (12 per category, prices 1/2/3, value = price, emoji, English uppercase word, Vietnamese meaning) + `WORD_CARD_MAP` lookup.
- [ ] Author `missionCards.ts`: 12 Mission Cards (including *Fruit Basket*, *Pet Lover*, *Toy Collector*, *First Day at School*, plus 8 diverse themed orders), every `requiredWordIds` validated against `wordCards.ts`.
- [ ] Author `challengeCards.ts`: 16 auto-graded Challenge Cards (6 `guess_word` MC, 5 `find_meaning` MC, 5 `spell_it` with target word + hint + Vietnamese meaning) across Easy (1 coin), Medium (2 coins), Hard (3 coins).
- [ ] Author `eventCards.ts`: all 12 Event Cards from `docs/word-market.md` with typed effect keys.
- [ ] Author `luckyBoxCards.ts`: 8 balanced Lucky Box mystery cards (+1/+2/+3/+4 coins, free discount buff, or −1 coin minor mishap).
- [ ] Use `as const satisfies readonly ...` on all exports and verify with `npm run lint`.

---

### Task 3: Pure Collection & Scoring logic (TDD)

**Files:**
- Create: `src/games/word-market/lib/collections.ts`
- Create: `src/games/word-market/lib/collections.test.ts`
- Create: `src/games/word-market/lib/scoring.ts`
- Create: `src/games/word-market/lib/scoring.test.ts`

**Steps:**
- [ ] Write `collections.test.ts` first covering:
  - 3 distinct Fruit cards → 1 set; duplicate card does not inflate distinct set count
  - 6 distinct Fruit cards → 2 sets
  - Mixed sets across categories sum correctly (`getTotalCompletedSets`)
  - `getClaimableMissionIds` detects when all 3 required words are owned, excludes already-claimed missions, and allows the same Word Card to satisfy multiple missions
- [ ] Implement `collections.ts` and run `npx tsx src/games/word-market/lib/collections.test.ts`.
- [ ] Write `scoring.test.ts` first covering:
  - Formula: `coins * 1 + sum(wordCard.value) + totalSets * 3 + sum(completedMission.bonusPoints)`
  - Ranking by total score descending
  - Tie-breakers: (1) more completed missions, (2) more completed sets, (3) shared victory (`isTie: true`)
- [ ] Implement `scoring.ts` and run `npx tsx src/games/word-market/lib/scoring.test.ts`.

---

### Task 4: Pure Host-Authoritative Game Engine & View Sanitizer (TDD)

**Files:**
- Create: `src/games/word-market/lib/engine.ts`
- Create: `src/games/word-market/lib/engine.test.ts`
- Create: `src/games/word-market/lib/sanitizeView.ts`
- Create: `src/games/word-market/lib/sanitizeView.test.ts`

**Steps:**
- [ ] Write `engine.test.ts` covering:
  - `createInitialGameState`: deals 2 distinct private missions per player, 10 starting coins each, pawns at index `0`, determines first player via opening roll
  - `ROLL_DICE`: moves clockwise modulo 28, awards `+2` coins when passing/landing on `START`, transitions to correct resolve phase for every space type
  - `BUY_WORD_CARD` / `SKIP_MARKET`: computes effective price with `freeShopping` (−1, min 0), `priceIncrease` (+1), `specialDiscount` (free if base price ≤ 2); rejects purchase if insufficient coins; handles `marketClosed` buff; returns unselected cards to deck bottom; auto-reshuffles when deck runs low
  - `SUBMIT_CHALLENGE`: grades MC & case-insensitive Spell It answers; applies and consumes `doubleReward` on correct answer
  - All 12 Event Cards + Lucky Box + Delivery (+3 coins iff ≥ 1 set) + Bonus (+2 coins); coin balance always clamped `≥ 0`
  - `CLAIM_MISSION`: verifies ownership, moves mission to `completedMissionIds`, awards coins immediately
  - `PROPOSE_TRADE` & `RESPOND_TRADE`: validates card/coin ownership; atomic swap on Accept; clean dismissal on Decline
  - Win detection: immediate win when a player reaches `3` completed sets (in both Collection Race and Timed Match), plus `TIME_EXPIRED` transition to `ended`
  - Rejects out-of-turn intents from the non-active player (except `RESPOND_TRADE` from the trade recipient)
- [ ] Implement `engine.ts` with injectable `rng: () => number` for 100% deterministic tests and run `npx tsx src/games/word-market/lib/engine.test.ts`.
- [ ] Write `sanitizeView.test.ts` verifying that `sanitizeView(state, "guest")` hides Host's uncompleted Mission IDs & deck arrays, and `sanitizeView(state, "host")` hides Guest's uncompleted Mission IDs.
- [ ] Implement `sanitizeView.ts` and run `npx tsx src/games/word-market/lib/sanitizeView.test.ts`.

---

### Task 5: PeerJS Transport & Room Code Helpers

**Files:**
- Create: `src/games/word-market/lib/roomCode.ts`
- Create: `src/games/word-market/lib/peerTransport.ts`
- Create: `src/games/word-market/useWordMarketSession.ts`

**Steps:**
- [ ] Implement `roomCode.ts`: `generateRoomCode()` (6 chars from `ABCDEFGHJKLMNPQRSTUVWXYZ23456789`), `normalizeRoomCode()`, `toPeerId(code)` (`kidstory-wm-${code}`), `buildInviteUrl(code)`.
- [ ] Implement `peerTransport.ts`:
  - `createHostTransport(roomCode, callbacks)` — opens PeerJS peer, accepts Guest DataConnection, emits `onGuestConnect` / `onGuestDisconnect` / `onMessage`, exposes `sendToGuest(msg)` and `destroy()`.
  - `createGuestTransport(roomCode, callbacks)` — connects to `toPeerId(roomCode)`, emits `onOpen` / `onClose` / `onError` / `onMessage`, exposes `sendToHost(msg)` and `destroy()`.
- [ ] Implement `useWordMarketSession.ts`:
  - Reads `?room=` query param on mount to pre-fill Join Room.
  - Manages `connectionStatus` (`idle | creating | waiting_guest | joining | connected | opponent_disconnected | error`).
  - On Host: runs `reduceWordMarket`, updates local `PlayerView`, sends Guest's sanitized `PlayerView` over PeerJS, drives the 1-second countdown interval when `winMode === "timed"`.
  - On Guest: sends `HELLO` on connect, forwards UI intents as `{ type: "INTENT", action }` to Host, renders latest `VIEW` from Host.
  - Exposes `speakWord(word)` helper using existing `src/lib/gameQuestionTts.ts` (or Web Speech fallback) and celebration SFX via `src/lib/gameCelebrationSound.ts`.

---

### Task 6: Lobby & Board UI Components

**Files:**
- Create: `src/games/word-market/components/WordMarketLobby.tsx`
- Create: `src/games/word-market/components/WordMarketMerchantBar.tsx`
- Create: `src/games/word-market/components/WordMarketBoard.tsx`
- Create: `src/games/word-market/components/WordMarketMerchantBoard.tsx`

**Steps:**
- [ ] Build `WordMarketLobby.tsx`:
  - Merchant name input + pawn avatar picker (6 cheerful emoji avatars).
  - Tabs/cards for **Create Room** (choose Win Mode: Collection Race vs Timed 10/15/20m → displays big Room Code + Copy Code + Copy Invite Link + Guest joined indicator + **Start Game** button) and **Join Room** (room code input + Join button).
- [ ] Build `WordMarketMerchantBar.tsx`:
  - Compact top HUD showing both players' avatar, name, coins, completed sets (`X / 3`), card count, active turn badge, countdown timer (if Timed), and connection status pill.
- [ ] Build `WordMarketBoard.tsx`:
  - Responsive `8×8` CSS grid placing all 28 spaces clockwise around the perimeter with distinct district colors (`FRUIT` red/orange, `ANIMAL` green, `TOY` blue, `SCHOOL` yellow, plus special icons & clockwise arrow hints).
  - Renders both player pawns with smooth `motion` transitions when moving spaces.
  - Central `6×6` **WORD MARKET** town panel: illustrated sign + 4 mini district stalls + interactive **Roll Dice** button (enabled only on your `turn_roll` phase) with animated die face + recent event feed (last 3 log lines).
- [ ] Build `WordMarketMerchantBoard.tsx`:
  - Local player's personal dashboard: 4 category trays showing collected Word Cards (clickable to hear English pronunciation), progress pips toward next 3-card set, active status buffs badges, 2 private Mission Cards (with progress checkmarks + glowing **Claim Mission** button when ready), plus **Trade**, **End Turn**, and **Rules** buttons.

---

### Task 7: Interactive Modals & End Screen

**Files:**
- Create: `src/games/word-market/components/WordMarketShopModal.tsx`
- Create: `src/games/word-market/components/WordMarketChallengeModal.tsx`
- Create: `src/games/word-market/components/WordMarketCardEventModal.tsx`
- Create: `src/games/word-market/components/WordMarketTradeModal.tsx`
- Create: `src/games/word-market/components/WordMarketRulebookModal.tsx`
- Create: `src/games/word-market/components/WordMarketEndScreen.tsx`

**Steps:**
- [ ] Build `WordMarketShopModal.tsx`: shows the 3 drawn Word Cards from the landed district (illustration, EN word + audio button, VI translation, base/discounted price, collection value), lets active player click **Buy** or **Skip**, and shows a spectator view ("Opponent is shopping at Fruit Market...") on the other device.
- [ ] Build `WordMarketChallengeModal.tsx`: renders `guess_word` (4 MC buttons), `find_meaning` (4 VI buttons + TTS), and `spell_it` (scrambled letter tiles + undo/clear + submit), shows immediate correct/wrong feedback & coin payout (highlighting `×2 Double Reward` when active), then Continue.
- [ ] Build `WordMarketCardEventModal.tsx`: clean reveal card for Event, Lucky Box, Delivery, and Bonus spaces with icon, title, clear effect summary, and Continue button.
- [ ] Build `WordMarketTradeModal.tsx`:
  - Proposer view: select cards and/or coins to offer and cards and/or coins to request from opponent's visible collection → Send Offer.
  - Recipient view: incoming trade banner/dialog showing exact offered & requested items → **Accept Trade** or **Decline**.
- [ ] Build `WordMarketRulebookModal.tsx`: concise tabbed/scrollable reference guide (Spaces, Sets & Missions, Challenges, Scoring, Winning).
- [ ] Build `WordMarketEndScreen.tsx`: winner / tie celebration banner, side-by-side score breakdown table (Coins, Word Cards, Set Bonuses, Mission Bonuses, Total), and Host **Play Again** / **Back to Games** buttons.

---

### Task 8: Page Integration, Routing, Hub Entry & Verification

**Files:**
- Create: `src/games/word-market/WordMarketGamePage.tsx`
- Modify: `src/data/gamesV2.ts`
- Modify: `src/App.tsx`
- Modify: `AGENTS.md`

**Steps:**
- [ ] Build `WordMarketGamePage.tsx`: header with back link to `/games-v2`, Room Code copy pill, Rules button, disconnect banner, and phase switcher (`lobby` → active game layout + modals → `ended`).
- [ ] Add `word-market` entry to `src/data/gamesV2.ts` (`coinReward: 0`, `diamondReward: 0`).
- [ ] Add `<Route path="/games-v2/word-market" element={<WordMarketGamePage />} />` in `src/App.tsx`.
- [ ] Add `/games-v2/word-market` row to `AGENTS.md` routes table.
- [ ] Run all verification checks:
  - `npx tsx src/games/word-market/lib/collections.test.ts`
  - `npx tsx src/games/word-market/lib/scoring.test.ts`
  - `npx tsx src/games/word-market/lib/engine.test.ts`
  - `npx tsx src/games/word-market/lib/sanitizeView.test.ts`
  - `npm run lint`
  - `npm run build`
- [ ] Manual 2-tab smoke test on `npm start`: open `/games-v2/word-market` in 2 browser tabs, Host creates room, Guest joins via invite link, play turns across Market / Challenge / Event / Trade / Mission Claim and confirm Mission privacy + win flow.
