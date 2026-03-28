export type HydraConfig = {
  baseUrl: string;
  apiKey: string;
  tenantId: string;
  subTenantId: string;
};

export type DanceMemoryInput = {
  youtubeUrl: string;
  style: string;
  tempo: number;
  motionData: unknown;
};

export type HydraAddMemoryItem = {
  id: string;
  title: string;
  status: string;
  infer: boolean;
  error: string | null;
};

export type HydraAddMemoryResponse = {
  success: boolean;
  message: string;
  results: HydraAddMemoryItem[];
  successCount: number;
  failedCount: number;
};

export type HydraSimilarDance = {
  id: string;
  title: string;
  youtubeUrl: string;
  style?: string;
  tempo?: number;
  summary?: string;
  score?: number;
};

export type HydraRequest = {
  url: string;
  init: RequestInit;
};

const normalizeBaseUrl = (value: string) => value.replace(/\/$/, "");

const isNonEmptyString = (value: unknown): value is string => {
  return typeof value === "string" && value.trim().length > 0;
};

const toNumber = (value: unknown): number | undefined => {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }

  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);

    if (Number.isFinite(parsed)) {
      return parsed;
    }
  }

  return undefined;
};

const getObject = (value: unknown): Record<string, unknown> | null => {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return null;
  }

  return value as Record<string, unknown>;
};

const readText = (value: unknown): string | undefined => {
  return isNonEmptyString(value) ? value : undefined;
};

const readMetadataField = (value: unknown, field: string): unknown => {
  const record = getObject(value);

  if (!record) {
    return undefined;
  }

  return record[field];
};

const readStringFromMetadata = (value: unknown, field: string): string | undefined => {
  const direct = readMetadataField(value, field);
  return readText(direct);
};

const readNumberFromMetadata = (value: unknown, field: string): number | undefined => {
  const direct = readMetadataField(value, field);
  return toNumber(direct);
};

export const loadHydraConfig = (env: NodeJS.ProcessEnv = process.env): HydraConfig => {
  const apiKey = env.HYDRADB_API_KEY;
  const tenantId = env.HYDRADB_TENANT_ID;
  const subTenantId = env.HYDRADB_SUB_TENANT_ID ?? "";
  const baseUrl = env.HYDRADB_BASE_URL ?? "https://api.hydradb.com";

  if (!apiKey) {
    throw new Error("HYDRADB_API_KEY is required");
  }

  if (!tenantId) {
    throw new Error("HYDRADB_TENANT_ID is required");
  }

  return {
    baseUrl,
    apiKey,
    tenantId,
    subTenantId,
  };
};

export const buildHydraAddMemoryRequest = (
  input: DanceMemoryInput,
  config: HydraConfig,
): HydraRequest => {
  const payload = {
    memories: [
      {
        text: JSON.stringify(
          {
            youtubeUrl: input.youtubeUrl,
            style: input.style,
            tempo: input.tempo,
            motionData: input.motionData,
          },
          null,
          2,
        ),
        infer: false,
        user_name: "DanceAgent AI",
        custom_instructions: "Store this dance memory for future recall.",
      },
    ],
    tenant_id: config.tenantId,
    sub_tenant_id: config.subTenantId,
    upsert: true,
  };

  return {
    url: `${normalizeBaseUrl(config.baseUrl)}/memories/add_memory`,
    init: {
      method: "POST",
      headers: {
        Authorization: `Bearer ${config.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    },
  };
};

export const normalizeHydraAddMemoryResponse = (value: unknown): HydraAddMemoryResponse => {
  const record = getObject(value);

  if (!record) {
    throw new Error("Invalid HydraDB add-memory response");
  }

  const results = Array.isArray(record.results)
    ? record.results
        .map((item) => getObject(item))
        .filter((item): item is Record<string, unknown> => item !== null)
        .map((item) => ({
          id: String(item.id ?? ""),
          title: String(item.title ?? ""),
          status: String(item.status ?? ""),
          infer: Boolean(item.infer ?? false),
          error: item.error == null ? null : String(item.error),
        }))
    : [];

  return {
    success: Boolean(record.success ?? false),
    message: String(record.message ?? ""),
    results,
    successCount: toNumber(record.success_count) ?? 0,
    failedCount: toNumber(record.failed_count) ?? 0,
  };
};

export const saveDanceMemory = async (
  input: DanceMemoryInput,
  config: HydraConfig = loadHydraConfig(),
  fetchImpl: typeof fetch = fetch,
): Promise<HydraAddMemoryResponse> => {
  const request = buildHydraAddMemoryRequest(input, config);
  const response = await fetchImpl(request.url, request.init);

  if (!response.ok) {
    throw new Error(`HydraDB add_memory failed with status ${response.status}`);
  }

  return normalizeHydraAddMemoryResponse(await response.json());
};

export type HydraRecallRequest = HydraRequest;

export const buildHydraRecallRequest = (
  query: string,
  config: HydraConfig,
  options: {
    maxResults?: number;
    mode?: "fast" | "thinking";
    alpha?: number | "auto";
    recencyBias?: number;
  } = {},
): HydraRecallRequest => {
  const payload = {
    tenant_id: config.tenantId,
    sub_tenant_id: config.subTenantId,
    query,
    max_results: options.maxResults ?? 10,
    mode: options.mode ?? "thinking",
    alpha: options.alpha ?? 0.8,
    recency_bias: options.recencyBias ?? 0,
    search_forceful_relations: true,
  };

  return {
    url: `${normalizeBaseUrl(config.baseUrl)}/recall/recall_preferences`,
    init: {
      method: "POST",
      headers: {
        Authorization: `Bearer ${config.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    },
  };
};

const mergeSimilarDance = (existing: HydraSimilarDance | undefined, next: Partial<HydraSimilarDance>): HydraSimilarDance => {
  if (!existing) {
    return {
      id: next.id ?? "",
      title: next.title ?? "",
      youtubeUrl: next.youtubeUrl ?? "",
      style: next.style,
      tempo: next.tempo,
      summary: next.summary,
      score: next.score,
    };
  }

  return {
    id: existing.id || next.id || "",
    title: existing.title || next.title || "",
    youtubeUrl: existing.youtubeUrl || next.youtubeUrl || "",
    style: existing.style ?? next.style,
    tempo: existing.tempo ?? next.tempo,
    summary: existing.summary ?? next.summary,
    score: existing.score ?? next.score,
  };
};

const normalizeHydraSimilarDance = (value: unknown): Partial<HydraSimilarDance> => {
  const record = getObject(value);

  if (!record) {
    return {};
  }

  const metadata =
    getObject(record.document_metadata) ??
    getObject(record.tenant_metadata) ??
    getObject(record.metadata) ??
    {};
  const chunkMetadata = getObject(record.metadata) ?? {};
  const combinedMetadata = { ...metadata, ...chunkMetadata };
  const sourceId = readText(record.source_id);

  return {
    id: sourceId ?? readText(record.id) ?? readText(record.chunk_id),
    title: readText(record.title) ?? readText(record.name) ?? readText(record.id) ?? "",
    youtubeUrl:
      readStringFromMetadata(combinedMetadata, "youtubeUrl") ??
      readStringFromMetadata(combinedMetadata, "youtube_url") ??
      readText(record.url) ??
      readStringFromMetadata(record, "url") ??
      "",
    style:
      readStringFromMetadata(combinedMetadata, "style") ??
      readStringFromMetadata(combinedMetadata, "danceStyle") ??
      readStringFromMetadata(combinedMetadata, "dance_style"),
    tempo:
      readNumberFromMetadata(combinedMetadata, "tempo") ??
      readNumberFromMetadata(combinedMetadata, "bpm"),
    summary:
      readText(record.description) ??
      readText(record.text) ??
      readText(record.summary),
    score: toNumber(record.score),
  };
};

export const normalizeHydraRecallResponse = (value: unknown): HydraSimilarDance[] => {
  const record = getObject(value);

  if (!record) {
    return [];
  }

  const items = [
    ...(Array.isArray(record.sources) ? record.sources : []),
    ...(Array.isArray(record.chunks) ? record.chunks : []),
  ];

  const merged = new Map<string, HydraSimilarDance>();

  for (const item of items) {
    const candidate = normalizeHydraSimilarDance(item);
    const record = getObject(item);
    const key =
      candidate.id ||
      readText(record?.source_id) ||
      candidate.youtubeUrl ||
      candidate.title;

    if (!key) {
      continue;
    }

    merged.set(key, mergeSimilarDance(merged.get(key), candidate));
  }

  return [...merged.values()];
};

export const getSimilarDance = async (
  query: string,
  config: HydraConfig = loadHydraConfig(),
  fetchImpl: typeof fetch = fetch,
): Promise<HydraSimilarDance[]> => {
  const request = buildHydraRecallRequest(query, config);
  const response = await fetchImpl(request.url, request.init);

  if (!response.ok) {
    throw new Error(`HydraDB recall failed with status ${response.status}`);
  }

  return normalizeHydraRecallResponse(await response.json());
};
