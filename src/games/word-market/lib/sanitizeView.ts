import type { AuthoritativeGameState, PlayerId, PlayerView } from "../types";

export function sanitizeView(
  state: AuthoritativeGameState,
  viewerId: PlayerId,
): PlayerView {
  const opponentId: PlayerId = viewerId === "host" ? "guest" : "host";
  const me = state.players[viewerId];
  const opp = state.players[opponentId];

  const uncompletedMissionCount = opp.missionIds.filter(
    (id) => !opp.completedMissionIds.includes(id),
  ).length;

  return {
    viewerId,
    settings: state.settings,
    phase: state.phase,
    currentTurn: state.currentTurn,
    turnNumber: state.turnNumber,
    lastDiceRoll: state.lastDiceRoll,
    openingRolls: state.openingRolls,
    me: {
      ...me,
      wordCardIds: [...me.wordCardIds],
      missionIds: [...me.missionIds],
      completedMissionIds: [...me.completedMissionIds],
      buffs: { ...me.buffs },
    },
    opponent: {
      id: opp.id,
      name: opp.name,
      avatar: opp.avatar,
      position: opp.position,
      coins: opp.coins,
      wordCardIds: [...opp.wordCardIds],
      completedMissionIds: [...opp.completedMissionIds],
      uncompletedMissionCount,
      buffs: { ...opp.buffs },
    },
    activeMarket: state.activeMarket
      ? { ...state.activeMarket, drawnCardIds: [...state.activeMarket.drawnCardIds] }
      : null,
    activeChallenge: state.activeChallenge
      ? (() => {
          const hideRewardWord =
            Boolean(state.activeChallenge.rewardWordCardId) &&
            viewerId !== state.currentTurn &&
            !(state.activeChallenge.answered && state.activeChallenge.isCorrect);
          if (hideRewardWord) {
            const {
              rewardWordCardId: _hiddenWord,
              sentencePrompt: _hiddenSentence,
              ...rest
            } = state.activeChallenge;
            return rest;
          }
          return {
            ...state.activeChallenge,
            ...(state.activeChallenge.sentencePrompt
              ? {
                  sentencePrompt: {
                    vietnamese: state.activeChallenge.sentencePrompt.vietnamese,
                    words: [...state.activeChallenge.sentencePrompt.words],
                  },
                }
              : {}),
          };
        })()
      : null,
    activeCardReveal: state.activeCardReveal ? { ...state.activeCardReveal } : null,
    pendingTrade: state.pendingTrade
      ? {
          ...state.pendingTrade,
          offeredCardIds: [...state.pendingTrade.offeredCardIds],
          requestedCardIds: [...state.pendingTrade.requestedCardIds],
        }
      : null,
    remainingSeconds: state.remainingSeconds,
    log: [...state.log],
    result: state.result,
  };
}
