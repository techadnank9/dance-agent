export type JobStatus =
  | "queued"
  | "processing"
  | "completed"
  | "failed";

export type JobRecord = {
  jobId: string;
  youtubeUrl: string;
  status: JobStatus;
  logs: string[];
  createdAt: string;
  updatedAt: string;
  result?: unknown;
  error?: string;
};
