import { parseDanceAnalysis, type DanceAnalysis } from "./services/analysisSchema.ts";
import { loadGmiConfig, type GmiConfig } from "./services/gmi.ts";

export type { DanceAnalysis } from "./services/analysisSchema.ts";

export type VideoMetadata = {
  title: string;
  durationSeconds: number;
  uploader: string;
  webpageUrl: string;
};

export type SimilarMemory = {
  youtubeUrl: string;
  style: string;
  tempo: number;
};

export type DifyConfig = {
  baseUrl: string;
  apiKey: string;
  user: string;
  gmi?: Pick<GmiConfig, "baseUrl" | "model">;
};

export type DifyWorkflowRequest = {
  url: string;
  init: RequestInit;
};

export const buildAnalysisConfig = (env: NodeJS.ProcessEnv = process.env): DifyConfig => {
  const dify = loadDifyConfig(env);

  try {
    const gmi = loadGmiConfig(env);
    return {
      ...dify,
      gmi: {
        baseUrl: gmi.baseUrl,
        model: gmi.model,
      },
    };
  } catch {
    return dify;
  }
};

const normalizeBaseUrl = (value: string) => value.replace(/\/$/, "");

const isNonEmptyString = (value: unknown): value is string => {
  return typeof value === "string" && value.trim().length > 0;
};

export const loadDifyConfig = (env: NodeJS.ProcessEnv = process.env): DifyConfig => {
  const baseUrl = env.DIFY_BASE_URL;
  const apiKey = env.DIFY_API_KEY;
  const user = env.DIFY_USER ?? "dance-agent-ai";

  if (!baseUrl) {
    throw new Error("DIFY_BASE_URL is required");
  }

  if (!apiKey) {
    throw new Error("DIFY_API_KEY is required");
  }

  return {
    baseUrl,
    apiKey,
    user,
  };
};

export const buildDifyWorkflowRequest = (
  videoMetadata: VideoMetadata,
  similarMemories: SimilarMemory[],
  config: DifyConfig,
): DifyWorkflowRequest => {
  const body = {
    response_mode: "blocking",
    user: config.user,
    inputs: {
      video_metadata: videoMetadata,
      similar_memories: similarMemories,
      reasoning_model: config.gmi ?? null,
    },
  };

  return {
    url: `${normalizeBaseUrl(config.baseUrl)}/v1/workflows/run`,
    init: {
      method: "POST",
      headers: {
        Authorization: `Bearer ${config.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    },
  };
};

const extractAnalysisCandidate = (value: unknown): unknown => {
  if (typeof value === "string") {
    try {
      return JSON.parse(value);
    } catch {
      throw new Error("Invalid dance analysis response");
    }
  }

  if (!value || typeof value !== "object") {
    return value;
  }

  const record = value as Record<string, unknown>;

  if (record.outputs) {
    const outputs = record.outputs as Record<string, unknown>;
    return (
      outputs.analysis ??
      outputs.result ??
      outputs.text ??
      outputs
    );
  }

  if (record.data && typeof record.data === "object") {
    const data = record.data as Record<string, unknown>;
    if (data.outputs && typeof data.outputs === "object") {
      const outputs = data.outputs as Record<string, unknown>;
      return outputs.analysis ?? outputs.result ?? outputs.text ?? outputs;
    }
  }

  if ("answer" in record) {
    return record.answer;
  }

  return value;
};

export const parseAnalysisResponse = (value: unknown): DanceAnalysis => {
  try {
    return parseDanceAnalysis(extractAnalysisCandidate(value));
  } catch (error) {
    if (error instanceof Error && error.message === "Invalid dance analysis response") {
      throw error;
    }

    throw new Error("Invalid dance analysis response");
  }
};

export const requestDanceAnalysis = async (
  videoMetadata: VideoMetadata,
  similarMemories: SimilarMemory[],
  config: DifyConfig = buildAnalysisConfig(),
  fetchImpl: typeof fetch = fetch,
): Promise<DanceAnalysis> => {
  const request = buildDifyWorkflowRequest(videoMetadata, similarMemories, config);
  const response = await fetchImpl(request.url, request.init);

  if (!response.ok) {
    throw new Error(`Dify workflow request failed with status ${response.status}`);
  }

  const payload = (await response.json()) as unknown;
  return parseAnalysisResponse(payload);
};
