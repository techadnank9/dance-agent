import assert from "node:assert/strict";
import test from "node:test";

import { extractPose } from "./pose.ts";

test("extractPose returns frames with normalized keypoints", async () => {
  const pose = await extractPose(
    {
      videoFile: "/tmp/demo.mp4",
      workspaceDir: "/tmp/dance-agent/job_123",
    },
    {
      extractVideoFrames: async () => ({
        framesDir: "/tmp/dance-agent/job_123/frames",
        fps: 24,
        framePaths: ["/tmp/dance-agent/job_123/frames/frame-000001.png"],
      }),
      runPoseScript: async () => ({
        fps: 24,
        frames: [
          {
            timestampMs: 0,
            keypoints: [
              { x: 0.1, y: 0.2, z: -0.1, visibility: 0.9 },
              { x: 0.3, y: 0.4, z: -0.2, visibility: 0.8 },
            ],
          },
        ],
      }),
    },
  );

  assert.equal(pose.frames.length, 1);
  assert.equal(pose.frames[0].keypoints.length, 2);
  assert.deepEqual(pose.frames[0].keypoints[0], {
    x: 0.1,
    y: 0.2,
    z: -0.1,
    visibility: 0.9,
  });
});

test("extractPose raises a typed error when no frames are produced", async () => {
  await assert.rejects(
    () =>
      extractPose(
        {
          videoFile: "/tmp/demo.mp4",
          workspaceDir: "/tmp/dance-agent/job_123",
        },
        {
          extractVideoFrames: async () => ({
            framesDir: "/tmp/dance-agent/job_123/frames",
            fps: 24,
            framePaths: [],
          }),
        },
      ),
    /Pose extraction requires at least one extracted frame/,
  );
});

test("extractPose raises a typed error when the pose script yields no pose frames", async () => {
  await assert.rejects(
    () =>
      extractPose(
        {
          videoFile: "/tmp/demo.mp4",
          workspaceDir: "/tmp/dance-agent/job_123",
        },
        {
          extractVideoFrames: async () => ({
            framesDir: "/tmp/dance-agent/job_123/frames",
            fps: 24,
            framePaths: ["/tmp/dance-agent/job_123/frames/frame-000001.png"],
          }),
          runPoseScript: async () => ({
            fps: 24,
            frames: [],
          }),
        },
      ),
    /Pose extraction returned no pose frames/,
  );
});
