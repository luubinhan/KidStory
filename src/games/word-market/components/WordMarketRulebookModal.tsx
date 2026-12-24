import { X } from "lucide-react";

type WordMarketRulebookModalProps = {
  open: boolean;
  onClose: () => void;
};

export function WordMarketRulebookModal({
  open,
  onClose,
}: WordMarketRulebookModalProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-3xl border-2 border-amber-200 bg-white p-6 shadow-2xl">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-xl font-black text-amber-900">
            📖 How to Play Word Market
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-3 text-sm text-slate-700">
          <section>
            <h4 className="font-extrabold text-slate-900">1. Goal</h4>
            <p className="text-xs leading-relaxed">
              Be the first merchant to complete all of your{" "}
              <strong>Secret Missions</strong>!
            </p>
          </section>

          <section>
            <h4 className="font-extrabold text-slate-900">
              2. Secret Missions
            </h4>
            <ul className="list-disc space-y-1 pl-4 text-xs leading-relaxed">
              <li>
                <strong>Mission Cards</strong> are private! Each player starts
                with 2 missions.
              </li>
              <li>
                Collect all required Word Cards for a mission and click{" "}
                <strong>Claim Mission Reward</strong> to earn bonus coins. A
                Word Card can count toward multiple missions.
              </li>
              <li>
                Claiming your final mission immediately wins the game!
              </li>
            </ul>
          </section>

          <section>
            <h4 className="font-extrabold text-slate-900">3. Board Spaces</h4>
            <ul className="space-y-1 text-xs leading-relaxed">
              <li>🏁 <strong>START:</strong> +2 coins every time you pass or land on START.</li>
              <li>🍽️🛍️👨‍👩‍👧‍👦📚🗺️ <strong>Markets:</strong> Draw 3 Word Cards and buy 1 (1–3 coins).</li>
              <li>❓ <strong>Challenge:</strong> Answer Guess, Meaning, or Spell It for +1 to +3 coins.</li>
              <li>⚡ <strong>Event / 🎁 Lucky Box:</strong> Random surprises & helpful coupons!</li>
              <li>⭐ <strong>Bonus:</strong> +2 free coins!</li>
            </ul>
          </section>
        </div>

        <div className="mt-5 text-right">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-amber-500 px-5 py-2 text-xs font-extrabold text-white hover:bg-amber-600"
          >
            Got it!
          </button>
        </div>
      </div>
    </div>
  );
}
