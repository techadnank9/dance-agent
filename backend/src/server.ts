import "dotenv/config";
import http from "node:http";
import express from "express";
import { config } from "./config.ts";
import { JobQueue } from "./jobs/jobQueue.ts";
import { JobStore } from "./jobs/jobStore.ts";
import { startPhotonWatcher } from "./imessage.ts";
import { processDance } from "./processDance.ts";
import { createJobsRouter } from "./routes/jobs.ts";
import { createProcessRouter } from "./routes/process.ts";
import { attachJobWebSocketServer } from "./ws.ts";

export const createServerContext = () => {
  const app = express();
  const jobStore = new JobStore();
  const jobQueue = new JobQueue(jobStore);

  app.use((req, res, next) => {
    res.header("Access-Control-Allow-Origin", "*");
    res.header("Access-Control-Allow-Headers", "Content-Type");
    res.header("Access-Control-Allow-Methods", "GET,POST,OPTIONS");

    if (req.method === "OPTIONS") {
      res.sendStatus(204);
      return;
    }

    next();
  });
  app.use(express.json());

  app.get("/health", (_req, res) => {
    res.status(200).json({ ok: true });
  });

  app.use(createProcessRouter(jobQueue, processDance));
  app.use(createJobsRouter(jobQueue));

  app.use((_req, res) => {
    res.status(404).json({ error: "Not found" });
  });

  return {
    app,
    jobQueue,
    attachWebSocketServer(server: http.Server) {
      return attachJobWebSocketServer(server, jobQueue);
    },
  };
};

export const createApp = () => createServerContext().app;

const start = () => {
  const context = createServerContext();
  const server = http.createServer(context.app);

  context.attachWebSocketServer(server);

  server.listen(config.port, () => {
    process.stdout.write("DanceAgent AI backend listening\n");
  });

  void startPhotonWatcher({
    jobQueue: context.jobQueue,
    runProcess: processDance,
  }).catch((error) => {
    process.stderr.write(`Photon startup failed: ${error instanceof Error ? error.message : "Unknown Photon error"}\n`);
  });
};

if (import.meta.url === `file://${process.argv[1]}`) {
  start();
}
