import assert from "node:assert/strict";
import test from "node:test";

import { processDance } from "./processDance.ts";

test("processDance recalls similar dances before analysis and stores the result", async () => {
  const calls: string[] = [];
  const logs: string[] = [];

  const result = await processDance(
    {
      jobId: "job_123",
      youtubeUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
    },
    {
      validateYouTubeUrl: () => true,
      downloadYoutubeVideo: async () => ({
        metadata: {
          id: "abc123",
          title: "Studio Session",
          durationSeconds: 94,
          uploader: "Dance Lab",
          webpageUrl: "https://www.youtube.com/watch?v=abc123",
        },
        paths: {
          workspaceDir: "/tmp/jobs/job_123",
          videoFile: "/tmp/jobs/job_123/abc123.mp4",
          metadataFile: "/tmp/jobs/job_123/abc123.json",
        },
      }),
      loadHydraConfig: () => ({
        baseUrl: "https://api.hydradb.com",
        apiKey: "hydra-secret",
        tenantId: "tenant-1234",
        subTenantId: "sub-4567",
      }),
      getSimilarDance: async (query) => {
        calls.push(`recall:${query}`);
        return [
          {
            id: "mem-1",
            title: "Dance memory",
            youtubeUrl: "https://www.youtube.com/watch?v=xyz789",
            style: "hip-hop",
            tempo: 122,
          },
        ];
      },
      buildAnalysisConfig: () => ({
        baseUrl: "https://api.dify.ai",
        apiKey: "dify-secret",
        user: "dance-agent-ai",
      }),
      requestDanceAnalysis: async (_metadata, similarMemories) => {
        calls.push(`analyze:${similarMemories.length}`);
        assert.equal(similarMemories[0].style, "hip-hop");

        return {
          style: "hip-hop",
          tempo: 122,
          confidence: 0.91,
          summary: "Fast upper-body accents.",
          suggestedTags: ["hip-hop", "fast"],
        };
      },
      extractPose: async () => ({
        fps: 24,
        frames: [
          {
            timestampMs: 0,
            keypoints: [],
          },
        ],
      }),
      mapPoseToMixamoMotion: () => ({
        fps: 24,
        frames: [
          {
            mixamorigHips: { rotation: [0, 0, 0] },
            mixamorigSpine: { rotation: [0, 0, 0] },
            mixamorigLeftArm: { rotation: [0, 0, 0] },
            mixamorigRightArm: { rotation: [0, 0, 0] },
            mixamorigLeftForeArm: { rotation: [0, 0, 0] },
            mixamorigRightForeArm: { rotation: [0, 0, 0] },
            mixamorigLeftUpLeg: { rotation: [0, 0, 0] },
            mixamorigRightUpLeg: { rotation: [0, 0, 0] },
          },
        ],
      }),
      saveDanceMemory: async (input) => {
        calls.push(`save:${input.style}:${input.tempo}`);

        assert.equal(input.youtubeUrl, "https://www.youtube.com/watch?v=dQw4w9WgXcQ");
        assert.equal((input.motionData as { fps: number }).fps, 24);

        return {
          success: true,
          message: "queued",
          results: [
            {
              id: "mem-2",
              title: "DanceAgent AI memory",
              status: "queued",
              infer: false,
              error: null,
            },
          ],
          successCount: 1,
          failedCount: 0,
        };
      },
      logger: {
        info: (message) => {
          logs.push(message);
        },
        error: (message) => {
          logs.push(message);
        },
      },
    },
  );

  assert.deepEqual(calls, [
    "recall:Studio Session Dance Lab 94 BPM",
    "analyze:1",
    "save:hip-hop:122",
  ]);
  assert.deepEqual(logs, [
    "[DanceAgent AI][job_123] Validating YouTube URL",
    "[DanceAgent AI][job_123] Downloading YouTube video",
    "[DanceAgent AI][job_123] YouTube download complete: Studio Session",
    "[DanceAgent AI][job_123] Loading HydraDB configuration",
    "[DanceAgent AI][job_123] Looking up similar dances in HydraDB",
    "[DanceAgent AI][job_123] HydraDB recall complete: 1 similar dances",
    "[DanceAgent AI][job_123] Sending metadata to Dify for analysis",
    "[DanceAgent AI][job_123] Dify analysis complete: style=hip-hop tempo=122",
    "[DanceAgent AI][job_123] Extracting pose with MediaPipe",
    "[DanceAgent AI][job_123] Pose extraction complete: 1 frames",
    "[DanceAgent AI][job_123] Mapping pose data to Mixamo motion",
    "[DanceAgent AI][job_123] Motion mapping complete: 1 frames",
    "[DanceAgent AI][job_123] Saving dance memory to HydraDB",
    "[DanceAgent AI][job_123] HydraDB save complete",
    "[DanceAgent AI][job_123] Dance processing complete",
  ]);
  assert.equal(result.similarMemories[0].youtubeUrl, "https://www.youtube.com/watch?v=xyz789");
  assert.equal(result.memory.success, true);
});
