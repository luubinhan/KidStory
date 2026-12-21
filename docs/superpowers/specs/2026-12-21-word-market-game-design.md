# Word Market (Games V2) — Design Spec

**Date:** 2026-12-21  
**Status:** Approved (brainstorming session)

## Summary

Add **Word Market** to Games V2 at `/games-v2/word-market`: a 2-player online (2 separate devices) educational English vocabulary board game adapted from `docs/word-market.md`. Two young merchants travel clockwise around a 28-space market town (`FRUIT`, `ANIMAL`, `TOY`, `SCHOOL`), buy vocabulary cards, complete themed 3-card Collection Sets and secret Mission Cards, solve 100% auto-graded English Challenges, draw Event / Lucky Box cards, and voluntarily trade cards/coins in real time.

No backend server is required: connectivity uses **Peer-to-Peer WebRTC (`peerjs`)** with a Host-authoritative pure reducer so state never desyncs and uncompleted Mission Cards stay private to each device. No KidStory coin/diamond rewards (`0` / `0`).

---

## Decisions

| Topic | Choice |
|-------|--------|
| Product name | **Word Market** |
| Route | `/games-v2/word-market` (supports `?room=XXXXXX` deep-link invite) |
| Hub card | `id: "word-market"`, `coinReward: 0`, `diamondReward: 0` (no `completeGameV2`) |
| Players | Fixed **2 human players on 2 separate devices** (no single-device pass-and-play, no AI bot) |
| Networking | **PeerJS (WebRTC DataChannel)** — Host creates 6-char room code + invite link; Guest joins; Host owns authoritative state and broadcasts sanitized `PlayerView` |
| Vocabulary source | Exact **48 Word Cards** from `docs/word-market.md` (4 districts × 12 words), emoji/vector illustrations + Web Speech TTS (`speakText` / `gameQuestionTts`) |
| Board | **28-space clockwise square perimeter** (`8×8` CSS grid, central illustrated WORD MARKET town) |
| Challenges | **16 auto-graded Challenge Cards** across 3 types: *Guess the Word* (MC), *Find the Meaning* (MC), *Spell It* (letter tiles / keyboard). *Make a Sentence* is omitted. |
| Events & Lucky Box | **12 Event Cards** (immediate + next-action buffs/debuffs) + **8 Lucky Box Cards** (dedicated mystery deck, coin floor always `0`) |
| Missions | **12 Mission Cards** (2 private per player). Word Cards **can be reused** across multiple missions. Auto-verified when all 3 required words are owned. |
| Trading | **Voluntary real-time Trade Modal** during active player's turn (`Card ↔ Card`, `Coins ↔ Card`, or `Card ↔ Coins`); opponent receives Accept / Decline prompt. |
| Winning conditions | Host selects in Lobby: **Collection Race** (first to 3 completed Collection Sets wins immediately) OR **Timed Match** (`10` / `15` / `20` min; ends early on 3 sets or at timeout → highest total score wins) |
| Module layout | Duck-style module under `src/games/word-market/` (matching `src/games/team-tiles/`) |

---

## Approach

**Chosen: Host-Authoritative Pure Reducer + PeerJS DataChannel (Approach A)**

- **Pure engine (`src/games/word-market/lib/`)**: no React, no DOM, no PeerJS. `reduceWordMarket(state, action, rng)` handles every rule deterministically and is unit-tested via `npx tsx` `assert()` scripts.
- **View sanitizer (`sanitizeView.ts`)**: converts `AuthoritativeGameState` into `PlayerView` for a specific `playerId` (`"host"` | `"guest"`), stripping the opponent's uncompleted Mission Cards and hidden deck order.
- **Transport (`peerTransport.ts`)**: thin PeerJS wrapper for room creation (`kidstory-wm-XXXXXX`), joining, heartbeat/disconnect handling, and typed message passing (`INTENT` from Guest → Host, `VIEW` from Host → Guest).
- **Hook (`useWordMarketSession.ts`)**: wires PeerJS transport, Host reducer dispatch, Guest intent forwarding, timed-match countdown tick, dice/pawn step animation state, and TTS audio playback.
- **Components (`components/`)**: thin presentational views for Lobby, 28-space Board, Merchant Panel, Market Shop Modal, Challenge Modal, Event/LuckyBox Modal, Trade Modal, Rulebook Drawer, and End Screen.

**Rejected:**
- **Symmetric state sync** — prone to desync on trades/timers, harder to keep Mission Cards private at the protocol level.

---

## Architecture

```text
src/App.tsx                                           Route /games-v2/word-market
src/data/gamesV2.ts                                   Catalog entry word-market (0 / 0)
src/games/word-market/
  types.ts                                            All domain, protocol, and view types
  WordMarketGamePage.tsx                              Phase switcher + header chrome
  useWordMarketSession.ts                             PeerJS lifecycle, reducer host, timer, TTS
  data/
    boardSpaces.ts                                    28 clockwise spaces + 8x8 grid coords
    wordCards.ts                                      48 Word Cards (4 categories × 12)
    missionCards.ts                                   12 Mission Cards (3 specific words each)
    challengeCards.ts                                 16 auto-graded Challenge Cards (3 types)
    eventCards.ts                                     12 Event Cards
    luckyBoxCards.ts                                  8 Lucky Box Cards
  lib/
    collections.ts                                    Compute completed sets & eligible missions
    collections.test.ts                               assert() tests
    scoring.ts                                        Final score breakdown + tie-breaker ranking
    scoring.test.ts                                   assert() tests
    engine.ts                                         Authoritative reducer (all turn/card/trade rules)
    engine.test.ts                                    assert() tests
    sanitizeView.ts                                   Strip hidden opponent missions & deck internals
    sanitizeView.test.ts                              assert() tests
    roomCode.ts                                       Generate/normalize 6-char room codes + peer IDs
    peerTransport.ts                                  PeerJS Host/Guest wrapper
  components/
    WordMarketLobby.tsx                               Create/Join room, avatar/name, mode selector
    WordMarketBoard.tsx                               8x8 perimeter 28-space board + center town
    WordMarketMerchantBar.tsx                         Top 2-player HUD (coins, sets, timer, turn)
    WordMarketMerchantBoard.tsx                       Local player's 4 category trays + private missions
    WordMarketShopModal.tsx                           Draw 3 Word Cards → Buy 1 or Skip
    WordMarketChallengeModal.tsx                      Auto-graded MC & Spell It challenge UI
    WordMarketCardEventModal.tsx                      Event / Lucky Box / Bonus / Delivery reveal
    WordMarketTradeModal.tsx                          Propose trade & Opponent Accept/Decline dialog
    WordMarketRulebookModal.tsx                       Quick child-friendly reference rules
    WordMarketEndScreen.tsx                           Score breakdown, winner/tie celebration, rematch
```

---

## Board Layout (28 Spaces, Clockwise)

Arranged on the perimeter of an `8×8` CSS grid (`row 0..7, col 0..7`):
- **Top edge (0..7):** `(0,0)` → `(0,7)` (8 spaces)
- **Right edge (8..13):** `(1,7)` → `(6,7)` (6 spaces)
- **Bottom edge (14..21):** `(7,7)` → `(7,0)` (8 spaces)
- **Left edge (22..27):** `(6,0)` → `(1,0)` (6 spaces)

Distribution (exact match to `word-market.md` — 28 total):
- `1` **START** (index `0`, top-left corner): +2 coins whenever passing or landing on START.
- `4` **FRUIT MARKET** (red/orange theme, 🍎)
- `4` **ANIMAL MARKET** (green theme, 🦁)
- `4` **TOY MARKET** (blue theme, 🧸)
- `4` **SCHOOL MARKET** (yellow theme, 📚)
- `3` **CHALLENGE** (orange, ❓)
- `3` **EVENT** (purple/pink, ⚡)
- `2` **LUCKY BOX** (teal/gold, 🎁)
- `2` **DELIVERY** (emerald, 🚚): +3 coins if player has ≥ 1 completed Collection Set (cards remain in collection).
- `1` **BONUS** (amber, ⭐): +2 free coins.

Center `6×6` area (`row 1..6, col 1..6`) displays the **WORD MARKET** town sign, 4 illustrated district stalls, current turn banner, live 3D-styled animated die, and a compact activity log.

---

## Game Data & Economy

### Word Cards (48 total — 12 per category)
Each category has 4 Common (`1` coin / `1` pt), 5 Standard (`2` coins / `2` pts), and 3 Special (`3` coins / `3` pts) cards for balanced economy:
- **FRUIT:** APPLE (2), BANANA (1), ORANGE (2), GRAPE (1), WATERMELON (3), STRAWBERRY (2), MANGO (2), PINEAPPLE (3), LEMON (1), PEACH (2), CHERRY (1), COCONUT (3)
- **ANIMAL:** CAT (1), DOG (1), RABBIT (2), LION (2), ELEPHANT (3), MONKEY (2), GIRAFFE (3), TIGER (2), PANDA (3), ZEBRA (2), TURTLE (1), DOLPHIN (1)
- **TOY:** BALL (1), DOLL (1), TEDDY BEAR (2), YO-YO (1), PUZZLE (2), KITE (2), ROBOT (3), TRAIN (3), CAR (1), BLOCKS (2), DRUM (2), TOP (3)
- **SCHOOL:** BOOK (1), PENCIL (1), ERASER (1), RULER (1), SCHOOL BAG (3), NOTEBOOK (2), CRAYON (2), SCISSORS (2), GLUE (2), DESK (2), CHAIR (3), SHARPENER (3)

**Collection Set rule:** Every 3 **distinct** Word Cards of the same category count as 1 completed Collection Set (`Math.floor(distinctCategoryCards / 3)`). Each completed set awards **+3 bonus points** at scoring and unlocks Delivery bonuses.

### Mission Cards (12 total)
Each player receives 2 unique Mission Cards at setup (private). Examples: *Fruit Basket* (`APPLE, BANANA, ORANGE`), *Pet Lover* (`CAT, DOG, RABBIT`), *Toy Collector* (`BALL, DOLL, TEDDY BEAR`), *First Day at School* (`BOOK, PENCIL, ERASER`), plus 8 themed mixed/single-district orders.
- **Reward:** `5` coins + `3` bonus points (Hard mixed missions: `6` coins + `4` bonus points).
- **Card reuse rule:** Owned Word Cards remain in the player's collection and **may** count toward multiple missions.
- When all 3 required words are owned, the player clicks **Claim Mission** during their turn (or it auto-prompts before ending turn), revealing the mission face-up to both players and awarding coins immediately.

### Challenge Cards (16 total — 100% Auto-Graded)
- **Guess the Word** (6 cards): English clue → 4 MC word options (Easy `+1`, Medium `+2`, Hard `+3` coins).
- **Find the Meaning** (5 cards): English word + TTS button → 4 Vietnamese meaning options (Easy `+1`, Medium `+2`).
- **Spell It** (5 cards): Emoji + Vietnamese meaning + TTS button → tap scrambled letter tiles (or type) to spell the English word (Medium `+2`, Hard `+3`).
- Wrong answer = `0` coins. Active `doubleReward` buff doubles the coin payout on a correct answer and is consumed.

### Event Cards (12 total) & Lucky Box (8 total)
All 12 Event Cards from `docs/word-market.md` are implemented:
- Immediate: *Lucky Day* (+3), *Lost Wallet* (−2, clamp ≥ 0), *Market Festival* (+1 per completed set), *Generous Customer* (+2), *Find a Treasure* (+5), *Kind Neighbor* (opponent gives 1 coin if opponent has ≥ 1).
- Pending status buffs (applied & consumed on next relevant action): *Free Shopping* (−1 next purchase, min 0), *Double Reward* (×2 next Challenge reward), *Price Increase* (+1 next purchase), *Special Discount* (next purchase ≤ 2 coins is free), *Market Closed* (skip next market purchase opportunity).
- Interactive: *Gift Exchange* (opens a 1-for-1 card swap request; if either player has 0 cards or opponent declines, active player receives +1 consolation coin).

Lucky Box deck has 8 balanced mystery outcomes (+1 to +4 coins, free discount coupon, or −1 coin minor mishap; never negative balance).

---

## Turn & Phase State Machine

```text
lobby (Host creates room, Guest joins, Host clicks Start)
  → turn_roll        (Active player rolls die 1..6; can also propose Trade or Claim Mission)
  → resolve_market   (Choose 1 of 3 drawn Word Cards to buy, or Skip)
  | resolve_challenge (Answer auto-graded Challenge; confirm result)
  | resolve_card     (View Event / Lucky Box / Bonus / Delivery result; confirm)
  → turn_manage      (Check sets, Claim Mission, optional Trade, click End Turn)
  → (next player's turn_roll)
  → ended            (3 sets reached OR timer expired → Final Score & Winner)
```

Pending Trade (`pendingTrade` on state) overlays cleanly on top of `turn_roll` or `turn_manage` without breaking turn flow: active player submits offer → opponent sees Accept/Decline dialog → on Accept, Host atomically swaps cards/coins and clears `pendingTrade`.

---

## Networking Protocol (PeerJS)

- Peer ID format: `kidstory-wm-${roomCode}` (6 uppercase alphanumeric chars excluding confusing `0/O/1/I`).
- Invite URL: `${origin}${basePath}/games-v2/word-market?room=${roomCode}` — opening it pre-fills Join Room.
- Messages:
  - Guest → Host: `{ type: "HELLO", name, avatar }`, `{ type: "INTENT", action }`
  - Host → Guest: `{ type: "VIEW", view: PlayerView }`, `{ type: "ERROR", message }`
- Reconnect / Disconnect UX: If Guest disconnects, Host sees a "Waiting for opponent to reconnect..." banner (keeping state alive in memory so Guest can rejoin with the same room code). If Host disconnects, Guest sees a clear disconnect notice with a "Back to Lobby" button.

---

## Testing Strategy

Standalone `npx tsx` `assert()` scripts under `src/games/word-market/lib/`:
1. `collections.test.ts` — distinct set counting across categories, multiple sets in one category, mission completion detection & card reuse across missions.
2. `scoring.test.ts` — coin + card values + set bonuses + mission bonuses, tie-breakers (missions → sets → shared victory).
3. `engine.test.ts` — full turn loop: roll & wrap around START (+2 coins), draw 3 / buy 1 / return 2 / reshuffle empty deck, challenge auto-grading + `doubleReward`, all 12 events (including coin floor 0 and `freeShopping`/`marketClosed`), Lucky Box, Delivery, Trade accept/decline atomicity, Collection Race win at 3 sets, Timed Match end.
4. `sanitizeView.test.ts` — verifies Guest view never exposes Host's uncompleted Mission Cards or deck arrays, and Host view never exposes Guest's uncompleted Mission Cards.

Verify build & types with `npm run lint` and `npm run build`.
