import path from "node:path";

import { buildAnalysisConfig, requestDanceAnalysis } from "./dify.ts";
import { getSimilarDance, loadHydraConfig, saveDanceMemory } from "./hydra.ts";
import { extractPose } from "./pose.ts";
import { mapPoseToMixamoMotion } from "./services/motionMapping.ts";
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
  extractPose?: typeof extractPose;
  mapPoseToMixamoMotion?: typeof mapPoseToMixamoMotion;
  logger?: {
    info: (message: string) => void;
    error: (message: string) => void;
  };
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
  const detectPose = dependencies.extractPose ?? extractPose;
  const mapMotion = dependencies.mapPoseToMixamoMotion ?? mapPoseToMixamoMotion;
  const logger = dependencies.logger ?? console;
  const logInfo = (message: string) => {
    logger.info(`[DanceAgent AI][${jobId}] ${message}`);
  };
  const logError = (message: string) => {
    logger.error(`[DanceAgent AI][${jobId}] ${message}`);
  };

  try {
    logInfo("Validating YouTube URL");

    if (!validate(youtubeUrl)) {
      throw new Error("Invalid YouTube URL");
    }

    const workspaceDir = path.join(process.cwd(), "tmp", createYoutubeDownloadJob(jobId));
    logInfo("Downloading YouTube video");
    const result = await download(youtubeUrl, workspaceDir);
    logInfo(`YouTube download complete: ${result.metadata.title}`);

    logInfo("Loading HydraDB configuration");
    const hydraConfig = readHydraConfig();

    logInfo("Looking up similar dances in HydraDB");
    const similarMemories = await findSimilar(
      `${result.metadata.title} ${result.metadata.uploader} ${result.metadata.durationSeconds} BPM`,
      hydraConfig,
    );
    logInfo(`HydraDB recall complete: ${similarMemories.length} similar dances`);

    const analysisMemories = similarMemories.map((memory) => ({
      youtubeUrl: memory.youtubeUrl,
      style: memory.style ?? "unknown",
      tempo: memory.tempo ?? 0,
    }));

    logInfo("Sending metadata to Dify for analysis");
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
    logInfo(`Dify analysis complete: style=${analysis.style} tempo=${analysis.tempo}`);

    logInfo("Extracting pose with MediaPipe");
    const pose = await detectPose({
      videoFile: result.paths.videoFile,
      workspaceDir,
    });
    logInfo(`Pose extraction complete: ${pose.frames.length} frames`);

    logInfo("Mapping pose data to Mixamo motion");
    const motion = mapMotion(pose);
    logInfo(`Motion mapping complete: ${motion.frames.length} frames`);

    logInfo("Saving dance memory to HydraDB");
    const memory = await saveMemory(
      {
        youtubeUrl,
        style: analysis.style,
        tempo: analysis.tempo,
        motionData: motion,
      },
      hydraConfig,
    );
    logInfo("HydraDB save complete");

    logInfo("Dance processing complete");
    return {
      jobId,
      youtubeUrl,
      workspaceDir,
      metadata: result.metadata,
      paths: result.paths,
      similarMemories,
      analysis,
      pose,
      motion,
      memory,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown processing error";
    logError(`Dance processing failed: ${message}`);
    throw error;
  }
};
