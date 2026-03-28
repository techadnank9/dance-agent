import { randomUUID } from "node:crypto";

import { JobStore } from "./jobStore.ts";
import type { JobRecord } from "../types.ts";

export class JobQueue {
  private readonly jobStore: JobStore;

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
}
