import http from "node:http";
import express from "express";
import { config } from "./config.ts";

export const createApp = () => {
  const app = express();

  app.get("/health", (_req, res) => {
    res.status(200).json({ ok: true });
  });

  app.use((_req, res) => {
    res.status(404).json({ error: "Not found" });
  });

  return app;
};

const start = () => {
  const app = createApp();
  const server = http.createServer(app);

  server.listen(config.port, () => {
    process.stdout.write("DanceAgent AI backend listening\n");
  });
};

if (import.meta.url === `file://${process.argv[1]}`) {
  start();
}
