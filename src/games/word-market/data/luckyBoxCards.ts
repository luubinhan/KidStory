import type { LuckyBoxCard } from "../types";

export const LUCKY_BOX_CARDS = [
  {
    id: "lucky-01",
    effect: "coins_1",
    title: "Pocket Coin",
    emoji: "🪙",
    description: "You found 1 shiny coin inside the box!",
  },
  {
    id: "lucky-02",
    effect: "coins_2",
    title: "Lucky Pouch",
    emoji: "💰",
    description: "Nice! You win 2 coins from the Lucky Box.",
  },
  {
    id: "lucky-03",
    effect: "coins_3",
    title: "Golden Star Box",
    emoji: "🌟",
    description: "Awesome! Receive 3 bonus coins.",
  },
  {
    id: "lucky-04",
    effect: "coins_4",
    title: "Jackpot Mystery!",
    emoji: "🎉",
    description: "Whoa! Big win — receive 4 coins!",
  },
  {
    id: "lucky-05",
    effect: "free_coupon",
    title: "Market Voucher",
    emoji: "🎫",
    description: "Your next Word Card purchase costs 1 coin less!",
  },
  {
    id: "lucky-06",
    effect: "lose_1",
    title: "Silly Monkey",
    emoji: "🐒",
    description: "A playful monkey snatched 1 coin from your pouch!",
  },
  {
    id: "lucky-07",
    effect: "steal_1",
    title: "Friendly Bonus",
    emoji: "🎁",
    description: "Your opponent gives you 1 coin (or +1 from the bank if empty).",
  },
  {
    id: "lucky-08",
    effect: "double_next_challenge",
    title: "Smart Spark",
    emoji: "⚡",
    description: "Double the coin reward on your next Challenge!",
  },
] as const satisfies readonly LuckyBoxCard[];

export const LUCKY_BOX_CARD_MAP: Record<string, LuckyBoxCard> = Object.fromEntries(
  LUCKY_BOX_CARDS.map((card) => [card.id, card]),
);
