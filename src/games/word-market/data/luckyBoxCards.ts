import type { LuckyBoxCard } from "../types";

export const LUCKY_BOX_CARDS = [
  // {
  //   id: "lucky-02",
  //   effect: "coins_2",
  //   title: "Lucky Pouch",
  //   emoji: "💰",
  //   description: "Bạn nhận được 2 đồng may mắn từ Hộp Thần Tài!",
  // },
  {
    id: "lucky-03",
    effect: "spell_mission_word",
    title: "Mission Spell Box",
    emoji: "✨",
    description:
      "Đánh vần đúng một từ trong nhiệm vụ của bạn để nhận thẻ miễn phí không tốn xu!",
  },
  {
    id: "lucky-04",
    effect: "spell_mission_word",
    title: "Magic Spelling Gift",
    emoji: "🪄",
    description:
      "Đánh vần đúng một từ trong nhiệm vụ của bạn để nhận ngay thẻ từ đó miễn phí!",
  },
  {
    id: "lucky-05",
    effect: "spell_mission_word",
    title: "Magic Spelling Gift",
    emoji: "🪄",
    description:
      "Đánh vần đúng một từ trong nhiệm vụ của bạn để nhận ngay thẻ từ đó miễn phí!",
  },
  {
    id: "lucky-06",
    effect: "spell_mission_word",
    title: "Magic Spelling Gift",
    emoji: "🪄",
    description:
      "Đánh vần đúng một từ trong nhiệm vụ của bạn để nhận ngay thẻ từ đó miễn phí!",
  },
  // {
  //   id: "lucky-05",
  //   effect: "free_coupon",
  //   title: "Market Voucher",
  //   emoji: "🎫",
  //   description: "Bạn nhận được 1 phiếu mua hàng miễn phí!",
  // },
] as const satisfies readonly LuckyBoxCard[];

export const LUCKY_BOX_CARD_MAP: Record<string, LuckyBoxCard> = Object.fromEntries(
  LUCKY_BOX_CARDS.map((card) => [card.id, card]),
);
