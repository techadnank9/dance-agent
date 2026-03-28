import { execFile } from "node:child_process";
import fs from "node:fs/promises";
import path from "node:path";
import { promisify } from "node:util";

import { ensureDirectory } from "./files.ts";

const execFileAsync = promisify(execFile);

export type FrameExtractionResult = {
  framesDir: string;
  fps: number;
  framePaths: string[];
};

export type FrameExtractionOptions = {
  fps?: number;
};

export const buildFramesDirectory = (workspaceDir: string) => path.join(workspaceDir, "frames");

export const buildFramePattern = (framesDir: string) => path.join(framesDir, "frame-%06d.png");

export const listExtractedFrames = async (framesDir: string) => {
  const entries = await fs.readdir(framesDir);
  return entries
    .filter((entry) => entry.endsWith(".png"))
    .sort()
    .map((entry) => path.join(framesDir, entry));
};

export const extractVideoFrames = async (
  videoFile: string,
  workspaceDir: string,
  options: FrameExtractionOptions = {},
): Promise<FrameExtractionResult> => {
  const fps = options.fps ?? 24;
  const framesDir = buildFramesDirectory(workspaceDir);
  const pattern = buildFramePattern(framesDir);

  await ensureDirectory(framesDir);
  await execFileAsync("ffmpeg", [
    "-y",
    "-i",
    videoFile,
    "-vf",
    `fps=${fps}`,
    pattern,
  ]);

  return {
    framesDir,
    fps,
    framePaths: await listExtractedFrames(framesDir),
  };
};
