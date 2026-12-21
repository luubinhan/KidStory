import { useState } from "react";
import toast from "react-hot-toast";
import { Copy, Globe, Link2, Play, Smartphone, Users, Wifi } from "lucide-react";
import { cn } from "@/src/lib/utils";
import type { GameSettings, PlayerId } from "../types";
import { buildInviteUrl, normalizeRoomCode } from "../lib/roomCode";
import {
  AVATAR_CHOICES,
  type ConnectionStatus,
  type MerchantProfile,
} from "../useWordMarketSession";

type WordMarketLobbyProps = {
  role: PlayerId | null;
  status: ConnectionStatus;
  errorMessage: string | null;
  roomCode: string;
  myProfile: MerchantProfile;
  opponentProfile: MerchantProfile | null;
  settings: GameSettings;
  onUpdateProfile: (profile: MerchantProfile) => void;
  onUpdateSettings: (settings: GameSettings) => void;
  onCreateRoom: (profile: MerchantProfile, settings: GameSettings) => void;
  onJoinRoom: (roomCode: string, profile: MerchantProfile) => void;
  onStartLocalGame: (
    player1: MerchantProfile,
    player2: MerchantProfile,
    settings: GameSettings,
  ) => void;
  onStartGame: () => void;
  onLeaveRoom: () => void;
};

export function WordMarketLobby({
  role,
  status,
  errorMessage,
  roomCode,
  myProfile,
  opponentProfile,
  settings,
  onUpdateProfile,
  onUpdateSettings,
  onCreateRoom,
  onJoinRoom,
  onStartLocalGame,
  onStartGame,
  onLeaveRoom,
}: WordMarketLobbyProps) {
  const [lobbyTab, setLobbyTab] = useState<"same_device" | "online">(
    roomCode ? "online" : "same_device",
  );
  const [joinInput, setJoinInput] = useState(roomCode);
  const [player1, setPlayer1] = useState<MerchantProfile>({
    name: "Andy",
    avatar: "🦊",
  });
  const [player2, setPlayer2] = useState<MerchantProfile>({
    name: "Jumi",
    avatar: "🐰",
  });

  const inRoom = role !== null && status !== "idle" && status !== "error";

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(roomCode);
      toast.success("Copied room code!");
    } catch {
      toast.error("Could not copy code.");
    }
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(buildInviteUrl(roomCode));
      toast.success("Copied invite link!");
    } catch {
      toast.error("Could not copy link.");
    }
  };

  if (inRoom) {
    return (
      <div className="mx-auto max-w-xl rounded-3xl border-2 border-amber-200 bg-white/95 p-6 shadow-xl">
        <div className="mb-5 flex items-center justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-amber-600">
              Online Room
            </p>
            <h2 className="text-2xl font-extrabold text-slate-800">
              {role === "host" ? "Your Market Room" : "Joined Market Room"}
            </h2>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-700">
            <Wifi className="h-3.5 w-3.5" />
            {status === "connected" ? "2/2 Ready" : "Connecting..."}
          </span>
        </div>

        <div className="mb-6 rounded-2xl border-2 border-dashed border-amber-300 bg-amber-50/80 p-4 text-center">
          <p className="text-xs font-semibold uppercase tracking-wide text-amber-700">
            Room Code
          </p>
          <p className="mt-1 font-mono text-3xl font-black tracking-[0.25em] text-amber-900">
            {roomCode}
          </p>
          <div className="mt-3 flex flex-wrap justify-center gap-2">
            <button
              type="button"
              onClick={handleCopyCode}
              className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-white px-3.5 py-2 text-xs font-bold text-amber-800 shadow-sm hover:bg-amber-100"
            >
              <Copy className="h-3.5 w-3.5" />
              Copy Code
            </button>
            <button
              type="button"
              onClick={handleCopyLink}
              className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-3.5 py-2 text-xs font-bold text-white shadow-sm hover:bg-amber-600"
            >
              <Link2 className="h-3.5 w-3.5" />
              Copy Invite Link
            </button>
          </div>
        </div>

        <div className="mb-6 grid grid-cols-2 gap-3">
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3 text-center">
            <div className="text-3xl">{myProfile.avatar}</div>
            <p className="mt-1 font-bold text-slate-800">{myProfile.name}</p>
            <p className="text-xs font-semibold text-emerald-600">
              You ({role === "host" ? "Host" : "Guest"})
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3 text-center">
            {opponentProfile ? (
              <>
                <div className="text-3xl">{opponentProfile.avatar}</div>
                <p className="mt-1 font-bold text-slate-800">
                  {opponentProfile.name}
                </p>
                <p className="text-xs font-semibold text-sky-600">
                  Opponent ({role === "host" ? "Guest" : "Host"})
                </p>
              </>
            ) : (
              <div className="flex h-full flex-col items-center justify-center py-2 text-slate-400">
                <Users className="h-7 w-7 animate-pulse" />
                <p className="mt-1 text-xs font-semibold">
                  Waiting for Player 2...
                </p>
              </div>
            )}
          </div>
        </div>

        {role === "host" && (
          <WinModePicker settings={settings} onChange={onUpdateSettings} />
        )}

        {role === "guest" && (
          <div className="mb-6 rounded-2xl bg-sky-50 p-3 text-center text-sm font-semibold text-sky-800">
            Mode:{" "}
            {settings.winMode === "collection_race"
              ? "🏆 Collection Race (First to 3 Sets)"
              : `⏰ Timed Match (${settings.timeLimitMinutes} min)`}
            <p className="mt-1 text-xs font-normal text-sky-600">
              Waiting for Host to start the game...
            </p>
          </div>
        )}

        <div className="flex gap-3">
          <button
            type="button"
            onClick={onLeaveRoom}
            className="rounded-2xl border border-slate-300 bg-white px-4 py-3 text-sm font-bold text-slate-600 hover:bg-slate-50"
          >
            Leave
          </button>
          {role === "host" && (
            <button
              type="button"
              disabled={!opponentProfile || status !== "connected"}
              onClick={onStartGame}
              className={cn(
                "flex flex-1 items-center justify-center gap-2 rounded-2xl px-5 py-3 text-sm font-extrabold text-white shadow-md transition",
                opponentProfile && status === "connected"
                  ? "bg-emerald-500 hover:bg-emerald-600"
                  : "cursor-not-allowed bg-slate-300",
              )}
            >
              <Play className="h-4 w-4 fill-current" />
              Start Word Market
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="rounded-3xl border-2 border-amber-200 bg-white/95 p-6 shadow-xl">
        <div className="mb-5 text-center">
          <span className="inline-block rounded-full bg-amber-100 px-3 py-1 text-xs font-extrabold uppercase tracking-wider text-amber-700">
            2-Player Vocabulary Board Game
          </span>
          <h1 className="mt-2 text-3xl font-black text-slate-800">
            🏪 WORD MARKET
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Collect English word sets, complete secret customer missions, and
            trade with your friend!
          </p>
        </div>

        {/* Mode Switcher Tabs */}
        <div className="mb-5 grid grid-cols-2 gap-2 rounded-2xl bg-slate-100 p-1.5">
          <button
            type="button"
            onClick={() => setLobbyTab("same_device")}
            className={cn(
              "flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-extrabold transition sm:text-sm",
              lobbyTab === "same_device"
                ? "bg-white text-emerald-700 shadow-sm"
                : "text-slate-500 hover:text-slate-700",
            )}
          >
            <Smartphone className="h-4 w-4" />
            Same Device (Pass &amp; Play)
          </button>
          <button
            type="button"
            onClick={() => setLobbyTab("online")}
            className={cn(
              "flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-extrabold transition sm:text-sm",
              lobbyTab === "online"
                ? "bg-white text-amber-700 shadow-sm"
                : "text-slate-500 hover:text-slate-700",
            )}
          >
            <Globe className="h-4 w-4" />
            Online (2 Devices)
          </button>
        </div>

        {lobbyTab === "same_device" ? (
          <div>
            <div className="mb-4 grid gap-3 sm:grid-cols-2">
              {/* Player 1 */}
              <div className="rounded-2xl border-2 border-emerald-200 bg-emerald-50/50 p-3.5">
                <label className="block text-xs font-extrabold uppercase tracking-wider text-emerald-700">
                  Player 1
                </label>
                <input
                  type="text"
                  maxLength={18}
                  value={player1.name}
                  onChange={(e) =>
                    setPlayer1({ ...player1, name: e.target.value })
                  }
                  placeholder="Player 1 name"
                  className="mt-2 w-full rounded-xl border border-emerald-200 bg-white px-3 py-2 text-sm font-bold text-slate-800 outline-none focus:border-emerald-500"
                />
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {AVATAR_CHOICES.map((emoji) => (
                    <button
                      key={emoji}
                      type="button"
                      onClick={() => setPlayer1({ ...player1, avatar: emoji })}
                      className={cn(
                        "flex h-9 w-9 items-center justify-center rounded-xl border-2 text-lg transition",
                        player1.avatar === emoji
                          ? "border-emerald-500 bg-emerald-100 scale-105"
                          : "border-slate-200 bg-white hover:border-slate-300",
                      )}
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
              </div>

              {/* Player 2 */}
              <div className="rounded-2xl border-2 border-sky-200 bg-sky-50/50 p-3.5">
                <label className="block text-xs font-extrabold uppercase tracking-wider text-sky-700">
                  Player 2
                </label>
                <input
                  type="text"
                  maxLength={18}
                  value={player2.name}
                  onChange={(e) =>
                    setPlayer2({ ...player2, name: e.target.value })
                  }
                  placeholder="Player 2 name"
                  className="mt-2 w-full rounded-xl border border-sky-200 bg-white px-3 py-2 text-sm font-bold text-slate-800 outline-none focus:border-sky-500"
                />
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {AVATAR_CHOICES.map((emoji) => (
                    <button
                      key={emoji}
                      type="button"
                      onClick={() => setPlayer2({ ...player2, avatar: emoji })}
                      className={cn(
                        "flex h-9 w-9 items-center justify-center rounded-xl border-2 text-lg transition",
                        player2.avatar === emoji
                          ? "border-sky-500 bg-sky-100 scale-105"
                          : "border-slate-200 bg-white hover:border-slate-300",
                      )}
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <WinModePicker settings={settings} onChange={onUpdateSettings} />

            <button
              type="button"
              onClick={() => onStartLocalGame(player1, player2, settings)}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-500 px-5 py-3.5 text-base font-extrabold text-white shadow-md transition hover:bg-emerald-600"
            >
              <Play className="h-5 w-5 fill-current" />
              Start
            </button>
          </div>
        ) : (
          <div>
            {/* Online Profile setup */}
            <div className="mb-5 rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                Your Merchant Name &amp; Avatar
              </label>
              <div className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-center">
                <input
                  type="text"
                  maxLength={18}
                  value={myProfile.name}
                  onChange={(e) =>
                    onUpdateProfile({ ...myProfile, name: e.target.value })
                  }
                  placeholder="Enter your name..."
                  className="flex-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-bold text-slate-800 outline-none focus:border-amber-500"
                />
                <div className="flex gap-1.5">
                  {AVATAR_CHOICES.map((emoji) => (
                    <button
                      key={emoji}
                      type="button"
                      onClick={() =>
                        onUpdateProfile({ ...myProfile, avatar: emoji })
                      }
                      className={cn(
                        "flex h-10 w-10 items-center justify-center rounded-xl border-2 text-xl transition",
                        myProfile.avatar === emoji
                          ? "border-amber-500 bg-amber-100 scale-105"
                          : "border-slate-200 bg-white hover:border-slate-300",
                      )}
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {errorMessage && (
              <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-700">
                {errorMessage}
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              {/* Create Room */}
              <div className="flex flex-col justify-between rounded-2xl border-2 border-amber-200 bg-amber-50/60 p-4">
                <div>
                  <h3 className="text-base font-extrabold text-amber-900">
                    Create a Room
                  </h3>
                  <p className="mt-1 text-xs text-amber-800/80">
                    Host a new Word Market game and share the room code or
                    invite link with Player 2.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onCreateRoom(myProfile, settings)}
                  className="mt-4 w-full rounded-xl bg-amber-500 px-4 py-3 text-sm font-extrabold text-white shadow-sm hover:bg-amber-600"
                >
                  🏪 Create Room (Host)
                </button>
              </div>

              {/* Join Room */}
              <div className="flex flex-col justify-between rounded-2xl border-2 border-sky-200 bg-sky-50/60 p-4">
                <div>
                  <h3 className="text-base font-extrabold text-sky-900">
                    Join a Room
                  </h3>
                  <p className="mt-1 text-xs text-sky-800/80">
                    Enter the 6-character code from your friend to join their
                    board.
                  </p>
                  <input
                    type="text"
                    maxLength={8}
                    value={joinInput}
                    onChange={(e) =>
                      setJoinInput(normalizeRoomCode(e.target.value))
                    }
                    placeholder="ROOM CODE"
                    className="mt-3 w-full rounded-xl border border-sky-300 bg-white px-3 py-2 text-center font-mono text-base font-black tracking-[0.2em] text-slate-800 uppercase outline-none focus:border-sky-500"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => onJoinRoom(joinInput, myProfile)}
                  className="mt-3 w-full rounded-xl bg-sky-500 px-4 py-3 text-sm font-extrabold text-white shadow-sm hover:bg-sky-600"
                >
                  🚪 Join Room (Guest)
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function WinModePicker({
  settings,
  onChange,
}: {
  settings: GameSettings;
  onChange: (settings: GameSettings) => void;
}) {
  return (
    <div className="mb-5 rounded-2xl border border-slate-200 bg-slate-50 p-4">
      <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">
        Winning Mode
      </p>
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => onChange({ ...settings, winMode: "collection_race" })}
          className={cn(
            "rounded-xl border-2 p-2.5 text-left text-xs font-bold transition",
            settings.winMode === "collection_race"
              ? "border-amber-500 bg-amber-50 text-amber-900"
              : "border-slate-200 bg-white text-slate-600 hover:border-slate-300",
          )}
        >
          <div>🏆 Collection Race</div>
          <div className="mt-0.5 font-normal text-slate-500">
            First to 3 sets wins
          </div>
        </button>
        <button
          type="button"
          onClick={() => onChange({ ...settings, winMode: "timed" })}
          className={cn(
            "rounded-xl border-2 p-2.5 text-left text-xs font-bold transition",
            settings.winMode === "timed"
              ? "border-amber-500 bg-amber-50 text-amber-900"
              : "border-slate-200 bg-white text-slate-600 hover:border-slate-300",
          )}
        >
          <div>⏰ Timed Match</div>
          <div className="mt-0.5 font-normal text-slate-500">
            Highest score at timeout
          </div>
        </button>
      </div>

      {settings.winMode === "timed" && (
        <div className="mt-3 flex items-center gap-2">
          <span className="text-xs font-semibold text-slate-600">
            Duration:
          </span>
          {([10, 15, 20] as const).map((mins) => (
            <button
              key={mins}
              type="button"
              onClick={() => onChange({ ...settings, timeLimitMinutes: mins })}
              className={cn(
                "rounded-lg px-3 py-1 text-xs font-bold",
                settings.timeLimitMinutes === mins
                  ? "bg-amber-500 text-white"
                  : "border border-slate-200 bg-white text-slate-600",
              )}
            >
              {mins} min
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
