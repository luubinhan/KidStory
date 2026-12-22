import assert from "node:assert/strict";
import {
  buildOnlineErrorDetails,
  serializeUnknownError,
} from "./peerTransport";

// 1. PeerJS-like Error object with .type and extra fields
const peerErr = Object.assign(new Error("Could not connect to peer kidstory-wm-ABCD"), {
  type: "peer-unavailable",
  code: 404,
});
const serializedPeerErr = serializeUnknownError(peerErr);
assert.equal(serializedPeerErr.errorType, "peer-unavailable");
assert.equal(serializedPeerErr.errorName, "Error");
assert.equal(
  serializedPeerErr.errorMessage,
  "Could not connect to peer kidstory-wm-ABCD",
);
assert.ok(serializedPeerErr.stack?.includes("peerTransport.test.ts"));
assert.ok(serializedPeerErr.rawError.includes('"type": "peer-unavailable"'));
assert.ok(serializedPeerErr.rawError.includes('"code": 404'));

// 2. Circular object should not throw
const circular: Record<string, unknown> = { type: "network", message: "Socket died" };
circular.self = circular;
const serializedCircular = serializeUnknownError(circular);
assert.equal(serializedCircular.errorType, "network");
assert.equal(serializedCircular.errorMessage, "Socket died");
assert.ok(serializedCircular.rawError.includes("[Circular]"));

// 3. String error
const serializedString = serializeUnknownError("Unexpected string failure");
assert.equal(serializedString.errorMessage, "Unexpected string failure");
assert.equal(serializedString.rawError, "Unexpected string failure");

// 4. buildOnlineErrorDetails preserves metadata and error fields
const details = buildOnlineErrorDetails({
  title: "PeerJS Guest Error (peer-unavailable)",
  summary: "Room not found.",
  action: "join_room",
  roomCode: "ABCD12",
  peerId: "kidstory-wm-ABCD12",
  err: peerErr,
});
assert.equal(details.action, "join_room");
assert.equal(details.roomCode, "ABCD12");
assert.equal(details.peerId, "kidstory-wm-ABCD12");
assert.equal(details.errorType, "peer-unavailable");
assert.ok(details.timestamp.length > 0);
assert.ok(details.rawError?.includes("peer-unavailable"));

console.log("peerTransport.test.ts passed!");
