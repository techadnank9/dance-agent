import path from "node:path";

import { buildAnalysisConfig, requestDanceAnalysis } from "./dify.ts";
import { getSimilarDance, loadHydraConfig, saveDanceMemory } from "./hydra.ts";
import { createYoutubeDownloadJob, downloadYoutubeVideo, validateYouTubeUrl } from "./services/youtube.ts";

export type ProcessDanceInput = {
  jobId: string;
  youtubeUrl: string;
};

export type ProcessDanceDependencies = {
  validateYouTubeUrl?: typeof validateYouTubeUrl;
  downloadYoutubeVideo?: typeof downloadYoutubeVideo;
  getSimilarDance?: typeof getSimilarDance;
  requestDanceAnalysis?: typeof requestDanceAnalysis;
  saveDanceMemory?: typeof saveDanceMemory;
  loadHydraConfig?: typeof loadHydraConfig;
  buildAnalysisConfig?: typeof buildAnalysisConfig;
};

export const processDance = async (
  { jobId, youtubeUrl }: ProcessDanceInput,
  dependencies: ProcessDanceDependencies = {},
) => {
  const validate = dependencies.validateYouTubeUrl ?? validateYouTubeUrl;
  const download = dependencies.downloadYoutubeVideo ?? downloadYoutubeVideo;
  const findSimilar = dependencies.getSimilarDance ?? getSimilarDance;
  const analyze = dependencies.requestDanceAnalysis ?? requestDanceAnalysis;
  const saveMemory = dependencies.saveDanceMemory ?? saveDanceMemory;
  const readHydraConfig = dependencies.loadHydraConfig ?? loadHydraConfig;
  const readAnalysisConfig = dependencies.buildAnalysisConfig ?? buildAnalysisConfig;

  if (!validate(youtubeUrl)) {
    throw new Error("Invalid YouTube URL");
  }

  const workspaceDir = path.join(process.cwd(), "tmp", createYoutubeDownloadJob(jobId));
  const result = await download(youtubeUrl, workspaceDir);
  const hydraConfig = readHydraConfig();
  const similarMemories = await findSimilar(
    `${result.metadata.title} ${result.metadata.uploader} ${result.metadata.durationSeconds} BPM`,
    hydraConfig,
  );
  const analysisMemories = similarMemories.map((memory) => ({
    youtubeUrl: memory.youtubeUrl,
    style: memory.style ?? "unknown",
    tempo: memory.tempo ?? 0,
  }));
  const analysis = await analyze(
    {
      title: result.metadata.title,
      durationSeconds: result.metadata.durationSeconds,
      uploader: result.metadata.uploader,
      webpageUrl: result.metadata.webpageUrl,
    },
    analysisMemories,
    readAnalysisConfig(),
  );
  const memory = await saveMemory(
    {
      youtubeUrl,
      style: analysis.style,
      tempo: analysis.tempo,
      motionData: {
        workspaceDir,
        videoFile: result.paths.videoFile,
      },
    },
    hydraConfig,
  );

  return {
    jobId,
    youtubeUrl,
    workspaceDir,
    metadata: result.metadata,
    paths: result.paths,
    similarMemories,
    analysis,
    memory,
  };
};
