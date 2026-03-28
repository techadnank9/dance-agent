export type JobStatus = "queued" | "processing" | "completed" | "failed";

export type JobRecord = {
  jobId: string;
  youtubeUrl: string;
  status: JobStatus;
  logs: string[];
  createdAt: string;
  updatedAt: string;
  result?: DanceResult;
  error?: string;
};

export type MotionFrame = Record<string, { rotation: [number, number, number] }>;

export type DanceResult = {
  jobId: string;
  youtubeUrl: string;
  workspaceDir: string;
  metadata: {
    id: string;
    title: string;
    durationSeconds: number;
    uploader: string;
    webpageUrl: string;
  };
  analysis: {
    style: string;
    tempo: number;
    confidence: number;
    summary: string;
    suggestedTags: string[];
  };
  motion: {
    fps: number;
    frames: MotionFrame[];
  };
  pose: {
    fps: number;
    frames: Array<{
      timestampMs: number;
      keypoints: Array<{ x: number; y: number; z: number; visibility: number }>;
    }>;
  };
  similarMemories: Array<{
    id: string;
    title: string;
    youtubeUrl: string;
    style?: string;
    tempo?: number;
    summary?: string;
    score?: number;
  }>;
  memory: unknown;
};

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:4000";

const fetchJson = async <T>(path: string, init?: RequestInit): Promise<T> => {
  const response = await fetch(`${API_BASE_URL}${path}`, init);

  if (!response.ok) {
    const message = await response.text();
    throw new Error(message || `Request failed with status ${response.status}`);
  }

  return response.json() as Promise<T>;
};

export const submitDanceJob = (youtubeUrl: string) => {
  return fetchJson<{ jobId: string; status: JobStatus }>("/process", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ youtubeUrl }),
  });
};

export const fetchJob = (jobId: string) => fetchJson<JobRecord>(`/jobs/${jobId}`);

export const fetchJobResult = (jobId: string) => fetchJson<DanceResult>(`/jobs/${jobId}/result`);
