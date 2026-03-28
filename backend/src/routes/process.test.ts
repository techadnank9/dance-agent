import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import test from "node:test";
import httpMocks from "node-mocks-http";

import { JobQueue } from "../jobs/jobQueue.ts";
import { JobStore } from "../jobs/jobStore.ts";
import { createProcessRouter } from "./process.ts";
import express from "express";

const createTestApp = (processImpl?: (input: { jobId: string; youtubeUrl: string }) => Promise<unknown>) => {
  const app = express();
  const jobQueue = new JobQueue(new JobStore());

  app.use(express.json());
  app.use(createProcessRouter(jobQueue, processImpl));

  app.use((_req, res) => {
    res.status(404).json({ error: "Not found" });
  });

  return { app, jobQueue };
};

const invokeApp = async (app: express.Express, options: {
  method: "GET" | "POST";
  url: string;
  body?: Record<string, unknown>;
}) => {
  const req = httpMocks.createRequest({
    method: options.method,
    url: options.url,
    body: options.body,
  });
  const res = httpMocks.createResponse({ eventEmitter: EventEmitter });

  await new Promise<void>((resolve) => {
    res.on("end", resolve);
    app(req, res);
  });

  return res;
};

test("POST /process returns a queued job", async () => {
  const { app } = createTestApp(async () => ({ ok: true }));
  const response = await invokeApp(app, {
    method: "POST",
    url: "/process",
    body: { youtubeUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ" },
  });

  assert.equal(response.statusCode, 200);
  assert.equal(response._getJSONData().status, "queued");
  assert.match(response._getJSONData().jobId, /^[a-z0-9-]+$/i);
});

test("GET /jobs/:jobId returns the stored job", async () => {
  const { app } = createTestApp(async () => ({ ok: true }));
  const createResponse = await invokeApp(app, {
    method: "POST",
    url: "/process",
    body: { youtubeUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ" },
  });

  const { jobId } = createResponse._getJSONData();
  const response = await invokeApp(app, {
    method: "GET",
    url: `/jobs/${jobId}`,
  });

  assert.equal(response.statusCode, 404);
});

test("POST /process rejects invalid YouTube URLs", async () => {
  const { app } = createTestApp(async () => ({ ok: true }));
  const response = await invokeApp(app, {
    method: "POST",
    url: "/process",
    body: { youtubeUrl: "https://example.com/not-youtube" },
  });

  assert.equal(response.statusCode, 400);
  assert.equal(response._getJSONData().error, "Invalid YouTube URL");
});

test("POST /process kicks off background processing and stores the completed result", async () => {
  let resolveProcessing!: () => void;
  const processingStarted = new Promise<void>((resolve) => {
    resolveProcessing = resolve;
  });

  const { app, jobQueue } = createTestApp(async ({ jobId, youtubeUrl }) => {
    await processingStarted;
    return { jobId, youtubeUrl, analysis: { style: "hip-hop" } };
  });

  const createResponse = await invokeApp(app, {
    method: "POST",
    url: "/process",
    body: { youtubeUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ" },
  });

  const { jobId } = createResponse._getJSONData() as { jobId: string };

  await new Promise<void>((resolve) => setImmediate(resolve));
  const processingJob = jobQueue.get(jobId);
  assert.equal(processingJob?.status, "processing");

  resolveProcessing();
  await new Promise<void>((resolve) => setImmediate(resolve));

  const completedJob = jobQueue.get(jobId);
  assert.equal(completedJob?.status, "completed");
  assert.deepEqual(completedJob?.result, {
    jobId,
    youtubeUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
    analysis: { style: "hip-hop" },
  });
});
