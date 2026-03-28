import assert from "node:assert/strict";
import test from "node:test";

import { mapPoseToMixamoMotion } from "./motionMapping.ts";

test("mapPoseToMixamoMotion preserves frame count and emits mixamorig bones", () => {
  const motion = mapPoseToMixamoMotion({
    fps: 24,
    frames: [
      {
        timestampMs: 0,
        keypoints: Array.from({ length: 33 }, (_, index) => ({
          x: index / 100,
          y: index / 120,
          z: index / 150,
          visibility: 0.95,
        })),
      },
      {
        timestampMs: 42,
        keypoints: Array.from({ length: 33 }, (_, index) => ({
          x: index / 90,
          y: index / 110,
          z: index / 140,
          visibility: 0.9,
        })),
      },
    ],
  });

  assert.equal(motion.fps, 24);
  assert.equal(motion.frames.length, 2);
  assert.ok(motion.frames[0].mixamorigHips);
  assert.ok(motion.frames[0].mixamorigSpine);
  assert.ok(motion.frames[0].mixamorigLeftArm);
  assert.ok(motion.frames[0].mixamorigRightArm);
});

test("mapPoseToMixamoMotion falls back to neutral rotations when landmarks are missing", () => {
  const motion = mapPoseToMixamoMotion({
    fps: 24,
    frames: [
      {
        timestampMs: 0,
        keypoints: [],
      },
    ],
  });

  assert.deepEqual(motion.frames[0].mixamorigHips.rotation, [0, 0, 0]);
  assert.deepEqual(motion.frames[0].mixamorigSpine.rotation, [0, 0, 0]);
  assert.deepEqual(motion.frames[0].mixamorigLeftArm.rotation, [0, 0, 0]);
});
