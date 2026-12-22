import { useState } from "react";
import { cn } from "@/src/lib/utils";
import type { WordCard } from "../types";

type WordCardVisualProps = {
  card: Pick<WordCard, "word" | "emoji" | "img">;
  className?: string;
  imgClassName?: string;
  emojiClassName?: string;
};

export function WordCardVisual({
  card,
  className,
  imgClassName,
  emojiClassName,
}: WordCardVisualProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const showImg = Boolean(card.img) && failedSrc !== card.img;

  if (showImg) {
    return (
      <img
        src={card.img}
        alt={card.word}
        onError={() => setFailedSrc(card.img ?? null)}
        className={cn("shrink-0 object-contain", className, imgClassName)}
      />
    );
  }

  return (
    <span className={cn(className, emojiClassName)}>{card.emoji}</span>
  );
}
