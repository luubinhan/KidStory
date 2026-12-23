import type { BoardSpace, MarketCategory } from "../types";
import storeImage from "@/src/assets/games/wonder-word/store.jpg";
import restaurantImage from "@/src/assets/games/wonder-word/restaurant.jpg";
import homeImage from "@/src/assets/games/wonder-word/home.jpg";
import locationImage from "@/src/assets/games/wonder-word/location.jpg";
import schoolImage from "@/src/assets/games/wonder-word/school.jpg";

export const CATEGORY_META: Record<
  MarketCategory,
  {
    name: string;
    shortName: string;
    emoji: string;
    bgClass: string;
    borderClass: string;
    textClass: string;
    badgeClass: string;
  }
> = {
  restaurant: {
    name: "Restaurant",
    shortName: "Restaurant",
    emoji: "🍽️",
    bgClass: "bg-rose-100",
    borderClass: "border-rose-400",
    textClass: "text-rose-800",
    badgeClass: "bg-rose-500 text-white",
  },
  store: {
    name: "Store",
    shortName: "Store",
    emoji: "🛍️",
    bgClass: "bg-emerald-100",
    borderClass: "border-emerald-400",
    textClass: "text-emerald-800",
    badgeClass: "bg-emerald-500 text-white",
  },
  people: {
    name: "People",
    shortName: "People",
    emoji: "👨‍👩‍👧‍👦",
    bgClass: "bg-sky-100",
    borderClass: "border-sky-400",
    textClass: "text-sky-800",
    badgeClass: "bg-sky-500 text-white",
  },
  school: {
    name: "School Market",
    shortName: "School",
    emoji: "📚",
    bgClass: "bg-amber-100",
    borderClass: "border-amber-400",
    textClass: "text-amber-900",
    badgeClass: "bg-amber-500 text-white",
  },
  place: {
    name: "Place",
    shortName: "Place",
    emoji: "🗺️",
    bgClass: "bg-indigo-100",
    borderClass: "border-indigo-400",
    textClass: "text-indigo-900",
    badgeClass: "bg-indigo-500 text-white",
  },
};

export const BOARD_SPACES = [
  // Top edge: (0,0) -> (0,7)
  { index: 0, type: "start", label: "START", emoji: "🏁", row: 0, col: 0 },
  { index: 1, type: "market", category: "restaurant", label: "Restaurant", emoji: "🍽️", image: restaurantImage, row: 0, col: 1 },
  { index: 2, type: "market", category: "store", label: "Store", emoji: "🛍️", image: storeImage, row: 0, col: 2 },
  { index: 3, type: "challenge", label: "Challenge", emoji: "❓", row: 0, col: 3 },
  { index: 4, type: "market", category: "people", label: "People", emoji: "👨‍👩‍👧‍👦", image: homeImage, row: 0, col: 4 },
  { index: 5, type: "market", category: "school", label: "School", emoji: "📚", image: schoolImage, row: 0, col: 5 },
  { index: 6, type: "event", label: "Event", emoji: "⚡", row: 0, col: 6 },
  { index: 7, type: "lucky_box", label: "Lucky Box", emoji: "🎁", row: 0, col: 7 },

  // Right edge: (1,7) -> (6,7)
  { index: 8, type: "market", category: "restaurant", label: "Restaurant", emoji: "🍽️", image: restaurantImage, row: 1, col: 7 },
  { index: 9, type: "market", category: "people", label: "People", emoji: "👨‍👩‍👧‍👦", image: homeImage, row: 2, col: 7 },
  { index: 10, type: "market", category: "place", label: "Place", emoji: "🗺️", image: locationImage, row: 3, col: 7 },
  { index: 11, type: "market", category: "store", label: "Store", emoji: "🛍️", image: storeImage, row: 4, col: 7 },
  { index: 12, type: "challenge", label: "Challenge", emoji: "❓", row: 5, col: 7 },
  { index: 13, type: "market", category: "school", label: "School", emoji: "📚", image: schoolImage, row: 6, col: 7 },

  // Bottom edge: (7,7) -> (7,0)
  { index: 14, type: "bonus", label: "Bonus", emoji: "⭐", row: 7, col: 7 },
  { index: 15, type: "market", category: "restaurant", label: "Restaurant", emoji: "🍽️", image: restaurantImage, row: 7, col: 6 },
  { index: 16, type: "event", label: "Event", emoji: "⚡", row: 7, col: 5 },
  { index: 17, type: "market", category: "store", label: "Store", emoji: "🛍️", image: storeImage, row: 7, col: 4 },
  { index: 18, type: "market", category: "people", label: "People", emoji: "👨‍👩‍👧‍👦", image: homeImage, row: 7, col: 3 },
  { index: 19, type: "market", category: "school", label: "School", emoji: "📚", image: schoolImage, row: 7, col: 2 },
  { index: 20, type: "challenge", label: "Challenge", emoji: "❓", row: 7, col: 1 },
  { index: 21, type: "lucky_box", label: "Lucky Box", emoji: "🎁", row: 7, col: 0 },

  // Left edge: (6,0) -> (1,0)
  { index: 22, type: "market", category: "restaurant", label: "Restaurant", emoji: "🍽️", image: restaurantImage, row: 6, col: 0 },
  { index: 23, type: "market", category: "store", label: "Store", emoji: "🛍️", image: storeImage, row: 5, col: 0 },
  { index: 24, type: "market", category: "place", label: "Place", emoji: "🗺️", image: locationImage, row: 4, col: 0 },
  { index: 25, type: "market", category: "people", label: "People", emoji: "👨‍👩‍👧‍👦", image: homeImage, row: 3, col: 0 },
  { index: 26, type: "event", label: "Event", emoji: "⚡", row: 2, col: 0 },
  { index: 27, type: "market", category: "school", label: "School", emoji: "📚", image: schoolImage, row: 1, col: 0 },
] as const satisfies readonly BoardSpace[];

export const BOARD_SIZE = BOARD_SPACES.length;
