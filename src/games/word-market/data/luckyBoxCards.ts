import type { LuckyBoxCard } from "../types";

export const LUCKY_BOX_CARDS = [
  {
    id: "lucky-01",
    effect: "coins_1",
    title: "Pocket Coin",
    emoji: "🪙",
    description: "Bạn nhận được 1 đồng may mắn!",
  },
  {
    id: "lucky-02",
    effect: "coins_2",
    title: "Lucky Pouch",
    emoji: "💰",
    description: "Bạn nhận được 2 đồng may mắn từ Hộp Thần Tài!",
  },
  {
    id: "lucky-03",
    effect: "coins_3",
    title: "Golden Star Box",
    emoji: "🌟",
    description: "Bạn nhận được 3 đồng may mắn!",
  },
  {
    id: "lucky-04",
    effect: "coins_4",
    title: "Jackpot Mystery!",
    emoji: "🎉",
    description: "Bạn nhận được 4 đồng may mắn!",
  },
  {
    id: "lucky-05",
    effect: "free_coupon",
    title: "Market Voucher",
    emoji: "🎫",
    description: "Bạn nhận được 1 phiếu mua hàng miễn phí!",
  },
  {
    id: "lucky-06",
    effect: "lose_1",
    title: "Silly Monkey",
    emoji: "🐒",
    description: "Con khỉ nghịch ngợm đã lấy mất 1 đồng của bạn!",
  },
  {
    id: "lucky-07",
    effect: "steal_1",
    title: "Friendly Bonus",
    emoji: "🎁",
    description: "Đối thủ tặng bạn 1 đồng.",
  },
] as const satisfies readonly LuckyBoxCard[];

export const LUCKY_BOX_CARD_MAP: Record<string, LuckyBoxCard> = Object.fromEntries(
  LUCKY_BOX_CARDS.map((card) => [card.id, card]),
);
