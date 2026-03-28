import { execFile } from "node:child_process";
import fs from "node:fs/promises";
import path from "node:path";
import { promisify } from "node:util";

import { extractVideoFrames, type FrameExtractionResult } from "./services/frames.ts";

const execFileAsync = promisify(execFile);

export type PoseKeypoint = {
  x: number;
  y: number;
  z: number;
  visibility: number;
};

export type PoseFrame = {
  timestampMs: number;
  keypoints: PoseKeypoint[];
};

export type PoseData = {
  fps: number;
  frames: PoseFrame[];
};

export type ExtractPoseInput = {
  videoFile: string;
  workspaceDir: string;
};

export type PoseDependencies = {
  extractVideoFrames?: (
    videoFile: string,
    workspaceDir: string,
  ) => Promise<FrameExtractionResult>;
  runPoseScript?: (framesDir: string, outputPath: string, fps: number) => Promise<PoseData>;
};

const isPoseKeypoint = (value: unknown): value is PoseKeypoint => {
  if (!value || typeof value !== "object") {
    return false;
  }

  const keypoint = value as Record<string, unknown>;
  return ["x", "y", "z", "visibility"].every((field) => typeof keypoint[field] === "number");
};

const normalizePoseData = (value: unknown): PoseData => {
  if (!value || typeof value !== "object") {
    throw new Error("Invalid pose extraction response");
  }

  const record = value as Record<string, unknown>;
  if (typeof record.fps !== "number" || !Array.isArray(record.frames)) {
    throw new Error("Invalid pose extraction response");
  }

  return {
    fps: record.fps,
    frames: record.frames.map((frame, index) => {
      if (!frame || typeof frame !== "object") {
        throw new Error(`Invalid pose frame at index ${index}`);
      }

      const frameRecord = frame as Record<string, unknown>;
      if (typeof frameRecord.timestampMs !== "number" || !Array.isArray(frameRecord.keypoints)) {
        throw new Error(`Invalid pose frame at index ${index}`);
      }

      const keypoints = frameRecord.keypoints.filter(isPoseKeypoint);
      return {
        timestampMs: frameRecord.timestampMs,
        keypoints,
      };
    }),
  };
};

const readPoseJson = async (outputPath: string) => {
  const payload = await fs.readFile(outputPath, "utf8");
  return normalizePoseData(JSON.parse(payload));
};

const defaultRunPoseScript = async (framesDir: string, outputPath: string, fps: number) => {
  const scriptPath = path.join(process.cwd(), "scripts", "extract_pose.py");

  await execFileAsync("python3", [scriptPath, "--frames-dir", framesDir, "--output", outputPath, "--fps", String(fps)]);

  return readPoseJson(outputPath);
};

export const extractPose = async (
  input: ExtractPoseInput,
  dependencies: PoseDependencies = {},
): Promise<PoseData> => {
  const extractFrames = dependencies.extractVideoFrames ?? extractVideoFrames;
  const runPoseScript = dependencies.runPoseScript ?? defaultRunPoseScript;
  const extractedFrames = await extractFrames(input.videoFile, input.workspaceDir);

  if (extractedFrames.framePaths.length === 0) {
    throw new Error("Pose extraction requires at least one extracted frame");
  }

  const outputPath = path.join(input.workspaceDir, "pose.json");
  const pose = await runPoseScript(extractedFrames.framesDir, outputPath, extractedFrames.fps);

  if (pose.frames.length === 0) {
    throw new Error("Pose extraction returned no pose frames");
  }

  return pose;
};
