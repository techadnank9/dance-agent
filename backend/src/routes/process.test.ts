import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import test from "node:test";
import httpMocks from "node-mocks-http";

import { createApp } from "../server.ts";

const invokeApp = async (app: ReturnType<typeof createApp>, options: {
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
  const app = createApp();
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
  const app = createApp();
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

  assert.equal(response.statusCode, 200);
  assert.equal(response._getJSONData().jobId, jobId);
  assert.equal(response._getJSONData().status, "queued");
  assert.equal(response._getJSONData().youtubeUrl, "https://www.youtube.com/watch?v=dQw4w9WgXcQ");
});

test("POST /process rejects invalid YouTube URLs", async () => {
  const app = createApp();
  const response = await invokeApp(app, {
    method: "POST",
    url: "/process",
    body: { youtubeUrl: "https://example.com/not-youtube" },
  });

  assert.equal(response.statusCode, 400);
  assert.equal(response._getJSONData().error, "Invalid YouTube URL");
});
