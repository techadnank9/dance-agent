import assert from "node:assert/strict";
import test from "node:test";

import { JobQueue } from "./jobs/jobQueue.ts";
import { JobStore } from "./jobs/jobStore.ts";
import {
  buildPhotonResultUrl,
  createPhotonWatcherHandlers,
  extractYoutubeUrlFromText,
  loadPhotonConfig,
} from "./imessage.ts";

test("extractYoutubeUrlFromText returns the first supported YouTube URL", () => {
  const url = extractYoutubeUrlFromText(
    "Do this dance: https://www.youtube.com/watch?v=dQw4w9WgXcQ and ignore the rest",
  );

  assert.equal(url, "https://www.youtube.com/watch?v=dQw4w9WgXcQ");
});

test("extractYoutubeUrlFromText returns null when there is no supported YouTube URL", () => {
  assert.equal(extractYoutubeUrlFromText("hello from iMessage"), null);
  assert.equal(extractYoutubeUrlFromText("https://example.com/video"), null);
});

test("loadPhotonConfig reads env-driven settings", () => {
  const config = loadPhotonConfig({
    PHOTON_ENABLED: "true",
    PHOTON_POLL_INTERVAL_MS: "2500",
    APP_BASE_URL: "https://danceagent.ai",
  });

  assert.deepEqual(config, {
    enabled: true,
    pollIntervalMs: 2500,
    appBaseUrl: "https://danceagent.ai",
  });
});

test("createPhotonWatcherHandlers triggers the pipeline and replies with a result URL", async () => {
  const sends: Array<{ to: string; content: string }> = [];
  const jobQueue = new JobQueue(new JobStore());
  const handlers = createPhotonWatcherHandlers({
    jobQueue,
    runProcess: async ({ jobId, youtubeUrl }) => ({
      jobId,
      youtubeUrl,
      analysis: { style: "hip-hop" },
    }),
    sendMessage: async (to, content) => {
      sends.push({ to, content });
    },
    appBaseUrl: "https://danceagent.ai",
  });

  await handlers.onDirectMessage({
    chatId: "iMessage;+1234567890",
    sender: "+1234567890",
    text: "Do this dance: https://youtu.be/dQw4w9WgXcQ",
  });

  await new Promise<void>((resolve) => setImmediate(resolve));
  await new Promise<void>((resolve) => setImmediate(resolve));

  assert.equal(sends.length, 2);
  assert.equal(sends[0].to, "iMessage;+1234567890");
  assert.match(sends[0].content, /^\[DanceAgent AI\] Started job/);
  assert.match(sends[1].content, /^\[DanceAgent AI\] Completed job/);
  assert.match(sends[1].content, /https:\/\/danceagent\.ai\/jobs\//);
});

test("createPhotonWatcherHandlers ignores messages without a YouTube URL", async () => {
  const sends: string[] = [];
  const handlers = createPhotonWatcherHandlers({
    jobQueue: new JobQueue(new JobStore()),
    runProcess: async () => ({}),
    sendMessage: async (_to, content) => {
      sends.push(content);
    },
    appBaseUrl: "https://danceagent.ai",
  });

  await handlers.onDirectMessage({
    chatId: "iMessage;+1234567890",
    sender: "+1234567890",
    text: "hello there",
  });

  assert.equal(sends.length, 0);
});

test("createPhotonWatcherHandlers ignores messages marked as sent by me", async () => {
  const sends: string[] = [];
  const handlers = createPhotonWatcherHandlers({
    jobQueue: new JobQueue(new JobStore()),
    runProcess: async () => ({}),
    sendMessage: async (_to, content) => {
      sends.push(content);
    },
    appBaseUrl: "https://danceagent.ai",
  });

  await handlers.onDirectMessage({
    chatId: "iMessage;+1234567890",
    sender: "+1234567890",
    text: "Do this dance: https://youtu.be/dQw4w9WgXcQ",
    isFromMe: true,
  });

  assert.equal(sends.length, 0);
});

test("buildPhotonResultUrl builds a job URL from the app base url", () => {
  assert.equal(buildPhotonResultUrl("https://danceagent.ai", "job_123"), "https://danceagent.ai/jobs/job_123");
});
