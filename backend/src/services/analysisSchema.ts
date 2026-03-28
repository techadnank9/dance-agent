export type DanceAnalysis = {
  style: string;
  tempo: number;
  confidence: number;
  summary: string;
  suggestedTags: string[];
};

const isNonEmptyString = (value: unknown): value is string => {
  return typeof value === "string" && value.trim().length > 0;
};

const isTagList = (value: unknown): value is string[] => {
  return Array.isArray(value) && value.every((tag) => isNonEmptyString(tag));
};

export const parseDanceAnalysis = (value: unknown): DanceAnalysis => {
  const candidate = typeof value === "string" ? JSON.parse(value) : value;
  const record = candidate as Record<string, unknown> | null;

  if (
    !record ||
    typeof candidate !== "object" ||
    !isNonEmptyString(record.style) ||
    typeof record.tempo !== "number" ||
    !Number.isFinite(record.tempo) ||
    typeof record.confidence !== "number" ||
    !Number.isFinite(record.confidence) ||
    record.confidence < 0 ||
    record.confidence > 1 ||
    !isNonEmptyString(record.summary) ||
    !isTagList(record.suggestedTags)
  ) {
    throw new Error("Invalid dance analysis response");
  }

  return {
    style: record.style,
    tempo: record.tempo,
    confidence: record.confidence,
    summary: record.summary,
    suggestedTags: record.suggestedTags,
  };
};
