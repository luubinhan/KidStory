import { useEffect, useMemo, useState } from "react";
import { RotateCcw, Volume2 } from "lucide-react";
import coinImg from "@/src/assets/coin.webp";
import correctSoundUrl from "@/src/assets/sound/correct.mp3";
import goldSoundUrl from "@/src/assets/sound/gold.mp3";
import wowSoundUrl from "@/src/assets/sound/wow.mp3";
import { prefetchAudioUrls, resolveAudioSrc } from "@/src/lib/audioUrlCache";
import { cn } from "@/src/lib/utils";
import { CHALLENGE_CARD_MAP } from "../data/challengeCards";
import { EVENT_CARD_MAP } from "../data/eventCards";
import { LUCKY_BOX_CARD_MAP } from "../data/luckyBoxCards";
import { WORD_CARD_MAP } from "../data/wordCards";
import type { PlayerView } from "../types";
import { WordCardVisual } from "./WordCardVisual";

type WordMarketChallengeModalProps = {
  view: PlayerView;
  onSubmitAnswer: (answer: string) => void;
  onContinue: () => void;
  onSpeakWord: (word: string) => void;
};

function extractSpellLetters(word: string): string {
  return word.replace(/[^A-Za-z0-9]/g, "").toUpperCase();
}

function deterministicScrambleList<T>(items: readonly T[], seed: string): T[] {
  const arr = [...items];
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) % 100000;
  }
  for (let i = arr.length - 1; i > 0; i--) {
    hash = (hash * 17 + 13) % 100000;
    const j = hash % (i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  if (arr.length > 1 && arr.every((item, idx) => item === items[idx])) {
    [arr[0], arr[1]] = [arr[1], arr[0]];
  }
  return arr;
}

function deterministicScramble(word: string, seed: string): string[] {
  return deterministicScrambleList(extractSpellLetters(word).split(""), seed);
}

export function WordMarketChallengeModal({
  view,
  onSubmitAnswer,
  onContinue,
  onSpeakWord,
}: WordMarketChallengeModalProps) {
  const challengeState = view.activeChallenge;
  const card = challengeState ? CHALLENGE_CARD_MAP[challengeState.cardId] : null;
  const luckyCard = challengeState
    ? LUCKY_BOX_CARD_MAP[challengeState.cardId]
    : null;
  const eventCard = challengeState
    ? EVENT_CARD_MAP[challengeState.cardId]
    : null;
  const rewardWordCard = challengeState?.rewardWordCardId
    ? WORD_CARD_MAP[challengeState.rewardWordCardId]
    : null;

  const isLuckyBoxSpell = Boolean(luckyCard);
  const isEventBuildSentence = Boolean(eventCard);
  const isBuildSentence =
    card?.type === "build_sentence" || isEventBuildSentence;
  const sentencePrompt = isEventBuildSentence
    ? challengeState?.sentencePrompt ?? null
    : card?.type === "build_sentence"
      ? { vietnamese: card.vietnamese, words: card.words }
      : null;
  const sentenceRewardCard = isEventBuildSentence
    ? rewardWordCard
    : card?.type === "build_sentence"
      ? WORD_CARD_MAP[card.rewardWordCardId] ?? null
      : null;
  const spellWord = isLuckyBoxSpell
    ? rewardWordCard?.word ?? null
    : card?.type === "spell_it"
      ? card.word
      : null;
  const spellLetters = spellWord ? extractSpellLetters(spellWord) : "";

  const [pickedIndices, setPickedIndices] = useState<number[]>([]);

  useEffect(() => {
    prefetchAudioUrls([goldSoundUrl, correctSoundUrl, wowSoundUrl]);
  }, []);

  useEffect(() => {
    setPickedIndices([]);
  }, [challengeState?.cardId, challengeState?.rewardWordCardId]);

  useEffect(() => {
    if (
      (!isLuckyBoxSpell && !isEventBuildSentence) ||
      !challengeState ||
      challengeState.answered
    ) {
      return;
    }
    if (typeof window === "undefined") return;

    const soundUrl = isEventBuildSentence ? wowSoundUrl : goldSoundUrl;
    let cancelled = false;
    void (async () => {
      try {
        const src = await resolveAudioSrc(soundUrl);
        if (cancelled) return;
        const audio = new Audio(src);
        await audio.play();
      } catch {
        // ignore blocked or failed audio playback
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [
    isLuckyBoxSpell,
    isEventBuildSentence,
    challengeState?.cardId,
    challengeState?.rewardWordCardId,
    view.turnNumber,
  ]);

  useEffect(() => {
    if (!challengeState?.answered || !challengeState.isCorrect) return;
    if (typeof window === "undefined") return;

    const soundUrl = isBuildSentence ? correctSoundUrl : goldSoundUrl;
    let cancelled = false;
    void (async () => {
      try {
        const src = await resolveAudioSrc(soundUrl);
        if (cancelled) return;
        const audio = new Audio(src);
        await audio.play();
      } catch {
        // ignore blocked or failed audio playback
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [
    isBuildSentence,
    challengeState?.cardId,
    challengeState?.answered,
    challengeState?.isCorrect,
  ]);

  const scrambled = useMemo(() => {
    if (!spellWord || !challengeState) return [];
    return deterministicScramble(
      spellWord,
      `${challengeState.cardId}-${challengeState.rewardWordCardId ?? ""}-${view.turnNumber}`,
    );
  }, [spellWord, challengeState?.cardId, challengeState?.rewardWordCardId, view.turnNumber]);

  const scrambledWords = useMemo(() => {
    if (!sentencePrompt || !challengeState) return [];
    return deterministicScrambleList(
      sentencePrompt.words,
      `${challengeState.cardId}-${challengeState.rewardWordCardId ?? ""}-${view.turnNumber}`,
    );
  }, [
    sentencePrompt,
    challengeState?.cardId,
    challengeState?.rewardWordCardId,
    view.turnNumber,
  ]);

  if (!challengeState || (!card && !luckyCard && !eventCard)) return null;

  const isMyTurn = view.currentTurn === view.viewerId;
  const spelledWord = pickedIndices.map((idx) => scrambled[idx]).join("");
  const builtSentence = pickedIndices.map((idx) => scrambledWords[idx]).join(" ");

  const typeLabel = isLuckyBoxSpell
    ? luckyCard!.title
    : isEventBuildSentence
      ? eventCard!.title
      : card!.type === "build_sentence"
        ? "Build the Sentence"
        : card!.type === "find_meaning"
          ? "Find the Meaning"
          : "Spell It!";

  const renderLetterSlots = (word: string) => {
    let letterIdx = 0;
    return (
      <div className="mt-4 flex flex-wrap justify-center gap-1.5">
        {word.split("").map((char, idx) => {
          if (char === " ") {
            return <div key={idx} className="w-3" />;
          }
          if (!/[A-Za-z0-9]/.test(char)) {
            return (
              <div
                key={idx}
                className="flex h-10 items-center justify-center px-0.5 text-lg font-black text-slate-500"
              >
                {char}
              </div>
            );
          }
          const value = spelledWord[letterIdx] ?? "";
          letterIdx++;
          return (
            <div
              key={idx}
              className={cn(
                "flex h-10 w-9 items-center justify-center rounded-xl border-2 bg-white text-lg font-black text-slate-900",
                isLuckyBoxSpell ? "border-teal-300" : "border-orange-300",
              )}
            >
              {value}
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div
        className={cn(
          "w-full max-w-lg overflow-y-auto rounded-3xl border-2 bg-white p-6 shadow-2xl",
          isLuckyBoxSpell
            ? "border-teal-300"
            : isEventBuildSentence
              ? "border-purple-300"
              : "border-orange-300",
        )}
      >
        <div className="mb-4 flex items-center justify-between">
          <div>
            <span
              className={cn(
                "inline-block rounded-full px-2.5 py-0.5 text-[11px] font-extrabold uppercase",
                isLuckyBoxSpell
                  ? "bg-teal-100 text-teal-800"
                  : isEventBuildSentence
                    ? "bg-purple-100 text-purple-800"
                    : "bg-orange-100 text-orange-700",
              )}
            >
              {isLuckyBoxSpell
                ? `${luckyCard!.emoji} Lucky Box • ${typeLabel}`
                : isEventBuildSentence
                  ? `${eventCard!.emoji} Event • ${typeLabel}`
                  : `❓ Challenge • ${typeLabel}`}
            </span>
            <p className="mt-1 text-xs font-semibold text-slate-500">
              {isMyTurn
                ? isLuckyBoxSpell
                  ? luckyCard!.description
                  : isEventBuildSentence
                    ? eventCard!.description
                    : ""
                : isLuckyBoxSpell
                  ? `${view.opponent.name} is spelling a Lucky Box mission word...`
                  : isEventBuildSentence
                    ? `${view.opponent.name} is building a mission sentence...`
                    : `${view.opponent.name} is solving a Challenge...`}
            </p>
          </div>
          {isLuckyBoxSpell ? (
            <span className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-teal-100 px-3 py-1 text-xs font-black text-teal-800">
              🎁 Free Card
            </span>
          ) : isEventBuildSentence ? (
            <span className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-purple-100 px-3 py-1 text-xs font-black text-purple-800">
              🎁 {sentenceRewardCard ? `${sentenceRewardCard.emoji} ${sentenceRewardCard.word}` : "Free Card"}
            </span>
          ) : card!.type === "build_sentence" ? (
            <span className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-orange-100 px-3 py-1 text-xs font-black text-orange-800">
              🎁 {sentenceRewardCard ? `${sentenceRewardCard.emoji} ${sentenceRewardCard.word}` : "Free Card"}
            </span>
          ) : (
            <span className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-amber-100 px-3 py-1 text-sm font-black text-amber-800">
              +{card!.coinReward}
              <img src={coinImg} alt="coin" className="h-4 w-4 object-contain" />
            </span>
          )}
        </div>

        {/* Prompt */}
        {isLuckyBoxSpell && rewardWordCard && (
          <div className="mb-5 rounded-2xl bg-teal-50 p-4 text-center">
            <div className="flex justify-center">
              <WordCardVisual
                card={rewardWordCard}
                imgClassName="h-28 w-28 rounded-2xl object-cover shadow-xs"
                emojiClassName="text-8xl leading-none"
              />
            </div>
            <p className="mt-2 text-sm font-bold text-slate-700">
              {rewardWordCard.vietnamese}
            </p>
            <button
              type="button"
              onClick={() => onSpeakWord(rewardWordCard.word)}
              className="cursor-pointer mt-2 inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 text-xs font-bold text-teal-700 shadow-xs hover:bg-teal-100"
            >
              <Volume2 className="h-3.5 w-3.5" />
              Listen
            </button>
            {renderLetterSlots(rewardWordCard.word)}
          </div>
        )}

        {isLuckyBoxSpell && !rewardWordCard && !challengeState.answered && (
          <div className="mb-5 rounded-2xl bg-teal-50 p-6 text-center">
            <div className="text-6xl">{luckyCard!.emoji}</div>
            <p className="mt-3 text-sm font-bold text-slate-600">
              Waiting for {view.opponent.name} to spell their mission word...
            </p>
          </div>
        )}

        {isEventBuildSentence && !sentencePrompt && !challengeState.answered && (
          <div className="mb-5 rounded-2xl bg-purple-50 p-6 text-center">
            <div className="text-6xl">{eventCard!.emoji}</div>
            <p className="mt-3 text-sm font-bold text-slate-600">
              Waiting for {view.opponent.name} to build their mission sentence...
            </p>
          </div>
        )}

        {isBuildSentence && sentencePrompt && (
          <div
            className={cn(
              "mb-5 rounded-2xl p-4 text-center",
              isEventBuildSentence ? "bg-purple-50" : "bg-orange-50",
            )}
          >
            <p className="text-base font-extrabold text-slate-800">
              “{sentencePrompt.vietnamese}”
            </p>
            <p className="mt-1 text-xs font-semibold text-slate-500">
              Arrange the words to make an English sentence
            </p>
            <div
              className={cn(
                "mt-4 flex min-h-12 flex-wrap items-center justify-center gap-2 rounded-2xl border-2 border-dashed bg-white/80 p-2.5",
                isEventBuildSentence ? "border-purple-200" : "border-orange-200",
              )}
            >
              {pickedIndices.length === 0 ? (
                <span className="text-xs font-semibold text-slate-400">
                  Tap words below in order...
                </span>
              ) : (
                pickedIndices.map((wordIdx, slotIdx) => (
                  <button
                    key={`${wordIdx}-${slotIdx}`}
                    type="button"
                    disabled={challengeState.answered || !isMyTurn}
                    onClick={() =>
                      setPickedIndices((prev) =>
                        prev.filter((_, i) => i !== slotIdx),
                      )
                    }
                    className={cn(
                      "cursor-pointer rounded-xl border-2 px-3 py-1.5 text-sm font-black text-slate-900 transition disabled:cursor-default",
                      isEventBuildSentence
                        ? "border-purple-300 bg-purple-100 hover:bg-purple-200"
                        : "border-orange-300 bg-orange-100 hover:bg-orange-200",
                    )}
                  >
                    {scrambledWords[wordIdx]}
                  </button>
                ))
              )}
            </div>
          </div>
        )}

        {card?.type === "find_meaning" && (
          <div className="mb-5 rounded-2xl bg-orange-50 p-4 text-center">
            <div className="text-8xl">{card.emoji}</div>
            <div className="mt-2 flex items-center justify-center gap-2">
              <span className="text-2xl font-black text-slate-900">
                {card.word}
              </span>
              <button
                type="button"
                onClick={() => onSpeakWord(card.word)}
                className="cursor-pointer rounded-full bg-white p-1.5 text-orange-600 shadow-xs hover:bg-orange-100"
              >
                <Volume2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {card?.type === "spell_it" && (
          <div className="mb-5 rounded-2xl bg-orange-50 p-4 text-center">
            <div className="text-8xl">{card.emoji}</div>
            <p className="mt-1 text-sm font-bold text-slate-700">
              {card.vietnamese}
            </p>
            <button
              type="button"
              onClick={() => onSpeakWord(card.word)}
              className="cursor-pointer mt-2 inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 text-xs font-bold text-orange-700 shadow-xs hover:bg-orange-100"
            >
              <Volume2 className="h-3.5 w-3.5" />
              Listen
            </button>

            {renderLetterSlots(card.word)}
          </div>
        )}

        {/* Answer Controls */}
        {!challengeState.answered && isMyTurn && (
          <>
            {card && card.type === "find_meaning" && (
              <div className="grid grid-cols-2 gap-2.5">
                {card.options.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => onSubmitAnswer(opt)}
                    className="cursor-pointer rounded-2xl border-2 border-slate-200 bg-white px-3 py-3 text-sm font-extrabold text-slate-800 transition hover:border-orange-400 hover:bg-orange-50"
                  >
                    {opt}
                  </button>
                ))}
              </div>
            )}

            {isBuildSentence && sentencePrompt && (
              <div className="space-y-3">
                <div className="flex flex-wrap justify-center gap-2">
                  {scrambledWords.map((word, idx) => {
                    const used = pickedIndices.includes(idx);
                    return (
                      <button
                        key={`${word}-${idx}`}
                        type="button"
                        disabled={used}
                        onClick={() => setPickedIndices((prev) => [...prev, idx])}
                        className={cn(
                          "cursor-pointer rounded-xl border-2 px-3.5 py-2 text-sm font-black transition",
                          used
                            ? "border-slate-200 bg-slate-100 text-slate-300"
                            : isEventBuildSentence
                              ? "border-purple-300 bg-white text-slate-800 shadow-xs hover:bg-purple-100"
                              : "border-orange-300 bg-white text-slate-800 shadow-xs hover:bg-orange-100",
                        )}
                      >
                        {word}
                      </button>
                    );
                  })}
                </div>
                <div className="flex justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => setPickedIndices([])}
                    className="cursor-pointer inline-flex items-center gap-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Clear
                  </button>
                  <button
                    type="button"
                    disabled={pickedIndices.length < sentencePrompt.words.length}
                    onClick={() => onSubmitAnswer(builtSentence)}
                    className={cn(
                      "cursor-pointer rounded-xl px-5 py-2 text-xs font-extrabold text-white shadow-sm",
                      pickedIndices.length === sentencePrompt.words.length
                        ? "bg-emerald-500 hover:bg-emerald-600"
                        : "cursor-not-allowed bg-slate-300",
                    )}
                  >
                    Check Sentence
                  </button>
                </div>
              </div>
            )}

            {spellWord && (
              <div className="space-y-3">
                <div className="flex flex-wrap justify-center gap-2">
                  {scrambled.map((letter, idx) => {
                    const used = pickedIndices.includes(idx);
                    return (
                      <button
                        key={`${letter}-${idx}`}
                        type="button"
                        disabled={used}
                        onClick={() => setPickedIndices((prev) => [...prev, idx])}
                        className={cn(
                          "cursor-pointer flex h-11 w-11 items-center justify-center rounded-xl border-2 text-lg font-black transition",
                          used
                            ? "border-slate-200 bg-slate-100 text-slate-300"
                            : isLuckyBoxSpell
                              ? "border-teal-300 bg-white text-slate-800 shadow-xs hover:bg-teal-100"
                              : "border-orange-300 bg-white text-slate-800 shadow-xs hover:bg-orange-100",
                        )}
                      >
                        {letter}
                      </button>
                    );
                  })}
                </div>
                <div className="flex justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => setPickedIndices([])}
                    className="cursor-pointer inline-flex items-center gap-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Clear
                  </button>
                  <button
                    type="button"
                    disabled={spelledWord.length < spellLetters.length}
                    onClick={() => onSubmitAnswer(spelledWord)}
                    className={cn(
                      "cursor-pointer rounded-xl px-5 py-2 text-xs font-extrabold text-white shadow-sm",
                      spelledWord.length === spellLetters.length
                        ? "bg-emerald-500 hover:bg-emerald-600"
                        : "cursor-not-allowed bg-slate-300",
                    )}
                  >
                    Check Spelling
                  </button>
                </div>
              </div>
            )}
          </>
        )}

        {/* Result Banner */}
        {challengeState.answered && (
          <div
            className={cn(
              "rounded-2xl border-2 p-4 text-center",
              challengeState.isCorrect
                ? "border-emerald-300 bg-emerald-50"
                : "border-rose-300 bg-rose-50",
            )}
          >
            <p
              className={cn(
                "text-lg font-black",
                challengeState.isCorrect ? "text-emerald-700" : "text-rose-700",
              )}
            >
              {isLuckyBoxSpell
                ? challengeState.isCorrect && rewardWordCard
                  ? `🎉 Correct! ${isMyTurn ? "You" : view.opponent.name} received ${rewardWordCard.emoji} ${rewardWordCard.word} for free!`
                  : rewardWordCard
                    ? `😅 Not quite! Correct answer: ${rewardWordCard.word}`
                    : `😅 ${view.opponent.name} missed the Lucky Box spelling challenge.`
                : isEventBuildSentence
                  ? challengeState.isCorrect && sentenceRewardCard
                    ? `🎉 Correct! ${isMyTurn ? "You" : view.opponent.name} received ${sentenceRewardCard.emoji} ${sentenceRewardCard.word}!`
                    : sentencePrompt
                      ? `😅 Not quite! Correct answer: ${sentencePrompt.words.join(" ")}`
                      : `😅 ${view.opponent.name} missed the Event sentence challenge.`
                  : card!.type === "build_sentence"
                    ? challengeState.isCorrect && sentenceRewardCard
                      ? `🎉 Correct! ${isMyTurn ? "You" : view.opponent.name} received ${sentenceRewardCard.emoji} ${sentenceRewardCard.word}!`
                      : `😅 Not quite! Correct answer: ${card!.words.join(" ")}`
                    : challengeState.isCorrect
                      ? `🎉 Correct! +${challengeState.coinsAwarded} coin${challengeState.coinsAwarded === 1 ? "" : "s"}`
                      : `😅 Not quite! Correct answer: ${card!.type === "spell_it" ? card!.word : card!.correctAnswer}`}
            </p>
            {isMyTurn && (
              <button
                type="button"
                onClick={onContinue}
                className="cursor-pointer mt-3 rounded-xl bg-slate-900 px-5 py-2.5 text-xs font-extrabold text-white hover:bg-slate-800"
              >
                Continue
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
