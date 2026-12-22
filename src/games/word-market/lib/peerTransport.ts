import Peer, { type DataConnection } from "peerjs";
import type { PeerMessage } from "../types";
import { toPeerId } from "./roomCode";

export type OnlineErrorAction =
  | "create_room"
  | "join_room"
  | "start_game"
  | "connection";

export type OnlineErrorDetails = {
  title: string;
  summary: string;
  action: OnlineErrorAction;
  roomCode?: string;
  peerId?: string;
  errorType?: string;
  errorName?: string;
  errorMessage?: string;
  stack?: string;
  rawError?: string;
  timestamp: string;
};

export type HostTransportCallbacks = {
  onReady: (roomCode: string) => void;
  onGuestConnected: () => void;
  onGuestDisconnected: () => void;
  onMessage: (msg: PeerMessage) => void;
  onError: (error: OnlineErrorDetails) => void;
};

export type GuestTransportCallbacks = {
  onConnected: () => void;
  onDisconnected: () => void;
  onMessage: (msg: PeerMessage) => void;
  onError: (error: OnlineErrorDetails) => void;
};

export type HostTransport = {
  sendToGuest: (msg: PeerMessage) => boolean;
  isConnected: () => boolean;
  destroy: () => void;
};

export type GuestTransport = {
  sendToHost: (msg: PeerMessage) => boolean;
  isConnected: () => boolean;
  destroy: () => void;
};

const CONNECTION_TIMEOUT_MS = 15_000;

export function serializeUnknownError(err: unknown): {
  errorType?: string;
  errorName?: string;
  errorMessage: string;
  stack?: string;
  rawError: string;
} {
  if (err === null || err === undefined) {
    return {
      errorMessage: String(err),
      rawError: String(err),
    };
  }

  if (typeof err === "string") {
    return {
      errorMessage: err,
      rawError: err,
    };
  }

  if (typeof err !== "object") {
    return {
      errorMessage: String(err),
      rawError: String(err),
    };
  }

  const record = err as Record<string, unknown>;
  const errorType =
    typeof record.type === "string" ? record.type : undefined;
  const errorName =
    typeof record.name === "string" ? record.name : undefined;
  const errorMessage =
    typeof record.message === "string" && record.message.length > 0
      ? record.message
      : errorType
        ? `PeerJS error (${errorType})`
        : String(err);
  const stack = typeof record.stack === "string" ? record.stack : undefined;

  const snapshot: Record<string, unknown> = {};
  const seen = new WeakSet<object>();

  const toSafeValue = (value: unknown, depth = 0): unknown => {
    if (value === null || value === undefined) return value;
    if (
      typeof value === "string" ||
      typeof value === "number" ||
      typeof value === "boolean"
    ) {
      return value;
    }
    if (typeof value === "bigint") return value.toString();
    if (typeof value === "function") return `[Function: ${value.name || "anonymous"}]`;
    if (typeof value === "symbol") return value.toString();
    if (depth >= 4) return "[MaxDepth]";

    if (typeof value === "object") {
      if (seen.has(value)) return "[Circular]";
      seen.add(value);

      if (Array.isArray(value)) {
        return value.map((item) => toSafeValue(item, depth + 1));
      }

      const out: Record<string, unknown> = {};
      for (const key of Object.getOwnPropertyNames(value)) {
        try {
          out[key] = toSafeValue((value as Record<string, unknown>)[key], depth + 1);
        } catch {
          out[key] = "[Unreadable]";
        }
      }
      return out;
    }

    return String(value);
  };

  for (const key of Object.getOwnPropertyNames(err)) {
    try {
      snapshot[key] = toSafeValue(record[key], 1);
    } catch {
      snapshot[key] = "[Unreadable]";
    }
  }

  if (err instanceof Error) {
    if (!("name" in snapshot)) snapshot.name = err.name;
    if (!("message" in snapshot)) snapshot.message = err.message;
    if (err.stack && !("stack" in snapshot)) snapshot.stack = err.stack;
  }

  let rawError: string;
  try {
    rawError = JSON.stringify(snapshot, null, 2);
  } catch {
    rawError = String(err);
  }

  return {
    errorType,
    errorName,
    errorMessage,
    stack,
    rawError,
  };
}

export function buildOnlineErrorDetails(params: {
  title: string;
  summary: string;
  action: OnlineErrorAction;
  roomCode?: string;
  peerId?: string;
  err?: unknown;
  errorType?: string;
}): OnlineErrorDetails {
  const serialized =
    params.err !== undefined ? serializeUnknownError(params.err) : undefined;

  return {
    title: params.title,
    summary: params.summary,
    action: params.action,
    roomCode: params.roomCode,
    peerId: params.peerId,
    errorType: params.errorType ?? serialized?.errorType,
    errorName: serialized?.errorName,
    errorMessage: serialized?.errorMessage ?? params.summary,
    stack: serialized?.stack,
    rawError: serialized?.rawError,
    timestamp: new Date().toISOString(),
  };
}

function getPeerErrorSummary(
  errorType: string | undefined,
  action: OnlineErrorAction,
): string {
  switch (errorType) {
    case "unavailable-id":
      return "Room code is already in use. Please try creating a new room.";
    case "peer-unavailable":
      return "Room not found. Please check the room code and make sure the host is online.";
    case "browser-incompatible":
      return "This browser does not support WebRTC required for online rooms.";
    case "network":
      return "Lost or could not establish a connection to the PeerJS signaling server.";
    case "server-error":
      return "Unable to reach the PeerJS signaling server.";
    case "socket-error":
    case "socket-closed":
      return "Connection to the PeerJS signaling server was interrupted.";
    case "ssl-unavailable":
      return "Secure connection (SSL) to the PeerJS server is unavailable.";
    case "invalid-id":
      return "Invalid room peer ID format.";
    case "invalid-key":
      return "Invalid PeerJS API key.";
    case "disconnected":
      return "Disconnected from the PeerJS signaling server.";
    case "webrtc":
      return "WebRTC peer-to-peer connection failed (firewall/NAT or browser restriction).";
    default:
      return action === "join_room"
        ? "Could not join the online room."
        : "Unable to open or maintain the online room.";
  }
}

export function createHostTransport(
  roomCode: string,
  callbacks: HostTransportCallbacks,
): HostTransport {
  const peerId = toPeerId(roomCode);
  let peer: Peer | null = null;
  let guestConn: DataConnection | null = null;
  let destroyed = false;
  let isReady = false;
  let openTimeoutId: number | null = null;

  const clearOpenTimeout = () => {
    if (openTimeoutId !== null) {
      window.clearTimeout(openTimeoutId);
      openTimeoutId = null;
    }
  };

  const emitError = (title: string, summary: string, err?: unknown, errorType?: string) => {
    if (destroyed) return;
    clearOpenTimeout();
    callbacks.onError(
      buildOnlineErrorDetails({
        title,
        summary,
        action: isReady ? "connection" : "create_room",
        roomCode,
        peerId,
        err,
        errorType,
      }),
    );
  };

  try {
    peer = new Peer(peerId);
  } catch (err) {
    emitError(
      "Failed to Initialize PeerJS (Host)",
      "Could not start PeerJS to create an online room.",
      err,
      "peer-init-error",
    );
    return {
      sendToGuest: () => false,
      isConnected: () => false,
      destroy: () => {
        destroyed = true;
      },
    };
  }

  openTimeoutId = window.setTimeout(() => {
    if (!destroyed && !isReady) {
      emitError(
        "Create Room Timed Out",
        `Timed out after ${CONNECTION_TIMEOUT_MS / 1000}s waiting for PeerJS signaling server to open room ${roomCode}.`,
        new Error(
          `PeerJS host open timed out after ${CONNECTION_TIMEOUT_MS}ms for peerId=${peerId}`,
        ),
        "open-timeout",
      );
    }
  }, CONNECTION_TIMEOUT_MS);

  peer.on("open", () => {
    if (destroyed) return;
    isReady = true;
    clearOpenTimeout();
    callbacks.onReady(roomCode);
  });

  peer.on("connection", (conn) => {
    if (destroyed) {
      conn.close();
      return;
    }
    if (guestConn && guestConn.open) {
      guestConn.close();
    }
    guestConn = conn;

    conn.on("open", () => {
      if (!destroyed) callbacks.onGuestConnected();
    });

    conn.on("data", (data) => {
      if (!destroyed && isPeerMessage(data)) {
        callbacks.onMessage(data);
      }
    });

    conn.on("close", () => {
      if (!destroyed && guestConn === conn) {
        guestConn = null;
        callbacks.onGuestDisconnected();
      }
    });

    conn.on("error", (err) => {
      emitError(
        "Host DataConnection Error",
        "Connection to opponent encountered an error.",
        err,
      );
    });

    conn.on("iceStateChanged", (state) => {
      if (!destroyed && state === "failed") {
        emitError(
          "WebRTC ICE Connection Failed",
          "Peer-to-peer connection to the guest failed (ICE state: failed). This is often caused by firewall or strict NAT.",
          new Error(`Host DataConnection iceStateChanged: ${state}`),
          "ice-failed",
        );
      }
    });
  });

  peer.on("disconnected", (currentId) => {
    if (!destroyed && !isReady) {
      emitError(
        "PeerJS Signaling Disconnected",
        "Disconnected from PeerJS signaling server before the room could open.",
        new Error(`Host peer disconnected from signaling server (id=${currentId})`),
        "disconnected",
      );
    }
  });

  peer.on("close", () => {
    if (!destroyed) {
      emitError(
        "PeerJS Room Closed Unexpectedly",
        "The PeerJS host instance was closed unexpectedly.",
        new Error(`Host peer closed unexpectedly (peerId=${peerId})`),
        "peer-closed",
      );
    }
  });

  peer.on("error", (err) => {
    const action: OnlineErrorAction = isReady ? "connection" : "create_room";
    emitError(
      `PeerJS Host Error (${err.type || "unknown"})`,
      getPeerErrorSummary(err.type, action),
      err,
    );
  });

  return {
    sendToGuest(msg: PeerMessage): boolean {
      if (!guestConn || !guestConn.open) {
        return false;
      }
      try {
        guestConn.send(msg);
        return true;
      } catch (err) {
        emitError(
          "Failed to Send Data to Guest",
          "Could not send game data over the PeerJS connection.",
          err,
          "send-failed",
        );
        return false;
      }
    },
    isConnected() {
      return Boolean(!destroyed && guestConn && guestConn.open);
    },
    destroy() {
      destroyed = true;
      clearOpenTimeout();
      guestConn?.close();
      guestConn = null;
      peer?.destroy();
      peer = null;
    },
  };
}

export function createGuestTransport(
  roomCode: string,
  callbacks: GuestTransportCallbacks,
): GuestTransport {
  const targetPeerId = toPeerId(roomCode);
  let peer: Peer | null = null;
  let hostConn: DataConnection | null = null;
  let destroyed = false;
  let peerOpened = false;
  let hasConnected = false;
  let connectTimeoutId: number | null = null;

  const clearConnectTimeout = () => {
    if (connectTimeoutId !== null) {
      window.clearTimeout(connectTimeoutId);
      connectTimeoutId = null;
    }
  };

  const emitError = (title: string, summary: string, err?: unknown, errorType?: string) => {
    if (destroyed) return;
    clearConnectTimeout();
    callbacks.onError(
      buildOnlineErrorDetails({
        title,
        summary,
        action: hasConnected ? "connection" : "join_room",
        roomCode,
        peerId: targetPeerId,
        err,
        errorType,
      }),
    );
  };

  try {
    peer = new Peer();
  } catch (err) {
    emitError(
      "Failed to Initialize PeerJS (Guest)",
      "Could not start PeerJS to join the online room.",
      err,
      "peer-init-error",
    );
    return {
      sendToHost: () => false,
      isConnected: () => false,
      destroy: () => {
        destroyed = true;
      },
    };
  }

  connectTimeoutId = window.setTimeout(() => {
    if (!destroyed && !hasConnected) {
      const reason = peerOpened
        ? `Timed out after ${CONNECTION_TIMEOUT_MS / 1000}s connecting to room ${roomCode} (${targetPeerId}). Host may be offline or blocked by firewall/NAT.`
        : `Timed out after ${CONNECTION_TIMEOUT_MS / 1000}s connecting to the PeerJS signaling server.`;
      emitError(
        "Join Room Timed Out",
        reason,
        new Error(
          `Guest join timed out after ${CONNECTION_TIMEOUT_MS}ms (peerOpened=${peerOpened}, targetPeerId=${targetPeerId})`,
        ),
        "connect-timeout",
      );
    }
  }, CONNECTION_TIMEOUT_MS);

  peer.on("open", () => {
    if (destroyed || !peer) return;
    peerOpened = true;

    let conn: DataConnection;
    try {
      conn = peer.connect(targetPeerId, { reliable: true });
    } catch (err) {
      emitError(
        "Failed to Connect to Room",
        `PeerJS failed when connecting to room ${roomCode}.`,
        err,
        "connect-init-error",
      );
      return;
    }

    hostConn = conn;

    conn.on("open", () => {
      if (destroyed) return;
      hasConnected = true;
      clearConnectTimeout();
      callbacks.onConnected();
    });

    conn.on("data", (data) => {
      if (!destroyed && isPeerMessage(data)) {
        callbacks.onMessage(data);
      }
    });

    conn.on("close", () => {
      if (destroyed) return;
      if (!hasConnected) {
        emitError(
          "Connection Closed Before Joining",
          `The connection to room ${roomCode} closed before it could be established.`,
          new Error(`Guest DataConnection closed before open (targetPeerId=${targetPeerId})`),
          "connection-closed-before-open",
        );
      } else {
        callbacks.onDisconnected();
      }
    });

    conn.on("error", (err) => {
      emitError(
        "Guest DataConnection Error",
        "Connection to Host encountered an error.",
        err,
      );
    });

    conn.on("iceStateChanged", (state) => {
      if (!destroyed && state === "failed") {
        emitError(
          "WebRTC ICE Connection Failed",
          "Peer-to-peer connection to the host failed (ICE state: failed). This is often caused by firewall or strict NAT.",
          new Error(`Guest DataConnection iceStateChanged: ${state}`),
          "ice-failed",
        );
      }
    });
  });

  peer.on("disconnected", (currentId) => {
    if (!destroyed && !hasConnected) {
      emitError(
        "PeerJS Signaling Disconnected",
        "Disconnected from PeerJS signaling server while joining the room.",
        new Error(`Guest peer disconnected from signaling server (id=${currentId})`),
        "disconnected",
      );
    }
  });

  peer.on("close", () => {
    if (!destroyed) {
      emitError(
        "PeerJS Connection Closed Unexpectedly",
        "The PeerJS guest instance was closed unexpectedly.",
        new Error(`Guest peer closed unexpectedly (targetPeerId=${targetPeerId})`),
        "peer-closed",
      );
    }
  });

  peer.on("error", (err) => {
    const action: OnlineErrorAction = hasConnected ? "connection" : "join_room";
    emitError(
      `PeerJS Guest Error (${err.type || "unknown"})`,
      getPeerErrorSummary(err.type, action),
      err,
    );
  });

  return {
    sendToHost(msg: PeerMessage): boolean {
      if (!hostConn || !hostConn.open) {
        return false;
      }
      try {
        hostConn.send(msg);
        return true;
      } catch (err) {
        emitError(
          "Failed to Send Data to Host",
          "Could not send game data over the PeerJS connection.",
          err,
          "send-failed",
        );
        return false;
      }
    },
    isConnected() {
      return Boolean(!destroyed && hostConn && hostConn.open);
    },
    destroy() {
      destroyed = true;
      clearConnectTimeout();
      hostConn?.close();
      hostConn = null;
      peer?.destroy();
      peer = null;
    },
  };
}

function isPeerMessage(value: unknown): value is PeerMessage {
  return (
    typeof value === "object" &&
    value !== null &&
    "type" in value &&
    typeof (value as { type: unknown }).type === "string"
  );
}
