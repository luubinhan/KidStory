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

  // TOY MARKET (12)
  { id: "toy-ball", word: "BALL", vietnamese: "Quả bóng", category: "toy", emoji: "⚽", price: 1, value: 1 },
  { id: "toy-doll", word: "DOLL", vietnamese: "Búp bê", category: "toy", emoji: "🪆", price: 1, value: 1 },
  { id: "toy-teddy-bear", word: "TEDDY BEAR", vietnamese: "Gấu bông", category: "toy", emoji: "🧸", price: 2, value: 2 },
  { id: "toy-yoyo", word: "YO-YO", vietnamese: "Con quay yo-yo", category: "toy", emoji: "🪀", price: 1, value: 1 },
  { id: "toy-puzzle", word: "PUZZLE", vietnamese: "Trò ghép hình", category: "toy", emoji: "🧩", price: 2, value: 2 },
  { id: "toy-kite", word: "KITE", vietnamese: "Con diều", category: "toy", emoji: "🪁", price: 2, value: 2 },
  { id: "toy-robot", word: "ROBOT", vietnamese: "Người máy", category: "toy", emoji: "🤖", price: 3, value: 3 },
  { id: "toy-train", word: "TRAIN", vietnamese: "Tàu hỏa đồ chơi", category: "toy", emoji: "🚂", price: 3, value: 3 },
  { id: "toy-car", word: "CAR", vietnamese: "Ô tô đồ chơi", category: "toy", emoji: "🚗", price: 1, value: 1 },
  { id: "toy-blocks", word: "BLOCKS", vietnamese: "Khối xếp hình", category: "toy", emoji: "🧱", price: 2, value: 2 },
  { id: "toy-drum", word: "DRUM", vietnamese: "Cái trống", category: "toy", emoji: "🥁", price: 2, value: 2 },
  { id: "toy-top", word: "TOP", vietnamese: "Con quay", category: "toy", emoji: "🌀", price: 3, value: 3 },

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
  toy: WORD_CARDS.filter((c) => c.category === "toy").map((c) => c.id),
  school: WORD_CARDS.filter((c) => c.category === "school").map((c) => c.id),
};
