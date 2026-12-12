import { Link } from "react-router-dom";
import { CourseBottomNav } from "../components/course";
import { TeamTilesBoard } from "../components/games-v2/team-tiles/TeamTilesBoard";
import { TeamTilesEndScreen } from "../components/games-v2/team-tiles/TeamTilesEndScreen";
import { TeamTilesQuestionOverlay } from "../components/games-v2/team-tiles/TeamTilesQuestionOverlay";
import { TeamTilesScorebar } from "../components/games-v2/team-tiles/TeamTilesScorebar";
import { TeamTilesSetup } from "../components/games-v2/team-tiles/TeamTilesSetup";
import { TeamTilesSpecialOverlay } from "../components/games-v2/team-tiles/TeamTilesSpecialOverlay";
import { useTeamTilesSession } from "../hooks/useTeamTilesSession";

export default function TeamTilesGamePage() {
  const session = useTeamTilesSession();
  const activeTile =
    session.activeTileIndex !== null
      ? session.tiles[session.activeTileIndex]
      : null;

  return (
    <div
      className={`relative flex min-h-screen flex-col bg-gradient-to-b from-amber-50 via-orange-50 to-rose-50 ${
        session.phase === "setup" ? "pb-20" : "pb-40"
      }`}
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
          <TeamTilesBoard
            tiles={session.tiles}
            onPick={session.pickTile}
            disabled={session.phase !== "board"}
          />
          <TeamTilesScorebar
            scores={session.scores}
            currentTeamIndex={session.currentTeamIndex}
            onAdjust={session.adjustScore}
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
