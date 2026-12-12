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
    <div className="relative min-h-screen bg-gradient-to-b from-amber-50 via-orange-50 to-rose-50 pb-40">
      <header className="mx-auto max-w-3xl px-4 py-4">
        <Link
          to="/games-v2"
          className="text-sm font-semibold text-slate-600 hover:text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-500"
        >
          ← Games
        </Link>
        <h1 className="mt-2 text-2xl font-bold text-slate-900">baamboozle</h1>
      </header>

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
