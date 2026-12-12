import { Link } from "react-router-dom";
import { CourseBottomNav } from "../../components/course";
import { TeamTilesBoard } from "./components/TeamTilesBoard";
import { TeamTilesEndScreen } from "./components/TeamTilesEndScreen";
import { TeamTilesQuestionOverlay } from "./components/TeamTilesQuestionOverlay";
import { TeamTilesScorebar } from "./components/TeamTilesScorebar";
import { TeamTilesSetup } from "./components/TeamTilesSetup";
import { TeamTilesSpecialOverlay } from "./components/TeamTilesSpecialOverlay";
import { useTeamTilesSession } from "./useTeamTilesSession";

export default function TeamTilesGamePage() {
  const session = useTeamTilesSession();
  const activeTile =
    session.activeTileIndex !== null
      ? session.tiles[session.activeTileIndex]
      : null;

  return (
    <div
      className={`relative flex min-h-screen flex-col bg-gradient-to-b from-amber-50 via-orange-50 to-rose-50`}
    >
      {session.phase === "setup" ? (
        <TeamTilesSetup
          prefs={session.prefs}
          setPrefs={session.setPrefs}
          hasResumableGame={session.hasResumableGame}
          onStart={session.startNewGame}
          onContinue={session.continueGame}
          onNewGame={session.clearActiveAndStayOnSetup}
        />
      ) : null}

      {session.phase === "board" ||
      session.phase === "question" ||
      session.phase === "special" ? (
        <>
          <TeamTilesScorebar
            scores={session.scores}
            currentTeamIndex={session.currentTeamIndex}
            onAdjust={session.adjustScore}
            disabled={session.phase !== "board"}
          />
          <TeamTilesBoard
            tiles={session.tiles}
            onPick={session.pickTile}
            disabled={session.phase !== "board"}
          />
        </>
      ) : null}

      {session.phase === "question" && activeTile?.kind === "question" ? (
        <TeamTilesQuestionOverlay
          question={activeTile.question}
          timerRemaining={session.timerRemaining}
          onAnswer={session.answerQuestion}
        />
      ) : null}

      {session.phase === "special" && activeTile?.kind === "special" ? (
        <TeamTilesSpecialOverlay
          special={activeTile.special}
          currentTeamIndex={session.currentTeamIndex}
          scores={session.scores}
          soundOn={session.prefs.soundOn}
          onDismiss={session.dismissSpecial}
        />
      ) : null}

      {session.phase === "end" ? (
        <TeamTilesEndScreen
          ranking={session.ranking}
          tied={session.tied}
          onPlayAgain={session.goToSetupFromEnd}
        />
      ) : null}

      <CourseBottomNav />
    </div>
  );
}
