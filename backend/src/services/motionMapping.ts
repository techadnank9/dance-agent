import type { PoseData, PoseKeypoint } from "../pose.ts";

type Rotation = [number, number, number];
type BoneFrame = {
  rotation: Rotation;
};

export type MotionFrame = {
  mixamorigHips: BoneFrame;
  mixamorigSpine: BoneFrame;
  mixamorigLeftArm: BoneFrame;
  mixamorigRightArm: BoneFrame;
  mixamorigLeftForeArm: BoneFrame;
  mixamorigRightForeArm: BoneFrame;
  mixamorigLeftUpLeg: BoneFrame;
  mixamorigRightUpLeg: BoneFrame;
};

export type MotionData = {
  fps: number;
  frames: MotionFrame[];
};

const NEUTRAL_ROTATION: Rotation = [0, 0, 0];

const safeKeypoint = (keypoints: PoseKeypoint[], index: number) => keypoints[index] ?? null;

const clampRotation = (value: number) => {
  if (!Number.isFinite(value)) {
    return 0;
  }

  return Math.max(-1.2, Math.min(1.2, value));
};

const vectorRotation = (from: PoseKeypoint | null, to: PoseKeypoint | null): Rotation => {
  if (!from || !to) {
    return NEUTRAL_ROTATION;
  }

  return [
    clampRotation((to.y - from.y) * 2),
    clampRotation((to.x - from.x) * 2),
    clampRotation((to.z - from.z) * 2),
  ];
};

const midpoint = (left: PoseKeypoint | null, right: PoseKeypoint | null): PoseKeypoint | null => {
  if (!left || !right) {
    return null;
  }

  return {
    x: (left.x + right.x) / 2,
    y: (left.y + right.y) / 2,
    z: (left.z + right.z) / 2,
    visibility: (left.visibility + right.visibility) / 2,
  };
};

export const mapPoseToMixamoMotion = (pose: PoseData): MotionData => {
  return {
    fps: pose.fps,
    frames: pose.frames.map((frame) => {
      const leftShoulder = safeKeypoint(frame.keypoints, 11);
      const rightShoulder = safeKeypoint(frame.keypoints, 12);
      const leftElbow = safeKeypoint(frame.keypoints, 13);
      const rightElbow = safeKeypoint(frame.keypoints, 14);
      const leftWrist = safeKeypoint(frame.keypoints, 15);
      const rightWrist = safeKeypoint(frame.keypoints, 16);
      const leftHip = safeKeypoint(frame.keypoints, 23);
      const rightHip = safeKeypoint(frame.keypoints, 24);
      const leftKnee = safeKeypoint(frame.keypoints, 25);
      const rightKnee = safeKeypoint(frame.keypoints, 26);

      const hipCenter = midpoint(leftHip, rightHip);
      const shoulderCenter = midpoint(leftShoulder, rightShoulder);

      return {
        mixamorigHips: {
          rotation: vectorRotation(hipCenter, shoulderCenter),
        },
        mixamorigSpine: {
          rotation: vectorRotation(hipCenter, shoulderCenter),
        },
        mixamorigLeftArm: {
          rotation: vectorRotation(leftShoulder, leftElbow),
        },
        mixamorigRightArm: {
          rotation: vectorRotation(rightShoulder, rightElbow),
        },
        mixamorigLeftForeArm: {
          rotation: vectorRotation(leftElbow, leftWrist),
        },
        mixamorigRightForeArm: {
          rotation: vectorRotation(rightElbow, rightWrist),
        },
        mixamorigLeftUpLeg: {
          rotation: vectorRotation(leftHip, leftKnee),
        },
        mixamorigRightUpLeg: {
          rotation: vectorRotation(rightHip, rightKnee),
        },
      };
    }),
  };
};
