import { AlertTriangle, Copy, X } from "lucide-react";
import toast from "react-hot-toast";
import { Dialog } from "@/src/components/ui";
import type { OnlineErrorDetails } from "../lib/peerTransport";

type WordMarketErrorModalProps = {
  error: OnlineErrorDetails | null;
  onClose: () => void;
};

function formatFullErrorReport(error: OnlineErrorDetails): string {
  const lines: string[] = [
    `Title: ${error.title}`,
    `Summary: ${error.summary}`,
    `Action: ${error.action}`,
    `Timestamp: ${error.timestamp}`,
  ];
  if (error.roomCode) lines.push(`Room Code: ${error.roomCode}`);
  if (error.peerId) lines.push(`Peer ID: ${error.peerId}`);
  if (error.errorType) lines.push(`Error Type: ${error.errorType}`);
  if (error.errorName) lines.push(`Error Name: ${error.errorName}`);
  if (error.errorMessage) lines.push(`Error Message: ${error.errorMessage}`);
  if (error.rawError) {
    lines.push("", "--- Raw Error ---", error.rawError);
  }
  if (error.stack) {
    lines.push("", "--- Stack Trace ---", error.stack);
  }
  return lines.join("\n");
}

export function WordMarketErrorModal({
  error,
  onClose,
}: WordMarketErrorModalProps) {
  if (!error) return null;

  const fullReport = formatFullErrorReport(error);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(fullReport);
      toast.success("Copied full error details!");
    } catch {
      toast.error("Could not copy error details.");
    }
  };

  return (
    <Dialog
      open={Boolean(error)}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title={error.title}
      description={error.summary}
      className="max-w-xl border-2 border-rose-200 p-5 sm:p-6"
    >
      <button
        type="button"
        onClick={onClose}
        aria-label="Close error dialog"
        className="absolute top-4 right-4 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
      >
        <X className="h-5 w-5" />
      </button>

      <div className="mt-4 space-y-3">
        <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-900">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
          <div className="grid flex-1 grid-cols-2 gap-x-3 gap-y-1">
            <div>
              <span className="font-bold text-rose-700">Action:</span>{" "}
              <span className="font-mono">{error.action}</span>
            </div>
            {error.errorType && (
              <div>
                <span className="font-bold text-rose-700">Type:</span>{" "}
                <span className="font-mono">{error.errorType}</span>
              </div>
            )}
            {error.roomCode && (
              <div>
                <span className="font-bold text-rose-700">Room:</span>{" "}
                <span className="font-mono">{error.roomCode}</span>
              </div>
            )}
            {error.peerId && (
              <div className="truncate">
                <span className="font-bold text-rose-700">Peer ID:</span>{" "}
                <span className="font-mono">{error.peerId}</span>
              </div>
            )}
            {error.errorName && (
              <div>
                <span className="font-bold text-rose-700">Name:</span>{" "}
                <span className="font-mono">{error.errorName}</span>
              </div>
            )}
          </div>
        </div>

        <div>
          <p className="mb-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
            Full Error Details
          </p>
          <pre className="max-h-72 overflow-auto rounded-xl border border-slate-200 bg-slate-950 p-3 font-mono text-xs leading-relaxed whitespace-pre-wrap break-all text-rose-200 select-all">
            {fullReport}
          </pre>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
          >
            <Copy className="h-3.5 w-3.5" />
            Copy Error
          </button>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-xl bg-rose-600 px-5 py-2 text-xs font-extrabold text-white hover:bg-rose-700"
          >
            Close
          </button>
        </div>
      </div>
    </Dialog>
  );
}
