import { execFile } from "node:child_process";
import { promisify } from "node:util";
import path from "node:path";

import { ensureDirectory, resolveJobWorkspace, writeJsonFile } from "./files.ts";

const execFileAsync = promisify(execFile);

export type YoutubeMetadata = {
  id: string;
  title: string;
  durationSeconds: number;
  uploader: string;
  webpageUrl: string;
};

export type DownloadPaths = {
  workspaceDir: string;
  videoFile: string;
  metadataFile: string;
};

export const validateYouTubeUrl = (value: string) => {
  try {
    const url = new URL(value);
    return (
      url.hostname === "www.youtube.com" ||
      url.hostname === "youtube.com" ||
      url.hostname === "m.youtube.com" ||
      url.hostname === "youtu.be"
    );
  } catch {
    return false;
  }
};

export const parseYoutubeMetadata = (stdout: string): YoutubeMetadata => {
  const parsed = JSON.parse(stdout) as {
    id?: string;
    title?: string;
    duration?: number;
    uploader?: string;
    webpage_url?: string;
  };

  if (!parsed.id || !parsed.title || typeof parsed.duration !== "number" || !parsed.uploader || !parsed.webpage_url) {
    throw new Error("Invalid yt-dlp metadata output");
  }

  return {
    id: parsed.id,
    title: parsed.title,
    durationSeconds: parsed.duration,
    uploader: parsed.uploader,
    webpageUrl: parsed.webpage_url,
  };
};

export const buildDownloadPaths = (workspaceDir: string, videoId: string): DownloadPaths => {
  return {
    workspaceDir,
    videoFile: path.join(workspaceDir, `${videoId}.mp4`),
    metadataFile: path.join(workspaceDir, `${videoId}.json`),
  };
};

export const fetchYoutubeMetadata = async (youtubeUrl: string) => {
  const { stdout } = await execFileAsync("yt-dlp", ["--dump-single-json", "--skip-download", youtubeUrl], {
    maxBuffer: 10 * 1024 * 1024,
  });

  return parseYoutubeMetadata(stdout);
};

export const downloadYoutubeVideo = async (youtubeUrl: string, workspaceDir: string) => {
  const metadata = await fetchYoutubeMetadata(youtubeUrl);
  const paths = buildDownloadPaths(workspaceDir, metadata.id);

  await ensureDirectory(paths.workspaceDir);
  await execFileAsync("yt-dlp", [
    "--no-playlist",
    "-f",
    "mp4/bestvideo+bestaudio/best",
    "-o",
    paths.videoFile,
    youtubeUrl,
  ]);
  await writeJsonFile(paths.metadataFile, metadata);

  return { metadata, paths };
};

export const createYoutubeDownloadJob = (jobId: string) => {
  return resolveJobWorkspace("jobs", jobId);
};
