import type { EventCard } from "../types";

export const EVENT_CARDS = [
  // {
  //   id: "event-01",
  //   effect: "lucky_day",
  //   title: "Lucky Day!",
  //   emoji: "🍀",
  //   description: "What a sunny day at the market! Receive 3 free coins.",
  // },
  // {
  //   id: "event-03",
  //   effect: "lost_wallet",
  //   title: "Lost Wallet",
  //   emoji: "👛",
  //   description: "Bạn làm rơi ví và mất 2 đồng.",
  // },
  // {
  //   id: "event-05",
  //   effect: "find_treasure",
  //   title: "Ngày Nhận Lương",
  //   emoji: "💼",
  //   description: "Bạn nhận được 5 đồng từ công việc!",
  // },
  {
    id: "event-06",
    effect: "generous_customer",
    title: "Generous Customer",
    emoji: "🛍️",
    description: "Khách hàng thân thiết tặng bạn 2 đồng!",
  },
  {
    id: "event-13",
    effect: "build_mission_sentence",
    title: "Mission Sentence",
    emoji: "✍️",
    description:
      "Sắp xếp câu tiếng Anh đúng để nhận ngay một thẻ từ trong nhiệm vụ của bạn!",
  },
  // {
  //   id: "event-08",
  //   effect: "gift_exchange",
  //   title: "Gift Exchange",
  //   emoji: "🤝",
  //   description: "Offer a 1-for-1 Word Card swap with your opponent (or get +1 coin if no swap).",
  // },
  // {
  //   id: "event-11",
  //   effect: "find_treasure",
  //   title: "Find a Treasure!",
  //   emoji: "💎",
  //   description: "You found a shiny coin chest! Receive 5 coins.",
  // },
  // {
  //   id: "event-12",
  //   effect: "kind_neighbor",
  //   title: "Kind Neighbor",
  //   emoji: "💝",
  //   description: "Your opponent kindly shares 1 coin with you!",
  // },
] as const satisfies readonly EventCard[];

export const EVENT_CARD_MAP: Record<string, EventCard> = Object.fromEntries(
  EVENT_CARDS.map((card) => [card.id, card]),
);
