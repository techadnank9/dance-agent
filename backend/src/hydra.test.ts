import assert from "node:assert/strict";
import test from "node:test";

import {
  buildHydraAddMemoryRequest,
  buildHydraRecallRequest,
  normalizeHydraAddMemoryResponse,
  normalizeHydraRecallResponse,
  saveDanceMemory,
  getSimilarDance,
} from "./hydra.ts";

test("buildHydraAddMemoryRequest targets the memory ingestion endpoint", () => {
  const request = buildHydraAddMemoryRequest(
    {
      youtubeUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
      style: "hip-hop",
      tempo: 122,
      motionData: { frames: 32 },
    },
    {
      baseUrl: "https://api.hydradb.com",
      apiKey: "hydra-secret",
      tenantId: "tenant-1234",
      subTenantId: "sub-4567",
    },
  );

  assert.equal(request.url, "https://api.hydradb.com/memories/add_memory");
  assert.equal(request.init.method, "POST");
  assert.deepEqual(request.init.headers, {
    Authorization: "Bearer hydra-secret",
    "Content-Type": "application/json",
  });

  const body = JSON.parse(String(request.init.body)) as {
    memories: Array<Record<string, unknown>>;
    tenant_id: string;
    sub_tenant_id: string;
    upsert: boolean;
  };

  assert.equal(body.tenant_id, "tenant-1234");
  assert.equal(body.sub_tenant_id, "sub-4567");
  assert.equal(body.upsert, true);
  assert.equal(body.memories.length, 1);
  assert.equal(body.memories[0].infer, false);
  assert.equal(body.memories[0].user_name, "DanceAgent AI");
  const memoryText = JSON.parse(String(body.memories[0].text)) as {
    youtubeUrl: string;
    style: string;
    tempo: number;
    motionData: { frames: number };
  };

  assert.equal(memoryText.youtubeUrl, "https://www.youtube.com/watch?v=dQw4w9WgXcQ");
  assert.equal(memoryText.style, "hip-hop");
  assert.equal(memoryText.tempo, 122);
  assert.deepEqual(memoryText.motionData, { frames: 32 });
  assert.match(String(body.memories[0].custom_instructions), /dance memory/i);
});

test("normalizeHydraAddMemoryResponse converts snake_case fields to camelCase", () => {
  const response = normalizeHydraAddMemoryResponse({
    success: true,
    message: "Memories queued for ingestion successfully",
    results: [
      {
        id: "abc123",
        title: "Dance memory",
        status: "queued",
        infer: false,
        error: null,
      },
    ],
    success_count: 1,
    failed_count: 0,
  });

  assert.deepEqual(response, {
    success: true,
    message: "Memories queued for ingestion successfully",
    results: [
      {
        id: "abc123",
        title: "Dance memory",
        status: "queued",
        infer: false,
        error: null,
      },
    ],
    successCount: 1,
    failedCount: 0,
  });
});

test("buildHydraRecallRequest targets the recall preferences endpoint", () => {
  const request = buildHydraRecallRequest(
    "fast hip-hop dance with upper-body hits",
    {
      baseUrl: "https://api.hydradb.com",
      apiKey: "hydra-secret",
      tenantId: "tenant-1234",
      subTenantId: "sub-4567",
    },
  );

  assert.equal(request.url, "https://api.hydradb.com/recall/recall_preferences");
  const body = JSON.parse(String(request.init.body)) as {
    tenant_id: string;
    sub_tenant_id: string;
    query: string;
    mode: string;
    alpha: number;
    recency_bias: number;
  };

  assert.equal(body.tenant_id, "tenant-1234");
  assert.equal(body.sub_tenant_id, "sub-4567");
  assert.equal(body.query, "fast hip-hop dance with upper-body hits");
  assert.equal(body.mode, "thinking");
  assert.equal(body.alpha, 0.8);
  assert.equal(body.recency_bias, 0);
});

test("normalizeHydraRecallResponse flattens source and chunk results", () => {
  const response = normalizeHydraRecallResponse({
    chunks: [
      {
        id: "chunk-1",
        score: 0.9,
        text: "Fast hip-hop with strong arm accents.",
        source_id: "mem-1",
        title: "Dance memory",
        url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
        document_metadata: {
          style: "hip-hop",
          tempo: 122,
        },
      },
    ],
    sources: [
      {
        id: "mem-1",
        title: "Dance memory",
        type: "memory",
        description: "Fast hip-hop with strong arm accents.",
        url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
        tenant_metadata: {},
        document_metadata: {
          style: "hip-hop",
          tempo: 122,
          motionData: { frames: 32 },
        },
      },
    ],
  });

  assert.deepEqual(response, [
    {
      id: "mem-1",
      title: "Dance memory",
      youtubeUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
      style: "hip-hop",
      tempo: 122,
      summary: "Fast hip-hop with strong arm accents.",
      score: 0.9,
    },
  ]);
});

test("saveDanceMemory posts to HydraDB and returns a normalized response", async () => {
  const requests: Array<{ url: RequestInfo | URL; init?: RequestInit }> = [];

  const response = await saveDanceMemory(
    {
      youtubeUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
      style: "hip-hop",
      tempo: 122,
      motionData: { frames: 32 },
    },
    {
      baseUrl: "https://api.hydradb.com",
      apiKey: "hydra-secret",
      tenantId: "tenant-1234",
      subTenantId: "sub-4567",
    },
    async (url, init) => {
      requests.push({ url, init });
      return new Response(
        JSON.stringify({
          success: true,
          message: "Memories queued for ingestion successfully",
          results: [
            {
              id: "abc123",
              title: "DanceAgent AI memory",
              status: "queued",
              infer: false,
              error: null,
            },
          ],
          success_count: 1,
          failed_count: 0,
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    },
  );

  assert.equal(requests.length, 1);
  assert.equal(String(requests[0].url), "https://api.hydradb.com/memories/add_memory");
  assert.equal(response.success, true);
  assert.equal(response.successCount, 1);
  assert.equal(response.results[0].title, "DanceAgent AI memory");
});

test("getSimilarDance posts a recall request and normalizes the response", async () => {
  const requests: Array<{ url: RequestInfo | URL; init?: RequestInit }> = [];

  const similar = await getSimilarDance(
    "fast hip-hop dance with upper-body hits",
    {
      baseUrl: "https://api.hydradb.com",
      apiKey: "hydra-secret",
      tenantId: "tenant-1234",
      subTenantId: "sub-4567",
    },
    async (url, init) => {
      requests.push({ url, init });
      return new Response(
        JSON.stringify({
          sources: [
            {
              id: "mem-1",
              title: "Dance memory",
              description: "Fast hip-hop with strong arm accents.",
              url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
              document_metadata: {
                style: "hip-hop",
                tempo: 122,
              },
            },
          ],
          chunks: [],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    },
  );

  assert.equal(requests.length, 1);
  assert.equal(String(requests[0].url), "https://api.hydradb.com/recall/recall_preferences");
  assert.equal(similar.length, 1);
  assert.equal(similar[0].style, "hip-hop");
  assert.equal(similar[0].tempo, 122);
  assert.equal(similar[0].youtubeUrl, "https://www.youtube.com/watch?v=dQw4w9WgXcQ");
});
