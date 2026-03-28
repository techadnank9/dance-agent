import assert from "node:assert/strict";
import test from "node:test";

import {
  buildDifyWorkflowRequest,
  parseAnalysisResponse,
  type DanceAnalysis,
} from "./dify.ts";

test("buildDifyWorkflowRequest includes Dify workflow inputs and config", () => {
  const request = buildDifyWorkflowRequest(
    {
      title: "Studio Session",
      durationSeconds: 94,
      uploader: "Dance Lab",
      webpageUrl: "https://www.youtube.com/watch?v=abc123",
    },
    [
      {
        youtubeUrl: "https://www.youtube.com/watch?v=xyz789",
        style: "hip-hop",
        tempo: 122,
      },
    ],
    {
      baseUrl: "https://api.dify.ai",
      apiKey: "dify-secret",
      user: "dance-agent-ai",
    },
  );

  assert.equal(request.url, "https://api.dify.ai/v1/workflows/run");
  assert.equal(request.init.method, "POST");
  assert.deepEqual(request.init.headers, {
    Authorization: "Bearer dify-secret",
    "Content-Type": "application/json",
  });

  const body = JSON.parse(String(request.init.body)) as {
    inputs: Record<string, unknown>;
    response_mode: string;
    user: string;
  };

  assert.equal(body.response_mode, "blocking");
  assert.equal(body.user, "dance-agent-ai");
  assert.equal(body.inputs.video_metadata, JSON.stringify({
    title: "Studio Session",
    durationSeconds: 94,
    uploader: "Dance Lab",
    webpageUrl: "https://www.youtube.com/watch?v=abc123",
  }));
  assert.equal(body.inputs.similar_memories, JSON.stringify([
    {
      youtubeUrl: "https://www.youtube.com/watch?v=xyz789",
      style: "hip-hop",
      tempo: 122,
    },
  ]));
  assert.equal("reasoning_model" in body.inputs, false);
});

test("buildDifyWorkflowRequest tolerates Dify base URLs that already include /v1", () => {
  const request = buildDifyWorkflowRequest(
    {
      title: "Studio Session",
      durationSeconds: 94,
      uploader: "Dance Lab",
      webpageUrl: "https://www.youtube.com/watch?v=abc123",
    },
    [],
    {
      baseUrl: "https://api.dify.ai/v1",
      apiKey: "dify-secret",
      user: "dance-agent-ai",
    },
  );

  assert.equal(request.url, "https://api.dify.ai/v1/workflows/run");
});

test("parseAnalysisResponse accepts strict dance analysis JSON", () => {
  const analysis = parseAnalysisResponse(
    JSON.stringify({
      style: "hip-hop",
      tempo: 122,
      confidence: 0.91,
      summary: "Fast footwork with strong upper-body accents.",
      suggestedTags: ["hip-hop", "fast"],
    }),
  );

  const expected: DanceAnalysis = {
    style: "hip-hop",
    tempo: 122,
    confidence: 0.91,
    summary: "Fast footwork with strong upper-body accents.",
    suggestedTags: ["hip-hop", "fast"],
  };

  assert.deepEqual(analysis, expected);
});

test("parseAnalysisResponse rejects malformed analysis JSON", () => {
  assert.throws(() => {
    parseAnalysisResponse(
      JSON.stringify({
        style: "hip-hop",
        tempo: "fast",
        confidence: 2,
      }),
    );
  }, /Invalid dance analysis response/);
});
