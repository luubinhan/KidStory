# Word Market engine — agent guide

How the game rules engine in [lib/engine.ts](./lib/engine.ts) works. Read this before changing rules, adding intents, cards, or board spaces.

Game design source (rules intent, not implementation): [docs/word-market.md](../../../docs/word-market.md).

## Architecture

```
UI components ──intent──▶ useWordMarketSession ──▶ reduceWordMarket(state, actorId, intent, rng)
                                   │                          │
                                   │◀──── AuthoritativeGameState
                                   ▼
                     sanitizeView(state, viewerId) ──▶ PlayerView (host + guest)
```

- **Host-authoritative.** Only the host (or local hot-seat mode) holds `AuthoritativeGameState` and runs the reducer. The guest sends `{ type: "INTENT" }` over PeerJS ([lib/peerTransport.ts](./lib/peerTransport.ts)) and receives a sanitized `PlayerView` back ([useWordMarketSession.ts](./useWordMarketSession.ts)).
- **Pure reducer.** `reduceWordMarket` never mutates input; always returns a new object on change. Side-effect sources: `rng` (injectable, defaults to `Math.random`) and `Date.now()` in log/trade IDs.
- **Invalid intent ⇒ same reference.** Any rejected intent returns the exact `state` object. The session relies on `next !== current` to decide whether to broadcast. Keep this invariant: never return `{ ...state }` for a no-op.
- **`actorId` is trusted from transport**, not from the intent. Host passes `"host"` for own intents and `"guest"` for peer intents. Local mode uses `currentTurn` (or `pendingTrade.to` for `RESPOND_TRADE`).

## Key files

| File | Role |
|------|------|
| [lib/engine.ts](./lib/engine.ts) | `createInitialGameState`, `reduceWordMarket`, space/card resolution, `getEffectiveCardPrice` |
| [lib/collections.ts](./lib/collections.ts) | Set counting (`getTotalCompletedSets`), mission checks |
| [lib/scoring.ts](./lib/scoring.ts) | `buildGameResult`, final score + tiebreaks |
| [lib/sanitizeView.ts](./lib/sanitizeView.ts) | Authoritative state → per-player view (hides opponent mission IDs) |
| [types.ts](./types.ts) | `AuthoritativeGameState`, `GameIntent`, `TurnPhase`, `PlayerBuffs`, … |
| [data/boardSpaces.ts](./data/boardSpaces.ts) | 28-space board (`BOARD_SIZE`), space types, categories |
| `data/*Cards.ts` | Word / challenge / event / lucky box / mission card definitions |

## Constants

| Name | Value | Meaning |
|------|-------|---------|
| `STARTING_COINS` | 10 | Coins per player at setup |
| `WIN_SETS_TARGET` | 3 | Completed sets for collection-race win |
| `MAX_LOG_ENTRIES` | 20 | Log is newest-first, truncated to 20 |
| Pass/land START | +2 | Applied in `ROLL_DICE` |

## Setup — `createInitialGameState`

1. Shuffle all mission IDs; host gets `[0..2)`, guest gets `[2..4)` (always distinct).
2. Opening roll: each player rolls 1d6. On tie, host roll is bumped `(roll % 6) + 1`. Higher roll goes first (`>=` → host).
3. Each word category deck, challenge deck, event deck, lucky box deck shuffled independently.
4. Both players: position 0, 10 coins, no cards, `emptyBuffs()`.
5. `phase = "turn_roll"`, `turnNumber = 1`, `remainingSeconds = timeLimitMinutes * 60` only when `winMode === "timed"`, else `null`.

## Phase state machine

`TurnPhase`: `turn_roll` → (`resolve_market` | `resolve_challenge` | `resolve_card` | `turn_manage`) → `turn_manage` → `END_TURN` → other player's `turn_roll`. `ended` is terminal.

```
turn_roll ──ROLL_DICE──▶ resolveSpace(...)
   │                       ├─ market        → resolve_market   ──BUY_WORD_CARD / SKIP_MARKET──▶ turn_manage
   │                       ├─ challenge     → resolve_challenge ──SUBMIT_CHALLENGE──▶ (answered) ──CONFIRM_MODAL──▶ turn_manage
   │                       ├─ event/lucky/bonus/start → resolve_card ──CONFIRM_MODAL──▶ turn_manage
   │                       └─ (unknown type) → turn_manage
turn_manage ──END_TURN──▶ turn_roll (other player, turnNumber+1)

any phase ──TIME_EXPIRED──▶ ended
buy / trade accept ──(≥3 sets)──▶ ended
```

Only one of `activeMarket` / `activeChallenge` / `activeCardReveal` is non-null at a time, matching the `resolve_*` phase. All are cleared on `ended`.

## Intent rules

Guard order in `reduceWordMarket`:

1. `phase === "ended"` → no-op for everything.
2. `TIME_EXPIRED` → any actor, any phase (host timer sends it).
3. `RESPOND_TRADE` → actor must be `pendingTrade.to` (can be the non-turn player).
4. Everything else → actor must be `currentTurn`.

| Intent | Allowed phase | Extra guards | Effect |
|--------|---------------|--------------|--------|
| `ROLL_DICE` | `turn_roll` | no `pendingTrade` | Roll 1d6, move `(pos + roll) % 28`, +2 coins if `pos + roll >= 28`, log, then `resolveSpace` |
| `BUY_WORD_CARD` | `resolve_market` | card in `drawnCardIds`, not `blockedByClosed`, enough coins at effective price | Pay, add card, consume buffs, return unselected cards to bottom of category deck, check race win → `turn_manage` |
| `SKIP_MARKET` | `resolve_market` | if `endTurn`, no `pendingTrade` | Return all drawn cards to deck bottom; if `blockedByClosed`, clear `marketClosed` buff → `turn_manage` (or if `endTurn: true`, switch `currentTurn`, `turnNumber + 1`, `phase = turn_roll`) |
| `SUBMIT_CHALLENGE` | `resolve_challenge` | not yet `answered` | Grade answer, award coins, mark `answered` (phase unchanged) |
| `CONFIRM_MODAL` | `resolve_challenge` (answered) or `resolve_card` | — | Clear active modal → `turn_manage` |
| `CLAIM_MISSION` | `turn_roll` / `turn_manage` | mission owned, not completed, `isMissionSatisfied` | `+coinReward` now; `bonusPoints` counted at scoring |
| `PROPOSE_TRADE` | `turn_roll` / `turn_manage` | no `pendingTrade`; non-empty; both sides own the cards + coins; all cards tradeable | Set `pendingTrade` (from current → opponent) |
| `RESPOND_TRADE` | any (non-ended) | actor is `pendingTrade.to` | Decline or re-validate + swap; see Trading |
| `END_TURN` | `turn_manage` | no `pendingTrade` | Switch `currentTurn`, `turnNumber + 1`, `phase = turn_roll` |
| `TIME_EXPIRED` | any | — | `buildGameResult(..., "time_expired")`, `remainingSeconds = 0` → `ended` |

## Space resolution — `resolveSpace`

| Space | Phase | Effect |
|-------|-------|--------|
| `start` | `resolve_card` | Reveal only (`coinDelta: 2` is display; coins already added in `ROLL_DICE`) |
| `bonus` | `resolve_card` | +2 coins |
| `market` | `resolve_market` | If `buffs.marketClosed`: `drawnCardIds: []`, `blockedByClosed: true`. Else draw 3 from that category deck |
| `challenge` | `resolve_challenge` | Draw 1 challenge card |
| `event` | `resolve_card` | Draw 1 event → `applyEventCard` |
| `lucky_box` | `resolve_card` or `resolve_challenge` | Draw 1 lucky box → `applyLuckyBoxCard` (`spell_mission_word` enters `resolve_challenge` with `rewardWordCardId`) |

### Deck draws — `drawFromDeck`

- Takes from the front of the deck. When the deck runs out mid-draw, reshuffles the **full pool** (minus cards drawn in this same call) — it does not exclude cards players already own, so duplicate word cards can exist across players.
- Word cards not bought are appended to the **end** of the category deck. Challenge/event/lucky cards are discarded (only recycled by reshuffle).
- Fallback: if a draw returns nothing, uses the first card in the data list.

## Buffs (`PlayerBuffs`)

| Buff | Set by | Consumed |
|------|--------|----------|
| `freeShopping` | event `free_shopping`, lucky `free_coupon` | On any successful buy (unless the buy used `specialDiscount`) |
| `priceIncrease` | event `price_increase` | Same as `freeShopping` |
| `specialDiscount` | event `special_discount` | On buying a card with base price ≤ 2 (that card is free; other buffs preserved) |
| `doubleReward` | event `double_reward` | Only on a **correct** challenge answer (doubles reward) |
| `marketClosed` | event `market_closed` | On `SKIP_MARKET` at the next blocked market (buy is rejected while blocked) |

`getEffectiveCardPrice(basePrice, buffs)`: if `specialDiscount && basePrice <= 2` → 0; else `basePrice - freeShopping + priceIncrease`, floored at 0.

## Challenges

- Answer normalization: `trim().toUpperCase()` on both sides.
- `spell_it` compares against `card.word`; other types compare against `card.correctAnswer`.
- Reward: `card.coinReward`, ×2 if `doubleReward`. Wrong answer: 0 coins, buff kept.

## Event cards — `applyEventCard`

| Effect | Result |
|--------|--------|
| `lucky_day` | +3 |
| `generous_customer` | +2 |
| `find_treasure` | +5 |
| `lost_wallet` | −2 (floored at 0; `coinDelta` shows actual loss) |
| `market_festival` | + number of completed sets |
| `kind_neighbor` | Take 1 coin from opponent if they have any |
| `free_shopping` / `price_increase` / `special_discount` / `double_reward` / `market_closed` | Set the matching buff |
| `gift_exchange` | If both players hold a tradeable card → `activeCardReveal.triggersGiftExchange = true` (UI then opens trade modal with `isGiftExchange`). Else +1 coin |

## Lucky box — `applyLuckyBoxCard`

| Effect | Result |
|--------|--------|
| `coins_1`, `coins_2` | +1, +2 |
| `spell_mission_word` | Enters `resolve_challenge` with a word from actor's `missionIds` (prefers unowned words from uncompleted missions); correct spelling awards that word card for 0 coins (and checks collection race win) |
| `lose_1` | −1 (floored at 0) |
| `steal_1` | Opponent −1 if they have any; actor **always** +1 |
| `free_coupon` | `freeShopping` buff |

## Trading

- Proposed only by `currentTurn` in `turn_roll` / `turn_manage`; one pending trade at a time. A pending trade blocks `ROLL_DICE` and `END_TURN`.
- `people` category cards are **not tradeable** (`isTradeableWordCard`).
- Card ownership uses multiset counting (`hasAllCards` / `removeCardsOnce`), so duplicates are handled correctly.
- On accept, everything is **re-validated**; if anything changed, the trade is dropped with a log entry.
- On successful swap, race win is checked for proposer first, then responder.
- Gift Exchange: the 1-for-1, no-coin shape is enforced by the UI ([components/WordMarketTradeModal.tsx](./components/WordMarketTradeModal.tsx)), not the engine. Engine only adds: decline ⇒ proposer +1 coin.

## Winning and scoring

- **Collection race:** `checkCollectionRaceWin` runs after `BUY_WORD_CARD` and accepted trades. A set = 3 **distinct** cards of one category (`floor(distinct / 3)` per category). ≥3 sets ⇒ that player wins immediately. Note: this check is not gated on `settings.winMode`, so it also ends timed games.
- **Timed:** host-owned interval in the session decrements `remainingSeconds` every second (outside the reducer) and dispatches `TIME_EXPIRED` at ≤1.
- **Score** (`calculatePlayerScore`): `coins + Σ card.value + 3 × completedSets + Σ mission.bonusPoints`. Tiebreak: total → completed missions → completed sets → tie.

## View sanitization

`sanitizeView` copies everything for the viewer, but for the opponent hides `missionIds` (exposes only `uncompletedMissionCount`). Anything added to `AuthoritativeGameState` must be explicitly mapped in `sanitizeView` and `PlayerView`, or the client will never see it.

## Changing the engine — checklist

- New intent: add to `GameIntent` in [types.ts](./types.ts), handle in the `switch` with phase + actor guards, return `state` for invalid cases.
- New space type: add to `BoardSpace` type + [data/boardSpaces.ts](./data/boardSpaces.ts), handle in `resolveSpace` (end in a `resolve_*` phase with a modal, or `turn_manage`).
- New event/lucky effect: add to the card data + effect union, add a `case` in `applyEventCard` / `applyLuckyBoxCard`, set `coinDelta` to the **actual** change.
- New buff: add to `PlayerBuffs`, `emptyBuffs()`, and define where it is consumed.
- Use `updatePlayer` and `appendLog`; never mutate nested arrays/objects.
- Pass a deterministic `rng` in tests (see `fixedRng` in [lib/engine.test.ts](./lib/engine.test.ts)).

## Tests

```bash
npx tsx src/games/word-market/lib/engine.test.ts
npx tsx src/games/word-market/lib/collections.test.ts
npx tsx src/games/word-market/lib/scoring.test.ts
npx tsx src/games/word-market/lib/sanitizeView.test.ts
npm run lint
```
