import { randomUUID } from "node:crypto";

import { JobStore } from "./jobStore.ts";
import type { JobRecord } from "../types.ts";

type JobUpdateEvent = {
  type: "job:update";
  jobId: string;
  status: JobRecord["status"];
  message: string;
};

export class JobQueue {
  private readonly jobStore: JobStore;
  private readonly listeners = new Set<(event: JobUpdateEvent) => void>();

  constructor(jobStore: JobStore) {
    this.jobStore = jobStore;
  }

  enqueue(youtubeUrl: string): JobRecord {
    const now = new Date().toISOString();
    const job = {
      jobId: randomUUID(),
      youtubeUrl,
      status: "queued" as const,
      logs: [],
      createdAt: now,
      updatedAt: now,
    };

    const savedJob = this.jobStore.save(job);
    this.emit({
      type: "job:update",
      jobId: savedJob.jobId,
      status: savedJob.status,
      message: "Job queued",
    });
    return savedJob;
  }

  get(jobId: string) {
    return this.jobStore.get(jobId);
  }

  appendLog(jobId: string, message: string) {
    const job = this.jobStore.get(jobId);

    if (!job) {
      return null;
    }

    const nextJob = {
      ...job,
      logs: [...job.logs, message],
      updatedAt: new Date().toISOString(),
    };

    this.jobStore.save(nextJob);
    this.emit({ type: "job:update", jobId, status: nextJob.status, message });

    return nextJob;
  }

  markProcessing(jobId: string, message = "Processing started") {
    return this.updateJob(jobId, {
      status: "processing",
      message,
    });
  }

  markCompleted(jobId: string, result: unknown, message = "Processing completed") {
    return this.updateJob(jobId, {
      status: "completed",
      result,
      error: undefined,
      message,
    });
  }

  markFailed(jobId: string, error: string, message = "Processing failed") {
    return this.updateJob(jobId, {
      status: "failed",
      error,
      message,
    });
  }

  onUpdate(listener: (event: JobUpdateEvent) => void) {
    this.listeners.add(listener);

    return () => {
      this.listeners.delete(listener);
    };
  }

  private updateJob(
    jobId: string,
    update: {
      status: JobRecord["status"];
      result?: unknown;
      error?: string | undefined;
      message: string;
    },
  ) {
    const job = this.jobStore.get(jobId);

    if (!job) {
      return null;
    }

    const nextJob: JobRecord = {
      ...job,
      status: update.status,
      updatedAt: new Date().toISOString(),
      result: update.result ?? job.result,
      error: update.error,
    };

    this.jobStore.save(nextJob);
    this.emit({
      type: "job:update",
      jobId,
      status: nextJob.status,
      message: update.message,
    });

    return nextJob;
  }

  private emit(event: JobUpdateEvent) {
    for (const listener of this.listeners) {
      listener(event);
    }
  }
}
