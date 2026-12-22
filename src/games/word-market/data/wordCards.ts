import type { MarketCategory, WordCard } from "../types";

export const WORD_CARDS = [
  // RESTAURANT (4)
  { id: "restaurant-cherry", word: "CHERRY", vietnamese: "Quả anh đào", category: "restaurant", emoji: "🍒", price: 1, value: 1 },
  { id: "restaurant-orange", word: "ORANGE", vietnamese: "Quả cam", category: "restaurant", emoji: "🍊", price: 2, value: 2 },
  { id: "restaurant-pineapple", word: "PINEAPPLE", vietnamese: "Quả dứa", category: "restaurant", emoji: "🍍", price: 3, value: 3 },
  { id: "restaurant-banana", word: "BANANA", vietnamese: "Quả chuối", category: "restaurant", emoji: "🍌", price: 1, value: 1 },

  // STORE (20)
  { id: "store-hat", word: "HAT", vietnamese: "Cái mũ", category: "store", emoji: "👒", price: 1, value: 1 },
  { id: "store-shorts", word: "SHORTS", vietnamese: "Quần đùi", category: "store", emoji: "🩳", price: 1, value: 1 },
  { id: "store-dress", word: "DRESS", vietnamese: "Cái váy", category: "store", emoji: "👗", price: 2, value: 2 },
  { id: "store-t-shirt", word: "T-SHIRT", vietnamese: "Áo phông", category: "store", emoji: "👕", price: 1, value: 1 },
  { id: "store-pants", word: "PANTS", vietnamese: "Quần dài", category: "store", emoji: "👖", price: 2, value: 2 },
  { id: "store-skirt", word: "SKIRT", vietnamese: "Chân váy", category: "store", emoji: "👚", price: 2, value: 2 },
  { id: "store-socks", word: "SOCKS", vietnamese: "Đôi tất", category: "store", emoji: "🧦", price: 1, value: 1 },
  { id: "store-shoes", word: "SHOES", vietnamese: "Đôi giày", category: "store", emoji: "👞", price: 2, value: 2 },
  { id: "store-bike", word: "BIKE", vietnamese: "Xe đạp", category: "store", emoji: "🚲", price: 3, value: 3 },
  { id: "store-table", word: "TABLE", vietnamese: "Cái bàn", category: "store", emoji: "🛋️", price: 2, value: 2 },
  { id: "store-camera", word: "CAMERA", vietnamese: "Máy ảnh", category: "store", emoji: "📷", price: 3, value: 3 },
  { id: "store-chair", word: "CHAIR", vietnamese: "Cái ghế", category: "store", emoji: "🪑", price: 2, value: 2 },
  { id: "store-clock", word: "CLOCK", vietnamese: "Đồng hồ", category: "store", emoji: "⏰", price: 2, value: 2 },
  { id: "store-plates", word: "PLATES", vietnamese: "Những cái đĩa", category: "store", emoji: "🍽️", price: 1, value: 1 },
  { id: "store-cap", word: "CAP", vietnamese: "Mũ lưỡi trai", category: "store", emoji: "🧢", price: 1, value: 1 },
  { id: "store-sneakers", word: "SNEAKERS", vietnamese: "Giày thể thao", category: "store", emoji: "👟", price: 3, value: 3 },
  { id: "store-jeans", word: "JEANS", vietnamese: "Quần jeans", category: "store", emoji: "👖", price: 2, value: 2 },
  { id: "store-sunglasses", word: "SUNGLASSES", vietnamese: "Kính râm", category: "store", emoji: "🕶️", price: 3, value: 3 },
  { id: "store-coat", word: "COAT", vietnamese: "Áo khoác", category: "store", emoji: "🧥", price: 3, value: 3 },
  { id: "store-flip-flops", word: "FLIP-FLOPS", vietnamese: "Dép xỏ ngón", category: "store", emoji: "🩴", price: 2, value: 2 },

  // PEOPLE (10)
  {
    id: "people-grandfather",
    word: "GRANDFATHER",
    vietnamese: "Ông",
    category: "people",
    emoji: "👴",
    img: "https://img.magnific.com/free-vector/grandfather-grandson-bonding-time_1308-166888.jpg",
    price: 3,
    value: 3,
  },
  {
    id: "people-grandmother",
    word: "GRANDMOTHER",
    vietnamese: "Bà",
    category: "people",
    emoji: "👵",
    img: "https://bognabialecka.pl/wp-content/uploads/2025/08/saint-grandmother-1024x683.jpg",
    price: 3,
    value: 3,
  },
  {
    id: "people-father",
    word: "FATHER",
    vietnamese: "Cha / Ba",
    category: "people",
    emoji: "👨",
    img: "https://png.pngtree.com/png-clipart/20240718/original/pngtree-father-is-holding-child-fathers-day-vector-illustration-png-image_15583116.png",
    price: 1,
    value: 1,
  },
  {
    id: "people-mother",
    word: "MOTHER",
    vietnamese: "Mẹ / Má",
    category: "people",
    emoji: "👩",
    img: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTdEsSmjuAwtXLv61-CrcTSd61VvdQoAMVxCbBofgC9UkkfF-6Y4RfTsjM&s=10",
    price: 1,
    value: 1,
  },
  {
    id: "people-parents",
    word: "PARENTS",
    vietnamese: "Cha mẹ",
    category: "people",
    emoji: "👨‍👩‍👧",
    img: "https://github.com/luubinhan/KidStory/raw/refs/heads/main/public/images/puzzle/parents.jpeg",
    price: 2,
    value: 2,
  },
  {
    id: "people-aunt",
    word: "AUNT",
    vietnamese: "Dì / Cô / Bác gái",
    category: "people",
    emoji: "👩‍🦱",
    img: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcS7HSguBMHbmbwLuZmpmXbKzHmlH13FEOIaYOHvlDYYrnNxqgVzhrPPGlh_&s=10",
    price: 2,
    value: 2,
  },
  {
    id: "people-brother",
    word: "BROTHER",
    vietnamese: "Anh trai / Em trai",
    category: "people",
    emoji: "👦",
    img: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQunITOVTg82ZDvvv19V7WKCx7BlP3oNPQCQZh8Nplrq-XNHB6Sh8nOhU0&s=10",
    price: 1,
    value: 1,
  },
  {
    id: "people-sister",
    word: "SISTER",
    vietnamese: "Chị gái / Em gái",
    category: "people",
    emoji: "👧",
    img: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQ6GK9WzvBInh43ZEhoinsPA7Knu8HwjKMdq6YyKV-yU4IfZToBobhQ6a0&s=10",
    price: 1,
    value: 1,
  },
  {
    id: "people-uncle",
    word: "UNCLE",
    vietnamese: "Chú / Bác / Cậu",
    category: "people",
    emoji: "👨‍🦰",
    img: "https://yourhomework.net/yhw/f/yhw-voca/2023/08/1/202308180535454271019.jpg",
    price: 2,
    value: 2,
  },
  {
    id: "people-cousin",
    word: "COUSIN",
    vietnamese: "Anh em họ / Họ hàng",
    category: "people",
    emoji: "🧑",
    img: "https://www.shutterstock.com/image-vector/cartoon-illustration-cousins-day-celebration-260nw-2645049659.jpg",
    price: 2,
    value: 2,
  },

  // SCHOOL MARKET (12)
  { id: "school-book", word: "BOOK", vietnamese: "Quyển sách", category: "school", emoji: "📖", price: 1, value: 1 },
  { id: "school-pencil", word: "PENCIL", vietnamese: "Bút chì", category: "school", emoji: "✏️", price: 1, value: 1 },
  { id: "school-eraser", word: "ERASER", vietnamese: "Cục tẩy", category: "school", emoji: "🧽", price: 1, value: 1 },
  { id: "school-ruler", word: "RULER", vietnamese: "Thước kẻ", category: "school", emoji: "📏", price: 1, value: 1 },
  { id: "school-bag", word: "SCHOOL BAG", vietnamese: "Cặp đi học", category: "school", emoji: "🎒", price: 3, value: 3 },
  { id: "school-notebook", word: "NOTEBOOK", vietnamese: "Quyển vở", category: "school", emoji: "📓", price: 2, value: 2 },
  { id: "school-crayon", word: "CRAYON", vietnamese: "Bút sáp màu", category: "school", emoji: "🖍️", price: 2, value: 2 },
  { id: "school-scissors", word: "SCISSORS", vietnamese: "Cái kéo", category: "school", emoji: "✂️", price: 2, value: 2 },
  { id: "school-glue", word: "GLUE", vietnamese: "Hồ dán", category: "school", emoji: "🧴", price: 2, value: 2 },
  { id: "school-desk", word: "DESK", vietnamese: "Bàn học", category: "school", emoji: "🪑", price: 2, value: 2 },
  { id: "school-chair", word: "CHAIR", vietnamese: "Cái ghế", category: "school", emoji: "🛋️", price: 3, value: 3 },
  { id: "school-sharpener", word: "SHARPENER", vietnamese: "Gọt bút chì", category: "school", emoji: "🔪", price: 3, value: 3 },
] as const satisfies readonly WordCard[];

export const WORD_CARD_MAP: Record<string, WordCard> = Object.fromEntries(
  WORD_CARDS.map((card) => [card.id, card]),
);

export const WORD_CARD_IDS_BY_CATEGORY: Record<MarketCategory, readonly string[]> = {
  restaurant: WORD_CARDS.filter((c) => c.category === "restaurant").map((c) => c.id),
  store: WORD_CARDS.filter((c) => c.category === "store").map((c) => c.id),
  people: WORD_CARDS.filter((c) => c.category === "people").map((c) => c.id),
  school: WORD_CARDS.filter((c) => c.category === "school").map((c) => c.id),
};

export function isTradeableWordCard(cardId: string): boolean {
  const card = WORD_CARD_MAP[cardId];
  return Boolean(card && card.category !== "people");
}
