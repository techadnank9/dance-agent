export type JobStatus = "queued";

export type JobRecord = {
  jobId: string;
  youtubeUrl: string;
  status: JobStatus;
  logs: string[];
  createdAt: string;
};
