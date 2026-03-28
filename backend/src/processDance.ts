import path from "node:path";

import { buildAnalysisConfig, requestDanceAnalysis } from "./dify.ts";
import { createYoutubeDownloadJob, downloadYoutubeVideo, validateYouTubeUrl } from "./services/youtube.ts";

export type ProcessDanceInput = {
  jobId: string;
  youtubeUrl: string;
};

export const processDance = async ({ jobId, youtubeUrl }: ProcessDanceInput) => {
  if (!validateYouTubeUrl(youtubeUrl)) {
    throw new Error("Invalid YouTube URL");
  }

  const workspaceDir = path.join(process.cwd(), "tmp", createYoutubeDownloadJob(jobId));
  const result = await downloadYoutubeVideo(youtubeUrl, workspaceDir);
  const analysis = await requestDanceAnalysis(
    {
      title: result.metadata.title,
      durationSeconds: result.metadata.durationSeconds,
      uploader: result.metadata.uploader,
      webpageUrl: result.metadata.webpageUrl,
    },
    [],
    buildAnalysisConfig(),
  );

  return {
    jobId,
    youtubeUrl,
    workspaceDir,
    metadata: result.metadata,
    paths: result.paths,
    analysis,
  };
};
