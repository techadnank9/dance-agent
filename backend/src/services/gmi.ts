export type GmiConfig = {
  baseUrl: string;
  apiKey: string;
  model: string;
};

export const loadGmiConfig = (env: NodeJS.ProcessEnv = process.env): GmiConfig => {
  const baseUrl = env.GMI_BASE_URL;
  const apiKey = env.GMI_API_KEY;
  const model = env.GMI_MODEL ?? "kimi";

  if (!baseUrl) {
    throw new Error("GMI_BASE_URL is required");
  }

  if (!apiKey) {
    throw new Error("GMI_API_KEY is required");
  }

  return {
    baseUrl,
    apiKey,
    model,
  };
};

export type GmiInferenceRequest = {
  url: string;
  init: RequestInit;
};

export const buildGmiInferenceRequest = (
  prompt: string,
  config: GmiConfig,
): GmiInferenceRequest => {
  return {
    url: `${config.baseUrl.replace(/\/$/, "")}/v1/chat/completions`,
    init: {
      method: "POST",
      headers: {
        Authorization: `Bearer ${config.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: config.model,
        messages: [
          {
            role: "user",
            content: prompt,
          },
        ],
        temperature: 0.2,
      }),
    },
  };
};
