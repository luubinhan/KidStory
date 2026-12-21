import Peer, { type DataConnection } from "peerjs";
import type { PeerMessage } from "../types";
import { toPeerId } from "./roomCode";

export type HostTransportCallbacks = {
  onReady: (roomCode: string) => void;
  onGuestConnected: () => void;
  onGuestDisconnected: () => void;
  onMessage: (msg: PeerMessage) => void;
  onError: (message: string) => void;
};

export type GuestTransportCallbacks = {
  onConnected: () => void;
  onDisconnected: () => void;
  onMessage: (msg: PeerMessage) => void;
  onError: (message: string) => void;
};

export type HostTransport = {
  sendToGuest: (msg: PeerMessage) => void;
  destroy: () => void;
};

export type GuestTransport = {
  sendToHost: (msg: PeerMessage) => void;
  destroy: () => void;
};

export function createHostTransport(
  roomCode: string,
  callbacks: HostTransportCallbacks,
): HostTransport {
  const peer = new Peer(toPeerId(roomCode));
  let guestConn: DataConnection | null = null;
  let destroyed = false;

  peer.on("open", () => {
    if (!destroyed) callbacks.onReady(roomCode);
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

    conn.on("error", () => {
      if (!destroyed) {
        callbacks.onError("Connection to opponent interrupted.");
      }
    });
  });

  peer.on("error", (err) => {
    if (destroyed) return;
    if (err.type === "unavailable-id") {
      callbacks.onError("Room code already in use. Please try creating a new room.");
    } else {
      callbacks.onError("Unable to open online room. Please check your internet connection.");
    }
  });

  return {
    sendToGuest(msg: PeerMessage) {
      if (guestConn && guestConn.open) {
        guestConn.send(msg);
      }
    },
    destroy() {
      destroyed = true;
      guestConn?.close();
      peer.destroy();
    },
  };
}

export function createGuestTransport(
  roomCode: string,
  callbacks: GuestTransportCallbacks,
): GuestTransport {
  const peer = new Peer();
  let hostConn: DataConnection | null = null;
  let destroyed = false;

  peer.on("open", () => {
    if (destroyed) return;
    const conn = peer.connect(toPeerId(roomCode), { reliable: true });
    hostConn = conn;

    conn.on("open", () => {
      if (!destroyed) callbacks.onConnected();
    });

    conn.on("data", (data) => {
      if (!destroyed && isPeerMessage(data)) {
        callbacks.onMessage(data);
      }
    });

    conn.on("close", () => {
      if (!destroyed) callbacks.onDisconnected();
    });

    conn.on("error", () => {
      if (!destroyed) {
        callbacks.onError("Lost connection to Host.");
      }
    });
  });

  peer.on("error", (err) => {
    if (destroyed) return;
    if (err.type === "peer-unavailable") {
      callbacks.onError("Room not found. Please check the room code and try again.");
    } else {
      callbacks.onError("Could not connect to room. Please check your internet connection.");
    }
  });

  return {
    sendToHost(msg: PeerMessage) {
      if (hostConn && hostConn.open) {
        hostConn.send(msg);
      }
    },
    destroy() {
      destroyed = true;
      hostConn?.close();
      peer.destroy();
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
