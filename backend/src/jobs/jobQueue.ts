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
    const job = {
      jobId: randomUUID(),
      youtubeUrl,
      status: "queued" as const,
      logs: [],
      createdAt: new Date().toISOString(),
    };

    return this.jobStore.save(job);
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
    };

    this.jobStore.save(nextJob);

    const event: JobUpdateEvent = {
      type: "job:update",
      jobId,
      status: nextJob.status,
      message,
    };

    for (const listener of this.listeners) {
      listener(event);
    }

    return nextJob;
  }

  onUpdate(listener: (event: JobUpdateEvent) => void) {
    this.listeners.add(listener);

    return () => {
      this.listeners.delete(listener);
    };
  }
}
