import type http from "node:http";
import { WebSocket, WebSocketServer } from "ws";

import { JobQueue } from "./jobs/jobQueue.ts";

type WebSocketClientLike = Pick<WebSocket, "readyState" | "send">;
type WebSocketServerLike = {
  clients: Iterable<WebSocketClientLike>;
};

export const bindJobQueueBroadcasts = (socketServer: WebSocketServerLike, jobQueue: JobQueue) => {
  return jobQueue.onUpdate((event) => {
    const message = JSON.stringify(event);

    for (const client of socketServer.clients) {
      if (client.readyState === WebSocket.OPEN) {
        client.send(message);
      }
    }
  });
};

export const attachJobWebSocketServer = (server: http.Server, jobQueue: JobQueue) => {
  const webSocketServer = new WebSocketServer({ server });
  const unsubscribe = bindJobQueueBroadcasts(webSocketServer, jobQueue);

  webSocketServer.on("close", () => {
    unsubscribe();
  });

  return webSocketServer;
};
