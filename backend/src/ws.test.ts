import assert from "node:assert/strict";
import test from "node:test";
import { WebSocket } from "ws";

import { createServerContext } from "./server.ts";
import { bindJobQueueBroadcasts } from "./ws.ts";

test("websocket clients receive job updates", () => {
  const context = createServerContext();
  const messages: string[] = [];
  const socketServer = {
    clients: new Set([
      {
        readyState: WebSocket.OPEN,
        send(payload: string) {
          messages.push(payload);
        },
      },
    ]),
  };

  const unsubscribe = bindJobQueueBroadcasts(socketServer, context.jobQueue);
  const job = context.jobQueue.enqueue("https://www.youtube.com/watch?v=dQw4w9WgXcQ");
  context.jobQueue.appendLog(job.jobId, "Analyzing dance using Kimi...");

  assert.equal(messages.length, 2);

  const queuedMessage = JSON.parse(messages[0]);
  const message = JSON.parse(messages[1]);

  assert.equal(queuedMessage.message, "Job queued");
  assert.equal(queuedMessage.status, "queued");

  assert.equal(message.type, "job:update");
  assert.equal(message.jobId, job.jobId);
  assert.equal(message.status, "queued");
  assert.equal(message.message, "Analyzing dance using Kimi...");

  unsubscribe();
});
