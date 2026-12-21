import type { MarketCategory, WordCard } from "../types";

export const WORD_CARDS = [
  // FRUIT MARKET (12)
  { id: "fruit-apple", word: "APPLE", vietnamese: "Quả táo", category: "fruit", emoji: "🍎", price: 2, value: 2 },
  { id: "fruit-banana", word: "BANANA", vietnamese: "Quả chuối", category: "fruit", emoji: "🍌", price: 1, value: 1 },
  { id: "fruit-orange", word: "ORANGE", vietnamese: "Quả cam", category: "fruit", emoji: "🍊", price: 2, value: 2 },
  { id: "fruit-grape", word: "GRAPE", vietnamese: "Quả nho", category: "fruit", emoji: "🍇", price: 1, value: 1 },
  { id: "fruit-watermelon", word: "WATERMELON", vietnamese: "Quả dưa hấu", category: "fruit", emoji: "🍉", price: 3, value: 3 },
  { id: "fruit-strawberry", word: "STRAWBERRY", vietnamese: "Quả dâu tây", category: "fruit", emoji: "🍓", price: 2, value: 2 },
  { id: "fruit-mango", word: "MANGO", vietnamese: "Quả xoài", category: "fruit", emoji: "🥭", price: 2, value: 2 },
  { id: "fruit-pineapple", word: "PINEAPPLE", vietnamese: "Quả dứa", category: "fruit", emoji: "🍍", price: 3, value: 3 },
  { id: "fruit-lemon", word: "LEMON", vietnamese: "Quả chanh vàng", category: "fruit", emoji: "🍋", price: 1, value: 1 },
  { id: "fruit-peach", word: "PEACH", vietnamese: "Quả đào", category: "fruit", emoji: "🍑", price: 2, value: 2 },
  { id: "fruit-cherry", word: "CHERRY", vietnamese: "Quả anh đào", category: "fruit", emoji: "🍒", price: 1, value: 1 },
  { id: "fruit-coconut", word: "COCONUT", vietnamese: "Quả dừa", category: "fruit", emoji: "🥥", price: 3, value: 3 },

  // ANIMAL MARKET (12)
  { id: "animal-cat", word: "CAT", vietnamese: "Con mèo", category: "animal", emoji: "🐱", price: 1, value: 1 },
  { id: "animal-dog", word: "DOG", vietnamese: "Con chó", category: "animal", emoji: "🐶", price: 1, value: 1 },
  { id: "animal-rabbit", word: "RABBIT", vietnamese: "Con thỏ", category: "animal", emoji: "🐰", price: 2, value: 2 },
  { id: "animal-lion", word: "LION", vietnamese: "Con sư tử", category: "animal", emoji: "🦁", price: 2, value: 2 },
  { id: "animal-elephant", word: "ELEPHANT", vietnamese: "Con voi", category: "animal", emoji: "🐘", price: 3, value: 3 },
  { id: "animal-monkey", word: "MONKEY", vietnamese: "Con khỉ", category: "animal", emoji: "🐵", price: 2, value: 2 },
  { id: "animal-giraffe", word: "GIRAFFE", vietnamese: "Hươu cao cổ", category: "animal", emoji: "🦒", price: 3, value: 3 },
  { id: "animal-tiger", word: "TIGER", vietnamese: "Con hổ", category: "animal", emoji: "🐯", price: 2, value: 2 },
  { id: "animal-panda", word: "PANDA", vietnamese: "Gấu trúc", category: "animal", emoji: "🐼", price: 3, value: 3 },
  { id: "animal-zebra", word: "ZEBRA", vietnamese: "Ngựa vằn", category: "animal", emoji: "🦓", price: 2, value: 2 },
  { id: "animal-turtle", word: "TURTLE", vietnamese: "Con rùa", category: "animal", emoji: "🐢", price: 1, value: 1 },
  { id: "animal-dolphin", word: "DOLPHIN", vietnamese: "Cá heo", category: "animal", emoji: "🐬", price: 1, value: 1 },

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
  fruit: WORD_CARDS.filter((c) => c.category === "fruit").map((c) => c.id),
  animal: WORD_CARDS.filter((c) => c.category === "animal").map((c) => c.id),
  toy: WORD_CARDS.filter((c) => c.category === "toy").map((c) => c.id),
  school: WORD_CARDS.filter((c) => c.category === "school").map((c) => c.id),
};
